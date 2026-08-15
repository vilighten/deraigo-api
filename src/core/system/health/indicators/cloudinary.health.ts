import { Injectable } from '@nestjs/common';
import { HealthIndicator, HealthIndicatorResult } from '@nestjs/terminus';
import { FilesService } from '../../../files/files.service';

@Injectable()
export class CloudinaryHealthIndicator extends HealthIndicator {
  constructor(private readonly filesService: FilesService) {
    super();
  }

  async isHealthy(key: string): Promise<HealthIndicatorResult> {
    try {
      await this.filesService.ping();
      return this.getStatus(key, true);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      // Cloudinary down hone se poori app "unhealthy" nahi honi chahiye —
      // isay non-fatal treat karte hain taake app crash na dikhaye.
      return this.getStatus(key, false, { message });
    }
  }
}
