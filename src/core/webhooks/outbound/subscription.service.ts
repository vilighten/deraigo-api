import { Injectable } from '@nestjs/common';
import { randomBytes } from 'crypto';
import { PrismaService } from '../../../database/prisma/prisma.service';
import { CreateWebhookSubscriptionDto } from './dto/create-subscription.dto';

/** Admin-only CRUD for WebhookSubscription — see admin settings/webhooks. */
@Injectable()
export class WebhookSubscriptionService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateWebhookSubscriptionDto) {
    const secret = randomBytes(32).toString('hex');
    return this.prisma.webhookSubscription.create({
      data: { name: dto.name, targetUrl: dto.targetUrl, events: dto.events, secret },
    });
  }

  async list() {
    return this.prisma.webhookSubscription.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async setActive(id: string, isActive: boolean) {
    return this.prisma.webhookSubscription.update({ where: { id }, data: { isActive } });
  }

  async listLogs(subscriptionId: string, take = 50) {
    return this.prisma.webhookLog.findMany({
      where: { subscriptionId },
      orderBy: { createdAt: 'desc' },
      take,
    });
  }
}
