import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma/prisma.service';
import { Newsletter } from '../../../generated/prisma/client';
import { randomBytes } from 'crypto';

@Injectable()
export class NewsletterRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByEmail(email: string): Promise<Newsletter | null> {
    return this.prisma.newsletter.findUnique({ where: { email } });
  }

  async subscribe(email: string): Promise<Newsletter> {
    return this.prisma.newsletter.upsert({
      where: { email },
      update: { status: 'SUBSCRIBED' },
      create: {
        email,
        status: 'SUBSCRIBED',
        unsubscribeToken: randomBytes(24).toString('hex'),
      },
    });
  }

  async unsubscribe(token: string): Promise<Newsletter | null> {
    const record = await this.prisma.newsletter.findUnique({
      where: { unsubscribeToken: token },
    });
    if (!record) return null;

    return this.prisma.newsletter.update({
      where: { id: record.id },
      data: { status: 'UNSUBSCRIBED' },
    });
  }

  async findAllSubscribed(): Promise<Newsletter[]> {
    return this.prisma.newsletter.findMany({
      where: { status: 'SUBSCRIBED' },
      orderBy: { createdAt: 'desc' },
    });
  }
}
