import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma/prisma.service';
import { BaseRepository } from '../../../database/repository/base.repository';
import {
  Banner,
  BannerPosition,
  Prisma,
} from '../../../generated/prisma/client';

@Injectable()
export class BannerRepository extends BaseRepository<
  Banner,
  Prisma.BannerDelegate
> {
  constructor(prisma: PrismaService) {
    super(prisma, prisma.banner);
  }

  async findActiveForPosition(position: BannerPosition): Promise<Banner[]> {
    const now = new Date();
    return this.prisma.banner.findMany({
      where: {
        position,
        isActive: true,
        OR: [{ startDate: null }, { startDate: { lte: now } }],
        AND: [{ OR: [{ endDate: null }, { endDate: { gte: now } }] }],
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
