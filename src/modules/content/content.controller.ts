import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  Delete,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../core/rbac/decorators/roles.decorator';
import { CurrentUser } from '../../core/auth/decorators/current-user.decorator';
import { ContentService } from './content.service';
import { CreateBannerDto } from './dto/create-banner.dto';
import { UpdateBannerDto } from './dto/update-banner.dto';
import { CreateBlogDto } from './dto/create-blog.dto';
import { UpdateBlogDto } from './dto/update-blog.dto';
import { QueryBlogDto } from './dto/query-blog.dto';
import { SubscribeNewsletterDto } from './dto/subscribe-newsletter.dto';
import { BannerPosition } from '../../generated/prisma/client';

@ApiTags('Content')
@Controller()
export class ContentController {
  constructor(private readonly contentService: ContentService) {}

  // ---------- Banners ----------

  @Public()
  @Get('banners')
  findActiveBanners(@Query('position') position: BannerPosition = 'HOME') {
    return this.contentService.findActiveBanners(position);
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Post('banners')
  createBanner(@Body() dto: CreateBannerDto) {
    return this.contentService.createBanner(dto);
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Put('banners/:id')
  updateBanner(@Param('id') id: string, @Body() dto: UpdateBannerDto) {
    return this.contentService.updateBanner(id, dto);
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Delete('banners/:id')
  removeBanner(@Param('id') id: string) {
    return this.contentService.removeBanner(id);
  }

  // ---------- Blog ----------

  @Public()
  @Get('blog')
  findAllBlogs(@Query() query: QueryBlogDto) {
    return this.contentService.findAllBlogs({ ...query, isPublished: true });
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Get('blog/admin')
  findAllBlogsAdmin(@Query() query: QueryBlogDto) {
    return this.contentService.findAllBlogs(query);
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Get('blog/admin/:id')
  findBlogByIdAdmin(@Param('id') id: string) {
    return this.contentService.findBlogById(id);
  }

  @Public()
  @Get('blog/:slug')
  findBlogBySlug(@Param('slug') slug: string) {
    return this.contentService.findBlogBySlug(slug);
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Post('blog')
  createBlog(@Body() dto: CreateBlogDto, @CurrentUser('sub') authorId: string) {
    return this.contentService.createBlog(dto, authorId);
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Put('blog/:id')
  updateBlog(@Param('id') id: string, @Body() dto: UpdateBlogDto) {
    return this.contentService.updateBlog(id, dto);
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Delete('blog/:id')
  removeBlog(@Param('id') id: string) {
    return this.contentService.removeBlog(id);
  }

  // ---------- Newsletter ----------

  @Public()
  @Post('newsletter/subscribe')
  subscribeNewsletter(@Body() dto: SubscribeNewsletterDto) {
    return this.contentService.subscribeNewsletter(dto.email);
  }

  @Public()
  @Post('newsletter/unsubscribe/:token')
  unsubscribeNewsletter(@Param('token') token: string) {
    return this.contentService.unsubscribeNewsletter(token);
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Get('newsletter/subscribers')
  findAllSubscribers() {
    return this.contentService.findAllSubscribers();
  }
}
