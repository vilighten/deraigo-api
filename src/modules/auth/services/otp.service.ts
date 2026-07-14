import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { RedisService } from '../../../redis/redis.service';
import { generateNumericOtp } from '../../../common/utils/otp.util';

@Injectable()
export class OtpService {
  private readonly otpLength: number;
  private readonly ttlSeconds: number;
  private readonly maxAttempts: number;
  private readonly resendCooldownSeconds: number;

  constructor(
    private readonly redisService: RedisService,
    private readonly configService: ConfigService,
  ) {
    this.otpLength = this.configService.get<number>('otp.length') ?? 6;
    this.ttlSeconds = this.configService.get<number>('otp.expires') || 60;
    this.maxAttempts = this.configService.get<number>('otp.maxAttempts') ?? 5;
    this.resendCooldownSeconds =
      this.configService.get<number>('otp.resendCooldown') || 30;
  }

  public get getTtlSeconds(): number {
    return this.ttlSeconds;
  }

  /**
   * Generates and stores a new OTP for the given purpose+identifier pair.
   * Enforces a resend cooldown so users can't spam-request OTPs.
   */
  async issueOtp(purpose: string, identifier: string): Promise<string> {
    const cooldownKey = `otp:cooldown:${purpose}:${identifier}`;
    const onCooldown = await this.redisService.exists(cooldownKey);

    if (onCooldown) {
      throw new HttpException(
        'Please wait before requesting another OTP',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const otp = generateNumericOtp(this.otpLength);

    await this.redisService.storeOtp(purpose, identifier, otp, this.ttlSeconds);
    await this.redisService.set(cooldownKey, '1', this.resendCooldownSeconds);

    return otp;
  }

  /**
   * Verifies an OTP against what's stored in Redis. Tracks failed attempts
   * and locks out further tries after maxAttempts is exceeded.
   */
  async verifyOtp(
    purpose: string,
    identifier: string,
    submittedOtp: string,
  ): Promise<void> {
    const attempts = await this.redisService.incrementOtpAttempts(
      purpose,
      identifier,
    );

    if (attempts > this.maxAttempts) {
      await this.redisService.clearOtp(purpose, identifier);
      throw new HttpException(
        'Too many failed attempts. Please request a new OTP.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const storedOtp = await this.redisService.getOtp(purpose, identifier);

    if (!storedOtp) {
      throw new HttpException(
        'OTP has expired or does not exist. Please request a new one.',
        HttpStatus.BAD_REQUEST,
      );
    }

    if (storedOtp !== submittedOtp) {
      throw new HttpException('Invalid OTP', HttpStatus.BAD_REQUEST);
    }

    await this.redisService.clearOtp(purpose, identifier);
  }
}
