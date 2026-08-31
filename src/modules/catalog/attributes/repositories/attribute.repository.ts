import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../database/prisma/prisma.service';

@Injectable()
export class SizeRepository {
  constructor(private readonly prisma: PrismaService) {}

  findAll(includeInactive = false) {
    return this.prisma.size.findMany({
      where: includeInactive ? {} : { isActive: true },
      orderBy: { sortOrder: 'asc' },
    });
  }

  findById(id: string) {
    return this.prisma.size.findUnique({ where: { id } });
  }

  findByName(name: string) {
    return this.prisma.size.findUnique({ where: { name } });
  }

  create(data: { name: string; sortOrder?: number }) {
    return this.prisma.size.create({ data });
  }

  update(
    id: string,
    data: { name?: string; sortOrder?: number; isActive?: boolean },
  ) {
    return this.prisma.size.update({ where: { id }, data });
  }

  countVariants(id: string): Promise<number> {
    return this.prisma.productVariant.count({
      where: { sizeId: id, deletedAt: null },
    });
  }

  delete(id: string) {
    return this.prisma.size.delete({ where: { id } });
  }
}

@Injectable()
export class ColorRepository {
  constructor(private readonly prisma: PrismaService) {}

  findAll(includeInactive = false) {
    return this.prisma.color.findMany({
      where: includeInactive ? {} : { isActive: true },
      orderBy: { name: 'asc' },
    });
  }

  findById(id: string) {
    return this.prisma.color.findUnique({ where: { id } });
  }

  findByName(name: string) {
    return this.prisma.color.findUnique({ where: { name } });
  }

  create(data: { name: string; hexCode?: string }) {
    return this.prisma.color.create({ data });
  }

  update(
    id: string,
    data: { name?: string; hexCode?: string; isActive?: boolean },
  ) {
    return this.prisma.color.update({ where: { id }, data });
  }

  countVariants(id: string): Promise<number> {
    return this.prisma.productVariant.count({
      where: { colorId: id, deletedAt: null },
    });
  }

  delete(id: string) {
    return this.prisma.color.delete({ where: { id } });
  }
}
