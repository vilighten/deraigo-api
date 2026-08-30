import { Logger } from '@nestjs/common';
import * as crypto from 'crypto';
import * as argon2 from 'argon2';
import {
  PrismaClient,
  UserStatus,
  LoginMethod,
  LoginSurface,
  DeviceType,
  OtpPurpose,
  OtpStatus,
} from '../../generated/prisma/client';
import { ROLES } from './data/rbac';

const logger = new Logger('seedSuperAdmin');

function fakeHash(input: string): string {
  return crypto.createHash('sha256').update(input).digest('hex');
}

/**
 * Ensures Super Admin exists with FULL related rows:
 *   User, Profile, UserRole,
 *   TwoFactorAuth, Session, RefreshToken, LoginHistory, Device,
 *   ActivityLog, EmailVerification, OtpLog,
 *   NotificationPreference, UserPreference
 *
 * Idempotent: safe to re-run. Missing side-tables are backfilled
 * even if the User row already exists.
 */
export async function seedSuperAdmin(prisma: PrismaClient): Promise<void> {
  const email = process.env.SUPER_ADMIN_EMAIL;
  const username = process.env.SUPER_ADMIN_USERNAME;
  const firstName = process.env.SUPER_ADMIN_FIRST_NAME ?? 'Super';
  const lastName = process.env.SUPER_ADMIN_LAST_NAME ?? 'Admin';
  const password = process.env.SUPER_ADMIN_PASSWORD;
  // Optional: set SUPER_ADMIN_2FA=true to enable 2FA row for this user
  const enable2fa =
    (process.env.SUPER_ADMIN_2FA ?? 'true').toLowerCase() === 'true';

  if (!email || !username || !password) {
    console.warn(
      '[seedSuperAdmin] SUPER_ADMIN_EMAIL / USERNAME / PASSWORD not set - skipping.',
    );
    return;
  }

  const superAdminRole = await prisma.role.findFirst({
    where: { name: ROLES.SUPER_ADMIN },
  });
  if (!superAdminRole) {
    throw new Error(
      '[seedSuperAdmin] SUPER_ADMIN role not found. Run seedRbac() first.',
    );
  }

  // ── 1. User (+ profile + role) ──────────────────────────────────────────
  let user = await prisma.user.findFirst({
    where: {
      OR: [
        { email: email.toLowerCase() },
        { username: username.toLowerCase() },
      ],
    },
    include: { profile: true, wallet: true },
  });

  if (!user) {
    const passwordHash = await argon2.hash(password, { type: argon2.argon2id });

    user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          email: email.toLowerCase(),
          username: username.toLowerCase(),
          password: passwordHash,
          type: 'STAFF',
          isSuperAdmin: true,
          status: UserStatus.ACTIVE,
          isEmailVerified: true,
          emailVerifiedAt: new Date(),
          twoFactorEnabled: enable2fa,
          profile: {
            create: {
              firstName,
              lastName,
              avatarUrl: null,
              timezone: 'Asia/Karachi',
              language: 'en',
            },
          },
          notificationPreference: { create: {} },
          userPreference: {
            create: { currency: 'PKR', locale: 'en-PK', language: 'en' },
          },
        },
        include: { profile: true, wallet: true },
      });

      await tx.userRole.create({
        data: { userId: created.id, roleId: superAdminRole.id },
      });

      return created;
    });

    logger.log(`Super Admin user created (${email}).`);
  } else {
    // Ensure flags / role / prefs exist on re-run
    if (!user.isSuperAdmin || user.status !== UserStatus.ACTIVE) {
      await prisma.user.update({
        where: { id: user.id },
        data: {
          isSuperAdmin: true,
          status: UserStatus.ACTIVE,
          isEmailVerified: true,
          emailVerifiedAt: user.emailVerifiedAt ?? new Date(),
          twoFactorEnabled: enable2fa,
          type: 'STAFF',
        },
      });
    }

    const hasRole = await prisma.userRole.findFirst({
      where: { userId: user.id, roleId: superAdminRole.id },
    });
    if (!hasRole) {
      await prisma.userRole.create({
        data: { userId: user.id, roleId: superAdminRole.id },
      });
    }

    if (!user.profile) {
      await prisma.profile.create({
        data: {
          userId: user.id,
          firstName,
          lastName,
          timezone: 'Asia/Karachi',
          language: 'en',
        },
      });
    }

    const hasNotifPref = await prisma.notificationPreference.findUnique({
      where: { userId: user.id },
    });
    if (!hasNotifPref) {
      await prisma.notificationPreference.create({ data: { userId: user.id } });
    }

    const hasUserPref = await prisma.userPreference.findUnique({
      where: { userId: user.id },
    });
    if (!hasUserPref) {
      await prisma.userPreference.create({
        data: {
          userId: user.id,
          currency: 'PKR',
          locale: 'en-PK',
          language: 'en',
        },
      });
    }

    logger.log(
      `Super Admin already exists (${user.email}) — backfilling related rows if missing.`,
    );
  }

  // ── 2. TwoFactorAuth ────────────────────────────────────────────────────
  if (enable2fa) {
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
          // DEV ONLY — replace / encrypt in production
          secret: 'JBSWY3DPEHPK3PXP-DEV-FAKE-SECRET',
          backupCodes,
          verifiedAt: new Date(),
        },
      });

      await prisma.user.update({
        where: { id: user.id },
        data: { twoFactorEnabled: true },
      });

      logger.log('TwoFactorAuth created for Super Admin.');
    }
  }

  // ── 3. Session + RefreshToken ───────────────────────────────────────────
  let session = await prisma.session.findFirst({
    where: { userId: user.id, revoked: false },
  });

  if (!session) {
    const deviceId = `dev-super-${crypto.randomUUID().slice(0, 8)}`;
    const refreshTokenPlain = crypto.randomUUID();
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    session = await prisma.session.create({
      data: {
        userId: user.id,
        refreshTokenHash: fakeHash(refreshTokenPlain),
        loginSurface: LoginSurface.ADMIN,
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
        city: 'Lahore',
        rememberMe: true,
        expiresAt,
      },
    });

    await prisma.refreshToken.create({
      data: {
        userId: user.id,
        sessionId: session.id,
        tokenHash: fakeHash(refreshTokenPlain + ':rt'),
        expiresAt,
      },
    });

    // Device
    await prisma.device.upsert({
      where: { userId_deviceId: { userId: user.id, deviceId } },
      update: { lastSeenAt: new Date() },
      create: {
        userId: user.id,
        deviceId,
        deviceName: 'Chrome on Windows',
      },
    });

    logger.log('Session + RefreshToken + Device created for Super Admin.');
  }

  // ── 4. LoginHistory (success + one failed for realism) ──────────────────
  const hasLoginHistory = await prisma.loginHistory.findFirst({
    where: { userId: user.id },
  });
  if (!hasLoginHistory) {
    await prisma.loginHistory.create({
      data: {
        userId: user.id,
        identifier: user.email,
        sessionId: session.id,
        method: LoginMethod.PASSWORD,
        surface: LoginSurface.ADMIN,
        success: true,
        deviceType: 'DESKTOP',
        browser: 'Chrome',
        os: 'Windows 11',
        ipAddress: '182.185.44.12',
        country: 'Pakistan',
        city: 'Lahore',
      },
    });
    await prisma.loginHistory.create({
      data: {
        userId: user.id,
        identifier: user.email,
        method: LoginMethod.PASSWORD,
        surface: LoginSurface.ADMIN,
        success: false,
        failureReason: 'Incorrect password',
        ipAddress: '182.185.44.12',
        country: 'Pakistan',
      },
    });
  }

  // ── 5. ActivityLog ──────────────────────────────────────────────────────
  const hasActivity = await prisma.activityLog.findFirst({
    where: { userId: user.id, activity: 'LOGIN' },
  });
  if (!hasActivity) {
    await prisma.activityLog.create({
      data: {
        userId: user.id,
        activity: 'LOGIN',
        metadata: { surface: LoginSurface.ADMIN },
        ipAddress: '182.185.44.12',
      },
    });
  }

  // ── 6. EmailVerification ────────────────────────────────────────────────
  const hasEmailVer = await prisma.emailVerification.findFirst({
    where: { userId: user.id },
  });
  if (!hasEmailVer) {
    await prisma.emailVerification.create({
      data: {
        userId: user.id,
        email: user.email,
        token: crypto.randomUUID(),
        verified: true,
        verifiedAt: new Date(),
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });
  }

  // ── 7. OtpLog (sample verified 2FA OTP) ─────────────────────────────────
  const hasOtp = await prisma.otpLog.findFirst({
    where: { userId: user.id },
  });
  if (!hasOtp) {
    await prisma.otpLog.create({
      data: {
        userId: user.id,
        identifier: user.email,
        purpose: OtpPurpose.LOGIN_2FA,
        status: OtpStatus.VERIFIED,
        attempts: 1,
        ipAddress: '182.185.44.12',
        expiresAt: new Date(Date.now() + 5 * 60 * 1000),
        verifiedAt: new Date(),
      },
    });
  }

  logger.log(`Super Admin fully seeded (${user.email}).`);
}
