import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma/prisma.service';
import { BaseRepository } from '../../../database/base.repository';
import { Prisma, Profile } from '../../../generated/prisma/client';

@Injectable()
export class ProfileRepository extends BaseRepository<
  Profile,
  Prisma.ProfileDelegate
> {
  constructor(prisma: PrismaService) {
    super(prisma, prisma.profile);
  }

  async findByUserId(userId: string): Promise<Profile | null> {
    return this.prisma.profile.findUnique({
      where: { userId },
      include: { country: true, state: true, city: true },
    });
  }

  /**
   * Upserts the profile row and (if provided) the User's firstName/lastName
   * in a single transaction, since those live on two different tables.
   */
  async updateForUser(
    userId: string,
    params: {
      firstName?: string;
      lastName?: string;
      profileData: Prisma.ProfileUncheckedUpdateInput;
    },
  ) {
    return this.prisma.executeInTransaction(async (tx) => {
      if (params.firstName || params.lastName) {
        await tx.user.update({
          where: { id: userId },
          data: {
            firstName: params.firstName,
            lastName: params.lastName,
          },
        });
      }

      return tx.profile.upsert({
        where: { userId },
        update: params.profileData,
        create: {
          userId,
          ...params.profileData,
        } as Prisma.ProfileUncheckedCreateInput,
      });
    });
  }

  /**
   * Avatar User table mein store hota hai (common practice)
   */
  async updateAvatar(userId: string, avatarUrl: string) {
    return this.prisma.user.update({
      where: { id: userId },
      data: { avatarUrl },
      select: {
        id: true,
        avatarUrl: true,
        firstName: true,
        lastName: true,
      },
    });
  }
}
