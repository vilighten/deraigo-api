import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma/prisma.service';
import { BaseRepository } from '../../../database/repository/base.repository';
import { Blog, Prisma } from '../../../generated/prisma/client';
import { PaginationParams } from '../../../common/interfaces/pagination.interface';

@Injectable()
export class BlogRepository extends BaseRepository<Blog, Prisma.BlogDelegate> {
  constructor(prisma: PrismaService) {
    super(prisma, prisma.blog);
  }

  async findAllPaginated(
    filters: { search?: string; category?: string; isPublished?: boolean },
    pagination: PaginationParams,
  ) {
    const where: Prisma.BlogWhereInput = {
      ...(filters.category ? { category: filters.category } : {}),
      ...(filters.isPublished !== undefined
        ? { isPublished: filters.isPublished }
        : {}),
      ...(filters.search
        ? { title: { contains: filters.search, mode: 'insensitive' } }
        : {}),
    };

    return this.paginate(pagination, where, {
      include: {
        author: {
          select: {
            id: true,
            username: true,
            email: true,
            profile: {
              select: {
                firstName: true,
                lastName: true,
              },
            },
          },
        },
      },
    });
  }

  async findBySlug(slug: string): Promise<Blog | null> {
    return this.prisma.blog.findUnique({ where: { slug } });
  }

  async incrementViews(id: string): Promise<void> {
    await this.prisma.blog.update({
      where: { id },
      data: { views: { increment: 1 } },
    });
  }
}
