import { Logger } from '@nestjs/common';
import { PrismaClient, UserStatus } from '../../generated/prisma/client';
import * as argon2 from 'argon2';
import { ROLES } from './02-rbac.seed-data';

const logger = new Logger('seedSuperAdmin');

export async function seedSuperAdmin(prisma: PrismaClient): Promise<void> {
  const email = process.env.SUPER_ADMIN_EMAIL;
  const username = process.env.SUPER_ADMIN_USERNAME;
  const firstName = process.env.SUPER_ADMIN_FIRST_NAME ?? 'Super';
  const lastName = process.env.SUPER_ADMIN_LAST_NAME ?? 'Admin';
  const password = process.env.SUPER_ADMIN_PASSWORD;

  if (!email || !username || !password) {
    console.warn(
      '[seedSuperAdmin] SUPER_ADMIN_EMAIL / SUPER_ADMIN_USERNAME / SUPER_ADMIN_PASSWORD ' +
        'not set - skipping Super Admin creation.',
    );
    return;
  }

  const existing = await prisma.user.findFirst({
    where: {
      OR: [
        { email: email.toLowerCase() },
        { username: username.toLowerCase() },
      ],
    },
  });

  if (existing) {
    logger.log(`Super Admin already exists (${existing.email}) - skipping.`);
    return;
  }

  const superAdminRole = await prisma.role.findFirst({
    where: { name: ROLES.SUPER_ADMIN },
  });

  if (!superAdminRole) {
    throw new Error(
      '[seedSuperAdmin] SUPER_ADMIN role not found. Run seedRbac() before seedSuperAdmin().',
    );
  }

  const passwordHash = await argon2.hash(password, { type: argon2.argon2id });

  await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email: email.toLowerCase(),
        username: username.toLowerCase(),
        password: passwordHash,
        type: 'STAFF',
        isSuperAdmin: true,
        status: UserStatus.ACTIVE,
        isEmailVerified: true,
        emailVerifiedAt: new Date(),
        profile: {
          create: {
            firstName,
            lastName,
            avatarUrl: null,
          },
        },
      },
    });

    await tx.userRole.create({
      data: { userId: user.id, roleId: superAdminRole.id },
    });
  });

  logger.log(`Super Admin created successfully (${email}).`);
}
