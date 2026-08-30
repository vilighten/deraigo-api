import {
  PageTemplate,
  NotificationChannel,
} from '../../../generated/prisma/client';
import { unsplash, IMG } from './constants';

export const PAGES = [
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

export const FAQS = [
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
      'Sign up for a free Insider Basic membership at checkout or from your account page.',
    category: 'Membership',
  },
];

export const BLOG_POSTS = [
  {
    title: '5 Leggings Every Woman Needs',
    category: 'Style Guide',
    tags: ['leggings', 'women'],
    coverImage: unsplash(IMG.womensBlueLeggings, 1200, 700),
  },
  {
    title: 'Choosing the Right Sports Bra for Your Workout',
    category: 'Guides',
    tags: ['sports-bra', 'fitness'],
    coverImage: unsplash(IMG.womensBlackSportsBra, 1200, 700),
  },
  {
    title: 'Deraigo Fabric Guide: What Makes Activewear Breathable',
    category: 'Behind the Brand',
    tags: ['fabric', 'technology'],
    coverImage: unsplash(IMG.womensActivewearSitting, 1200, 700),
  },
];

export const KB_ARTICLES = [
  { title: 'How to track my order', category: 'Orders' },
  { title: 'How to redeem Insider points', category: 'Membership' },
];

export const NOTIFICATION_TEMPLATES = [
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
