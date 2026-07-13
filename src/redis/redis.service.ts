import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private readonly client: Redis;

  constructor(private readonly configService: ConfigService) {
    const host = this.configService.get<string>('redis.host');
    const port = this.configService.get<number>('redis.port');
    const password = this.configService.get<string>('redis.password');
    const db = this.configService.get<number>('redis.db') ?? 0;
    const tls = this.configService.get<boolean>('redis.tls') ? {} : undefined;

    this.client = new Redis({
      host,
      port,
      password,
      db,
      tls,
      lazyConnect: true,
      maxRetriesPerRequest: null,
      retryStrategy: (times) => {
        const delay = Math.min(times * 1000, 15000);
        this.logger.warn(
          `Redis connection failed. Retrying in ${delay}ms... (Attempt ${times})`,
        );
        return delay;
      },
    });

    this.client.on('connect', () => this.logger.log('Connecting to Redis...'));
    this.client.on('ready', () =>
      this.logger.log('Redis connected successfully.'),
    );
    this.client.on('reconnecting', () =>
      this.logger.warn('Reconnecting to Redis...'),
    );
    this.client.on('close', () => this.logger.warn('Redis connection closed.'));
    this.client.on('error', (error) =>
      this.logger.error(`Redis Error: ${error.message}`),
    );
  }

  onModuleInit(): void {
    this.client.connect().catch((error: unknown) => {
      const message = error instanceof Error ? error.message : 'Unknown error';
      const stack = error instanceof Error ? error.stack : undefined;
      this.logger.error(
        `Initial Redis connection attempt failed. Continuing in background... ${message}`,
        stack,
      );
    });
  }

  getClient(): Redis {
    return this.client;
  }

  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    if (ttlSeconds) {
      await this.client.set(key, value, 'EX', ttlSeconds);
      return;
    }
    await this.client.set(key, value);
  }

  async get(key: string): Promise<string | null> {
    return this.client.get(key);
  }

  async del(key: string): Promise<void> {
    await this.client.del(key);
  }

  async exists(key: string): Promise<boolean> {
    return (await this.client.exists(key)) === 1;
  }

  async incr(key: string): Promise<number> {
    return this.client.incr(key);
  }

  async ttl(key: string): Promise<number> {
    return this.client.ttl(key);
  }

  async expire(key: string, ttlSeconds: number): Promise<void> {
    await this.client.expire(key, ttlSeconds);
  }

  async ping(): Promise<string> {
    return this.client.ping();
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

  async onModuleDestroy(): Promise<void> {
    this.logger.log('Closing Redis connection...');
    try {
      await this.client.quit();
      this.logger.log('Redis connection closed.');
    } catch (error) {
      this.logger.error('Failed to close Redis connection.', error);
    }
  }

  // ---------- OTP helpers ----------

  private otpKey(purpose: string, identifier: string): string {
    return `otp:${purpose}:${identifier}`;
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
    await this.del(this.otpKey(purpose, identifier));
    await this.del(this.otpAttemptsKey(purpose, identifier));
  }

  async incrementOtpAttempts(
    purpose: string,
    identifier: string,
  ): Promise<number> {
    const key = this.otpAttemptsKey(purpose, identifier);
    const attempts = await this.incr(key);
    if (attempts === 1) {
      await this.expire(key, 600);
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

  // ---------- Rate limiting (sliding window counter) ----------

  async incrementRateLimit(
    key: string,
    windowSeconds: number,
  ): Promise<number> {
    const rateLimitKey = `ratelimit:${key}`;
    const count = await this.incr(rateLimitKey);
    if (count === 1) {
      await this.expire(rateLimitKey, windowSeconds);
    }
    return count;
  }
}
