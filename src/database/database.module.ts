import { Module } from '@nestjs/common';
import { SeederService } from './seeder.service';

/**
 * PrismaModule is @Global(), so PrismaService is already injectable here
 * without a re-import. This module's only job is to register SeederService
 * so its OnApplicationBootstrap hook runs once the whole app is wired up.
 */
@Module({
  providers: [SeederService],
})
export class DatabaseModule {}
