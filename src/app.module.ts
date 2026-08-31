import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import {
  APP_GUARD,
  APP_FILTER,
  APP_INTERCEPTOR,
  Reflector,
} from '@nestjs/core';
import { ClassSerializerInterceptor } from '@nestjs/common';
import { LoggerErrorInterceptor } from 'nestjs-pino';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { ThrottlerStorageRedisService } from '@nest-lab/throttler-storage-redis';
import type Redis from 'ioredis';

import { GlobalExceptionFilter } from './common/filters/global-exception.filter';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';
import { RequestIdMiddleware } from './common/middleware/request-id.middleware';
import { JwtAuthGuard } from './core/auth/guards/jwt-auth.guard';
import { RolesGuard } from './core/rbac/guards/roles.guard';

import configuration from './config/configuration';
import { validate } from './config/env.validation';

// ---------- Core / Infrastructure ----------
import { LoggerModule } from './core/logger/logger.module';
import { REDIS_CLIENT } from './core/redis/redis.provider';
import { RedisModule } from './core/redis/redis.module';
import { PrismaModule } from './database/prisma/prisma.module';
// import { DatabaseModule } from './database/database.module';
import { RateLimitModule } from './core/rate-limit/rate-limit.module';
import { SecurityModule } from './core/security/security.module';
import { AuditLogModule } from './core/audit-logs/audit-log.module';
import { NotificationsModule } from './core/notifications/notifications.module';
import { AuthModule } from './core/auth/auth.module';
import { RbacModule } from './core/rbac/rbac.module';
import { RolesModule } from './core/rbac/roles/roles.module';
import { FeatureFlagsModule } from './core/feature-flags/feature-flags.module';
import { FilesModule } from './core/files/files.module';
import { SearchModule } from './core/search/search.module';
import { JobsModule } from './core/jobs/jobs.module';
import { WebhooksModule } from './core/webhooks/webhooks.module';
import { ComplianceModule } from './core/compliance/compliance.module';
import { TaxModule } from './core/tax/tax.module';
import { SystemModule } from './core/system/system.module';
import { HealthModule } from './core/system/health/health.module';

// ---------- Business Domains ----------
import { UsersModule } from './modules/users/users.module';
import { ProfileModule } from './modules/profile/profile.module';
import { AddressModule } from './modules/address/address.module';
import { SessionsModule } from './modules/sessions/sessions.module';
import { LoginHistoryModule } from './modules/login-history/login-history.module';

import { CustomersModule } from './modules/customers/customers.module';
import { CatalogModule } from './modules/catalog/catalog.module';
import { InventoryModule } from './modules/inventory/inventory.module';
import { OrdersModule } from './modules/orders/orders.module';
import { BagModule } from './modules/bag/bag.module';
import { WishlistModule } from './modules/wishlist/wishlist.module';

import { CouponModule } from './modules/marketing/coupon.module';
import { FinanceModule } from './modules/finance/finance.module';
import { MembershipModule } from './modules/membership/membership.module';

import { MediaModule } from './modules/media/media.module';
import { ContentModule } from './modules/content/content.module';
import { PagesModule } from './modules/content/pages.module';
import { ShippingModule } from './modules/shipping/shipping.module';
import { SettingsModule } from './modules/settings/settings.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';

@Module({
  imports: [
    // -------------------- Config --------------------
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      validate,
      envFilePath: ['.env'],
    }),

    // -------------------- Rate Limiting (Perimeter) --------------------
    ThrottlerModule.forRootAsync({
      imports: [RedisModule],
      inject: [REDIS_CLIENT],
      useFactory: (redis: Redis) => ({
        throttlers: [
          { name: 'short', ttl: 1000, limit: 8 },
          { name: 'medium', ttl: 10000, limit: 40 },
          { name: 'long', ttl: 60000, limit: 150 },
        ],
        storage: new ThrottlerStorageRedisService(redis),
      }),
    }),

    // -------------------- Core Infrastructure --------------------
    LoggerModule,
    RedisModule,
    PrismaModule,
    // DatabaseModule,
    RateLimitModule,
    SecurityModule,
    AuditLogModule,
    NotificationsModule,
    RbacModule,
    FeatureFlagsModule,
    FilesModule,
    SearchModule,
    JobsModule,
    WebhooksModule,
    ComplianceModule,
    TaxModule,
    SystemModule,
    HealthModule,

    // -------------------- Auth & Access Control --------------------
    AuthModule,
    RolesModule,

    // -------------------- Identity Domain --------------------
    UsersModule,
    ProfileModule,
    AddressModule,
    SessionsModule,
    LoginHistoryModule,

    // -------------------- Commerce Domain --------------------
    CustomersModule,
    CatalogModule,
    InventoryModule,
    OrdersModule,
    BagModule,
    WishlistModule,

    // -------------------- Marketing & Finance --------------------
    CouponModule,
    FinanceModule,
    MembershipModule,

    // -------------------- Content & Platform --------------------
    MediaModule,
    ContentModule,
    PagesModule,
    ShippingModule,
    SettingsModule,
    DashboardModule,
  ],

  providers: [
    // ==================== GUARDS (order matters) ====================
    // 1. ThrottlerGuard   → Perimeter rate limiting
    // 2. JwtAuthGuard     → Populates request.user
    // 3. RolesGuard       → Reads request.user for RBAC
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },

    // ==================== FILTERS & INTERCEPTORS ====================
    { provide: APP_FILTER, useClass: GlobalExceptionFilter },

    { provide: APP_INTERCEPTOR, useClass: LoggerErrorInterceptor },
    { provide: APP_INTERCEPTOR, useClass: ResponseInterceptor },
    {
      provide: APP_INTERCEPTOR,
      useFactory: (reflector: Reflector) =>
        new ClassSerializerInterceptor(reflector),
      inject: [Reflector],
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RequestIdMiddleware).forRoutes('*');
  }
}
