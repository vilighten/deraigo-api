import { Logger, Provider } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

export const REDIS_CLIENT = 'REDIS_CLIENT';

/**
 * Single shared Redis connection for the whole app — rate-limit,
 * OTP storage, feature-flags, rbac permission cache, etc. all go through
 * this one client. Do NOT instantiate `new Redis(...)` anywhere else.
 */
export const RedisProvider: Provider = {
  provide: REDIS_CLIENT,
  useFactory: (configService: ConfigService) => {
    const logger = new Logger('Redis');
    const host = configService.get<string>('redis.host');
    const port = configService.get<number>('redis.port');
    const password = configService.get<string>('redis.password');
    const db = configService.get<number>('redis.db') ?? 0;
    const tls = configService.get<boolean>('redis.tls') ? {} : undefined;

    const client = new Redis({
      host,
      port,
      password,
      db,
      tls,
      lazyConnect: true,
      maxRetriesPerRequest: 3,
      retryStrategy: (times) => {
        const delay = Math.min(times * 1000, 15000);
        logger.warn(
          `Redis connection failed. Retrying in ${delay}ms... (Attempt ${times})`,
        );
        return delay;
      },
    });

    client.on('connect', () => logger.log('Connecting to Redis...'));
    client.on('ready', () => logger.log('Redis connected successfully.'));
    client.on('reconnecting', () => logger.warn('Reconnecting to Redis...'));
    client.on('close', () => logger.warn('Redis connection closed.'));
    client.on('error', (err) => logger.error(`Redis Error: ${err.message}`));

    client.connect().catch((err: unknown) => {
      const message = err instanceof Error ? err.message : 'Unknown error';
      logger.error(
        `Initial Redis connection attempt failed. Continuing in background... ${message}`,
      );
    });

    return client;
  },
  inject: [ConfigService],
};
