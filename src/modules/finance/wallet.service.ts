import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { WalletRepository } from './repository/wallet.repository';
import { PrismaService } from '../../database/prisma/prisma.service';
import { SettingsService } from '../settings/settings.service';
import { EncryptionService } from '../../core/security/encryption.service';
import { AuditLogService } from '../../core/audit-logs/audit-log.service';
import { NotificationsService } from '../../core/notifications/notifications.service';
import { CreateWithdrawalDto } from './dto/create-withdrawal.dto';
import { ProcessWithdrawalDto } from './dto/process-withdrawal.dto';
import { WalletTransactionSource } from '../../generated/prisma/client';

@Injectable()
export class WalletService {
  constructor(
    private readonly walletRepository: WalletRepository,
    private readonly prisma: PrismaService,
    private readonly settingsService: SettingsService,
    private readonly encryptionService: EncryptionService,
    private readonly auditLogService: AuditLogService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async getMyWallet(userId: string) {
    return this.walletRepository.findOrCreateForUser(userId);
  }

  async getMyTransactions(userId: string, page?: number, limit?: number) {
    const wallet = await this.walletRepository.findOrCreateForUser(userId);
    return this.walletRepository.findTransactions(wallet.id, page, limit);
  }

  async credit(
    userId: string,
    amount: number,
    source: WalletTransactionSource,
    note?: string,
  ) {
    return this.walletRepository.applyTransaction({
      userId,
      type: 'CREDIT',
      source,
      amount,
      note,
    });
  }

  async requestWithdrawal(userId: string, dto: CreateWithdrawalDto) {
    const wallet = await this.walletRepository.findOrCreateForUser(userId);

    const settings = await this.settingsService.get();
    const minAmount = Number(settings?.minimumWithdrawalAmount ?? 1000);
    const feePercentage = settings?.withdrawalFeePercentage ?? 0;

    if (!settings?.withdrawalsEnabled) {
      throw new BadRequestException('Withdrawals are currently disabled');
    }
    if (dto.amount < minAmount) {
      throw new BadRequestException(
        `Minimum withdrawal amount is Rs. ${minAmount}`,
      );
    }
    if (Number(wallet.balance) < dto.amount) {
      throw new BadRequestException('Insufficient wallet balance');
    }

    const fee = (dto.amount * feePercentage) / 100;

    // Encrypt PII before it ever reaches the DB (architecture rule #6).
    const accountTitleEncrypted = dto.accountTitle
      ? this.encryptionService.encrypt(dto.accountTitle)
      : undefined;
    const accountNumberEncrypted = dto.accountNumber
      ? this.encryptionService.encrypt(dto.accountNumber)
      : undefined;

    const withdrawal = await this.walletRepository.debitForWithdrawal({
      userId,
      amount: dto.amount,
      fee,
      accountTitleEncrypted,
      accountNumberEncrypted,
      bankName: dto.bankName,
    });

    await this.auditLogService.log({
      actorId: userId,
      action: 'CREATE',
      entity: 'WithdrawalRequest',
      entityId: withdrawal.id,
      after: { amount: dto.amount, fee, bankName: dto.bankName },
    });

    return withdrawal;
  }

  /**
   * List view — bank details stay masked here. Full decryption only
   * happens in `getWithdrawalDetail`, the single admin approval screen
   * (architecture rule #6).
   */
  async listWithdrawals(filters: { status?: string; userId?: string }) {
    const withdrawals = await this.prisma.withdrawalRequest.findMany({
      where: {
        ...(filters.status ? { status: filters.status as never } : {}),
        ...(filters.userId ? { userId: filters.userId } : {}),
      },
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { id: true, email: true, username: true } } },
    });

    return withdrawals.map((w) => ({
      ...w,
      accountTitle: w.accountTitle ? '••••••••' : null,
      accountNumber: w.accountNumber ? this.safeMask(w.accountNumber) : null,
    }));
  }

  /**
   * Single admin approval screen — the ONLY place that decrypts and
   * returns real bank details. Every view is audit-logged.
   */
  async getWithdrawalDetail(id: string, actorId?: string) {
    const withdrawal = await this.prisma.withdrawalRequest.findUnique({
      where: { id },
      include: { user: { select: { id: true, email: true, username: true } } },
    });
    if (!withdrawal)
      throw new NotFoundException('Withdrawal request not found');

    await this.auditLogService.log({
      actorId,
      action: 'UPDATE',
      entity: 'WithdrawalRequest',
      entityId: id,
      after: { viewedDecryptedBankDetails: true },
    });

    return {
      ...withdrawal,
      accountTitle: withdrawal.accountTitle
        ? this.encryptionService.decrypt(withdrawal.accountTitle)
        : null,
      accountNumber: withdrawal.accountNumber
        ? this.encryptionService.decrypt(withdrawal.accountNumber)
        : null,
    };
  }

  async processWithdrawal(
    id: string,
    dto: ProcessWithdrawalDto,
    actorId?: string,
  ) {
    const withdrawal = await this.prisma.withdrawalRequest.findUnique({
      where: { id },
    });
    if (!withdrawal)
      throw new NotFoundException('Withdrawal request not found');
    if (withdrawal.status !== 'PENDING') {
      throw new BadRequestException(
        'This withdrawal has already been processed',
      );
    }

    if (dto.status === 'REJECTED') {
      await this.walletRepository.applyTransaction({
        userId: withdrawal.userId,
        type: 'CREDIT',
        source: 'ADMIN_ADJUSTMENT',
        amount: Number(withdrawal.amount),
        note: `Withdrawal request rejected: ${dto.rejectedReason ?? 'No reason given'}`,
      });
    }

    const updated = await this.prisma.withdrawalRequest.update({
      where: { id },
      data: {
        status: dto.status,
        rejectedReason: dto.rejectedReason,
        processedAt: new Date(),
      },
    });

    await this.auditLogService.log({
      actorId,
      action: 'UPDATE',
      entity: 'WithdrawalRequest',
      entityId: id,
      before: { status: 'PENDING' },
      after: { status: dto.status, rejectedReason: dto.rejectedReason },
    });

    // Fire-and-forget: notification failure must never fail the process.
    this.notificationsService
      .createAndPush({
        receiverId: withdrawal.userId,
        title:
          dto.status === 'APPROVED'
            ? 'Withdrawal approved'
            : dto.status === 'PAID'
              ? 'Withdrawal paid'
              : 'Withdrawal rejected',
        message:
          dto.status === 'REJECTED'
            ? `Your withdrawal request was rejected: ${dto.rejectedReason ?? 'No reason given'}. The amount has been refunded to your wallet.`
            : `Your withdrawal request of Rs. ${Number(withdrawal.amount).toFixed(2)} is now ${dto.status.toLowerCase()}.`,
        type: 'WALLET_DEBIT',
        redirectUrl: `/wallet`,
        metadata: { withdrawalId: id, status: dto.status },
      })
      .catch(() => undefined);

    return updated;
  }

  async getWalletForAdmin(userId: string) {
    const wallet = await this.walletRepository.findOrCreateForUser(userId);
    const transactions = await this.walletRepository.findTransactions(
      wallet.id,
      1,
      20,
    );
    return { ...wallet, transactions: transactions.data };
  }

  private safeMask(encryptedValue: string): string {
    try {
      const decrypted = this.encryptionService.decrypt(encryptedValue);
      return this.encryptionService.mask(decrypted);
    } catch {
      return '••••••••';
    }
  }
}
