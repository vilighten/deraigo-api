import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as os from 'os';

export interface SystemInfo {
  name: string;
  version: string;
  environment: string;
  nodeVersion: string;
  platform: string;
  uptimeSeconds: number;
  memory: {
    rss: string;
    heapUsed: string;
    heapTotal: string;
  };
  timestamp: string;
}

@Injectable()
export class SystemService {
  constructor(private readonly configService: ConfigService) {}

  getInfo(): SystemInfo {
    const memoryUsage = process.memoryUsage();
    const toMB = (bytes: number): string =>
      `${(bytes / 1024 / 1024).toFixed(2)} MB`;

    return {
      name: this.configService.get<string>('app.name') ?? 'deraigo-api',
      version: process.env.npm_package_version ?? '0.0.0',
      environment: this.configService.get<string>('app.env') ?? 'development',
      nodeVersion: process.version,
      platform: os.platform(),
      uptimeSeconds: Math.floor(process.uptime()),
      memory: {
        rss: toMB(memoryUsage.rss),
        heapUsed: toMB(memoryUsage.heapUsed),
        heapTotal: toMB(memoryUsage.heapTotal),
      },
      timestamp: new Date().toISOString(),
    };
  }
}
