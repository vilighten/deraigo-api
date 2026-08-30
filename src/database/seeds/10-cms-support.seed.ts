import { Logger } from '@nestjs/common';
import { PrismaClient, PageStatus } from '../../generated/prisma/client';
import { slugify } from './05-taxonomy.seed';
import {
  PAGES,
  FAQS,
  BLOG_POSTS,
  KB_ARTICLES,
  NOTIFICATION_TEMPLATES,
} from './data/cms';

const logger = new Logger('seedCmsSupport');

export async function seedCmsAndSupport(prisma: PrismaClient): Promise<void> {
  for (const [i, p] of PAGES.entries()) {
    const slug = slugify(p.title);
    await prisma.page.upsert({
      where: { slug },
      update: {},
      create: {
        title: p.title,
        slug,
        content: p.content,
        template: p.template,
        status: PageStatus.PUBLISHED,
        isPublished: true,
        showInFooter: p.showInFooter,
        sortOrder: i,
        publishedAt: new Date(),
      },
    });
  }

  for (const [i, f] of FAQS.entries()) {
    const existing = await prisma.faqItem.findFirst({
      where: { question: f.question },
    });
    if (!existing) {
      await prisma.faqItem.create({
        data: { ...f, sortOrder: i, isPublished: true },
      });
    }
  }

  const existingAnnouncement = await prisma.announcement.findFirst({
    where: { title: 'Free shipping over PKR 5,000' },
  });
  if (!existingAnnouncement) {
    await prisma.announcement.create({
      data: {
        title: 'Free shipping over PKR 5,000',
        message:
          'Enjoy free standard shipping on all orders above PKR 5,000, anywhere in Pakistan.',
        isActive: true,
      },
    });
  }

  const staff = await prisma.user.findFirst({ where: { isSuperAdmin: true } });
  if (staff) {
    for (const b of BLOG_POSTS) {
      const slug = slugify(b.title);
      if (await prisma.blog.findUnique({ where: { slug } })) continue;
      await prisma.blog.create({
        data: {
          authorId: staff.id,
          title: b.title,
          slug,
          excerpt: `${b.title} — a Deraigo guide.`,
          content: `Full article content for "${b.title}" goes here.`,
          coverImage: b.coverImage,
          category: b.category,
          tags: b.tags,
          isPublished: true,
          publishedAt: new Date(),
        },
      });
    }
  }

  for (const k of KB_ARTICLES) {
    const slug = slugify(k.title);
    await prisma.knowledgeBaseArticle.upsert({
      where: { slug },
      update: {},
      create: {
        title: k.title,
        slug,
        content: `Step-by-step help for: ${k.title}.`,
        category: k.category,
        isPublished: true,
      },
    });
  }

  for (const t of NOTIFICATION_TEMPLATES) {
    await prisma.notificationTemplate.upsert({
      where: { name: t.name },
      update: {},
      create: t,
    });
  }

  logger.log(
    'Seeded pages, FAQs, announcement, blog, KB, notification templates.',
  );
}
