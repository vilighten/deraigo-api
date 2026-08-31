import { Injectable } from '@nestjs/common';
import * as ExcelJS from 'exceljs';
import { PrismaService } from '../../../database/prisma/prisma.service';
import { Prisma } from '../../../generated/prisma/client';

type OrderFilters = {
  paymentStatus?: string;
  shippingStatus?: string;
  search?: string;
};

@Injectable()
export class OrderExportService {
  constructor(private readonly prisma: PrismaService) {}

  async exportToExcel(filters: OrderFilters): Promise<Buffer> {
    const { workbook } = await this.buildOrdersWorkbook(filters);
    const arrayBuffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(arrayBuffer);
  }

  async exportToCsv(filters: OrderFilters): Promise<Buffer> {
    const { workbook } = await this.buildOrdersWorkbook(filters);
    const csvBuffer = await workbook.csv.writeBuffer({ sheetName: 'Orders' });
    return Buffer.from(csvBuffer);
  }

  // Shared builder - fetches orders + fills one ExcelJS workbook.
  // Both exportToExcel and exportToCsv reuse this so the columns/rows
  // never drift out of sync between the two formats.
  private async buildOrdersWorkbook(filters: OrderFilters) {
    const where: Prisma.OrderWhereInput = {
      ...(filters.paymentStatus
        ? { paymentStatus: filters.paymentStatus as never }
        : {}),
      ...(filters.shippingStatus
        ? { shippingStatus: filters.shippingStatus as never }
        : {}),
      ...(filters.search
        ? {
            OR: [
              {
                orderNumber: {
                  contains: filters.search,
                  mode: 'insensitive',
                },
              },
              {
                customerFirstName: {
                  contains: filters.search,
                  mode: 'insensitive',
                },
              },
              {
                customerPhone: {
                  contains: filters.search,
                  mode: 'insensitive',
                },
              },
            ],
          }
        : {}),
    };

    const orders = await this.prisma.order.findMany({
      where,
      include: { items: true },
      orderBy: { createdAt: 'desc' },
    });

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Orders');

    sheet.columns = [
      { header: 'Order #', key: 'orderNumber', width: 16 },
      { header: 'Date', key: 'date', width: 14 },
      { header: 'Customer', key: 'customer', width: 22 },
      { header: 'Phone', key: 'phone', width: 16 },
      { header: 'Address', key: 'address', width: 35 },
      { header: 'City', key: 'city', width: 14 },
      { header: 'Items', key: 'items', width: 40 },
      { header: 'Subtotal', key: 'subtotal', width: 12 },
      { header: 'Shipping', key: 'shipping', width: 10 },
      { header: 'Discount', key: 'discount', width: 10 },
      { header: 'Total', key: 'total', width: 12 },
      { header: 'Payment Method', key: 'paymentMethod', width: 16 },
      { header: 'Payment Status', key: 'paymentStatus', width: 16 },
      { header: 'Shipping Status', key: 'shippingStatus', width: 16 },
      { header: 'Tracking #', key: 'trackingNumber', width: 18 },
      { header: 'Courier', key: 'courier', width: 14 },
    ];

    sheet.getRow(1).font = { bold: true };
    sheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE5E7EB' },
    };

    for (const order of orders) {
      sheet.addRow({
        orderNumber: order.orderNumber,
        date: order.createdAt.toISOString().slice(0, 10),
        customer:
          `${order.customerFirstName} ${order.customerLastName ?? ''}`.trim(),
        phone: order.customerPhone,
        address: order.customerAddress,
        city: order.customerCity ?? '',
        items: order.items.map((i) => `${i.quantity}x ${i.name}`).join(', '),
        subtotal: Number(order.subtotal),
        shipping: Number(order.shipping),
        discount: Number(order.discount),
        total: Number(order.total),
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        shippingStatus: order.shippingStatus,
        trackingNumber: order.trackingNumber ?? '',
        courier: order.courier ?? '',
      });
    }

    return { workbook, sheet };
  }
}
