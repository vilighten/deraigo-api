import { Injectable, NotFoundException } from '@nestjs/common';
import { FilesService } from '../../core/files/files.service';
import { MediaRepository } from './media.repository';

@Injectable()
export class MediaService {
  constructor(
    private readonly filesService: FilesService,
    private readonly mediaRepository: MediaRepository,
  ) {}

  /**
   * Delegates entirely to FilesService.uploadFile() — it already creates
   * the Media row and tracks FileUpload status (UPLOADING/COMPLETED/FAILED).
   * Do NOT create Media here directly; that would duplicate what
   * FilesService already does and lose the upload audit trail.
   */
  async upload(
    userId: string,
    buffer: Buffer,
    fileName: string,
    mimeType: string,
    folder = 'general',
  ) {
    const media = await this.filesService.uploadFile(
      userId,
      buffer,
      fileName,
      mimeType,
      folder,
    );
    return this.mediaRepository.findById(media.id);
  }

  async findAll(folder?: string) {
    return this.mediaRepository.findAll(folder);
  }

  async remove(id: string) {
    const media = await this.mediaRepository.findById(id);
    if (!media) throw new NotFoundException('Media not found');

    await this.filesService.deleteMedia(id);

    return { message: 'Media deleted successfully' };
  }
}
