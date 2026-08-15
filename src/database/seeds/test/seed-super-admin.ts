import { Logger } from '@nestjs/common';
import { PrismaClient } from '../../../generated/prisma/client';
import * as argon2 from 'argon2';

const logger = new Logger('seedSuperAdmin');

const ADMIN_EMAIL = 'admin@deraigo.pk';
const ADMIN_PASSWORD = 'Password@123';

/**
 * Ensures the single super-admin account exists and has SUPER_ADMIN role.
 * Idempotent — safe on every boot.
 */
export async function seedSuperAdmin(
  prisma: PrismaClient,
  roleIds?: Record<string, string>,
) {
  const passwordHash = await argon2.hash(ADMIN_PASSWORD, {
    type: argon2.argon2id,
  });

  const admin = await prisma.user.upsert({
    where: { email: ADMIN_EMAIL },
    update: {
      isSuperAdmin: true,
      status: 'ACTIVE',
      isEmailVerified: true,
      type: 'STAFF',
    },
    create: {
      username: 'admin',
      email: ADMIN_EMAIL,
      phone: '+923001234567',
      password: passwordHash,
      type: 'STAFF',
      isSuperAdmin: true,
      status: 'ACTIVE',
      isEmailVerified: true,
      emailVerifiedAt: new Date(),
      referralCode: 'ADMIN001',
      provider: 'LOCAL',
    },
  });

  // Profile
  const existingProfile = await prisma.profile.findUnique({
    where: { userId: admin.id },
  });
  if (!existingProfile) {
    await prisma.profile.create({
      data: {
        userId: admin.id,
        firstName: 'Deraigo',
        lastName: 'Admin',
        gender: 'MALE',
        timezone: 'Asia/Karachi',
        language: 'en',
      },
    });
  }

  // Role link
  let superAdminRoleId = roleIds?.SUPER_ADMIN;
  if (!superAdminRoleId) {
    const role = await prisma.role.findUnique({
      where: { name: 'SUPER_ADMIN' },
    });
    superAdminRoleId = role?.id;
  }
  if (superAdminRoleId) {
    await prisma.userRole.upsert({
      where: {
        userId_roleId: { userId: admin.id, roleId: superAdminRoleId },
      },
      update: {},
      create: { userId: admin.id, roleId: superAdminRoleId },
    });
  }

  logger.log(`Super admin ready: ${ADMIN_EMAIL} / ${ADMIN_PASSWORD}`);
  return admin;
}
