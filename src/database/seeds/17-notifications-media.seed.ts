import { Logger } from '@nestjs/common';
import * as crypto from 'crypto';
import {
  PrismaClient,
  NotificationType,
  NotificationChannel,
  NotificationDeliveryStatus,
  PushPlatform,
  FileUploadStatus,
} from '../../generated/prisma/client';
import { unsplash, IMG } from './data/constants';

const logger = new Logger('seedNotificationsMedia');

export async function seedNotificationsAndMedia(
  prisma: PrismaClient,
): Promise<void> {
  const customers = await prisma.user.findMany({
    where: { type: 'CUSTOMER' },
    take: 4,
  });
  const order = await prisma.order.findFirst({
    where: { userId: customers[0]?.id },
  });

  for (const user of customers) {
    if (await prisma.notification.findFirst({ where: { receiverId: user.id } }))
      continue;
    const notification = await prisma.notification.create({
      data: {
        title: 'Order confirmed',
        message: order
          ? `Your order ${order.orderNumber} has been confirmed.`
          : 'Welcome to Deraigo!',
        type: order
          ? NotificationType.ORDER_UPDATE
          : NotificationType.SYSTEM_ALERT,
        channel: NotificationChannel.IN_APP,
        receiverId: user.id,
        isRead: false,
        redirectUrl: order ? `/orders/${order.id}` : '/home',
      },
    });
    await prisma.notificationDelivery.create({
      data: {
        notificationId: notification.id,
        channel: NotificationChannel.EMAIL,
        status: NotificationDeliveryStatus.SENT,
        provider: 'ses',
        sentAt: new Date(),
      },
    });
  }

  for (const user of customers) {
    if (await prisma.pushToken.findFirst({ where: { userId: user.id } }))
      continue;
    await prisma.pushToken.create({
      data: {
        userId: user.id,
        token: `fcm-dev-${crypto.randomUUID()}`,
        platform: PushPlatform.ANDROID,
        isActive: true,
        lastUsedAt: new Date(),
      },
    });
  }

  for (const m of [
    { publicId: 'deraigo/hero-banner-1', id: IMG.groupActivewear },
    { publicId: 'deraigo/product-sports-bra-1', id: IMG.womensBlackSportsBra },
  ]) {
    let media = await prisma.media.findUnique({
      where: { publicId: m.publicId },
    });
    if (!media) {
      media = await prisma.media.create({
        data: {
          publicId: m.publicId,
          url: unsplash(m.id, 1200, 800),
          secureUrl: unsplash(m.id, 1200, 800),
          format: 'jpg',
          resourceType: 'image',
          width: 1200,
          height: 800,
          bytes: 245_000,
          folder: 'deraigo',
        },
      });
    }
    const uploader = await prisma.user.findFirst({
      where: { isSuperAdmin: true },
    });
    if (
      uploader &&
      !(await prisma.fileUpload.findFirst({ where: { mediaId: media.id } }))
    ) {
      await prisma.fileUpload.create({
        data: {
          userId: uploader.id,
          mediaId: media.id,
          fileName: `${m.publicId.split('/').pop()}.jpg`,
          mimeType: 'image/jpeg',
          size: 245_000,
          status: FileUploadStatus.COMPLETED,
        },
      });
    }
  }

  logger.log('Seeded notifications, push tokens, media, file uploads.');
}
