import { Controller, Get } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import type { SystemInfo } from './system.service';
import { SystemService } from './system.service';
import { Roles } from '../rbac/decorators/roles.decorator';

@Controller('system')
@Roles('SUPER_ADMIN', 'ADMIN')
export class SystemController {
  constructor(
    private readonly systemService: SystemService,
    private readonly configService: ConfigService,
  ) {}

  @Get()
  getInfo(): SystemInfo {
    return this.systemService.getInfo();
  }

  @Get('config')
  getPublicConfig() {
    // Non-sensitive runtime config an admin dashboard needs — never leak
    // secrets/keys here, only feature-toggle-style values.
    return {
      swaggerEnabled:
        this.configService.get<boolean>('swagger.enabled') ?? false,
      environment: this.configService.get<string>('app.env') ?? 'development',
    };
  }
}
