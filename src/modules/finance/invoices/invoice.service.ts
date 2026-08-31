import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InvoiceRepository } from './repository/invoice.repository';
import { PrismaService } from '../../../database/prisma/prisma.service';
import { TaxRateService } from '../tax-rates/tax-rate.service';
import { AuditLogService } from '../../../core/audit-logs/audit-log.service';

@Injectable()
export class InvoiceService {
  constructor(
    private readonly repo: InvoiceRepository,
    private readonly prisma: PrismaService,
    private readonly taxRateService: TaxRateService,
    private readonly auditLogService: AuditLogService,
  ) {}

  findAll(filters: { status?: string; search?: string }, page?: number, limit?: number) {
    return this.repo.findAll(filters, page, limit).then(([data, total]) => ({
      data,
      meta: {
        page: page ?? 1,
        limit: limit ?? 20,
        total,
        totalPages: Math.ceil(total / (limit ?? 20)),
      },
    }));
  }

  async findById(id: string) {
    const invoice = await this.repo.findById(id);
    if (!invoice) throw new NotFoundException('Invoice not found');
    return invoice;
  }

  /**
   * Snapshots the order at the moment of generation — customer details and
   * amounts are copied in, not referenced live, so a later address/name
   * change never rewrites a historical invoice.
   */
  async generateForOrder(orderId: string, actorId?: string) {
    const existing = await this.repo.findByOrderId(orderId);
    if (existing) {
      throw new ConflictException('An invoice already exists for this order');
    }

    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw new NotFoundException('Order not found');

    // Best-effort tax resolution — Order only stores customerCity as free
    // text today, not a proper stateId, so this currently always falls
    // through to the national default / Setting.taxPercentage fallback.
    // See TaxRateService.resolveRate() doc comment for the full picture.
    const taxPercentage = await this.taxRateService.resolveRate();
    const taxAmount = (Number(order.subtotal) * taxPercentage) / 100;
    const total = Number(order.subtotal) + Number(order.shipping) - Number(order.discount) + taxAmount;

    const invoiceNumber = await this.repo.generateInvoiceNumber();

    const invoice = await this.repo.create({
      orderId: order.id,
      invoiceNumber,
      status: order.paymentStatus === 'PAID' ? 'PAID' : 'ISSUED',
      customerName: `${order.customerFirstName} ${order.customerLastName ?? ''}`.trim(),
      customerEmail: order.customerEmail,
      customerPhone: order.customerPhone,
      customerAddress: order.customerAddress,
      customerCity: order.customerCity,
      customerCountry: order.customerCountry,
      subtotal: order.subtotal,
      discount: order.discount,
      shipping: order.shipping,
      taxPercentage,
      taxAmount,
      total,
      currency: order.currency,
      amountPaid: order.paymentStatus === 'PAID' ? total : 0,
      amountDue: order.paymentStatus === 'PAID' ? 0 : total,
      paidAt: order.paymentStatus === 'PAID' ? order.paidAt : null,
      createdById: actorId,
    });

    await this.auditLogService.log({
      actorId,
      action: 'CREATE',
      entity: 'Invoice',
      entityId: invoice.id,
      after: { orderId, invoiceNumber, total },
    });

    return invoice;
  }
}
