import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../database/prisma/prisma.service';
import { Prisma } from '../../../../generated/prisma/client';

@Injectable()
export class PaymentTransactionRepository {
  constructor(private readonly prisma: PrismaService) {}

  findAll(
    filters: {
      provider?: string;
      status?: string;
      purpose?: string;
      orderId?: string;
    },
    page = 1,
    limit = 20,
  ) {
    const where: Prisma.PaymentTransactionWhereInput = {
      ...(filters.provider ? { provider: filters.provider as never } : {}),
      ...(filters.status ? { status: filters.status as never } : {}),
      ...(filters.purpose ? { purpose: filters.purpose as never } : {}),
      ...(filters.orderId ? { orderId: filters.orderId } : {}),
    };
    const skip = (page - 1) * limit;

    return Promise.all([
      this.prisma.paymentTransaction.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          order: {
            select: { orderNumber: true, customerFirstName: true, customerLastName: true },
          },
        },
      }),
      this.prisma.paymentTransaction.count({ where }),
    ]);
  }

  findById(id: string) {
    return this.prisma.paymentTransaction.findUnique({
      where: { id },
      include: { order: true },
    });
  }

  /**
   * Called by webhook handlers (payment gateway callbacks, in core/webhooks
   * or wherever the provider integration lives) to log every gateway
   * event for reconciliation — this module doesn't create these rows
   * itself, it's the query/reconciliation surface over data other modules
   * write. `@@unique([provider, providerTxnId])` in the schema makes this
   * safe to call on retried webhook deliveries.
   */
  async logTransaction(data: {
    purpose: string;
    referenceId?: string;
    orderId?: string;
    provider: string;
    providerTxnId?: string;
    amount: number;
    currency?: string;
    status: string;
    rawResponse?: unknown;
    failureReason?: string;
  }) {
    return this.prisma.paymentTransaction.upsert({
      where: {
        provider_providerTxnId: {
          provider: data.provider as never,
          providerTxnId: data.providerTxnId ?? '',
        },
      },
      update: {
        status: data.status as never,
        rawResponse: data.rawResponse as never,
        failureReason: data.failureReason,
        paidAt: data.status === 'SUCCESS' ? new Date() : undefined,
      },
      create: {
        purpose: data.purpose as never,
        referenceId: data.referenceId,
        orderId: data.orderId,
        provider: data.provider as never,
        providerTxnId: data.providerTxnId,
        amount: data.amount,
        currency: data.currency ?? 'PKR',
        status: data.status as never,
        rawResponse: data.rawResponse as never,
        failureReason: data.failureReason,
        paidAt: data.status === 'SUCCESS' ? new Date() : undefined,
      },
    });
  }
}
