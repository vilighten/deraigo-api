import { Injectable, NotFoundException } from '@nestjs/common';
import PDFDocument from 'pdfkit';
import { PrismaService } from '../../../database/prisma/prisma.service';

@Injectable()
export class OrderPrintService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Generates a single shipping-label-sized sticker (4x6 inch, standard
   * courier label size) for one order. Returns a Buffer so the controller
   * can stream it directly as a PDF response.
   */
  async generateSticker(orderId: string): Promise<Buffer> {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });
    if (!order) throw new NotFoundException('Order not found');

    return this.renderSticker(order);
  }

  /**
   * Generates one PDF containing a sticker per page for multiple orders -
   * used for the "print all pending" bulk-print workflow.
   */
  async generateBulkStickers(orderIds: string[]): Promise<Buffer> {
    const orders = await this.prisma.order.findMany({
      where: { id: { in: orderIds } },
      include: { items: true },
    });
    if (!orders.length) throw new NotFoundException('No orders found');

    return this.renderBulkStickers(orders);
  }

  private renderSticker(order: {
    orderNumber: string;
    customerFirstName: string;
    customerLastName: string | null;
    customerPhone: string;
    customerAddress: string;
    customerCity: string | null;
    customerPostalCode: string | null;
    customerCountry: string | null;
    paymentMethod: string;
    total: unknown;
    codCharges?: number;
    items: Array<{
      name: string;
      quantity: number;
      size: string | null;
      color: string | null;
    }>;
  }): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ size: [288, 432], margin: 16 }); // 4x6 inch @ 72dpi
      const chunks: Buffer[] = [];

      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      this.drawSticker(doc, order);
      doc.end();
    });
  }

  private renderBulkStickers(
    orders: Array<Parameters<OrderPrintService['drawSticker']>[1]>,
  ): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ size: [288, 432], margin: 16 });
      const chunks: Buffer[] = [];

      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      orders.forEach((order, index) => {
        if (index > 0) doc.addPage({ size: [288, 432], margin: 16 });
        this.drawSticker(doc, order);
      });

      doc.end();
    });
  }

  private drawSticker(
    doc: PDFKit.PDFDocument,
    order: {
      orderNumber: string;
      customerFirstName: string;
      customerLastName: string | null;
      customerPhone: string;
      customerAddress: string;
      customerCity: string | null;
      customerPostalCode: string | null;
      customerCountry: string | null;
      paymentMethod: string;
      total: unknown;
      items: Array<{
        name: string;
        quantity: number;
        size: string | null;
        color: string | null;
      }>;
    },
  ): void {
    const pageWidth = 288 - 32; // minus margins

    // ---- Header: brand + order number ----
    doc.fontSize(14).font('Helvetica-Bold').text('DERAIGO', { align: 'left' });
    doc
      .fontSize(10)
      .font('Helvetica')
      .text(`Order #${order.orderNumber}`, { align: 'left' });
    doc.moveDown(0.5);
    doc
      .moveTo(16, doc.y)
      .lineTo(16 + pageWidth, doc.y)
      .stroke();
    doc.moveDown(0.5);

    // ---- Ship To ----
    doc.fontSize(9).font('Helvetica-Bold').text('SHIP TO:');
    doc
      .fontSize(11)
      .font('Helvetica-Bold')
      .text(
        `${order.customerFirstName} ${order.customerLastName ?? ''}`.trim(),
      );
    doc.fontSize(10).font('Helvetica').text(order.customerPhone);
    doc.text(order.customerAddress, { width: pageWidth });
    if (order.customerCity) {
      doc.text(
        `${order.customerCity}${order.customerPostalCode ? ', ' + order.customerPostalCode : ''}`,
      );
    }
    if (order.customerCountry) doc.text(order.customerCountry);
    doc.moveDown(0.75);

    doc
      .moveTo(16, doc.y)
      .lineTo(16 + pageWidth, doc.y)
      .stroke();
    doc.moveDown(0.5);

    // ---- Payment ----
    doc.fontSize(9).font('Helvetica-Bold').text('PAYMENT METHOD:');
    doc.fontSize(11).font('Helvetica-Bold').text(order.paymentMethod);
    if (order.paymentMethod === 'COD') {
      doc
        .fontSize(14)
        .font('Helvetica-Bold')
        .text(`Collect: Rs. ${Number(order.total).toLocaleString()}`);
    }
    doc.moveDown(0.75);

    doc
      .moveTo(16, doc.y)
      .lineTo(16 + pageWidth, doc.y)
      .stroke();
    doc.moveDown(0.5);

    // ---- Items summary ----
    doc.fontSize(9).font('Helvetica-Bold').text('ITEMS:');
    doc.fontSize(9).font('Helvetica');
    order.items.forEach((item) => {
      const variant = [item.size, item.color].filter(Boolean).join(' / ');
      doc.text(
        `${item.quantity}x ${item.name}${variant ? ` (${variant})` : ''}`,
        { width: pageWidth },
      );
    });
  }
}
