import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { PrismaService } from './prisma/prisma.service';
import { seedRbac } from './seeds/rbac.seed';
import { seedSuperAdmin } from './seeds/super-admin.seed';
import { seedSystem } from './seeds/system.seed';

@Injectable()
export class SeederService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SeederService.name);

  constructor(private readonly prisma: PrismaService) {}

  async onApplicationBootstrap(): Promise<void> {
    try {
      this.logger.log('Running startup seeders...');
      await seedSystem(this.prisma);
      await seedRbac(this.prisma);
      await seedSuperAdmin(this.prisma);
      this.logger.log('Startup seeding complete.');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Startup seeding failed: ${message}`);
    }
  }
}
