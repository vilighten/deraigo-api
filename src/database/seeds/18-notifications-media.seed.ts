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

  // ── Notification + NotificationDelivery ──
  for (const user of customers) {
    const existing = await prisma.notification.findFirst({
      where: { receiverId: user.id },
    });
    if (existing) continue;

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

  // ── PushToken ──
  for (const user of customers) {
    const existing = await prisma.pushToken.findFirst({
      where: { userId: user.id },
    });
    if (!existing) {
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
  }

  // ── Media (processed assets) + FileUpload ──
  const mediaDefs = [
    { publicId: 'deraigo/hero-banner-1', id: IMG.groupActivewear },
    { publicId: 'deraigo/product-sports-bra-1', id: IMG.womensBlackSportsBra },
  ];
  for (const m of mediaDefs) {
    const existing = await prisma.media.findUnique({
      where: { publicId: m.publicId },
    });
    const media =
      existing ??
      (await prisma.media.create({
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
      }));

    const uploader = await prisma.user.findFirst({
      where: { isSuperAdmin: true },
    });
    if (uploader) {
      const existingUpload = await prisma.fileUpload.findFirst({
        where: { mediaId: media.id },
      });
      if (!existingUpload) {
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
  }

  logger.log(
    'Seeded notifications + delivery logs, push tokens, media assets, and file uploads.',
  );
}
