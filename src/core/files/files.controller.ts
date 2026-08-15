import { Controller, Get, Query } from '@nestjs/common';
import { FilesService } from './files.service';

/**
 * Only exposes the signed-upload-params endpoint here — actual multipart
 * upload handling (multer/interceptor wiring) is deliberately left to
 * whichever business module needs direct-upload-via-API (most uploads
 * should go client -> Cloudinary directly using these signed params).
 * Authentication is still enforced (JwtAuthGuard is global) even though
 * no @CurrentUser is needed here — every non-@Public() route requires a
 * valid session by default.
 */
@Controller({ path: 'files', version: '1' })
export class FilesController {
  constructor(private readonly filesService: FilesService) {}

  @Get('signed-upload')
  async getSignedUpload(@Query('folder') folder = 'general') {
    return this.filesService.getSignedUploadParams(folder);
  }
}
