import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../../database/prisma/prisma.service';
import {
  OtpPurpose,
  OtpStatus,
  User,
  LoginMethod,
  LoginSurface,
} from '../../../generated/prisma/client';

import { ParsedDeviceInfo } from '../../../common/utils/device.util';

export interface UserWithAccess extends User {
  profile: {
    firstName: string;
    lastName: string;
    avatarUrl: string | null;
  } | null;
  userRoles: Array<{
    role: {
      name: string;
      rolePermissions: Array<{ permission: { name: string } }>;
    };
  }>;
}

// export const userWithAccessInclude = {
//   profile: { select: { firstName: true, lastName: true, avatarUrl: true } },
//   userRoles: {
//     include: {
//       role: {
//         include: { rolePermissions: { include: { permission: true } } },
//       },
//     },
//   },
// } satisfies Prisma.UserInclude;

export function flattenUserAccess(user: UserWithAccess): {
  roles: string[];
  permissions: string[];
} {
  const roles = user.userRoles.map((ur) => ur.role.name);
  const permissionsSet = new Set<string>();

  for (const ur of user.userRoles) {
    for (const rp of ur.role.rolePermissions) {
      permissionsSet.add(rp.permission.name);
    }
  }

  return { roles, permissions: Array.from(permissionsSet) };
}

@Injectable()
export class AuthRepository {
  constructor(private readonly prisma: PrismaService) {}

  // ---------- User lookups ----------

  async findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findFirst({
      where: { email: email.toLowerCase(), deletedAt: null },
    });
  }

  async findByUsername(username: string): Promise<User | null> {
    return this.prisma.user.findFirst({
      where: { username: username.toLowerCase(), deletedAt: null },
    });
  }

  async findByEmailOrUsername(identifier: string): Promise<User | null> {
    const normalized = identifier.toLowerCase().trim();
    return this.prisma.user.findFirst({
      where: {
        deletedAt: null,
        OR: [{ email: normalized }, { username: normalized }],
      },
    });
  }

  async findById(id: string): Promise<User | null> {
    return this.prisma.user.findFirst({ where: { id, deletedAt: null } });
  }

  async findByIdWithRoles(id: string): Promise<UserWithAccess | null> {
    return this.prisma.user.findFirst({
      where: { id, deletedAt: null },
      include: {
        profile: true,
        userRoles: {
          include: {
            role: {
              include: { rolePermissions: { include: { permission: true } } },
            },
          },
        },
      },
    }) as Promise<UserWithAccess | null>;
  }

  async isEmailTaken(email: string): Promise<boolean> {
    const count = await this.prisma.user.count({
      where: { email: email.toLowerCase() },
    });
    return count > 0;
  }

  async isUsernameTaken(username: string): Promise<boolean> {
    const count = await this.prisma.user.count({
      where: { username: username.toLowerCase() },
    });
    return count > 0;
  }

  async updateUser(
    userId: string,
    data: Partial<{ password: string; twoFactorEnabled: boolean }>,
  ): Promise<void> {
    await this.prisma.user.update({ where: { id: userId }, data });
  }

  // ---------- Registration ----------

  async createUser(params: {
    email: string;
    username: string;
    firstName: string;
    lastName: string;
    passwordHash: string;
  }): Promise<User & { profile: { firstName: string; lastName: string } }> {
    return this.prisma.executeInTransaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: params.email.toLowerCase(),
          username: params.username.toLowerCase(),
          password: params.passwordHash,
          isEmailVerified: true,
          emailVerifiedAt: new Date(),
        },
      });

      const profile = await tx.profile.create({
        data: {
          userId: user.id,
          firstName: params.firstName,
          lastName: params.lastName,
        },
      });

      const role = await tx.role.findFirst({ where: { name: 'MEMBER' } });
      if (!role) {
        throw new Error(
          'Default role "MEMBER" not found. Run the seeder first.',
        );
      }
      await tx.userRole.create({ data: { userId: user.id, roleId: role.id } });

      return {
        ...user,
        profile: { firstName: profile.firstName, lastName: profile.lastName },
      };
    });
  }

  // ---------- OTP audit log (OtpLog model) ----------

  async createOtpLog(params: {
    userId?: string;
    identifier: string;
    purpose: OtpPurpose;
    expiresAt: Date;
  }): Promise<void> {
    await this.prisma.otpLog.create({
      data: {
        userId: params.userId ?? undefined,
        identifier: params.identifier,
        purpose: params.purpose,
        expiresAt: params.expiresAt,
        status: OtpStatus.PENDING,
      },
    });
  }

  async markLatestOtpLog(
    identifier: string,
    purpose: OtpPurpose,
    status: OtpStatus,
  ): Promise<void> {
    const latest = await this.prisma.otpLog.findFirst({
      where: { identifier, purpose },
      orderBy: { createdAt: 'desc' },
    });

    if (!latest) return;

    await this.prisma.otpLog.update({
      where: { id: latest.id },
      data: {
        status,
        verifiedAt: status === OtpStatus.VERIFIED ? new Date() : undefined,
      },
    });
  }

  // ---------- Password ----------

  async updatePassword(userId: string, passwordHash: string): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: { password: passwordHash, passwordChangedAt: new Date() },
    });
  }

  // ---------- 2FA ----------

  async setTwoFactorEnabled(userId: string, enabled: boolean): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: { twoFactorEnabled: enabled },
    });
  }

  // ---------- Sessions ----------

  async createSession(params: {
    userId: string;
    refreshTokenHash: string;
    device: ParsedDeviceInfo;
    expiresAt: Date;
    rememberMe?: boolean;
    loginSurface?: LoginSurface;
    loginMethod?: LoginMethod;
  }) {
    return this.prisma.session.create({
      data: {
        userId: params.userId,
        refreshTokenHash: params.refreshTokenHash,
        deviceName: params.device.deviceName,
        deviceType: params.device.deviceType,
        browser: params.device.browser,
        browserVersion: params.device.browserVersion,
        os: params.device.operatingSystem,
        platform: params.device.platform,
        userAgent: params.device.userAgent,
        ipAddress: params.device.ipAddress,
        expiresAt: params.expiresAt,
        rememberMe: params.rememberMe ?? false,
        loginSurface: params.loginSurface ?? LoginSurface.CLIENT,
        loginMethod: params.loginMethod ?? LoginMethod.PASSWORD,
      },
    });
  }

  async findSessionById(sessionId: string) {
    return this.prisma.session.findFirst({ where: { id: sessionId } });
  }

  async findActiveSessionsForUser(userId: string) {
    return this.prisma.session.findMany({
      where: { userId, revoked: false },
      orderBy: { lastActivityAt: 'desc' },
    });
  }

  async revokeSession(id: string, reason?: string): Promise<void> {
    await this.prisma.session.update({
      where: { id },
      data: { revoked: true, revokedAt: new Date(), revokedReason: reason },
    });
  }

  async revokeAllSessionsForUser(userId: string): Promise<void> {
    await this.prisma.session.updateMany({
      where: { userId, revoked: false },
      data: { revoked: true, revokedAt: new Date() },
    });
  }

  // ---------- Refresh token ----------

  async createRefreshToken(params: {
    userId: string;
    tokenHash: string;
    sessionId: string;
    expiresAt: Date;
  }) {
    return this.prisma.refreshToken.create({
      data: {
        userId: params.userId,
        tokenHash: params.tokenHash,
        sessionId: params.sessionId,
        expiresAt: params.expiresAt,
      },
    });
  }

  async revokeRefreshToken(id: string): Promise<void> {
    await this.prisma.refreshToken.update({
      where: { id },
      data: { revoked: true, revokedAt: new Date() },
    });
  }

  async revokeAllRefreshTokensForUser(userId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revoked: false },
      data: { revoked: true, revokedAt: new Date() },
    });
  }

  async findActiveRefreshTokenBySession(sessionId: string) {
    return this.prisma.refreshToken.findFirst({
      where: {
        sessionId,
        revoked: false,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  // ---------- Login history ----------

  async recordLoginHistory(params: {
    userId?: string;
    identifier: string;
    sessionId?: string;
    success: boolean;
    failureReason?: string;
    device: ParsedDeviceInfo;
    method?: LoginMethod;
    surface?: LoginSurface;
  }): Promise<void> {
    await this.prisma.loginHistory.create({
      data: {
        userId: params.userId ?? undefined,
        identifier: params.identifier,
        sessionId: params.sessionId,
        success: params.success,
        failureReason: params.failureReason,
        deviceType: params.device.deviceType,
        browser: params.device.browser,
        os: params.device.operatingSystem,
        ipAddress: params.device.ipAddress,
        method: params.method ?? LoginMethod.PASSWORD,
        surface: params.surface ?? LoginSurface.CLIENT,
      },
    });
  }

  async findLoginHistoryForUser(userId: string, take = 20) {
    return this.prisma.loginHistory.findMany({
      where: { userId },
      orderBy: { loginAt: 'desc' },
      take,
    });
  }
}
