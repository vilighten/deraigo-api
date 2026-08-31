import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../database/prisma/prisma.service';

@Injectable()
export class TagRepository {
  constructor(private readonly prisma: PrismaService) {}

  findAll(search?: string) {
    return this.prisma.tag.findMany({
      where: search ? { name: { contains: search, mode: 'insensitive' } } : {},
      orderBy: { name: 'asc' },
      include: { _count: { select: { products: true } } },
    });
  }

  findById(id: string) {
    return this.prisma.tag.findUnique({ where: { id } });
  }

  findBySlug(slug: string) {
    return this.prisma.tag.findUnique({ where: { slug } });
  }

  /** Used by ProductService to keep Product.tags (cache) in sync with tagIds. */
  async findNamesByIds(ids: string[]): Promise<string[]> {
    const rows = await this.prisma.tag.findMany({
      where: { id: { in: ids } },
      select: { name: true },
    });
    return rows.map((r) => r.name);
  }

  create(data: { name: string; slug: string }) {
    return this.prisma.tag.create({ data });
  }

  update(id: string, data: { name?: string; slug?: string }) {
    return this.prisma.tag.update({ where: { id }, data });
  }

  delete(id: string) {
    return this.prisma.tag.delete({ where: { id } });
  }

  countProducts(id: string): Promise<number> {
    return this.prisma.product.count({
      where: { tagRelations: { some: { id } } },
    });
  }
}
