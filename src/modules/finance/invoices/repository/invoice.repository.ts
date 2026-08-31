import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../database/prisma/prisma.service';
import { Invoice, Prisma } from '../../../../generated/prisma/client';

@Injectable()
export class InvoiceRepository {
  constructor(private readonly prisma: PrismaService) {}

  async generateInvoiceNumber(): Promise<string> {
    const year = new Date().getFullYear();
    let invoiceNumber: string;
    let exists = true;
    do {
      const random = Math.floor(10000 + Math.random() * 90000);
      invoiceNumber = `INV-${year}-${random}`;
      exists = !!(await this.prisma.invoice.findUnique({ where: { invoiceNumber } }));
    } while (exists);
    return invoiceNumber;
  }

  findByOrderId(orderId: string) {
    return this.prisma.invoice.findFirst({ where: { orderId } });
  }

  findById(id: string): Promise<Invoice | null> {
    return this.prisma.invoice.findUnique({ where: { id }, include: { order: true } });
  }

  findAll(filters: { status?: string; search?: string }, page = 1, limit = 20) {
    const where: Prisma.InvoiceWhereInput = {
      ...(filters.status ? { status: filters.status as never } : {}),
      ...(filters.search
        ? {
            OR: [
              { invoiceNumber: { contains: filters.search, mode: 'insensitive' } },
              { customerName: { contains: filters.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    const skip = (page - 1) * limit;

    return Promise.all([
      this.prisma.invoice.findMany({
        where,
        orderBy: { issuedAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.invoice.count({ where }),
    ]);
  }

  create(data: Prisma.InvoiceUncheckedCreateInput): Promise<Invoice> {
    return this.prisma.invoice.create({ data });
  }

  markPaid(id: string, amountPaid: number) {
    return this.prisma.invoice.update({
      where: { id },
      data: { status: 'PAID', amountPaid, amountDue: 0, paidAt: new Date() },
    });
  }
}
