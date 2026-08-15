import { Global, Module } from '@nestjs/common';
import { RateLimitService } from './rate-limit.service';

/**
 * RedisModule is @Global(), so REDIS_CLIENT is already available here
 * without importing RedisModule explicitly — but RedisModule must still
 * be imported once in AppModule so it actually gets instantiated.
 */
@Global()
@Module({
  providers: [RateLimitService],
  exports: [RateLimitService],
})
export class RateLimitModule {}
