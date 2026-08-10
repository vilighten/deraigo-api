import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BannerRepository } from './repositories/banner.repository';
import { BlogRepository } from './repositories/blog.repository';
import { NewsletterRepository } from './repositories/newsletter.repository';
import { CreateBannerDto } from './dto/create-banner.dto';
import { UpdateBannerDto } from './dto/update-banner.dto';
import { CreateBlogDto } from './dto/create-blog.dto';
import { UpdateBlogDto } from './dto/update-blog.dto';
import { QueryBlogDto } from './dto/query-blog.dto';
import { BannerPosition } from '../../generated/prisma/client';

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

@Injectable()
export class ContentService {
  constructor(
    private readonly bannerRepository: BannerRepository,
    private readonly blogRepository: BlogRepository,
    private readonly newsletterRepository: NewsletterRepository,
  ) {}

  // ---------- Banners ----------

  async findActiveBanners(position: BannerPosition) {
    return this.bannerRepository.findActiveForPosition(position);
  }

  async createBanner(dto: CreateBannerDto) {
    return this.bannerRepository.create({
      title: dto.title,
      subtitle: dto.subtitle,
      image: dto.image,
      link: dto.link,
      position: dto.position,
      isActive: dto.isActive ?? true,
      startDate: dto.startDate ? new Date(dto.startDate) : undefined,
      endDate: dto.endDate ? new Date(dto.endDate) : undefined,
    });
  }

  async updateBanner(id: string, dto: UpdateBannerDto) {
    const banner = await this.bannerRepository.findById(id);
    if (!banner) throw new NotFoundException('Banner not found');

    return this.bannerRepository.update(id, {
      ...dto,
      startDate: dto.startDate ? new Date(dto.startDate) : undefined,
      endDate: dto.endDate ? new Date(dto.endDate) : undefined,
    });
  }

  async removeBanner(id: string) {
    const banner = await this.bannerRepository.findById(id);
    if (!banner) throw new NotFoundException('Banner not found');

    await this.bannerRepository.softDelete(id);
    return { message: 'Banner deleted successfully' };
  }

  // ---------- Blog ----------

  async findAllBlogs(query: QueryBlogDto) {
    return this.blogRepository.findAllPaginated(
      {
        search: query.search,
        category: query.category,
        isPublished: query.isPublished,
      },
      { page: query.page, limit: query.limit },
    );
  }

  async findBlogById(id: string) {
    const blog = await this.blogRepository.findById(id);
    if (!blog) throw new NotFoundException('Blog post not found');
    return blog;
  }

  async findBlogBySlug(slug: string) {
    const blog = await this.blogRepository.findBySlug(slug);
    if (!blog) throw new NotFoundException('Blog post not found');

    await this.blogRepository.incrementViews(blog.id);
    return blog;
  }

  async createBlog(dto: CreateBlogDto, authorId: string) {
    const slug = dto.slug ? slugify(dto.slug) : slugify(dto.title);

    const existing = await this.blogRepository.findBySlug(slug);
    if (existing)
      throw new BadRequestException(`Blog with slug "${slug}" already exists`);

    return this.blogRepository.create({
      authorId,
      title: dto.title,
      slug,
      excerpt: dto.excerpt,
      content: dto.content,
      coverImage: dto.coverImage,
      category: dto.category,
      tags: dto.tags ?? [],
      isPublished: dto.isPublished ?? false,
      publishedAt: dto.isPublished ? new Date() : undefined,
    });
  }

  async updateBlog(id: string, dto: UpdateBlogDto) {
    const blog = await this.blogRepository.findById(id);
    if (!blog) throw new NotFoundException('Blog post not found');

    const wasPublished = blog.isPublished;

    return this.blogRepository.update(id, {
      ...dto,
      publishedAt: !wasPublished && dto.isPublished ? new Date() : undefined,
    });
  }

  async removeBlog(id: string) {
    const blog = await this.blogRepository.findById(id);
    if (!blog) throw new NotFoundException('Blog post not found');

    await this.blogRepository.softDelete(id);
    return { message: 'Blog post deleted successfully' };
  }

  // ---------- Newsletter ----------

  async subscribeNewsletter(email: string) {
    await this.newsletterRepository.subscribe(email);
    return { message: 'Subscribed to newsletter successfully' };
  }

  async unsubscribeNewsletter(token: string) {
    const result = await this.newsletterRepository.unsubscribe(token);
    if (!result) throw new NotFoundException('Invalid unsubscribe link');
    return { message: 'Unsubscribed successfully' };
  }

  async findAllSubscribers() {
    return this.newsletterRepository.findAllSubscribed();
  }
}
