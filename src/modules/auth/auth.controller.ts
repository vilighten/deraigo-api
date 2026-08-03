import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';

import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { Throttle } from '@nestjs/throttler';

import type { Request, Response } from 'express';
import { ConfigService } from '@nestjs/config';

import { Public } from '../../common/decorators/public.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import type { AuthenticatedUserPayload } from '../../common/interfaces/api-response.interface';

import {
  setAuthCookies,
  clearAuthCookies,
} from '../../common/utils/cookie.util';

import { extractDeviceInfo } from '../../common/utils/device.util';

import { AuthService } from './auth.service';

import { RegisterInitiateDto } from './dto/register-initiate.dto';
import { VerifyRegistrationOtpDto } from './dto/verify-registration-otp.dto';
import { CompleteRegistrationDto } from './dto/complete-registration.dto';
import { CheckUsernameDto } from './dto/check-username.dto';
import { ResendOtpDto } from './dto/resend-otp.dto';

import { LoginDto } from './dto/login.dto';
import { LoginVerifyOtpDto } from './dto/login-verify-otp.dto';
import { LogoutDto } from './dto/logout.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import {
  ConfirmEnableTwoFactorDto,
  DisableTwoFactorDto,
} from './dto/two-factor.dto';

@ApiTags('Auth')
@Controller({ path: 'auth', version: '1' })
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
  ) {}

  // ==========================================================
  // Registration
  // ==========================================================

  @Public()
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  @Post('register/initiate')
  @ApiOperation({ summary: 'Step 1: Submit email, receive OTP' })
  initiateRegistration(@Body() dto: RegisterInitiateDto) {
    return this.authService.initiateRegistration(dto);
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('register/verify-otp')
  @ApiOperation({ summary: 'Step 2: Verify OTP, receive registration token' })
  verifyRegistrationOtp(@Body() dto: VerifyRegistrationOtpDto) {
    return this.authService.verifyRegistrationOtp(dto);
  }

  @Public()
  @Post('register/complete')
  @ApiOperation({
    summary: 'Step 3: Complete registration with profile + password',
  })
  completeRegistration(@Body() dto: CompleteRegistrationDto) {
    return this.authService.completeRegistration(dto);
  }

  @Public()
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  @Post('resend-otp')
  @ApiOperation({ summary: 'Resend an OTP for any purpose' })
  resendOtp(@Body() dto: ResendOtpDto) {
    return this.authService.resendOtp(dto);
  }

  @Public()
  @Get('check-username')
  @ApiOperation({ summary: 'Check if a username is available' })
  checkUsername(@Query() query: CheckUsernameDto) {
    return this.authService.checkUsernameAvailability(query.username);
  }

  // ==========================================================
  // Login
  // ==========================================================

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('login')
  @ApiOperation({ summary: 'Login with email/username + password' })
  async login(
    @Body() dto: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.login(dto, extractDeviceInfo(req));

    if (!result.requiresTwoFactor && result.tokens) {
      setAuthCookies(
        res,
        this.configService,
        {
          accessToken: result.tokens.accessToken,
          refreshToken: result.tokens.refreshToken,
          refreshTokenExpiresIn: result.tokens.refreshTokenExpiresIn,
        },
        result.tokens.rememberMe,
      );
    }

    // Never send raw tokens to the client - cookies already carry them.
    return {
      requiresTwoFactor: result.requiresTwoFactor,
      loginToken: result.loginChallengeToken,
      user: result.user,
    };
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('login/verify-otp')
  @ApiOperation({ summary: 'Verify 2FA OTP to complete login' })
  async verifyLoginOtp(
    @Body() dto: LoginVerifyOtpDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.verifyLoginOtp(
      dto,
      extractDeviceInfo(req),
    );

    if (result.tokens) {
      setAuthCookies(res, this.configService, {
        accessToken: result.tokens.accessToken,
        refreshToken: result.tokens.refreshToken,
        refreshTokenExpiresIn: result.tokens.refreshTokenExpiresIn,
      });
    }

    return { requiresTwoFactor: false, user: result.user };
  }

  // ==========================================================
  // Refresh Token
  // ==========================================================

  @Public()
  @Post('refresh')
  @ApiOperation({
    summary: 'Refresh access token using the refresh token cookie',
  })
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const refreshCookieName =
      this.configService.get<string>('cookie.refreshCookieName') ??
      'refresh_token';
    const rawRefreshToken = req.cookies?.[refreshCookieName] as
      string | undefined;

    if (!rawRefreshToken) {
      throw new UnauthorizedException('No refresh token provided');
    }

    const tokens = await this.authService.refreshTokens(rawRefreshToken);

    setAuthCookies(res, this.configService, {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      refreshTokenExpiresIn: tokens.refreshTokenExpiresIn,
    });

    return { message: 'Token refreshed successfully' };
  }

  // ==========================================================
  // Logout
  // ==========================================================

  @ApiBearerAuth('access-token')
  @Post('logout')
  @ApiOperation({ summary: 'Logout current session or all devices' })
  async logout(
    @CurrentUser() user: AuthenticatedUserPayload,
    @Body() dto: LogoutDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.authService.logout(user.sub, user.sessionId, !!dto.allDevices);
    clearAuthCookies(res, this.configService);
    return { message: 'Logged out successfully' };
  }

  @Post('logout-all')
  logoutAll(@CurrentUser('sub') userId: string) {
    return this.authService.logout(userId, undefined, true);
  }

  // ==========================================================
  // Clear Session (public - for forced/expired session cleanup)
  // ==========================================================

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('clear-session')
  @ApiOperation({
    summary:
      'Clear auth cookies after a forced/expired session (no auth required)',
  })
  clearSession(@Res({ passthrough: true }) res: Response) {
    clearAuthCookies(res, this.configService);
    return { message: 'Session cleared' };
  }

  // ==========================================================
  // Profile
  // ==========================================================

  @ApiBearerAuth('access-token')
  @Get('me')
  @ApiOperation({ summary: 'Get current authenticated user' })
  getMe(@CurrentUser('sub') userId: string) {
    return this.authService.getMe(userId);
  }

  // ==========================================================
  // Password
  // ==========================================================

  @Public()
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  @Post('forgot-password')
  @ApiOperation({ summary: 'Request a password reset OTP' })
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.forgotPassword(dto);
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('reset-password')
  @ApiOperation({ summary: 'Reset password using OTP' })
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto);
  }

  @ApiBearerAuth('access-token')
  @Post('change-password')
  @ApiOperation({ summary: 'Change password while logged in' })
  changePassword(
    @CurrentUser('sub') userId: string,
    @Body() dto: ChangePasswordDto,
  ) {
    return this.authService.changePassword(userId, dto);
  }

  // ==================================================================
  // TWO-FACTOR AUTHENTICATION
  // ==================================================================

  @ApiBearerAuth('access-token')
  @Post('2fa/enable/initiate')
  @ApiOperation({ summary: 'Start enabling 2FA - sends an OTP to confirm' })
  initiateEnableTwoFactor(@CurrentUser('sub') userId: string) {
    return this.authService.initiateEnableTwoFactor(userId);
  }

  @ApiBearerAuth('access-token')
  @Post('2fa/enable/confirm')
  @ApiOperation({ summary: 'Confirm enabling 2FA with the OTP' })
  confirmEnableTwoFactor(
    @CurrentUser('sub') userId: string,
    @Body() dto: ConfirmEnableTwoFactorDto,
  ) {
    return this.authService.confirmEnableTwoFactor(userId, dto.otp);
  }

  @ApiBearerAuth('access-token')
  @Post('2fa/disable')
  @ApiOperation({ summary: 'Disable 2FA (requires current password)' })
  disableTwoFactor(
    @CurrentUser('sub') userId: string,
    @Body() dto: DisableTwoFactorDto,
  ) {
    return this.authService.disableTwoFactor(userId, dto);
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Post('admin/:userId/2fa/disable')
  adminDisableTwoFactor(@Param('userId') userId: string) {
    return this.authService.adminDisableTwoFactor(userId);
  }

  // ==========================================================
  // Sessions
  // ==========================================================

  @ApiBearerAuth('access-token')
  @Get('sessions')
  @ApiOperation({ summary: "List the current user's active sessions" })
  listSessions(@CurrentUser('sub') userId: string) {
    return this.authService.listSessions(userId);
  }

  @Post('sessions/:sessionId/revoke')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Revoke a specific session by id' })
  revokeSession(
    @CurrentUser('sub') userId: string,
    @Param('sessionId') sessionId: string,
  ) {
    return this.authService.revokeSessionById(userId, sessionId);
  }

  @ApiBearerAuth('access-token')
  @Get('login-history')
  @ApiOperation({ summary: "List the current user's login history" })
  listLoginHistory(@CurrentUser('sub') userId: string) {
    return this.authService.listLoginHistory(userId);
  }
  // ==================================================================
  // OTP Logs + Email Verifications (Admin Read-Only)
  // ==================================================================

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Get('admin/otp-logs')
  listOtpLogs(@Query('userId') userId?: string, @Query('page') page?: string) {
    return this.authService.listOtpLogs(userId, page ? parseInt(page, 10) : 1);
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Get('admin/email-verifications')
  listEmailVerifications(@Query('userId') userId?: string) {
    return this.authService.listEmailVerifications(userId);
  }
}
