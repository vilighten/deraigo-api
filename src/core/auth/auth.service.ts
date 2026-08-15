import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import {
  LoginSurface,
  OtpPurpose,
  OtpStatus,
  UserStatus,
  UserType,
} from '../../generated/prisma/client';

import { PrismaService } from '../../database/prisma/prisma.service';
import { MailService } from '../notifications/mail/mail.service';
import { RateLimitService } from '../rate-limit/rate-limit.service';

import {
  hashPassword,
  verifyPassword,
  hashToken,
  verifyToken,
} from '../../common/utils/hash.util';

import { ParsedDeviceInfo } from '../../common/utils/device.util';

import {
  AuthRepository,
  flattenUserAccess,
} from './repositories/auth.repository';

import { OtpService } from './services/otp.service';
import { TokenService } from './services/token.service';

import {
  AUTH_ERROR_MESSAGES,
  OTP_PURPOSE,
  OTP_PURPOSE_LABELS,
} from './constants/auth.constants';

import { RegisterInitiateDto } from './dto/register-initiate.dto';
import { VerifyRegistrationOtpDto } from './dto/verify-registration-otp.dto';
import { CompleteRegistrationDto } from './dto/complete-registration.dto';

import { LoginDto } from './dto/login.dto';
import { LoginVerifyOtpDto } from './dto/login-verify-otp.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { ResendOtpDto } from './dto/resend-otp.dto';
import { DisableTwoFactorDto } from './dto/two-factor.dto';

import { TokenPair } from './interfaces/token-payload.interface';
import { LoginResult } from './interfaces/login-result.interface';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
    private readonly authRepository: AuthRepository,
    private readonly tokenService: TokenService,
    private readonly otpService: OtpService,
    private readonly rateLimitService: RateLimitService,
    private readonly configService: ConfigService,
  ) {}

  // ==================================================================
  // REGISTRATION — Step 1: Submit email, receive OTP
  // ==================================================================
  async initiateRegistration(
    dto: RegisterInitiateDto,
    ip?: string,
  ): Promise<{ message: string }> {
    if (ip) {
      await this.rateLimitService.enforce(`register-initiate:${ip}`, 5, 60);
    }

    const emailTaken = await this.authRepository.isEmailTaken(dto.email);
    if (emailTaken) {
      throw new ConflictException(AUTH_ERROR_MESSAGES.EMAIL_ALREADY_REGISTERED);
    }

    const otp = await this.otpService.issueOtp(
      OTP_PURPOSE.REGISTRATION,
      dto.email,
    );

    await this.authRepository.createOtpLog({
      identifier: dto.email,
      purpose: OtpPurpose.REGISTRATION,
      expiresAt: new Date(Date.now() + this.otpService.getTtlSeconds * 1000),
    });

    await this.mailService
      .sendOtp(
        dto.email,
        otp,
        OTP_PURPOSE_LABELS.REGISTRATION,
        this.otpService.getTtlSeconds,
      )
      .catch(() => undefined);

    return { message: 'OTP sent to your email address' };
  }

  // ==================================================================
  // REGISTRATION — Step 2
  // ==================================================================
  async verifyRegistrationOtp(
    dto: VerifyRegistrationOtpDto,
  ): Promise<{ registrationToken: string }> {
    await this.otpService.verifyOtp(
      OTP_PURPOSE.REGISTRATION,
      dto.email,
      dto.otp,
    );
    await this.authRepository.markLatestOtpLog(
      dto.email,
      OtpPurpose.REGISTRATION,
      OtpStatus.VERIFIED,
    );
    const registrationToken = await this.tokenService.generateRegistrationToken(
      dto.email,
    );
    return { registrationToken };
  }

  async checkUsernameAvailability(
    username: string,
  ): Promise<{ available: boolean }> {
    const taken = await this.authRepository.isUsernameTaken(username);
    return { available: !taken };
  }

  // ==================================================================
  // REGISTRATION — Step 3
  // ==================================================================
  async completeRegistration(
    dto: CompleteRegistrationDto,
  ): Promise<{ message: string }> {
    if (!dto.acceptTerms || !dto.acceptPrivacyPolicy) {
      throw new BadRequestException(
        'You must accept the Terms of Service and Privacy Policy',
      );
    }

    const payload = await this.tokenService
      .verifyRegistrationToken(dto.registrationToken)
      .catch(() => {
        throw new UnauthorizedException(
          'Registration session expired. Please start again.',
        );
      });

    const [emailTaken, usernameTaken] = await Promise.all([
      this.authRepository.isEmailTaken(payload.email),
      this.authRepository.isUsernameTaken(dto.username),
    ]);

    if (emailTaken)
      throw new ConflictException(AUTH_ERROR_MESSAGES.EMAIL_ALREADY_REGISTERED);
    if (usernameTaken)
      throw new ConflictException(AUTH_ERROR_MESSAGES.USERNAME_TAKEN);

    const passwordHash = await hashPassword(dto.password);

    const user = await this.authRepository.createUser({
      email: payload.email,
      username: dto.username,
      firstName: dto.firstName,
      lastName: dto.lastName,
      passwordHash,
    });

    await this.mailService
      .sendWelcome(user.email, user.profile.firstName)
      .catch(() => undefined);

    return {
      message: 'Registration completed successfully. You can now log in.',
    };
  }

  // ==================================================================
  // Resend OTP
  // ==================================================================
  async resendOtp(
    dto: ResendOtpDto,
    ip?: string,
  ): Promise<{ message: string }> {
    const cooldownSeconds = this.configService.get<number>(
      'otp.resendCooldownSeconds',
      60,
    );
    await this.rateLimitService.enforceCooldown(
      `resend-otp:${dto.email}:${dto.purpose}`,
      cooldownSeconds,
    );

    if (ip) {
      await this.rateLimitService.enforce(`resend-otp:${ip}`, 5, 60);
    }

    const purpose = dto.purpose;
    const otp = await this.otpService.issueOtp(purpose, dto.email);

    await this.authRepository.createOtpLog({
      identifier: dto.email,
      purpose,
      expiresAt: new Date(Date.now() + this.otpService.getTtlSeconds * 1000),
    });

    await this.mailService
      .sendOtp(
        dto.email,
        otp,
        OTP_PURPOSE_LABELS[purpose],
        this.otpService.getTtlSeconds,
      )
      .catch(() => undefined);

    return { message: 'OTP resent successfully' };
  }

  // ==================================================================
  // LOGIN — password check, then either issue tokens or require 2FA
  //
  // `surface` is NEVER read from the request body/headers — it's a fixed
  // argument the CALLER (AuthController) hardcodes per route:
  //   POST /auth/login        -> login(dto, device, LoginSurface.CLIENT)
  //   POST /auth/admin/login  -> login(dto, device, LoginSurface.ADMIN)
  // This means there is no client-controlled input anywhere that decides
  // which surface a login attempt targets — only which URL was called.
  // assertSurfaceAccess() below is still the actual authority (it checks
  // the account's real type/roles), the route split just removes the
  // header/body as an attack surface entirely.
  // ==================================================================
  async login(
    dto: LoginDto,
    device: ParsedDeviceInfo,
    surface: LoginSurface,
  ): Promise<LoginResult> {
    if (device.ipAddress) {
      await this.rateLimitService.enforce(
        `login:${surface}:${device.ipAddress}`,
        10,
        60,
      );
    }

    const user = await this.authRepository.findByEmailOrUsername(
      dto.identifier,
    );

    if (!user) {
      await this.authRepository.recordLoginHistory({
        identifier: dto.identifier,
        success: false,
        failureReason: 'Account not found',
        device,
        surface,
      });
      throw new UnauthorizedException(AUTH_ERROR_MESSAGES.INVALID_CREDENTIALS);
    }

    this.assertAccountIsUsable(user.status, user.deletedAt !== null);

    if (user.lockUntil && user.lockUntil > new Date()) {
      throw new ForbiddenException(AUTH_ERROR_MESSAGES.LOCKED_ACCOUNT);
    }
    if (!user.isEmailVerified) {
      throw new ForbiddenException(AUTH_ERROR_MESSAGES.EMAIL_NOT_VERIFIED);
    }
    if (user.status === UserStatus.PENDING_VERIFICATION) {
      throw new ForbiddenException(AUTH_ERROR_MESSAGES.ACCOUNT_INACTIVE);
    }
    if (user.deletedAt || user.status === UserStatus.DELETED) {
      throw new ForbiddenException(AUTH_ERROR_MESSAGES.ACCOUNT_DELETED);
    }
    if (user.status === UserStatus.SUSPENDED) {
      throw new ForbiddenException(AUTH_ERROR_MESSAGES.ACCOUNT_SUSPENDED);
    }

    const passwordValid = await verifyPassword(user.password, dto.password);
    if (!passwordValid) {
      await this.registerFailedAttempt(user.id);
      await this.authRepository.recordLoginHistory({
        userId: user.id,
        identifier: dto.identifier,
        success: false,
        failureReason: 'Incorrect password',
        device,
        surface,
      });
      throw new UnauthorizedException(AUTH_ERROR_MESSAGES.INVALID_CREDENTIALS);
    }

    // Surface gate — runs AFTER password verification (so a wrong-portal
    // probe still needs a correct password) and BEFORE anything observable
    // happens (no OTP issued, no email sent, no session created).
    try {
      await this.assertSurfaceAccess(user.id, user.type, surface);
    } catch (err) {
      await this.authRepository.recordLoginHistory({
        userId: user.id,
        identifier: dto.identifier,
        success: false,
        failureReason: 'Surface not allowed',
        device,
        surface,
      });
      throw err;
    }

    const rememberMe = dto.rememberMe ?? false;

    if (user.twoFactorEnabled) {
      const otp = await this.otpService.issueOtp(
        OTP_PURPOSE.LOGIN_2FA,
        user.email,
      );

      await this.authRepository.createOtpLog({
        userId: user.id,
        identifier: user.email,
        purpose: OtpPurpose.LOGIN_2FA,
        expiresAt: new Date(Date.now() + this.otpService.getTtlSeconds * 1000),
      });

      await this.mailService.sendOtp(
        user.email,
        otp,
        OTP_PURPOSE_LABELS.LOGIN_2FA,
        this.otpService.getTtlSeconds,
      );

      const loginChallengeToken =
        await this.tokenService.generateLoginChallengeToken(
          user.id,
          rememberMe,
        );
      return { requiresTwoFactor: true, loginChallengeToken };
    }

    const tokens = await this.completeLogin(
      user.id,
      device,
      rememberMe,
      surface,
    );

    return {
      requiresTwoFactor: false,
      tokens,
      user: {
        id: user.id,
        username: user.username ?? user.email,
        email: user.email,
      },
    };
  }

  // ==================================================================
  // LOGIN — Step 2: Verify 2FA OTP, then issue tokens
  //
  // Same fixed-argument pattern as login() above:
  //   POST /auth/login/verify-otp       -> verifyLoginOtp(dto, device, LoginSurface.CLIENT)
  //   POST /auth/admin/login/verify-otp -> verifyLoginOtp(dto, device, LoginSurface.ADMIN)
  // Re-checking here (not just trusting that step 1 already checked) means
  // completing the OTP step against the wrong route can never finish a
  // login even if someone got a valid challenge token some other way.
  // ==================================================================
  async verifyLoginOtp(
    dto: LoginVerifyOtpDto,
    device: ParsedDeviceInfo,
    surface: LoginSurface,
  ): Promise<LoginResult> {
    const { sub: userId, rememberMe } =
      await this.tokenService.verifyLoginChallengeToken(dto.loginToken);

    const user = await this.authRepository.findById(userId);
    if (!user) {
      throw new UnauthorizedException(AUTH_ERROR_MESSAGES.INVALID_CREDENTIALS);
    }

    await this.otpService.verifyOtp(OTP_PURPOSE.LOGIN_2FA, user.email, dto.otp);
    await this.authRepository.markLatestOtpLog(
      user.email,
      OtpPurpose.LOGIN_2FA,
      OtpStatus.VERIFIED,
    );

    await this.assertSurfaceAccess(user.id, user.type, surface);

    const tokens = await this.completeLogin(
      user.id,
      device,
      rememberMe,
      surface,
    );

    return {
      requiresTwoFactor: false,
      tokens,
      user: {
        id: user.id,
        username: user.username ?? user.email,
        email: user.email,
      },
    };
  }

  // ==================================================================
  // Private helpers
  // ==================================================================
  private assertAccountIsUsable(status: UserStatus, isDeleted: boolean): void {
    if (isDeleted || status === UserStatus.DELETED) {
      throw new ForbiddenException(AUTH_ERROR_MESSAGES.ACCOUNT_DELETED);
    }
    if (status === UserStatus.SUSPENDED) {
      throw new ForbiddenException(AUTH_ERROR_MESSAGES.ACCOUNT_SUSPENDED);
    }
    if (status === UserStatus.BANNED) {
      throw new ForbiddenException(AUTH_ERROR_MESSAGES.ACCOUNT_BANNED);
    }
  }

  /**
   * The actual backend rule (frontend blocking is cosmetic only):
   *   - ADMIN surface  -> user.type must be STAFF, AND must have at least
   *     one role assigned. A customer, or a staff account created but
   *     never given a role, is rejected here.
   *   - CLIENT surface (store + insider share this) -> user.type must be
   *     CUSTOMER. Staff accounts must use the admin portal only.
   *   - Whether a customer is an active Insider member is NOT decided
   *     here — that's MembershipGuard's job, checked live per-route on
   *     every /insider/* endpoint. A non-member customer still logs in
   *     fine via CLIENT and can use the store.
   */
  private async assertSurfaceAccess(
    userId: string,
    userType: UserType,
    surface: LoginSurface,
  ): Promise<void> {
    if (surface === LoginSurface.ADMIN) {
      if (userType !== UserType.STAFF) {
        throw new ForbiddenException(
          AUTH_ERROR_MESSAGES.ADMIN_PORTAL_STAFF_ONLY,
        );
      }
      const roleCount = await this.prisma.userRole.count({ where: { userId } });
      if (roleCount === 0) {
        throw new ForbiddenException(AUTH_ERROR_MESSAGES.NO_ROLE_ASSIGNED);
      }
      return;
    }

    if (userType === UserType.STAFF) {
      throw new ForbiddenException(
        AUTH_ERROR_MESSAGES.STAFF_MUST_USE_ADMIN_PORTAL,
      );
    }
  }

  private async registerFailedAttempt(userId: string): Promise<void> {
    const MAX_ATTEMPTS = 5;
    const LOCK_MINUTES = 15;
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: {
        failedLoginAttempts: { increment: 1 },
        lastFailedLoginAt: new Date(),
      },
    });
    if (user.failedLoginAttempts >= MAX_ATTEMPTS) {
      await this.prisma.user.update({
        where: { id: userId },
        data: { lockUntil: new Date(Date.now() + LOCK_MINUTES * 60 * 1000) },
      });
    }
  }

  private async completeLogin(
    userId: string,
    device: ParsedDeviceInfo,
    rememberMe: boolean,
    surface: LoginSurface,
  ): Promise<TokenPair> {
    const userWithRoles = await this.authRepository.findByIdWithRoles(userId);
    if (!userWithRoles)
      throw new UnauthorizedException(AUTH_ERROR_MESSAGES.INVALID_CREDENTIALS);

    const { roles, permissions } = flattenUserAccess(userWithRoles);
    const expiresAt = this.tokenService.getRefreshTokenExpiryDate(rememberMe);

    const session = await this.authRepository.createSession({
      userId,
      refreshTokenHash: 'pending',
      device,
      expiresAt,
      rememberMe,
      loginSurface: surface,
    });

    const tokenResult = await this.tokenService.generateTokenPair({
      userId,
      email: userWithRoles.email,
      username: userWithRoles.username ?? userWithRoles.email,
      roles,
      permissions,
      sessionId: session.id,
    });

    const refreshTokenHash = await hashToken(tokenResult.refreshToken);

    await this.prisma.session.update({
      where: { id: session.id },
      data: { refreshTokenHash },
    });

    await this.authRepository.createRefreshToken({
      userId,
      tokenHash: refreshTokenHash,
      sessionId: session.id,
      expiresAt,
    });

    await this.authRepository.recordLoginHistory({
      userId,
      identifier: userWithRoles.email,
      sessionId: session.id,
      success: true,
      device,
      surface,
    });

    this.mailService
      .sendLoginAlert(userWithRoles.email, {
        firstName:
          userWithRoles.profile?.firstName ?? userWithRoles.username ?? 'there',
        browser: device.browser,
        os: device.operatingSystem,
        ipAddress: device.ipAddress,
        location: null,
        time: new Date().toISOString(),
      })
      .catch(() => undefined);

    return {
      accessToken: tokenResult.accessToken,
      refreshToken: tokenResult.refreshToken,
      accessTokenExpiresIn: tokenResult.accessTokenExpiresIn,
      refreshTokenExpiresIn: tokenResult.refreshTokenExpiresIn,
      rememberMe,
    };
  }

  // ==================================================================
  // REFRESH TOKEN ROTATION
  // ==================================================================
  async refreshTokens(rawRefreshToken: string): Promise<TokenPair> {
    const payload = await this.tokenService.verifyRefreshToken(rawRefreshToken);

    const session = await this.authRepository.findSessionById(
      payload.sessionId,
    );
    if (!session || session.revoked || session.expiresAt < new Date()) {
      throw new UnauthorizedException(
        AUTH_ERROR_MESSAGES.INVALID_REFRESH_TOKEN,
      );
    }

    const tokenMatches = verifyToken(session.refreshTokenHash, rawRefreshToken);
    if (!tokenMatches) {
      await this.authRepository.revokeSession(
        session.id,
        'Token reuse detected',
      );
      throw new UnauthorizedException(
        AUTH_ERROR_MESSAGES.INVALID_REFRESH_TOKEN,
      );
    }

    const userWithRoles = await this.authRepository.findByIdWithRoles(
      payload.sub,
    );
    if (!userWithRoles)
      throw new UnauthorizedException(AUTH_ERROR_MESSAGES.INVALID_CREDENTIALS);
    this.assertAccountIsUsable(
      userWithRoles.status,
      userWithRoles.deletedAt !== null,
    );

    // Defense in depth: a session that somehow persisted for a surface the
    // account is no longer eligible for (last role removed after login,
    // etc.) stops refreshing here instead of silently continuing.
    await this.assertSurfaceAccess(
      userWithRoles.id,
      userWithRoles.type,
      session.loginSurface,
    );

    const { roles, permissions } = flattenUserAccess(userWithRoles);
    const expiresAt = this.tokenService.getRefreshTokenExpiryDate();

    const tokenResult = await this.tokenService.generateTokenPair({
      userId: userWithRoles.id,
      username: userWithRoles.username ?? userWithRoles.email,
      email: userWithRoles.email,
      roles,
      permissions,
      sessionId: session.id,
    });

    const newHash = await hashToken(tokenResult.refreshToken);

    await this.prisma.executeInTransaction(async (tx) => {
      await tx.session.update({
        where: { id: session.id },
        data: {
          refreshTokenHash: newHash,
          expiresAt,
          lastActivityAt: new Date(),
        },
      });

      const previousToken = await tx.refreshToken.findFirst({
        where: { sessionId: session.id, revoked: false },
        orderBy: { createdAt: 'desc' },
      });
      if (previousToken) {
        await tx.refreshToken.update({
          where: { id: previousToken.id },
          data: { revoked: true, revokedAt: new Date() },
        });
      }

      await tx.refreshToken.create({
        data: {
          userId: userWithRoles.id,
          tokenHash: newHash,
          sessionId: session.id,
          expiresAt,
        },
      });
    });

    return {
      accessToken: tokenResult.accessToken,
      refreshToken: tokenResult.refreshToken,
      accessTokenExpiresIn: tokenResult.accessTokenExpiresIn,
      refreshTokenExpiresIn: tokenResult.refreshTokenExpiresIn,
      rememberMe: session.rememberMe,
    };
  }

  // ==================================================================
  // LOGOUT
  // ==================================================================
  async logout(
    userId: string,
    sessionId: string | undefined,
    allDevices: boolean,
  ): Promise<void> {
    if (allDevices) {
      await this.authRepository.revokeAllSessionsForUser(userId);
      await this.authRepository.revokeAllRefreshTokensForUser(userId);
      return;
    }

    if (sessionId) {
      await this.authRepository.revokeSession(sessionId, 'User logout');
      const activeToken =
        await this.authRepository.findActiveRefreshTokenBySession(sessionId);
      if (activeToken) {
        await this.authRepository.revokeRefreshToken(activeToken.id);
      }
    }
  }

  // ==================================================================
  // GET ME
  // ==================================================================
  async getMe(userId: string) {
    const userWithRoles = await this.authRepository.findByIdWithRoles(userId);
    if (!userWithRoles) throw new NotFoundException('User not found');

    const { roles, permissions } = flattenUserAccess(userWithRoles);

    const membership = await this.prisma.userMembership.findFirst({
      where: { userId, status: { in: ['ACTIVE', 'PENDING'] } },
      include: { plan: true },
      orderBy: { createdAt: 'desc' },
    });

    return {
      id: userWithRoles.id,
      email: userWithRoles.email,
      username: userWithRoles.username,
      firstName: userWithRoles.profile?.firstName ?? '',
      lastName: userWithRoles.profile?.lastName ?? '',
      avatarUrl: userWithRoles.profile?.avatarUrl ?? null,
      status: userWithRoles.status,
      twoFactorEnabled: userWithRoles.twoFactorEnabled,
      roles,
      permissions,
      isMember: membership?.status === 'ACTIVE',
      membership: membership
        ? {
            id: membership.id,
            memberId: membership.memberId,
            status: membership.status,
            plan: membership.plan?.name,
            endDate: membership.endDate,
            rewardPoints: membership.rewardPoints,
          }
        : null,
      profile: userWithRoles.profile
        ? {
            firstName: userWithRoles.profile.firstName,
            lastName: userWithRoles.profile.lastName,
            avatarUrl: userWithRoles.profile.avatarUrl,
          }
        : null,
    };
  }

  // ==================================================================
  // FORGOT / RESET / CHANGE PASSWORD
  // ==================================================================
  async forgotPassword(
    dto: ForgotPasswordDto,
    ip?: string,
  ): Promise<{ message: string }> {
    if (ip) {
      await this.rateLimitService.enforce(`forgot-password:${ip}`, 5, 60);
    }

    const user = await this.authRepository.findByEmail(dto.email);
    if (!user) {
      return {
        message:
          'If an account exists for this email, a reset code has been sent',
      };
    }

    const otp = await this.otpService.issueOtp(
      OTP_PURPOSE.PASSWORD_RESET,
      dto.email,
    );

    await this.authRepository.createOtpLog({
      userId: user.id,
      identifier: dto.email,
      purpose: OtpPurpose.PASSWORD_RESET,
      expiresAt: new Date(Date.now() + this.otpService.getTtlSeconds * 1000),
    });

    await this.mailService.sendPasswordResetOtp(
      dto.email,
      otp,
      this.otpService.getTtlSeconds,
    );

    return {
      message:
        'If an account exists for this email, a reset code has been sent',
    };
  }

  async resetPassword(
    dto: ResetPasswordDto,
    ip?: string,
  ): Promise<{ message: string }> {
    if (ip) {
      await this.rateLimitService.enforce(`reset-password:${ip}`, 10, 60);
    }

    const user = await this.authRepository.findByEmail(dto.email);
    if (!user) throw new BadRequestException(AUTH_ERROR_MESSAGES.INVALID_OTP);

    await this.otpService.verifyOtp(
      OTP_PURPOSE.PASSWORD_RESET,
      dto.email,
      dto.otp,
    );
    await this.authRepository.markLatestOtpLog(
      dto.email,
      OtpPurpose.PASSWORD_RESET,
      OtpStatus.VERIFIED,
    );

    const passwordHash = await hashPassword(dto.newPassword);

    await this.prisma.executeInTransaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: { password: passwordHash },
      });
      await tx.session.updateMany({
        where: { userId: user.id, revoked: false },
        data: { revoked: true, revokedAt: new Date() },
      });
      await tx.refreshToken.updateMany({
        where: { userId: user.id, revoked: false },
        data: { revoked: true, revokedAt: new Date() },
      });
    });

    return {
      message: 'Password has been reset successfully. Please log in again.',
    };
  }

  async changePassword(
    userId: string,
    dto: ChangePasswordDto,
  ): Promise<{ message: string }> {
    const user = await this.authRepository.findById(userId);
    if (!user) throw new NotFoundException('User not found');

    const currentValid = await verifyPassword(
      user.password,
      dto.currentPassword,
    );
    if (!currentValid) {
      throw new BadRequestException(
        AUTH_ERROR_MESSAGES.INVALID_CURRENT_PASSWORD,
      );
    }

    const passwordHash = await hashPassword(dto.newPassword);
    await this.authRepository.updateUser(userId, { password: passwordHash });

    return { message: 'Password changed successfully' };
  }

  // ==================================================================
  // TWO-FACTOR AUTHENTICATION
  // ==================================================================
  async initiateEnableTwoFactor(userId: string): Promise<{ message: string }> {
    const user = await this.authRepository.findById(userId);
    if (!user) throw new NotFoundException('User not found');
    if (user.twoFactorEnabled) {
      throw new BadRequestException(
        AUTH_ERROR_MESSAGES.TWO_FACTOR_ALREADY_ENABLED,
      );
    }

    const otp = await this.otpService.issueOtp(
      OTP_PURPOSE.ENABLE_2FA,
      user.email,
    );

    await this.authRepository.createOtpLog({
      userId: user.id,
      identifier: user.email,
      purpose: OtpPurpose.ENABLE_2FA,
      expiresAt: new Date(Date.now() + this.otpService.getTtlSeconds * 1000),
    });

    await this.mailService.sendOtp(
      user.email,
      otp,
      OTP_PURPOSE_LABELS.ENABLE_2FA,
      this.otpService.getTtlSeconds,
    );

    return {
      message:
        'Verification code sent to confirm enabling two-factor authentication',
    };
  }

  async confirmEnableTwoFactor(
    userId: string,
    otp: string,
  ): Promise<{ message: string }> {
    const user = await this.authRepository.findById(userId);
    if (!user) throw new NotFoundException('User not found');

    await this.otpService.verifyOtp(OTP_PURPOSE.ENABLE_2FA, user.email, otp);
    await this.authRepository.markLatestOtpLog(
      user.email,
      OtpPurpose.ENABLE_2FA,
      OtpStatus.VERIFIED,
    );
    await this.authRepository.updateUser(userId, { twoFactorEnabled: true });

    return { message: 'Two-factor authentication enabled successfully' };
  }

  async disableTwoFactor(
    userId: string,
    dto: DisableTwoFactorDto,
  ): Promise<{ message: string }> {
    const user = await this.authRepository.findById(userId);
    if (!user) throw new NotFoundException('User not found');
    if (!user.twoFactorEnabled) {
      throw new BadRequestException(AUTH_ERROR_MESSAGES.TWO_FACTOR_NOT_ENABLED);
    }

    const valid = await verifyPassword(user.password, dto.password);
    if (!valid) {
      throw new BadRequestException(
        AUTH_ERROR_MESSAGES.INVALID_CURRENT_PASSWORD,
      );
    }

    await this.authRepository.updateUser(userId, { twoFactorEnabled: false });

    return { message: 'Two-factor authentication disabled successfully' };
  }

  async adminDisableTwoFactor(userId: string) {
    const user = await this.authRepository.findById(userId);
    if (!user) throw new NotFoundException('User not found');

    await this.authRepository.updateUser(userId, { twoFactorEnabled: false });
    return { message: 'Two-factor authentication disabled by admin' };
  }

  // ==================================================================
  // SESSIONS & LOGIN HISTORY
  // ==================================================================
  async listSessions(userId: string) {
    return this.authRepository.findActiveSessionsForUser(userId);
  }

  async revokeSessionById(
    userId: string,
    sessionId: string,
  ): Promise<{ message: string }> {
    const session = await this.authRepository.findSessionById(sessionId);
    if (!session || session.userId !== userId) {
      throw new NotFoundException(AUTH_ERROR_MESSAGES.SESSION_NOT_FOUND);
    }

    await this.authRepository.revokeSession(sessionId, 'Revoked by user');
    const activeToken =
      await this.authRepository.findActiveRefreshTokenBySession(sessionId);
    if (activeToken) {
      await this.authRepository.revokeRefreshToken(activeToken.id);
    }

    return { message: 'Session revoked successfully' };
  }

  async listLoginHistory(userId: string) {
    return this.authRepository.findLoginHistoryForUser(userId);
  }

  // ==================================================================
  // OTP Logs + Email Verifications (Admin Read-Only)
  // ==================================================================
  async listOtpLogs(userId?: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const where = userId ? { userId } : {};

    const [data, total] = await Promise.all([
      this.prisma.otpLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.otpLog.count({ where }),
    ]);

    return {
      data,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async listEmailVerifications(userId?: string) {
    return this.prisma.emailVerification.findMany({
      where: userId ? { userId } : {},
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }
}
