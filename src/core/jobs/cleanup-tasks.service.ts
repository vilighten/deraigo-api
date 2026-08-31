import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../../database/prisma/prisma.service';
import { OtpStatus } from '../../generated/prisma/client';

/**
 * Housekeeping that has to run somewhere and doesn't belong to any single
 * business module. Kept in core/jobs since it's infrastructure, not
 * domain logic.
 */
@Injectable()
export class CleanupTasksService {
  private readonly logger = new Logger(CleanupTasksService.name);

  constructor(private readonly prisma: PrismaService) {}

  @Cron(CronExpression.EVERY_HOUR)
  async expireStaleOtps(): Promise<void> {
    const result = await this.prisma.otpLog.updateMany({
      where: { status: OtpStatus.PENDING, expiresAt: { lt: new Date() } },
      data: { status: OtpStatus.EXPIRED },
    });
    if (result.count > 0) {
      this.logger.log(`Expired ${result.count} stale OTP(s)`);
    }
  }

  @Cron(CronExpression.EVERY_HOUR)
  async revokeExpiredSessions(): Promise<void> {
    const result = await this.prisma.session.updateMany({
      where: { revoked: false, expiresAt: { lt: new Date() } },
      data: { revoked: true, revokedAt: new Date(), revokedReason: 'expired' },
    });
    if (result.count > 0) {
      this.logger.log(`Revoked ${result.count} expired session(s)`);
    }
  }

  /**
   * Checkout reserves WarehouseStock.reserved for a short window; if the
   * order was never confirmed (payment abandoned, tab closed), that stock
   * must be released back. The actual reserve/release calls live in the
   * future `orders`/`inventory` modules — this job is the safety net for
   * reservations that never got explicitly released.
   */
  @Cron(CronExpression.EVERY_5_MINUTES)
  async releaseStaleStockReservations(): Promise<void> {
    try {
      // TODO: once the orders module defines its reservation TTL and
      // reference (e.g. a `reservedUntil` column or a Redis key per
      // reservation), sweep and release anything past that TTL here.
      // Left as an explicit placeholder rather than guessing the mechanism
      // before the orders module design is finalized.
    } catch (err) {
      this.logger.warn(
        { err },
        'releaseStaleStockReservations skipped — database unreachable or query failed',
      );
    }
  }
}
