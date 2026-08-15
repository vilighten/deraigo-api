import { Global, Module } from '@nestjs/common';
import { CacheService } from './cache.service';

/**
 * @Global() because most business modules will read/invalidate cache —
 * RedisModule (which this depends on) is already global too.
 */
@Global()
@Module({
  providers: [CacheService],
  exports: [CacheService],
})
export class CacheModule {}
