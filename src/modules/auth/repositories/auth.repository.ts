import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../../database/prisma/prisma.service';
import { OtpPurpose, OtpStatus, User } from '../../../generated/prisma/client';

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

  // ---------- Registration ----------

  async createUser(data: {
    email: string;
    username: string;
    firstName: string;
    lastName: string;
    passwordHash: string;
    bio?: string;
  }): Promise<User> {
    return this.prisma.executeInTransaction(async (tx) => {
      const memberRole = await tx.role.findFirst({ where: { name: 'MEMBER' } });

      const user = await tx.user.create({
        data: {
          email: data.email.toLowerCase(),
          username: data.username.toLowerCase(),
          firstName: data.firstName,
          lastName: data.lastName,
          password: data.passwordHash,
          isEmailVerified: true, // OTP already verified before this step
          emailVerifiedAt: new Date(),
        },
      });

      if (data.bio) {
        await tx.profile.create({
          data: { userId: user.id, bio: data.bio },
        });
      } else {
        await tx.profile.create({ data: { userId: user.id } });
      }

      if (memberRole) {
        await tx.userRole.create({
          data: { userId: user.id, roleId: memberRole.id },
        });
      }

      return user;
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
        userId: params.userId,
        identifier: params.identifier,
        purpose: params.purpose,
        expiresAt: params.expiresAt,
        status: OtpStatus.PENDING,
      },
    });
  }

  async markOtpVerified(
    identifier: string,
    purpose: OtpPurpose,
  ): Promise<void> {
    await this.prisma.otpLog.updateMany({
      where: { identifier, purpose, status: OtpStatus.PENDING },
      data: { status: OtpStatus.VERIFIED, verifiedAt: new Date() },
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
    deviceName?: string;
    browser?: string;
    os?: string;
    ipAddress?: string;
    userAgent?: string;
    expiresAt: Date;
  }) {
    return this.prisma.session.create({
      data: {
        userId: params.userId,
        refreshTokenHash: params.refreshTokenHash,
        deviceName: params.deviceName,
        browser: params.browser,
        os: params.os,
        ipAddress: params.ipAddress,
        userAgent: params.userAgent,
        expiresAt: params.expiresAt,
      },
    });
  }

  async findSessionById(id: string) {
    return this.prisma.session.findFirst({ where: { id, revoked: false } });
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

  async findActiveSessionsForUser(userId: string) {
    return this.prisma.session.findMany({
      where: { userId, revoked: false },
      orderBy: { lastActivityAt: 'desc' },
    });
  }

  // ---------- Login history ----------

  async recordLoginHistory(params: {
    userId?: string;
    identifier: string;
    sessionId?: string;
    success: boolean;
    failureReason?: string;
    ipAddress?: string;
    browser?: string;
    os?: string;
  }): Promise<void> {
    await this.prisma.loginHistory.create({
      data: {
        userId: params.userId,
        identifier: params.identifier,
        sessionId: params.sessionId,
        success: params.success,
        failureReason: params.failureReason,
        ipAddress: params.ipAddress,
        browser: params.browser,
        os: params.os,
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
