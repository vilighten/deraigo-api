import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getSummary() {
    const [totalUsers, totalProducts, orderStats, walletTotal] =
      await Promise.all([
        this.prisma.user.count({ where: { deletedAt: null } }),
        this.prisma.product.count({ where: { status: 'ACTIVE' } }),
        this.prisma.order.aggregate({
          where: { paymentStatus: 'PAID' },
          _sum: { total: true },
          _count: true,
        }),
        this.prisma.wallet.aggregate({ _sum: { balance: true } }),
      ]);

    return {
      totalUsers,
      totalProducts,
      totalOrders: orderStats._count,
      totalRevenue: orderStats._sum.total ?? 0,
      totalWalletBalance: walletTotal._sum.balance ?? 0,
    };
  }
}
