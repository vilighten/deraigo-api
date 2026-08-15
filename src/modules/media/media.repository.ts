import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma/prisma.service';
import { Media } from '../../generated/prisma/client';

@Injectable()
export class MediaRepository {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * NOTE: normal upload flow no longer calls this — FilesService.uploadFile()
   * creates the Media row directly so it stays in sync with the FileUpload
   * audit trail. This stays here only for a future direct/bulk-import path
   * that intentionally skips FileUpload tracking (e.g. a seed script).
   */
  async create(data: {
    publicId: string;
    url: string;
    secureUrl: string;
    format?: string;
    resourceType?: string;
    width?: number;
    height?: number;
    bytes?: number;
    folder?: string;
  }): Promise<Media> {
    return this.prisma.media.create({ data });
  }

  async findById(id: string): Promise<Media | null> {
    return this.prisma.media.findUnique({ where: { id } });
  }

  async findByPublicId(publicId: string): Promise<Media | null> {
    return this.prisma.media.findUnique({ where: { publicId } });
  }

  /**
   * NOTE: normal delete flow no longer calls this — MediaService.remove()
   * delegates to FilesService.deleteMedia(), which deletes from Cloudinary
   * AND the DB together. Calling this directly would delete the DB row
   * without deleting the Cloudinary asset, leaving an orphaned file.
   */
  async delete(id: string): Promise<void> {
    await this.prisma.media.delete({ where: { id } });
  }

  async findAll(folder?: string) {
    return this.prisma.media.findMany({
      where: folder ? { folder } : {},
      orderBy: { createdAt: 'desc' },
    });
  }
}
