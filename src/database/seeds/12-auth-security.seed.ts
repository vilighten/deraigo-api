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
import { STAFF_DEFS } from './data/staff';

const logger = new Logger('seedAuthSecurity');

function fakeHash(input: string): string {
  return crypto.createHash('sha256').update(input).digest('hex');
}

export async function seedAuthAndSecurity(prisma: PrismaClient): Promise<void> {
  const staffUsers: Array<Awaited<ReturnType<typeof prisma.user.create>>> = [];
  let adminUser: Awaited<ReturnType<typeof prisma.user.create>> | null = null;

  for (const def of STAFF_DEFS) {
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
      '[seedAuthAndSecurity] ADMIN staff missing — run 03 first.',
    );
  }

  for (const def of STAFF_DEFS.filter((d) => d.twoFactor)) {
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
          secret: 'JBSWY3DPEHPK3PXP-DEV-FAKE-SECRET',
          backupCodes,
          verifiedAt: new Date(),
        },
      });
    }
  }

  const blockedIp = '203.0.113.77';
  if (
    !(await prisma.blockedIp.findUnique({ where: { ipAddress: blockedIp } }))
  ) {
    await prisma.blockedIp.create({
      data: {
        ipAddress: blockedIp,
        reason: 'Repeated failed login attempts (brute force pattern)',
        isActive: true,
      },
    });
  }

  const customers = await prisma.user.findMany({
    where: { type: 'CUSTOMER' },
    take: 4,
  });
  const allUsers = [...customers, ...staffUsers];

  for (const user of allUsers) {
    if (await prisma.session.findFirst({ where: { userId: user.id } }))
      continue;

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

  const someProduct = await prisma.product.findFirst();
  for (const entry of [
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
  ]) {
    await prisma.auditLog.create({
      data: {
        actorId: adminUser.id,
        action: entry.action,
        entity: entry.entity,
        entityId: entry.entityId,
        before: (entry as any).before,
        after: (entry as any).after,
        ipAddress: '182.185.44.12',
      },
    });
  }

  const sampleUser = customers[0];
  if (sampleUser) {
    if (
      !(await prisma.emailVerification.findFirst({
        where: { userId: sampleUser.id },
      }))
    ) {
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
    if (
      !(await prisma.otpLog.findFirst({ where: { userId: sampleUser.id } }))
    ) {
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
    'Seeded staff, 2FA, sessions, tokens, login history, devices, audit, OTP.',
  );
}
