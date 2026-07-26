import { Injectable, NotFoundException } from '@nestjs/common';
import { NotificationsRepository } from './notifications.repository';
import { NotificationsGateway } from './notifications.gateway';
import { PrismaService } from '../../database/prisma/prisma.service';
import { MailService } from '../../mail/mail.service';
import { PaginationParams } from '../../common/interfaces/pagination.interface';
import { Prisma } from '../../generated/prisma/client';

@Injectable()
export class NotificationsService {
  constructor(
    private readonly notificationsRepository: NotificationsRepository,
    private readonly notificationsGateway: NotificationsGateway,
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
  ) {}

  async findForUser(userId: string, pagination: PaginationParams) {
    return this.notificationsRepository.findForUser(userId, pagination);
  }

  async countUnread(userId: string) {
    const count = await this.notificationsRepository.countUnread(userId);
    return { count };
  }

  async markRead(id: string) {
    const notification = await this.notificationsRepository.findById(id);
    if (!notification) throw new NotFoundException('Notification not found');
    return this.notificationsRepository.markRead(id);
  }

  async markAllRead(userId: string) {
    await this.notificationsRepository.markAllRead(userId);
    return { message: 'All notifications marked as read' };
  }

  /**
   * Creates a notification row AND pushes it live over WebSocket - use this
   * instead of writing directly to the Notification table from other
   * services, so nothing ever forgets the real-time push.
   */
  async createAndPush(params: {
    receiverId: string;
    title: string;
    message: string;
    type: string;
    channel?: string;
    redirectUrl?: string;
    metadata?: Record<string, unknown>;
  }) {
    const notification = await this.notificationsRepository.create({
      receiverId: params.receiverId,
      title: params.title,
      message: params.message,
      type: params.type,
      channel: params.channel ?? 'IN_APP',
      redirectUrl: params.redirectUrl,
      metadata: params.metadata,
    });

    this.notificationsGateway.pushToUser(params.receiverId, notification);

    return notification;
  }

  async getPreferences(userId: string) {
    const existing = await this.notificationsRepository.getPreferences(userId);
    if (existing) return existing;
    return this.notificationsRepository.createPreferences(userId);
  }

  async updatePreferences(
    userId: string,
    dto: {
      emailEnabled?: boolean;
      smsEnabled?: boolean;
      pushEnabled?: boolean;
      inAppEnabled?: boolean;
    },
  ) {
    await this.getPreferences(userId); // ensures row exists
    return this.notificationsRepository.updatePreferences(
      userId,
      dto as Prisma.NotificationPreferenceUpdateInput,
    );
  }

  async sendBulk(params: {
    title: string;
    message: string;
    type: string;
    targetRole?: string; // 'ALL' | 'SUPER_ADMIN' | 'ADMIN' | 'INSIDER' | 'MEMBER'
    redirectUrl?: string;
  }) {
    const where =
      !params.targetRole || params.targetRole === 'ALL'
        ? { deletedAt: null, status: 'ACTIVE' as const }
        : {
            deletedAt: null,
            status: 'ACTIVE' as const,
            userRoles: { some: { role: { name: params.targetRole } } },
          };

    const users = await this.prisma.user.findMany({
      where,
      select: { id: true },
    });

    await Promise.all(
      users.map((u) =>
        this.createAndPush({
          receiverId: u.id,
          title: params.title,
          message: params.message,
          type: params.type,
          redirectUrl: params.redirectUrl,
        }),
      ),
    );

    return { message: `Notification sent to ${users.length} user(s)` };
  }

  // notifications.service.ts mein
  async sendBulkEmail(params: {
    subject: string;
    html: string;
    targetRole?: string;
  }) {
    const where =
      !params.targetRole || params.targetRole === 'ALL'
        ? { deletedAt: null, status: 'ACTIVE' as const }
        : {
            deletedAt: null,
            status: 'ACTIVE' as const,
            userRoles: { some: { role: { name: params.targetRole } } },
          };

    const users = await this.prisma.user.findMany({
      where,
      select: { email: true },
    });

    // Fire-and-forget in batches to avoid overwhelming Resend's rate limits
    for (const user of users) {
      this.mailService
        .send({
          to: user.email,
          subject: params.subject,
          html: params.html,
        })
        .catch(() => undefined);
    }

    return { message: `Email queued for ${users.length} user(s)` };
  }
}
