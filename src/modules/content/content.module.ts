import { Module } from '@nestjs/common';
import { ContentController } from './content.controller';
import { ContentService } from './content.service';
import { BannerRepository } from './repositories/banner.repository';
import { BlogRepository } from './repositories/blog.repository';
import { NewsletterRepository } from './repositories/newsletter.repository';

@Module({
  controllers: [ContentController],
  providers: [
    ContentService,
    BannerRepository,
    BlogRepository,
    NewsletterRepository,
  ],
  exports: [ContentService],
})
export class ContentModule {}
