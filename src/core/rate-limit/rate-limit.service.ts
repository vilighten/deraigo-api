import { HttpException, HttpStatus, Inject, Injectable } from '@nestjs/common';
import type Redis from 'ioredis';
import { REDIS_CLIENT } from '../redis/redis.provider';

/** Nest has no built-in 429 exception class — this is the standard shape. */
class TooManyRequestsException extends HttpException {
  constructor(message: string) {
    super(message, HttpStatus.TOO_MANY_REQUESTS);
  }
}

export interface RateLimitCheckResult {
  allowed: boolean;
  remaining: number;
  resetInSeconds: number;
}

/**
 * Generic fixed-window limiter. Two concrete uses this backend needs on
 * day one:
 *   - login attempts, keyed by IP (and optionally by identifier)
 *   - OTP requests, keyed by identifier+purpose, plus a short resend cooldown
 *
 * OtpLog / User.failedLoginAttempts in the schema are the audit trail —
 * they do NOT enforce cooldowns by themselves. This service is what
 * actually blocks the next attempt.
 */
@Injectable()
export class RateLimitService {
  constructor(@Inject(REDIS_CLIENT) private readonly redis: Redis) {}

  /**
   * Increments a counter for `key` and reports whether `max` was exceeded
   * within `windowSeconds`. INCR + TTL are pipelined so they run as one
   * round-trip; if TTL comes back with no expiry set (crash between a
   * previous INCR and its EXPIRE), we close that gap here instead of
   * leaving the key permanently un-expiring.
   */
  async hit(
    key: string,
    max: number,
    windowSeconds: number,
  ): Promise<RateLimitCheckResult> {
    const redisKey = `ratelimit:${key}`;

    const pipeline = this.redis.pipeline();
    pipeline.incr(redisKey);
    pipeline.ttl(redisKey);
    const results = await pipeline.exec();

    if (!results) {
      throw new Error('Redis pipeline returned no results');
    }

    const [[incrErr, count], [ttlErr, ttl]] = results as [
      [Error | null, number],
      [Error | null, number],
    ];
    if (incrErr) throw incrErr;
    if (ttlErr) throw ttlErr;

    let resetInSeconds = ttl;
    if (ttl < 0) {
      await this.redis.expire(redisKey, windowSeconds);
      resetInSeconds = windowSeconds;
    }

    return {
      allowed: count <= max,
      remaining: Math.max(0, max - count),
      resetInSeconds,
    };
  }

  async enforce(
    key: string,
    max: number,
    windowSeconds: number,
  ): Promise<void> {
    const result = await this.hit(key, max, windowSeconds);
    if (!result.allowed) {
      throw new TooManyRequestsException(
        `Too many attempts. Try again in ${result.resetInSeconds} seconds.`,
      );
    }
  }

  /** Simple cooldown (e.g. "resend OTP") distinct from the counting window above. */
  async enforceCooldown(key: string, cooldownSeconds: number): Promise<void> {
    const redisKey = `cooldown:${key}`;
    const wasSet = await this.redis.set(
      redisKey,
      '1',
      'EX',
      cooldownSeconds,
      'NX',
    );
    if (wasSet === null) {
      const ttl = await this.redis.ttl(redisKey);
      throw new TooManyRequestsException(
        `Please wait ${ttl} seconds before trying again.`,
      );
    }
  }

  async reset(key: string): Promise<void> {
    await this.redis.del(`ratelimit:${key}`);
  }

  /**
   * Generic short-lived key/value storage, separate from the counter/
   * cooldown namespaces above so it never collides with them. Used e.g.
   * to carry LoginSurface across the two-step 2FA login flow without
   * changing the login-challenge JWT's payload shape.
   */
  async set(key: string, value: string, ttlSeconds: number): Promise<void> {
    await this.redis.set(`kv:${key}`, value, 'EX', ttlSeconds);
  }

  async get(key: string): Promise<string | null> {
    return this.redis.get(`kv:${key}`);
  }
}
