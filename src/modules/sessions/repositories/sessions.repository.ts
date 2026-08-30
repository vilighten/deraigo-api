import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma/prisma.service';
import { BaseRepository } from '../../../database/repository/base.repository';
import { Prisma, Session } from '../../../generated/prisma/client';
import { PaginationParams } from '../../../common/interfaces/pagination.interface';

@Injectable()
export class SessionsRepository extends BaseRepository<
  Session,
  Prisma.SessionDelegate
> {
  constructor(prisma: PrismaService) {
    super(prisma, prisma.session);
  }

  async findAllPaginated(
    filters: { userId?: string; revoked?: boolean },
    pagination: PaginationParams,
  ) {
    const where: Prisma.SessionWhereInput = {
      ...(filters.userId ? { userId: filters.userId } : {}),
      ...(filters.revoked !== undefined ? { revoked: filters.revoked } : {}),
    };

    return this.paginate(pagination, where, {
      include: {
        user: {
          select: {
            id: true,
            email: true,
            username: true,
            profile: {
              select: { firstName: true, lastName: true },
            },
          },
        },
      },
    });
  }

  async findActiveForUser(userId: string): Promise<Session[]> {
    return this.prisma.session.findMany({
      where: { userId, revoked: false },
      orderBy: { lastActivityAt: 'desc' },
    });
  }

  async revokeById(id: string, reason?: string): Promise<Session> {
    return this.update(id, {
      revoked: true,
      revokedAt: new Date(),
      revokedReason: reason,
    });
  }

  async revokeAllForUser(
    userId: string,
    reason?: string,
  ): Promise<Prisma.BatchPayload> {
    return this.prisma.session.updateMany({
      where: { userId, revoked: false },
      data: { revoked: true, revokedAt: new Date(), revokedReason: reason },
    });
  }
}
