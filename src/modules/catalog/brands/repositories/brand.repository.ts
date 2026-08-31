import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../database/prisma/prisma.service';

@Injectable()
export class BrandRepository {
  constructor(private readonly prisma: PrismaService) {}

  findAll(includeInactive = false) {
    return this.prisma.brand.findMany({
      where: includeInactive ? {} : { isActive: true },
      orderBy: { name: 'asc' },
      include: { _count: { select: { products: true } } },
    });
  }

  findById(id: string) {
    return this.prisma.brand.findUnique({ where: { id } });
  }

  findByName(name: string) {
    return this.prisma.brand.findUnique({ where: { name } });
  }

  create(data: { name: string; logo?: string; isActive?: boolean }) {
    return this.prisma.brand.create({ data });
  }

  update(
    id: string,
    data: { name?: string; logo?: string; isActive?: boolean },
  ) {
    return this.prisma.brand.update({ where: { id }, data });
  }

  delete(id: string) {
    return this.prisma.brand.delete({ where: { id } });
  }

  countProducts(id: string): Promise<number> {
    return this.prisma.product.count({ where: { brandId: id } });
  }
}
