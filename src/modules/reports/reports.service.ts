import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma/prisma.service';

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Daily revenue + order count for the last N days — for the trend chart. */
  async getSalesTrend(days = 30) {
    const since = new Date();
    since.setDate(since.getDate() - days);

    const orders = await this.prisma.order.findMany({
      where: { createdAt: { gte: since }, paymentStatus: 'PAID' },
      select: { createdAt: true, total: true },
    });

    const buckets = new Map<string, { revenue: number; orders: number }>();
    for (const o of orders) {
      const key = o.createdAt.toISOString().slice(0, 10);
      const bucket = buckets.get(key) ?? { revenue: 0, orders: 0 };
      bucket.revenue += Number(o.total);
      bucket.orders += 1;
      buckets.set(key, bucket);
    }

    // Fill every day (even zero-order days) so the chart has no gaps.
    const result: { date: string; revenue: number; orders: number }[] = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      result.push({
        date: key,
        ...(buckets.get(key) ?? { revenue: 0, orders: 0 }),
      });
    }
    return result;
  }

  /** Best sellers by units sold, in the given window. */
  async getTopProducts(limit = 5, days = 30) {
    const since = new Date();
    since.setDate(since.getDate() - days);

    const items = await this.prisma.orderItem.groupBy({
      by: ['productId'],
      where: { order: { createdAt: { gte: since }, paymentStatus: 'PAID' } },
      _sum: { quantity: true, subtotal: true },
      orderBy: { _sum: { quantity: 'desc' } },
      take: limit,
    });

    const products = await this.prisma.product.findMany({
      where: { id: { in: items.map((i) => i.productId) } },
      select: { id: true, name: true, thumbnail: true },
    });
    const productMap = new Map(products.map((p) => [p.id, p]));

    return items.map((i) => ({
      productId: i.productId,
      name: productMap.get(i.productId)?.name ?? 'Unknown product',
      thumbnail: productMap.get(i.productId)?.thumbnail ?? null,
      unitsSold: i._sum.quantity ?? 0,
      revenue: Number(i._sum.subtotal ?? 0),
    }));
  }

  /** Order count grouped by shipping status — for the status breakdown chart. */
  async getOrderStatusBreakdown() {
    const rows = await this.prisma.order.groupBy({
      by: ['shippingStatus'],
      _count: { _all: true },
    });
    return rows.map((r) => ({
      status: r.shippingStatus,
      count: r._count._all,
    }));
  }

  /** Revenue split by sales channel (store/insider/b2b/etc). */
  async getRevenueByChannel(days = 30) {
    const since = new Date();
    since.setDate(since.getDate() - days);

    const rows = await this.prisma.order.groupBy({
      by: ['channelKey'],
      where: { createdAt: { gte: since }, paymentStatus: 'PAID' },
      _sum: { total: true },
      _count: { _all: true },
    });
    return rows.map((r) => ({
      channel: r.channelKey,
      revenue: Number(r._sum.total ?? 0),
      orders: r._count._all,
    }));
  }
}
