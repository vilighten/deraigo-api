import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma/prisma.service';
import { BaseRepository } from '../../../database/repository/base.repository';
import { Notification, Prisma } from '../../../generated/prisma/client';
import { PaginationParams } from '../../../common/interfaces/pagination.interface';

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

  async getPreferences(userId: string) {
    return this.prisma.notificationPreference.findUnique({
      where: { userId },
    });
  }

  async createPreferences(userId: string) {
    return this.prisma.notificationPreference.create({
      data: { userId },
    });
  }

  async updatePreferences(
    userId: string,
    data: Prisma.NotificationPreferenceUpdateInput,
  ) {
    return this.prisma.notificationPreference.update({
      where: { userId },
      data,
    });
  }
  /** Every notification, across every user — for the admin "All Notifications" page. */
  async findAllAdmin(search: string | undefined, pagination: PaginationParams) {
    const page = pagination?.page ?? 1;
    const limit = pagination?.limit ?? 20;
    const where: Prisma.NotificationWhereInput = search
      ? {
          OR: [
            { title: { contains: search, mode: 'insensitive' } },
            { message: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {};

    const [data, total] = await Promise.all([
      this.prisma.notification.findMany({
        where,
        include: {
          receiver: { select: { id: true, email: true, username: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.notification.count({ where }),
    ]);

    return {
      data,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  /** Delivery attempt log — email/SMS/push retries and open/click analytics. */
  async findDeliveryLogs(
    filters: { status?: string; channel?: string },
    pagination: PaginationParams,
  ) {
    const page = pagination?.page ?? 1;
    const limit = pagination?.limit ?? 20;
    const where: Prisma.NotificationDeliveryWhereInput = {
      ...(filters.status ? { status: filters.status as never } : {}),
      ...(filters.channel ? { channel: filters.channel as never } : {}),
    };

    const [data, total] = await Promise.all([
      this.prisma.notificationDelivery.findMany({
        where,
        include: {
          notification: {
            select: { title: true, message: true, receiverId: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.notificationDelivery.count({ where }),
    ]);

    return {
      data,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }
}
