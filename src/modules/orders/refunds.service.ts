import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma/prisma.service';
import { WalletService } from '../finance/wallet.service';
import { AuditLogService } from '../../core/audit-logs/audit-log.service';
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
        returnRequest: { select: { id: true, status: true } },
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

    // ---- Return-linked refund: the item must have actually come back
    // (RECEIVED/INSPECTED/RESTOCKED) before money moves. This is what
    // ties the RMA workflow to the refund ledger instead of the two being
    // independent and allowing a refund to be issued before the return
    // was ever inspected.
    if (dto.returnRequestId) {
      const returnRequest = await this.prisma.returnRequest.findUnique({
        where: { id: dto.returnRequestId },
      });
      if (!returnRequest) {
        throw new NotFoundException('Return request not found');
      }
      if (returnRequest.orderId !== dto.orderId) {
        throw new BadRequestException(
          'This return request does not belong to the given order',
        );
      }
      if (
        !['RECEIVED', 'INSPECTED', 'RESTOCKED'].includes(returnRequest.status)
      ) {
        throw new BadRequestException(
          `Cannot refund — return must be received and inspected first (current: ${returnRequest.status})`,
        );
      }
      const existingRefund = await this.prisma.orderRefund.findUnique({
        where: { returnRequestId: dto.returnRequestId },
      });
      if (existingRefund) {
        throw new BadRequestException(
          'A refund already exists for this return request',
        );
      }
    }

    const existingRefunds = await this.prisma.orderRefund.findMany({
      where: {
        orderId: dto.orderId,
        status: { in: ['APPROVED', 'PROCESSED'] },
      },
    });
    const alreadyRefunded = existingRefunds.reduce(
      (sum, r) => sum + Number(r.amount),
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
        returnRequestId: dto.returnRequestId,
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

    return this.prisma.executeInTransaction(async (tx) => {
      const updated = await tx.orderRefund.update({
        where: { id },
        data: {
          status: 'PROCESSED',
          processedById: actorId,
          processedAt: new Date(),
        },
      });

      // ---- Move the money according to refundMethod. ORIGINAL_PAYMENT and
      // BANK_TRANSFER are handled outside this system (gateway/manual bank
      // transfer) — this just records that the refund was issued. GIFT_CARD
      // reissue is a manual admin action via the Gift Cards module.
      if (refund.refundMethod === 'WALLET_CREDIT' && refund.order.userId) {
        await this.walletService.credit(
          refund.order.userId,
          Number(refund.amount),
          'ORDER_REFUND',
          `Refund for order ${refund.order.orderNumber}`,
        );
      }

      if (refund.refundMethod === 'STORE_CREDIT' && refund.order.userId) {
        const storeCredit = await tx.storeCredit.findFirst({
          where: { userId: refund.order.userId },
        });

        if (storeCredit) {
          await tx.storeCredit.update({
            where: { id: storeCredit.id },
            data: { balance: { increment: refund.amount } },
          });
          await tx.storeCreditTransaction.create({
            data: {
              storeCreditId: storeCredit.id,
              type: 'ISSUED',
              source: 'RETURN_REFUND',
              amount: refund.amount,
              orderId: refund.orderId,
              note: `Refund for order ${refund.order.orderNumber}`,
            },
          });
        } else {
          const created = await tx.storeCredit.create({
            data: { userId: refund.order.userId, balance: refund.amount },
          });
          await tx.storeCreditTransaction.create({
            data: {
              storeCreditId: created.id,
              type: 'ISSUED',
              source: 'RETURN_REFUND',
              amount: refund.amount,
              orderId: refund.orderId,
              note: `Refund for order ${refund.order.orderNumber}`,
            },
          });
        }
      }

      // ---- Close the loop on the RMA workflow: a refund that was tied to
      // a return marks that return REFUNDED, its terminal state.
      if (refund.returnRequestId) {
        await tx.returnRequest.update({
          where: { id: refund.returnRequestId },
          data: { status: 'REFUNDED' },
        });
      }

      const totalRefunded = await tx.orderRefund.aggregate({
        where: { orderId: refund.orderId, status: 'PROCESSED' },
        _sum: { amount: true },
      });
      if (
        Number(totalRefunded._sum.amount ?? 0) >= Number(refund.order.total)
      ) {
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
