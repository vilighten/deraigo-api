import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import type { Request, Response } from 'express';

import {
  ApiBearerAuth,
  ApiCookieAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import { ConfigService } from '@nestjs/config';
import { Throttle } from '@nestjs/throttler';

import { Public } from '../../common/decorators/public.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthenticatedUserPayload } from '../../common/interfaces/api-response.interface';
import { extractDeviceInfo } from '../../common/utils/device.util';

import { AuthService } from './auth.service';

import { AUTH_COOKIE_NAMES } from './constants/auth.constants';
import { TokenPair } from './interfaces/token-payload.interface';

import { RegisterInitiateDto } from './dto/register-initiate.dto';
import { VerifyRegistrationOtpDto } from './dto/verify-registration-otp.dto';
import { CompleteRegistrationDto } from './dto/complete-registration.dto';
import { ResendOtpDto } from './dto/resend-otp.dto';
import { CheckUsernameDto } from './dto/check-username.dto';

import { LoginDto } from './dto/login.dto';
import { LoginVerifyOtpDto } from './dto/login-verify-otp.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { LogoutDto } from './dto/logout.dto';
@ApiTags('Auth')
@Controller('auth')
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
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Login with email/username + password. May require 2FA OTP.',
  })
  async login(
    @Body() dto: LoginDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const device = extractDeviceInfo(request);
    const result = await this.authService.login(dto, device);

    if (!result.requiresTwoFactor && result.tokens) {
      this.setAuthCookies(response, result.tokens);
    }

    return {
      message: result.requiresTwoFactor
        ? 'Two-factor verification code sent to your email'
        : 'Login successful',
      data: result,
    };
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('login/verify-otp')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Complete login by verifying the 2FA OTP' })
  async verifyLoginOtp(
    @Body() dto: LoginVerifyOtpDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const device = extractDeviceInfo(request);
    const result = await this.authService.verifyLoginOtp(dto, device);

    if (result.tokens) {
      this.setAuthCookies(response, result.tokens);
    }

    return { message: 'Login successful', data: result };
  }

  // ==========================================================
  // Refresh Token
  // ==========================================================

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiCookieAuth('refresh_token')
  @ApiOperation({
    summary: 'Rotate access/refresh tokens using the current refresh token',
  })
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const rawRefreshToken =
      request.cookies?.[AUTH_COOKIE_NAMES.REFRESH_TOKEN] ??
      (request.body as { refreshToken?: string })?.refreshToken;

    const device = extractDeviceInfo(request);
    const tokens = await this.authService.refreshTokens(rawRefreshToken);
    this.setAuthCookies(response, tokens);

    return { message: 'Token refreshed successfully', data: tokens };
  }

  // ==========================================================
  // Logout
  // ==========================================================

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Logout the current device, or all devices' })
  async logout(
    @CurrentUser() user: AuthenticatedUserPayload,
    @Body() dto: LogoutDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    await this.authService.logout(
      user.sub,
      user.sessionId,
      dto.allDevices ?? false,
    );
    this.clearAuthCookies(response);
    return { message: 'Logged out successfully' };
  }

  @Post('logout-all')
  logoutAll(@CurrentUser('sub') userId: string) {
    return this.authService.logout(userId, undefined, true);
  }

  // ==========================================================
  // Profile
  // ==========================================================

  @Get('me')
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary:
      'Get the currently authenticated user, profile, roles and permissions',
  })
  getMe(@CurrentUser('sub') userId: string) {
    return this.authService.getMe(userId);
  }

  // ==========================================================
  // Password
  // ==========================================================

  @Public()
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Request a password reset OTP' })
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.forgotPassword(dto);
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reset password using the emailed OTP' })
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto);
  }

  @Post('change-password')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Change password while authenticated' })
  changePassword(
    @CurrentUser('sub') userId: string,
    @Body() dto: ChangePasswordDto,
  ) {
    return this.authService.changePassword(userId, dto);
  }

  // ==================================================================
  // TWO-FACTOR AUTHENTICATION
  // ==================================================================

  // @Post('2fa/enable/initiate')
  // @HttpCode(HttpStatus.OK)
  // @ApiBearerAuth('access-token')
  // @ApiOperation({ summary: 'Start enabling 2FA - sends a confirmation OTP' })
  // initiateEnableTwoFactor(@CurrentUser('sub') userId: string) {
  //   return this.authService.initiateEnableTwoFactor(userId);
  // }

  // @Post('2fa/enable/verify')
  // @HttpCode(HttpStatus.OK)
  // @ApiBearerAuth('access-token')
  // @ApiOperation({ summary: 'Confirm enabling 2FA with the emailed OTP' })
  // confirmEnableTwoFactor(
  //   @CurrentUser('sub') userId: string,
  //   @Body() dto: VerifyTwoFactorSetupDto,
  // ) {
  //   return this.authService.confirmEnableTwoFactor(userId, dto.otp);
  // }

  // @Post('2fa/disable')
  // @HttpCode(HttpStatus.OK)
  // @ApiBearerAuth('access-token')
  // @ApiOperation({ summary: 'Disable 2FA (requires current password)' })
  // disableTwoFactor(
  //   @CurrentUser('sub') userId: string,
  //   @Body() dto: DisableTwoFactorDto,
  // ) {
  //   return this.authService.disableTwoFactor(userId, dto.password);
  // }

  // ==========================================================
  // Sessions
  // ==========================================================

  @Get('sessions')
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'List active sessions/devices for the current user',
  })
  listSessions(@CurrentUser('sub') userId: string) {
    return this.authService.listSessions(userId);
  }

  @Post('sessions/:sessionId/revoke')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Revoke a specific session by id' })
  revokeSession(
    @CurrentUser('sub') userId: string,
    @Param('sessionId') sessionId: string,
  ) {
    return this.authService.revokeSessionById(userId, sessionId);
  }

  @Get('login-history')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'List recent login history for the current user' })
  listLoginHistory(@CurrentUser('sub') userId: string) {
    return this.authService.listLoginHistory(userId);
  }

  // ==================================================================
  // COOKIE HELPERS
  // ==================================================================

  private setAuthCookies(response: Response, tokens: TokenPair): void {
    const isProduction = this.configService.get<boolean>('app.isProduction');

    // Note: cookies are not additionally "signed" (cookie-parser signing) because
    // the JWT payload itself is already cryptographically signed and verified by
    // JwtStrategy/TokenService; double-signing would only add complexity here.
    response.cookie(AUTH_COOKIE_NAMES.ACCESS_TOKEN, tokens.accessToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'strict',
      maxAge: 15 * 60 * 1000,
      path: '/',
    });

    response.cookie(AUTH_COOKIE_NAMES.REFRESH_TOKEN, tokens.refreshToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: `/${this.configService.get<string>('app.apiPrefix')}/v1/auth`,
    });
  }

  private clearAuthCookies(response: Response): void {
    response.clearCookie(AUTH_COOKIE_NAMES.ACCESS_TOKEN, { path: '/' });
    response.clearCookie(AUTH_COOKIE_NAMES.REFRESH_TOKEN, {
      path: `/${this.configService.get<string>('app.apiPrefix')}/v1/auth`,
    });
  }
}
