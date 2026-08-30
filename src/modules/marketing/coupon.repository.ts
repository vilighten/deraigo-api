import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma/prisma.service';
import { BaseRepository } from '../../database/repository/base.repository';
import { Coupon, Prisma } from '../../generated/prisma/client';
import { PaginationParams } from '../../common/interfaces/pagination.interface';

@Injectable()
export class CouponRepository extends BaseRepository<
  Coupon,
  Prisma.CouponDelegate
> {
  constructor(prisma: PrismaService) {
    super(prisma, prisma.coupon);
  }

  async findAllPaginated(
    filters: { search?: string; isActive?: boolean },
    pagination: PaginationParams,
  ) {
    const where: Prisma.CouponWhereInput = {
      ...(filters.isActive !== undefined ? { isActive: filters.isActive } : {}),
      ...(filters.search
        ? { code: { contains: filters.search, mode: 'insensitive' } }
        : {}),
    };

    return this.paginate(pagination, where);
  }

  async findByCode(code: string): Promise<Coupon | null> {
    return this.prisma.coupon.findUnique({
      where: { code: code.toUpperCase() },
    });
  }
}
