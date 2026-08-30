import { Logger } from '@nestjs/common';
import * as crypto from 'crypto';
import * as argon2 from 'argon2';
import {
  PrismaClient,
  UserStatus,
  LoginMethod,
  LoginSurface,
  DeviceType,
  AuditAction,
  OtpPurpose,
  OtpStatus,
} from '../../generated/prisma/client';

const logger = new Logger('seedAuthSecurity');

// Dummy-data helper — never use sha256 for real refresh-token hashing
// decisions in prod code, this is purely to populate a NOT NULL @unique
// column with a realistic-looking hash for dev/staging.
function fakeHash(input: string): string {
  return crypto.createHash('sha256').update(input).digest('hex');
}

/**
 * Adds one staff user per non-customer Role (ADMIN, INVENTORY_MANAGER,
 * SUPPORT_AGENT, MARKETING_MANAGER, FINANCE_MANAGER, CONTENT_EDITOR — all
 * distinct from the Super Admin created by seedSuperAdmin) and a realistic
 * auth/security trail across demo users: sessions + refresh tokens, login
 * history, known devices, a 2FA record, one blocked IP, activity/audit log
 * rows, and OTP/email-verification rows.
 */
export async function seedAuthAndSecurity(prisma: PrismaClient): Promise<void> {
  // ── One staff user per operational role (mirrors ROLES in 02-rbac.seed-data.ts) ──
  const staffDefs = [
    {
      roleName: 'ADMIN',
      email: 'admin.ops@deraigo.pk',
      username: 'deraigo_ops',
      firstName: 'Zainab',
      lastName: 'Malik',
      password: 'DeraigoAdmin@2026',
      twoFactor: true,
    },
    {
      roleName: 'INVENTORY_MANAGER',
      email: 'inventory@deraigo.pk',
      username: 'deraigo_inventory',
      firstName: 'Usman',
      lastName: 'Sheikh',
      password: 'DeraigoInventory@2026',
      twoFactor: false,
    },
    {
      roleName: 'SUPPORT_AGENT',
      email: 'support.agent@deraigo.pk',
      username: 'deraigo_support',
      firstName: 'Hina',
      lastName: 'Farooq',
      password: 'DeraigoSupport@2026',
      twoFactor: false,
    },
    {
      roleName: 'MARKETING_MANAGER',
      email: 'marketing@deraigo.pk',
      username: 'deraigo_marketing',
      firstName: 'Saad',
      lastName: 'Aziz',
      password: 'DeraigoMarketing@2026',
      twoFactor: false,
    },
    {
      roleName: 'FINANCE_MANAGER',
      email: 'finance@deraigo.pk',
      username: 'deraigo_finance',
      firstName: 'Mahnoor',
      lastName: 'Iqbal',
      password: 'DeraigoFinance@2026',
      twoFactor: true,
    },
    {
      roleName: 'CONTENT_EDITOR',
      email: 'content@deraigo.pk',
      username: 'deraigo_content',
      firstName: 'Danish',
      lastName: 'Ali',
      password: 'DeraigoContent@2026',
      twoFactor: false,
    },
  ];

  const staffUsers: Array<Awaited<ReturnType<typeof prisma.user.create>>> = [];
  let adminUser: Awaited<ReturnType<typeof prisma.user.create>> | null = null;

  for (const def of staffDefs) {
    let staffUser = await prisma.user.findUnique({
      where: { email: def.email },
    });
    if (!staffUser) {
      const role = await prisma.role.findFirst({
        where: { name: def.roleName },
      });
      const passwordHash = await argon2.hash(def.password, {
        type: argon2.argon2id,
      });

      staffUser = await prisma.user.create({
        data: {
          email: def.email,
          username: def.username,
          password: passwordHash,
          type: 'STAFF',
          status: UserStatus.ACTIVE,
          isEmailVerified: true,
          emailVerifiedAt: new Date(),
          twoFactorEnabled: def.twoFactor,
          profile: {
            create: { firstName: def.firstName, lastName: def.lastName },
          },
          ...(role && { userRoles: { create: { roleId: role.id } } }),
        },
      });
    }
    staffUsers.push(staffUser);
    if (def.roleName === 'ADMIN') adminUser = staffUser;
  }

  if (!adminUser) {
    throw new Error(
      '[seedAuthAndSecurity] ADMIN staff user was not created — check 03-rbac.seed.ts ran first.',
    );
  }

  // ── TwoFactorAuth for roles flagged twoFactor: true (dummy secrets — dev/staging only) ──
  for (const def of staffDefs.filter((d) => d.twoFactor)) {
    const user = staffUsers.find((u) => u.email === def.email);
    if (!user) continue;

    const existing2fa = await prisma.twoFactorAuth.findUnique({
      where: { userId: user.id },
    });
    if (!existing2fa) {
      const backupCodes = await Promise.all(
        Array.from({ length: 5 }, () =>
          Math.random().toString(36).slice(2, 10),
        ).map((code) => argon2.hash(code, { type: argon2.argon2id })),
      );
      await prisma.twoFactorAuth.create({
        data: {
          userId: user.id,
          secret: 'JBSWY3DPEHPK3PXP-DEV-FAKE-SECRET', // dev/staging fake — encrypt for real use
          backupCodes,
          verifiedAt: new Date(),
        },
      });
    }
  }

  // ── BlockedIp ──
  const blockedIp = '203.0.113.77';
  const existingBlock = await prisma.blockedIp.findUnique({
    where: { ipAddress: blockedIp },
  });
  if (!existingBlock) {
    await prisma.blockedIp.create({
      data: {
        ipAddress: blockedIp,
        reason: 'Repeated failed login attempts (brute force pattern)',
        isActive: true,
      },
    });
  }

  // ── Per-user auth trail: Session, RefreshToken, LoginHistory, Device, ActivityLog ──
  const customers = await prisma.user.findMany({
    where: { type: 'CUSTOMER' },
    take: 4,
  });
  const allUsers = [...customers, ...staffUsers];

  for (const user of allUsers) {
    const existingSession = await prisma.session.findFirst({
      where: { userId: user.id },
    });
    if (existingSession) continue; // already seeded for this user

    const deviceId = `dev-${crypto.randomUUID().slice(0, 8)}`;
    const refreshTokenPlain = crypto.randomUUID();
    const surface =
      user.type === 'STAFF' ? LoginSurface.ADMIN : LoginSurface.CLIENT;

    const session = await prisma.session.create({
      data: {
        userId: user.id,
        refreshTokenHash: fakeHash(refreshTokenPlain),
        loginSurface: surface,
        loginMethod: LoginMethod.PASSWORD,
        deviceId,
        deviceName: 'Chrome on Windows',
        deviceType: DeviceType.DESKTOP,
        browser: 'Chrome',
        browserVersion: '128.0',
        os: 'Windows 11',
        platform: 'web',
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/128.0',
        ipAddress: '182.185.44.12',
        country: 'Pakistan',
        city: user.type === 'STAFF' ? 'Lahore' : 'Karachi',
        rememberMe: true,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    });

    await prisma.refreshToken.create({
      data: {
        userId: user.id,
        sessionId: session.id,
        tokenHash: fakeHash(refreshTokenPlain + ':rt'),
        expiresAt: session.expiresAt,
      },
    });

    await prisma.loginHistory.create({
      data: {
        userId: user.id,
        identifier: user.email,
        sessionId: session.id,
        method: LoginMethod.PASSWORD,
        surface,
        success: true,
        deviceType: 'DESKTOP',
        browser: 'Chrome',
        os: 'Windows 11',
        ipAddress: '182.185.44.12',
        country: 'Pakistan',
        city: user.type === 'STAFF' ? 'Lahore' : 'Karachi',
      },
    });

    // One failed attempt too, for realism
    await prisma.loginHistory.create({
      data: {
        userId: user.id,
        identifier: user.email,
        method: LoginMethod.PASSWORD,
        surface,
        success: false,
        failureReason: 'Incorrect password',
        ipAddress: '182.185.44.12',
        country: 'Pakistan',
      },
    });

    await prisma.device.upsert({
      where: { userId_deviceId: { userId: user.id, deviceId } },
      update: {},
      create: { userId: user.id, deviceId, deviceName: 'Chrome on Windows' },
    });

    await prisma.activityLog.create({
      data: {
        userId: user.id,
        activity: 'LOGIN',
        metadata: { surface },
        ipAddress: '182.185.44.12',
      },
    });
  }

  // ── AuditLog: a few admin actions ──
  const someProduct = await prisma.product.findFirst();
  const auditEntries: Array<{
    action: AuditAction;
    entity: string;
    entityId?: string;
    before?: object;
    after?: object;
  }> = [
    {
      action: AuditAction.CREATE,
      entity: 'Product',
      entityId: someProduct?.id,
      after: { status: 'ACTIVE' },
    },
    {
      action: AuditAction.UPDATE,
      entity: 'Setting',
      before: { maintenanceMode: false },
      after: { maintenanceMode: false },
    },
    { action: AuditAction.LOGIN, entity: 'User', entityId: adminUser.id },
  ];
  for (const entry of auditEntries) {
    await prisma.auditLog.create({
      data: {
        actorId: adminUser.id,
        action: entry.action,
        entity: entry.entity,
        entityId: entry.entityId,
        before: entry.before,
        after: entry.after,
        ipAddress: '182.185.44.12',
      },
    });
  }

  // ── EmailVerification + OtpLog samples ──
  const sampleUser = customers[0];
  if (sampleUser) {
    const existingVerification = await prisma.emailVerification.findFirst({
      where: { userId: sampleUser.id },
    });
    if (!existingVerification) {
      await prisma.emailVerification.create({
        data: {
          userId: sampleUser.id,
          email: sampleUser.email,
          token: crypto.randomUUID(),
          verified: true,
          verifiedAt: new Date(),
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        },
      });
    }

    const existingOtp = await prisma.otpLog.findFirst({
      where: { userId: sampleUser.id },
    });
    if (!existingOtp) {
      await prisma.otpLog.create({
        data: {
          userId: sampleUser.id,
          identifier: sampleUser.phone ?? sampleUser.email,
          purpose: OtpPurpose.LOGIN_2FA,
          status: OtpStatus.VERIFIED,
          attempts: 1,
          ipAddress: '182.185.44.12',
          expiresAt: new Date(Date.now() + 5 * 60 * 1000),
          verifiedAt: new Date(),
        },
      });
    }
  }

  logger.log(
    'Seeded ADMIN staff user, 2FA, blocked IP, sessions, refresh tokens, login history, devices, activity/audit logs, OTP & email verification.',
  );
}
