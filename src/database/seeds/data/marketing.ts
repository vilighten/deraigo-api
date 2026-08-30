import {
  PointRuleTrigger,
  CouponType,
  BannerPosition,
} from '../../../generated/prisma/client';
import { unsplash, IMG } from './constants';

export const MEMBERSHIP_PLANS = [
  {
    name: 'Insider Basic',
    price: 0,
    durationDays: 365,
    features: { freeShipping: false, earlyAccess: false },
  },
  {
    name: 'Insider Plus',
    price: 1999,
    durationDays: 365,
    features: { freeShipping: true, earlyAccess: true, pointsMultiplier: 1.5 },
  },
];

export const POINT_RULES = [
  {
    name: 'Points per PKR 100 spent',
    trigger: PointRuleTrigger.ORDER_AMOUNT,
    pointsPerUnit: 1,
  },
  { name: 'Signup bonus', trigger: PointRuleTrigger.SIGNUP, fixedPoints: 100 },
  {
    name: 'Referral bonus',
    trigger: PointRuleTrigger.REFERRAL,
    fixedPoints: 250,
  },
  {
    name: 'Birthday bonus',
    trigger: PointRuleTrigger.BIRTHDAY,
    fixedPoints: 200,
  },
  {
    name: 'Review submitted',
    trigger: PointRuleTrigger.REVIEW_SUBMITTED,
    fixedPoints: 50,
  },
];

export const CUSTOMER_GROUPS = [
  'VIP Customers',
  'First-Time Buyers',
  'Wholesale Partners',
];

export const COUPONS = [
  {
    code: 'WELCOME10',
    type: CouponType.PERCENTAGE,
    value: 10,
    minOrderAmount: 2000,
    maxDiscount: 1000,
    usageLimit: 1000,
  },
  {
    code: 'FREESHIP',
    type: CouponType.FIXED,
    value: 250,
    minOrderAmount: 3000,
    usageLimit: 500,
  },
  {
    code: 'INSIDER20',
    type: CouponType.PERCENTAGE,
    value: 20,
    minOrderAmount: 5000,
    maxDiscount: 2000,
    usageLimit: 200,
  },
];

export const BANNERS = [
  {
    title: 'New Season Activewear',
    subtitle: 'Move freely. Train harder.',
    position: BannerPosition.HOME,
    image: unsplash(IMG.groupActivewear, 1600, 600),
  },
  {
    title: 'Up to 25% Off',
    subtitle: 'This weekend only',
    position: BannerPosition.HOME,
    image: unsplash(IMG.womensBasketballCourt, 1600, 600),
  },
  {
    title: "Men's Essentials",
    subtitle: 'Everyday comfort, redefined',
    position: BannerPosition.CATEGORY,
    image: unsplash(IMG.mensSoccerActivewear, 1600, 600),
  },
];
