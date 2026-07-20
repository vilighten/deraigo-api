import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma/prisma.service';
import { BaseRepository } from '../../database/base.repository';
import { Notification, Prisma } from '../../generated/prisma/client';
import { PaginationParams } from '../../common/interfaces/pagination.interface';

@Injectable()
export class NotificationsRepository extends BaseRepository<
  Notification,
  Prisma.NotificationDelegate
> {
  constructor(prisma: PrismaService) {
    super(prisma, prisma.notification);
  }

  async findForUser(userId: string, pagination: PaginationParams) {
    return this.paginate(pagination, { receiverId: userId });
  }

  async countUnread(userId: string): Promise<number> {
    return this.prisma.notification.count({
      where: { receiverId: userId, isRead: false },
    });
  }

  async markRead(id: string): Promise<Notification> {
    return this.update(id, { isRead: true, readAt: new Date() });
  }

  async markAllRead(userId: string): Promise<Prisma.BatchPayload> {
    return this.prisma.notification.updateMany({
      where: { receiverId: userId, isRead: false },
      data: { isRead: true, readAt: new Date() },
    });
  }
}
