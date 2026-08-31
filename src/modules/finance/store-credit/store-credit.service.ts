import { Injectable, NotFoundException } from '@nestjs/common';
import { StoreCreditRepository } from './repository/store-credit.repository';
import { AuditLogService } from '../../../core/audit-logs/audit-log.service';
import { NotificationsService } from '../../../core/notifications/notifications.service';
import { AdjustStoreCreditDto } from './dto/adjust-store-credit.dto';

@Injectable()
export class StoreCreditService {
  constructor(
    private readonly repo: StoreCreditRepository,
    private readonly auditLogService: AuditLogService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async getMyStoreCredit(userId: string) {
    return this.repo.findOrCreateForUser(userId);
  }

  async getMyTransactions(userId: string, page?: number, limit?: number) {
    const storeCredit = await this.repo.findOrCreateForUser(userId);
    return this.repo.findTransactions(storeCredit.id, page, limit);
  }

  /**
   * Called internally by other modules (Refunds is the current caller) to
   * issue store credit as part of a workflow — not a public admin action.
   */
  async issue(
    userId: string,
    amount: number,
    source: AdjustStoreCreditDto['source'],
    note?: string,
    orderId?: string,
  ) {
    return this.repo.applyTransaction({
      userId,
      type: 'ISSUED',
      source,
      amount,
      note,
      orderId,
    });
  }

  async adminAdjust(dto: AdjustStoreCreditDto, actorId?: string) {
    const result = await this.repo.applyTransaction({
      userId: dto.userId,
      type: dto.type,
      source: dto.source,
      amount: dto.amount,
      note: dto.note,
      expiresAt: dto.expiresAt,
    });

    await this.auditLogService.log({
      actorId,
      action: 'UPDATE',
      entity: 'StoreCredit',
      entityId: result.storeCredit.id,
      after: { type: dto.type, amount: dto.amount, note: dto.note },
    });

    this.notificationsService
      .createAndPush({
        receiverId: dto.userId,
        title:
          dto.type === 'ISSUED' || dto.type === 'ADJUSTED'
            ? 'Store credit added'
            : 'Store credit deducted',
        message: `Rs. ${dto.amount.toFixed(2)} — ${dto.note ?? 'Manual adjustment'}`,
        type: 'WALLET_CREDIT',
        redirectUrl: `/store-credit`,
        metadata: { amount: dto.amount, type: dto.type },
      })
      .catch(() => undefined);

    return result;
  }

  async getForAdmin(userId: string) {
    const storeCredit = await this.repo.findOrCreateForUser(userId);
    const transactions = await this.repo.findTransactions(storeCredit.id, 1, 20);
    return { ...storeCredit, transactions: transactions.data };
  }

  async listActive(page?: number, limit?: number) {
    const [data, total] = await this.repo.findAllWithBalance(page, limit);
    return { data, total };
  }
}
