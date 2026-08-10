import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { WalletRepository } from './wallet.repository';
import { PrismaService } from '../../database/prisma/prisma.service';
import { CreateWithdrawalDto } from './dto/create-withdrawal.dto';
import { ProcessWithdrawalDto } from './dto/process-withdrawal.dto';
import { SettingsService } from '../settings/settings.service';

@Injectable()
export class WalletService {
  constructor(
    private readonly walletRepository: WalletRepository,
    private readonly prisma: PrismaService,
    private readonly settingsService: SettingsService, // add
  ) {}

  async getMyWallet(userId: string) {
    return this.walletRepository.findOrCreateForUser(userId);
  }

  async getMyTransactions(userId: string, page?: number, limit?: number) {
    const wallet = await this.walletRepository.findOrCreateForUser(userId);
    return this.walletRepository.findTransactions(wallet.id, page, limit);
  }

  /**
   * Credits a user's wallet - called by the referral system, admin
   * adjustments, or order refunds. Never exposed directly to end users.
   */
  async credit(userId: string, amount: number, source: string, note?: string) {
    return this.walletRepository.applyTransaction({
      userId,
      type: 'CREDIT',
      source: source as never,
      amount,
      note,
    });
  }

  async requestWithdrawal(userId: string, dto: CreateWithdrawalDto) {
    const wallet = await this.walletRepository.findOrCreateForUser(userId);

    const settings = await this.settingsService.get(); // replaces raw prisma call
    const minAmount = settings?.minimumWithdrawalAmount ?? 1000;
    const feePercentage = settings?.withdrawalFeePercentage ?? 0;

    if (!settings?.withdrawalsEnabled) {
      throw new BadRequestException('Withdrawals are currently disabled');
    }
    if (dto.amount < minAmount) {
      throw new BadRequestException(
        `Minimum withdrawal amount is Rs. ${minAmount}`,
      );
    }
    if (wallet.balance < dto.amount) {
      throw new BadRequestException('Insufficient wallet balance');
    }

    const fee = (dto.amount * feePercentage) / 100;

    return this.prisma.executeInTransaction(async (tx) => {
      // Reserve the funds immediately (debit now, refund if rejected later)
      // so a user can't request multiple withdrawals exceeding their balance.
      await tx.wallet.update({
        where: { id: wallet.id },
        data: { balance: { decrement: dto.amount } },
      });

      await tx.walletTransaction.create({
        data: {
          walletId: wallet.id,
          type: 'DEBIT',
          source: 'WITHDRAWAL',
          amount: dto.amount,
          note: 'Withdrawal request submitted',
        },
      });

      return tx.withdrawalRequest.create({
        data: {
          userId,
          walletId: wallet.id,
          amount: dto.amount,
          fee,
          accountTitle: dto.accountTitle,
          accountNumber: dto.accountNumber,
          bankName: dto.bankName,
        },
      });
    });
  }

  async listWithdrawals(filters: { status?: string; userId?: string }) {
    return this.prisma.withdrawalRequest.findMany({
      where: {
        ...(filters.status ? { status: filters.status as never } : {}),
        ...(filters.userId ? { userId: filters.userId } : {}),
      },
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { id: true, email: true, username: true } } },
    });
  }

  async processWithdrawal(id: string, dto: ProcessWithdrawalDto) {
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
      // Refund the reserved amount back to the wallet
      await this.walletRepository.applyTransaction({
        userId: withdrawal.userId,
        type: 'CREDIT',
        source: 'ADMIN_ADJUSTMENT',
        amount: withdrawal.amount,
        note: `Withdrawal request rejected: ${dto.rejectedReason ?? 'No reason given'}`,
      });
    }

    return this.prisma.withdrawalRequest.update({
      where: { id },
      data: {
        status: dto.status,
        rejectedReason: dto.rejectedReason,
        processedAt: new Date(),
      },
    });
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
}
