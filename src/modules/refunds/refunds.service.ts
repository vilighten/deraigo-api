import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma/prisma.service';
import { WalletService } from '../finance/wallet.service';
import { AuditLogService } from '../audit-logs/audit-log.service';
import { CreateRefundDto, ProcessRefundDto } from './dto/refund.dto';

@Injectable()
export class RefundsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly walletService: WalletService,
    private readonly auditLogService: AuditLogService,
  ) {}

  async findAll(status?: string) {
    return this.prisma.orderRefund.findMany({
      where: status ? { status: status as never } : {},
      orderBy: { createdAt: 'desc' },
      include: {
        order: {
          select: {
            orderNumber: true,
            total: true,
            paymentMethod: true,
            customerFirstName: true,
            customerLastName: true,
            userId: true,
          },
        },
      },
    });
  }

  async findByOrder(orderId: string) {
    return this.prisma.orderRefund.findMany({
      where: { orderId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(dto: CreateRefundDto, requestedById?: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: dto.orderId },
    });
    if (!order) throw new NotFoundException('Order not found');

    if (order.paymentStatus !== 'PAID') {
      throw new BadRequestException('Only paid orders can be refunded');
    }

    const existingRefunds = await this.prisma.orderRefund.findMany({
      where: {
        orderId: dto.orderId,
        status: { in: ['APPROVED', 'PROCESSED'] },
      },
    });
    const alreadyRefunded = existingRefunds.reduce(
      (sum, r) => sum + r.amount,
      0,
    );

    if (alreadyRefunded + dto.amount > Number(order.total)) {
      throw new BadRequestException(
        `Refund amount exceeds order total. Already refunded: Rs. ${alreadyRefunded}`,
      );
    }

    const refund = await this.prisma.orderRefund.create({
      data: {
        orderId: dto.orderId,
        amount: dto.amount,
        reason: dto.reason,
        refundMethod: dto.refundMethod ?? 'ORIGINAL_PAYMENT',
        requestedById,
      },
    });

    await this.auditLogService.log({
      actorId: requestedById,
      action: 'CREATE',
      entity: 'OrderRefund',
      entityId: refund.id,
      after: { orderId: dto.orderId, amount: dto.amount },
    });

    return refund;
  }

  async process(id: string, dto: ProcessRefundDto, actorId?: string) {
    const refund = await this.prisma.orderRefund.findUnique({
      where: { id },
      include: { order: true },
    });
    if (!refund) throw new NotFoundException('Refund request not found');
    if (refund.status !== 'PENDING') {
      throw new BadRequestException('This refund has already been processed');
    }

    if (dto.status === 'REJECTED') {
      const updated = await this.prisma.orderRefund.update({
        where: { id },
        data: {
          status: 'REJECTED',
          rejectedReason: dto.rejectedReason,
          processedById: actorId,
          processedAt: new Date(),
        },
      });

      await this.auditLogService.log({
        actorId,
        action: 'UPDATE',
        entity: 'OrderRefund',
        entityId: id,
        after: { status: 'REJECTED', reason: dto.rejectedReason },
      });

      return updated;
    }

    // APPROVED path
    return this.prisma.executeInTransaction(async (tx) => {
      const updated = await tx.orderRefund.update({
        where: { id },
        data: {
          status: 'PROCESSED',
          processedById: actorId,
          processedAt: new Date(),
        },
      });

      // Credit wallet if that's the chosen method and the order belongs
      // to a registered (non-guest) user - guest orders have no wallet
      // to credit, so ORIGINAL_PAYMENT/BANK_TRANSFER stay manual/external.
      if (refund.refundMethod === 'WALLET_CREDIT' && refund.order.userId) {
        await this.walletService.credit(
          refund.order.userId,
          refund.amount,
          'REFUND',
          `Refund for order ${refund.order.orderNumber}`,
        );
      }

      // If the full order amount is refunded, reflect that on the order itself.
      const totalRefunded = await tx.orderRefund.aggregate({
        where: { orderId: refund.orderId, status: 'PROCESSED' },
        _sum: { amount: true },
      });
      if ((totalRefunded._sum.amount ?? 0) >= Number(refund.order.total)) {
        await tx.order.update({
          where: { id: refund.orderId },
          data: { paymentStatus: 'REFUNDED' },
        });
      }

      await this.auditLogService.log({
        actorId,
        action: 'UPDATE',
        entity: 'OrderRefund',
        entityId: id,
        after: { status: 'PROCESSED', amount: refund.amount },
      });

      return updated;
    });
  }
}
