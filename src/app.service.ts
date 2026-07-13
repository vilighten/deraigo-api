import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AppService {
  constructor(private readonly configService: ConfigService) {}

  getInfo() {
    return {
      success: true,
      name: this.configService.get<string>('app.name'),
      version: this.configService.get<string>('app.version'),
      environment: this.configService.get<string>('app.env'),
      message: 'Deraigo API is running.',
      timestamp: new Date().toISOString(),
      uptime: `${process.uptime().toFixed(0)}s`,
    };
  }
}
