import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma/prisma.service';
import { CloudinaryStorageProvider } from './cloudinary-storage.provider';
import { FileUploadStatus } from '../../generated/prisma/client';

@Injectable()
export class FilesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: CloudinaryStorageProvider,
  ) {}

  /**
   * Direct upload path (small files, admin panel forms). Large/user-facing
   * uploads should use getSignedUploadParams() instead so the file never
   * transits the API server.
   */
  async uploadFile(
    userId: string,
    buffer: Buffer,
    fileName: string,
    mimeType: string,
    folder = 'general',
  ) {
    const fileUpload = await this.prisma.fileUpload.create({
      data: {
        userId,
        fileName,
        mimeType,
        size: buffer.length,
        status: FileUploadStatus.UPLOADING,
      },
    });

    try {
      const result = await this.storage.upload(buffer, folder, fileName);

      const media = await this.prisma.media.create({
        data: {
          publicId: result.publicId,
          url: result.url,
          secureUrl: result.secureUrl,
          format: result.format,
          resourceType: result.resourceType,
          width: result.width,
          height: result.height,
          bytes: result.bytes,
          folder,
        },
      });

      await this.prisma.fileUpload.update({
        where: { id: fileUpload.id },
        data: { status: FileUploadStatus.COMPLETED, mediaId: media.id },
      });

      return media;
    } catch (err) {
      await this.prisma.fileUpload.update({
        where: { id: fileUpload.id },
        data: { status: FileUploadStatus.FAILED },
      });
      throw err;
    }
  }

  async getSignedUploadParams(folder: string) {
    return this.storage.getSignedUploadParams(folder);
  }

  async deleteMedia(mediaId: string): Promise<void> {
    const media = await this.prisma.media.findUnique({
      where: { id: mediaId },
    });
    if (!media) throw new NotFoundException('Media not found');

    await this.storage.delete(media.publicId, media.resourceType ?? 'image');
    await this.prisma.media.delete({ where: { id: mediaId } });
  }

  async ping(): Promise<void> {
    return this.storage.ping();
  }
}
