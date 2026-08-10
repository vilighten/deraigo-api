import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma/prisma.service';
import { CreatePageDto, UpdatePageDto } from '../content/dto/page.dto';

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

@Injectable()
export class PagesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(publishedOnly = false) {
    return this.prisma.page.findMany({
      where: publishedOnly ? { isPublished: true } : {},
      orderBy: { createdAt: 'desc' },
    });
  }

  async findBySlug(slug: string) {
    const page = await this.prisma.page.findUnique({ where: { slug } });
    if (!page) throw new NotFoundException('Page not found');
    return page;
  }

  async findById(id: string) {
    const page = await this.prisma.page.findUnique({ where: { id } });
    if (!page) throw new NotFoundException('Page not found');
    return page;
  }

  async create(dto: CreatePageDto) {
    const slug = dto.slug ? slugify(dto.slug) : slugify(dto.title);
    const existing = await this.prisma.page.findUnique({ where: { slug } });
    if (existing)
      throw new BadRequestException(`Page with slug "${slug}" already exists`);

    return this.prisma.page.create({ data: { ...dto, slug } });
  }

  async update(id: string, dto: UpdatePageDto) {
    await this.findById(id);
    return this.prisma.page.update({
      where: { id },
      data: { ...dto, slug: dto.slug ? slugify(dto.slug) : undefined },
    });
  }

  async remove(id: string) {
    await this.findById(id);
    await this.prisma.page.delete({ where: { id } });
    return { message: 'Page deleted successfully' };
  }
}
