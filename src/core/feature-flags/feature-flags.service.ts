import { Inject, Injectable } from '@nestjs/common';
import type Redis from 'ioredis';
import { REDIS_CLIENT } from '../redis/redis.provider';
import { PrismaService } from '../../database/prisma/prisma.service';

export type FeatureSurface = 'store' | 'insider' | 'admin';

const CACHE_TTL_SECONDS = 60;

/**
 * Lets a module be built + deployed dark (off) before switching it on per
 * app (architecture doc §8 rule 4). Short cache TTL so an admin flipping a
 * flag takes effect within a minute without hammering Postgres on every
 * request.
 */
@Injectable()
export class FeatureFlagsService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
  ) {}

  async isEnabled(key: string, surface: FeatureSurface): Promise<boolean> {
    const cacheKey = `feature-flag:${key}`;
    const cached = await this.redis.get(cacheKey);
    const flag = cached
      ? JSON.parse(cached)
      : await this.loadAndCache(key, cacheKey);

    if (!flag) return false;
    if (surface === 'store') return flag.isEnabledStore;
    if (surface === 'insider') return flag.isEnabledInsider;
    return flag.isEnabledAdmin;
  }

  private async loadAndCache(key: string, cacheKey: string) {
    const flag = await this.prisma.featureFlag.findUnique({ where: { key } });
    if (flag) {
      await this.redis.set(
        cacheKey,
        JSON.stringify(flag),
        'EX',
        CACHE_TTL_SECONDS,
      );
    }
    return flag;
  }

  async invalidate(key: string): Promise<void> {
    await this.redis.del(`feature-flag:${key}`);
  }
}
