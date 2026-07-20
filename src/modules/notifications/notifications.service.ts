import { Injectable, NotFoundException } from '@nestjs/common';
import { NotificationsRepository } from './notifications.repository';
import { NotificationsGateway } from './notifications.gateway';
import { PaginationParams } from '../../common/interfaces/pagination.interface';

@Injectable()
export class NotificationsService {
  constructor(
    private readonly notificationsRepository: NotificationsRepository,
    private readonly notificationsGateway: NotificationsGateway,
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
}
