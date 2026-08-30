import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma/prisma.service';
import { BaseRepository } from '../../../database/repository/base.repository';
import { LoginHistory, Prisma } from '../../../generated/prisma/client';
import { PaginationParams } from '../../../common/interfaces/pagination.interface';

@Injectable()
export class LoginHistoryRepository extends BaseRepository<
  LoginHistory,
  Prisma.LoginHistoryDelegate
> {
  constructor(prisma: PrismaService) {
    super(prisma, prisma.loginHistory);
  }

  async findAllPaginated(
    filters: { userId?: string; success?: boolean; identifier?: string },
    pagination: PaginationParams,
  ) {
    const where: Prisma.LoginHistoryWhereInput = {
      ...(filters.userId ? { userId: filters.userId } : {}),
      ...(filters.success !== undefined ? { success: filters.success } : {}),
      ...(filters.identifier
        ? { identifier: { contains: filters.identifier, mode: 'insensitive' } }
        : {}),
    };

    return this.paginate(
      { ...pagination, sortBy: pagination.sortBy ?? 'loginAt' },
      where,
      {
        include: {
          user: { select: { id: true, email: true, username: true } },
        },
      },
    );
  }

  async findForUser(userId: string, take = 20): Promise<LoginHistory[]> {
    return this.prisma.loginHistory.findMany({
      where: { userId },
      orderBy: { loginAt: 'desc' },
      take,
    });
  }
}
