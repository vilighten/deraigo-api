import { Injectable, NotFoundException } from '@nestjs/common';
import { StorageService } from '../../storage/storage.service';
import { MediaRepository } from './media.repository';

@Injectable()
export class MediaService {
  constructor(
    private readonly storageService: StorageService,
    private readonly mediaRepository: MediaRepository,
  ) {}

  async upload(buffer: Buffer, folder?: string) {
    const result = await this.storageService.uploadBuffer(buffer, { folder });

    return this.mediaRepository.create({
      publicId: result.publicId,
      url: result.url,
      secureUrl: result.secureUrl,
      format: result.format,
      resourceType: result.resourceType,
      width: result.width,
      height: result.height,
      bytes: result.bytes,
      folder,
    });
  }

  async findAll(folder?: string) {
    return this.mediaRepository.findAll(folder);
  }

  async remove(id: string) {
    const media = await this.mediaRepository.findById(id);
    if (!media) throw new NotFoundException('Media not found');

    await this.storageService.delete(media.publicId);
    await this.mediaRepository.delete(id);

    return { message: 'Media deleted successfully' };
  }
}
