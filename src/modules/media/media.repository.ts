import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma/prisma.service';
import { Media } from '../../generated/prisma/client';

@Injectable()
export class MediaRepository {
  constructor(private readonly prisma: PrismaService) {}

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
