import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../database/prisma/prisma.service';

@Injectable()
export class TaxRateRepository {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.taxRate.findMany({
      orderBy: [{ isActive: 'desc' }, { name: 'asc' }],
      include: { state: { select: { id: true, name: true } } },
    });
  }

  findById(id: string) {
    return this.prisma.taxRate.findUnique({ where: { id } });
  }

  findActiveByStateId(stateId: string) {
    return this.prisma.taxRate.findFirst({
      where: { stateId, isActive: true },
    });
  }

  findActiveNationalDefault() {
    return this.prisma.taxRate.findFirst({
      where: { stateId: null, isActive: true },
    });
  }

  create(data: { name: string; stateId?: string; ratePercentage: number }) {
    return this.prisma.taxRate.create({ data });
  }

  update(
    id: string,
    data: { name?: string; ratePercentage?: number; isActive?: boolean },
  ) {
    return this.prisma.taxRate.update({ where: { id }, data });
  }

  /** Soft-deactivate, never hard-delete — historical rows must be kept for audit (see schema doc comment). */
  deactivate(id: string) {
    return this.prisma.taxRate.update({ where: { id }, data: { isActive: false } });
  }
}
