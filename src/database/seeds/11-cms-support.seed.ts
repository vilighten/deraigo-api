import { Logger } from '@nestjs/common';
import {
  PrismaClient,
  PageStatus,
  PageTemplate,
  NotificationChannel,
} from '../../generated/prisma/client';
import { slugify } from './06-taxonomy.seed';

const logger = new Logger('seedCmsSupport');

export async function seedCmsAndSupport(prisma: PrismaClient): Promise<void> {
  // ── Static pages ──
  const pages = [
    {
      title: 'About Deraigo',
      template: PageTemplate.DEFAULT,
      showInFooter: true,
      content:
        'Deraigo is a Pakistan-based activewear and undergarments brand built for everyday movement.',
    },
    {
      title: 'Privacy Policy',
      template: PageTemplate.LEGAL,
      showInFooter: true,
      content:
        'This Privacy Policy explains how Deraigo collects and uses your data.',
    },
    {
      title: 'Terms of Service',
      template: PageTemplate.LEGAL,
      showInFooter: true,
      content: 'These Terms govern your use of the Deraigo website and app.',
    },
    {
      title: 'Shipping & Returns',
      template: PageTemplate.DEFAULT,
      showInFooter: true,
      content:
        'We ship across Pakistan via TCS, Leopards, and PostEx. Returns accepted within 7 days.',
    },
    {
      title: 'Size Guide',
      template: PageTemplate.DEFAULT,
      showInFooter: true,
      content:
        'Find your perfect Deraigo fit with our size charts for tops, bottoms, and sports bras.',
    },
  ];
  for (const [i, p] of pages.entries()) {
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

  // ── FAQs ──
  const faqs = [
    {
      question: 'How long does delivery take?',
      answer:
        'Standard delivery takes 3-5 business days across Pakistan; Express delivers in 1-2 business days in major cities.',
      category: 'Shipping',
    },
    {
      question: 'What is your return policy?',
      answer:
        'Unworn items with tags can be returned within 7 days of delivery for a refund or exchange.',
      category: 'Returns',
    },
    {
      question: 'Do you offer Cash on Delivery?',
      answer:
        'Yes, COD is available nationwide alongside card and wallet payments.',
      category: 'Payments',
    },
    {
      question: 'How do I join Deraigo Insider?',
      answer:
        'Sign up for a free Insider Basic membership at checkout or from your account page to start earning points.',
      category: 'Membership',
    },
  ];
  for (const [i, f] of faqs.entries()) {
    const existing = await prisma.faqItem.findFirst({
      where: { question: f.question },
    });
    if (!existing) {
      await prisma.faqItem.create({
        data: { ...f, sortOrder: i, isPublished: true },
      });
    }
  }

  // ── Announcements ──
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

  // ── Blog ──
  const staff = await prisma.user.findFirst({ where: { isSuperAdmin: true } });
  if (staff) {
    const blogPosts = [
      {
        title: '5 Leggings Every Woman Needs',
        category: 'Style Guide',
        tags: ['leggings', 'women'],
      },
      {
        title: 'Choosing the Right Sports Bra for Your Workout',
        category: 'Guides',
        tags: ['sports-bra', 'fitness'],
      },
      {
        title: 'Deraigo Fabric Guide: What Makes Activewear Breathable',
        category: 'Behind the Brand',
        tags: ['fabric', 'technology'],
      },
    ];
    for (const b of blogPosts) {
      const slug = slugify(b.title);
      const existing = await prisma.blog.findUnique({ where: { slug } });
      if (!existing) {
        await prisma.blog.create({
          data: {
            authorId: staff.id,
            title: b.title,
            slug,
            excerpt: `${b.title} — a Deraigo guide.`,
            content: `Full article content for "${b.title}" goes here.`,
            coverImage:
              'https://images.unsplash.com/photo-1552364142-f06dd635a796?auto=format&fit=crop&w=1200&h=700&q=80',
            category: b.category,
            tags: b.tags,
            isPublished: true,
            publishedAt: new Date(),
          },
        });
      }
    }
  }

  // ── Knowledge base ──
  const kbArticles = [
    { title: 'How to track my order', category: 'Orders' },
    { title: 'How to redeem Insider points', category: 'Membership' },
  ];
  for (const k of kbArticles) {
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

  // ── Notification templates ──
  const templates = [
    {
      name: 'order_confirmed',
      subject: 'Your Deraigo order is confirmed 🎉',
      body: 'Hi {{firstName}}, your order {{orderNumber}} has been confirmed.',
      channel: NotificationChannel.EMAIL,
    },
    {
      name: 'order_shipped',
      subject: 'Your order is on its way',
      body: 'Hi {{firstName}}, order {{orderNumber}} has shipped via {{courier}}.',
      channel: NotificationChannel.EMAIL,
    },
    {
      name: 'otp_login',
      subject: 'Your Deraigo verification code',
      body: 'Your OTP is {{otp}}. It expires in 5 minutes.',
      channel: NotificationChannel.SMS,
    },
    {
      name: 'wallet_credited',
      subject: 'Wallet credited',
      body: 'PKR {{amount}} has been added to your Deraigo wallet.',
      channel: NotificationChannel.IN_APP,
    },
  ];
  for (const t of templates) {
    await prisma.notificationTemplate.upsert({
      where: { name: t.name },
      update: {},
      create: t,
    });
  }

  logger.log(
    'Seeded pages, FAQs, announcement, blog posts, KB articles, notification templates.',
  );
}
