import { Injectable } from '@nestjs/common';
import Decimal from 'decimal.js';
import { PrismaService } from '../../database/prisma/prisma.service';
import { Money } from '../../common/utils/mony.utils';

/**
 * Resolution order (architecture doc rule #11):
 *   1. exact TaxRate match on the order's stateId
 *   2. TaxRate row with stateId = null (national default)
 *   3. Setting.taxPercentage as final fallback
 * Only one active TaxRate per stateId should exist at a time — enforced
 * here at read time by taking the most recently updated active row if
 * duplicates ever slip through (defense in depth, not a substitute for
 * the admin UI validation on write).
 */
@Injectable()
export class TaxService {
  constructor(private readonly prisma: PrismaService) {}

  async resolveRatePercentage(stateId?: string | null): Promise<number> {
    if (stateId) {
      const stateRate = await this.prisma.taxRate.findFirst({
        where: { stateId, isActive: true },
        orderBy: { updatedAt: 'desc' },
      });
      if (stateRate) return stateRate.ratePercentage;
    }

    const defaultRate = await this.prisma.taxRate.findFirst({
      where: { stateId: null, isActive: true },
      orderBy: { updatedAt: 'desc' },
    });
    if (defaultRate) return defaultRate.ratePercentage;

    const settings = await this.prisma.setting.findFirst();
    return settings?.taxPercentage ?? 0;
  }

  async calculateTax(
    subtotal: Decimal.Value,
    stateId?: string | null,
  ): Promise<{ ratePercentage: number; taxAmount: Decimal }> {
    const ratePercentage = await this.resolveRatePercentage(stateId);
    const taxAmount = Money.percentageOf(subtotal, ratePercentage);
    return { ratePercentage, taxAmount };
  }
}
