import { Controller, Get } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  HealthCheck,
  HealthCheckService,
  MemoryHealthIndicator,
} from '@nestjs/terminus';

import { Public } from '../../../common/decorators/public.decorator';
import { PrismaHealthIndicator } from './indicators/prisma.health';
import { RedisHealthIndicator } from './indicators/redis.health';
import { MailHealthIndicator } from './indicators/mail.health';
import { CloudinaryHealthIndicator } from './indicators/cloudinary.health';

@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly prismaHealth: PrismaHealthIndicator,
    private readonly redisHealth: RedisHealthIndicator,
    private readonly mailHealth: MailHealthIndicator,
    private readonly cloudinaryHealth: CloudinaryHealthIndicator,
    private readonly memoryHealth: MemoryHealthIndicator,
    private readonly configService: ConfigService,
  ) {}

  @Public()
  @Get()
  @HealthCheck()
  check() {
    return this.health.check([
      () => this.prismaHealth.isHealthy('database'),
      () => this.redisHealth.isHealthy('redis'),
      () => this.mailHealth.isHealthy('mail'),
      () => this.cloudinaryHealth.isHealthy('cloudinary'),
      () => this.memoryHealth.checkHeap('memory_heap', 300 * 1024 * 1024),
    ]);
  }

  @Get('swagger')
  swaggerStatus() {
    const enabled = this.configService.get<boolean>('swagger.enabled');
    const path = this.configService.get<string>('swagger.path') ?? 'docs';

    return {
      enabled,
      url: enabled ? `/${path}` : null,
    };
  }
}
