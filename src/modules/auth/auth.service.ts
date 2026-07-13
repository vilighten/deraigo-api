import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { OtpPurpose } from '../../generated/prisma/client';
import { RedisService } from '../../redis/redis.service';
import { MailService } from '../../mail/mail.service';
import {
  hashPassword,
  verifyPassword,
  hashToken,
  verifyToken,
} from '../../common/utils/hash.util';

import { OTP_PURPOSE } from './constants/auth.constants';
import { AuthRepository } from './repositories/auth.repository';
import { OtpService } from './services/otp.service';
import { TokenService } from './services/token.service';
import { RegisterInitiateDto } from './dto/register-initiate.dto';
import { VerifyRegistrationOtpDto } from './dto/verify-registration-otp.dto';
import { CompleteRegistrationDto } from './dto/complete-registration.dto';
import { LoginDto } from './dto/login.dto';
import { LoginVerifyOtpDto } from './dto/login-verify-otp.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly authRepository: AuthRepository,
    private readonly otpService: OtpService,
    private readonly tokenService: TokenService,
    private readonly redisService: RedisService,
    private readonly mailService: MailService,
  ) {}

  // ==================================================================
  // REGISTRATION — Step 1: Submit email, receive OTP
  // ==================================================================
  async initiateRegistration(
    dto: RegisterInitiateDto,
  ): Promise<{ message: string }> {
    const emailTaken = await this.authRepository.isEmailTaken(dto.email);

    if (emailTaken) {
      throw new ConflictException('Email already registered');
    }

    const otp = await this.otpService.issueOtp(
      OTP_PURPOSE.REGISTRATION,
      dto.email,
    );

    await this.authRepository.createOtpLog({
      identifier: dto.email,
      purpose: OtpPurpose.REGISTRATION,
      expiresAt: new Date(Date.now() + 60_000),
    });

    // Email failure should not block registration - user can request resend.
    await this.mailService
      .sendOtp(dto.email, otp, 'account registration', 60)
      .catch(() => undefined);

    return { message: 'OTP sent to your email address' };
  }

  // ==================================================================
  // REGISTRATION — Step 2: Verify OTP, receive short-lived registration token
  // ==================================================================
  async verifyRegistrationOtp(
    dto: VerifyRegistrationOtpDto,
  ): Promise<{ registrationToken: string }> {
    await this.otpService.verifyOtp(
      OTP_PURPOSE.REGISTRATION,
      dto.email,
      dto.otp,
    );

    await this.authRepository.markOtpVerified(
      dto.email,
      OtpPurpose.REGISTRATION,
    );

    const registrationToken = await this.tokenService.generateRegistrationToken(
      dto.email,
    );

    return { registrationToken };
  }

  // ==================================================================
  // REGISTRATION — Step 3: Complete registration with profile + password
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

    if (emailTaken) {
      throw new ConflictException('Email already registered');
    }
    if (usernameTaken) {
      throw new ConflictException('Username already taken');
    }

    const passwordHash = await hashPassword(dto.password);

    const user = await this.authRepository.createUser({
      email: payload.email,
      username: dto.username,
      firstName: dto.firstName,
      lastName: dto.lastName,
      passwordHash,
      bio: dto.bio,
    });

    // Fire-and-forget - welcome email failing shouldn't fail registration.
    await this.mailService
      .sendWelcome(user.email, user.firstName)
      .catch(() => undefined);

    return {
      message: 'Registration completed successfully. You can now log in.',
    };
  }

  // ==================================================================
  // Username availability check
  // ==================================================================
  async checkUsernameAvailability(
    username: string,
  ): Promise<{ available: boolean }> {
    const taken = await this.authRepository.isUsernameTaken(username);
    return { available: !taken };
  }

  // ==================================================================
  // Resend OTP (generic, for any purpose)
  // ==================================================================
  async resendOtp(
    email: string,
    purpose: OtpPurpose,
  ): Promise<{ message: string }> {
    const purposeLabelMap: Record<string, string> = {
      REGISTRATION: 'account registration',
      LOGIN_2FA: 'login verification',
      PASSWORD_RESET: 'password reset',
      EMAIL_VERIFICATION: 'email verification',
      ENABLE_2FA: 'two-factor authentication setup',
    };

    const otp = await this.otpService.issueOtp(purpose, email);

    await this.authRepository.createOtpLog({
      identifier: email,
      purpose,
      expiresAt: new Date(Date.now() + 60_000),
    });

    await this.mailService
      .sendOtp(email, otp, purposeLabelMap[purpose] ?? 'verification', 60)
      .catch(() => undefined);

    return { message: 'OTP resent successfully' };
  }

  // ==================================================================
  // LOGIN — password check, then either issue tokens or require 2FA
  // ==================================================================
}
