import { Inject, Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import type Redis from 'ioredis';
import { REDIS_CLIENT } from './redis.provider';

const OTP_ATTEMPTS_TTL_SECONDS = 600;

/**
 * Thin wrapper over the shared REDIS_CLIENT for generic cache/OTP needs.
 * Rate limiting/cooldown logic lives in RateLimitService, not here —
 * don't re-add incrementRateLimit-style methods to this class.
 */
@Injectable()
export class RedisService implements OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);

  constructor(@Inject(REDIS_CLIENT) private readonly redis: Redis) {}

  getClient(): Redis {
    return this.redis;
  }

  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    if (ttlSeconds) {
      await this.redis.set(key, value, 'EX', ttlSeconds);
      return;
    }
    await this.redis.set(key, value);
  }

  async get(key: string): Promise<string | null> {
    return this.redis.get(key);
  }

  async del(key: string): Promise<void> {
    await this.redis.del(key);
  }

  async exists(key: string): Promise<boolean> {
    return (await this.redis.exists(key)) === 1;
  }

  async ttl(key: string): Promise<number> {
    return this.redis.ttl(key);
  }

  async expire(key: string, ttlSeconds: number): Promise<void> {
    await this.redis.expire(key, ttlSeconds);
  }

  async ping(): Promise<string> {
    return this.redis.ping();
  }

  async setJSON<T>(key: string, value: T, ttlSeconds?: number): Promise<void> {
    await this.set(key, JSON.stringify(value), ttlSeconds);
  }

  async getJSON<T>(key: string): Promise<T | null> {
    const raw = await this.get(key);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      this.logger.warn(`Failed to parse JSON for key "${key}"`);
      return null;
    }
  }

  // ---------- OTP helpers ----------

  private otpKey(purpose: string, identifier: string): string {
    return `otp:value:${purpose}:${identifier}`;
  }

  private otpAttemptsKey(purpose: string, identifier: string): string {
    return `otp:attempts:${purpose}:${identifier}`;
  }

  async storeOtp(
    purpose: string,
    identifier: string,
    otp: string,
    ttlSeconds: number,
  ): Promise<void> {
    await this.set(this.otpKey(purpose, identifier), otp, ttlSeconds);
    await this.del(this.otpAttemptsKey(purpose, identifier));
  }

  async getOtp(purpose: string, identifier: string): Promise<string | null> {
    return this.get(this.otpKey(purpose, identifier));
  }

  async clearOtp(purpose: string, identifier: string): Promise<void> {
    await Promise.all([
      this.del(this.otpKey(purpose, identifier)),
      this.del(this.otpAttemptsKey(purpose, identifier)),
    ]);
  }

  async incrementOtpAttempts(
    purpose: string,
    identifier: string,
  ): Promise<number> {
    const key = this.otpAttemptsKey(purpose, identifier);
    const attempts = await this.redis.incr(key);
    if (attempts === 1) {
      await this.expire(key, OTP_ATTEMPTS_TTL_SECONDS);
    }
    return attempts;
  }

  // ---------- Registration / short-lived token helpers ----------

  async storeTemporaryToken(
    key: string,
    payload: Record<string, unknown>,
    ttlSeconds: number,
  ): Promise<void> {
    await this.setJSON(`temp-token:${key}`, payload, ttlSeconds);
  }

  async getTemporaryToken<T>(key: string): Promise<T | null> {
    return this.getJSON<T>(`temp-token:${key}`);
  }

  async deleteTemporaryToken(key: string): Promise<void> {
    await this.del(`temp-token:${key}`);
  }

  async onModuleDestroy(): Promise<void> {
    this.logger.log('Closing Redis connection...');
    try {
      await this.redis.quit();
      this.logger.log('Redis connection closed.');
    } catch (error) {
      this.logger.error('Failed to close Redis connection.', error);
    }
  }
}
