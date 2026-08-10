import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD, APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';

import { GlobalExceptionFilter } from './common/filters/global-exception.filter';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';

import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';

import configuration from './config/configuration';
import { validate } from './config/env.validation';

import { AppController } from './app.controller';
import { AppService } from './app.service';

import { LoggerModule } from './logger/logger.module';
import { SystemModule } from './system/system.module';
import { HealthModule } from './health/health.module';
import { PrismaModule } from './database/prisma/prisma.module';
import { RedisModule } from './redis/redis.module';
import { MailModule } from './mail/mail.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { StorageModule } from './storage/storage.module';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { ProfileModule } from './modules/profile/profile.module';
import { AddressModule } from './modules/address/address.module';
import { SessionsModule } from './modules/sessions/sessions.module';
import { LoginHistoryModule } from './modules/login-history/login-history.module';
import { AuditLogModule } from './modules/audit-logs/audit-log.module';
import { RolesModule } from './modules/roles/roles.module';
import { CatalogModule } from './modules/catalog/catalog.module';
import { AttributesModule } from './modules/attributes/attributes.module';
import { OrderModule } from './modules/orders/order.module';
import { BagModule } from './modules/bag/bag.module';
import { WishlistModule } from './modules/wishlist/wishlist.module';
import { ReviewsModule } from './modules/reviews/reviews.module';
import { CouponModule } from './modules/marketing/coupon.module';
import { WalletModule } from './modules/finance/wallet.module';
import { MembershipModule } from './modules/membership/membership.module';
import { MediaModule } from './modules/media/media.module';
import { ContentModule } from './modules/content/content.module';
import { ShippingModule } from './modules/shipping/shipping.module';
import { PagesModule } from './modules/content/pages.module';
import { SettingsModule } from './modules/settings/settings.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      validate,
      envFilePath: ['.env'],
    }),
    LoggerModule,
    ThrottlerModule.forRootAsync({
      useFactory: () => ({
        throttlers: [
          {
            ttl: parseInt(process.env.THROTTLE_TTL ?? '60', 10) * 1000,
            limit: parseInt(process.env.THROTTLE_LIMIT ?? '100', 10),
          },
        ],
      }),
    }),
    SystemModule,
    HealthModule,
    PrismaModule,
    RedisModule,
    MailModule,
    NotificationsModule,
    StorageModule,
    AuthModule,
    UsersModule,
    ProfileModule,
    AddressModule,
    SessionsModule,
    LoginHistoryModule,
    AuditLogModule,
    RolesModule,
    CatalogModule,
    AttributesModule,
    OrderModule,
    BagModule,
    WishlistModule,
    ReviewsModule,
    CouponModule,
    WalletModule,
    MembershipModule,
    MediaModule,
    ContentModule,
    PagesModule,
    ShippingModule,
    SettingsModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_FILTER, useClass: GlobalExceptionFilter },
    { provide: APP_INTERCEPTOR, useClass: ResponseInterceptor },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
