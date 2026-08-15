import { Injectable, Logger } from '@nestjs/common';
import { RedisService } from '../redis/redis.service';
import { CacheSetOptions } from './interfaces/cache-options.interface';

const DEFAULT_TTL_SECONDS = 300;

@Injectable()
export class CacheService {
  private readonly logger = new Logger(CacheService.name);

  constructor(private readonly redisService: RedisService) {}

  async get<T>(key: string): Promise<T | null> {
    return this.redisService.getJSON<T>(key);
  }

  async set<T>(
    key: string,
    value: T,
    options?: CacheSetOptions,
  ): Promise<void> {
    await this.redisService.setJSON(
      key,
      value,
      options?.ttlSeconds ?? DEFAULT_TTL_SECONDS,
    );
  }

  async del(key: string): Promise<void> {
    await this.redisService.del(key);
  }

  /**
   * Cache-aside pattern: return cached value if present, otherwise run
   * `fn`, cache its result, and return it. This is the primary way
   * business services should use caching — most call sites should use
   * this instead of manual get/set pairs.
   */
  async wrap<T>(
    key: string,
    fn: () => Promise<T>,
    options?: CacheSetOptions,
  ): Promise<T> {
    const cached = await this.get<T>(key);
    if (cached !== null) return cached;

    const fresh = await fn();
    await this.set(key, fresh, options);
    return fresh;
  }

  /**
   * Invalidate all keys matching a prefix — e.g. after a product update,
   * call invalidatePrefix('cache:product-list:') to drop every cached
   * listing page rather than tracking each one individually.
   */
  async invalidatePrefix(prefix: string): Promise<void> {
    const client = this.redisService.getClient();
    const stream = client.scanStream({ match: `${prefix}*`, count: 100 });

    for await (const keys of stream) {
      if (keys.length) {
        await client.del(...keys);
      }
    }

    this.logger.debug(`Invalidated cache prefix: ${prefix}`);
  }
}
