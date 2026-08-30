import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma/prisma.service';
import { BaseRepository } from '../../../database/repository/base.repository';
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
   * Upserts the profile row (including firstName/lastName which live on Profile model).
   */
  async updateForUser(
    userId: string,
    params: {
      firstName?: string;
      lastName?: string;
      profileData: Prisma.ProfileUncheckedUpdateInput;
    },
  ) {
    const dataToUpdate: Prisma.ProfileUncheckedUpdateInput = {
      ...params.profileData,
      ...(params.firstName !== undefined && { firstName: params.firstName }),
      ...(params.lastName !== undefined && { lastName: params.lastName }),
    };

    const dataToCreate: Prisma.ProfileUncheckedCreateInput = {
      ...(params.profileData as Prisma.ProfileUncheckedCreateInput),
      userId,
      firstName: params.firstName ?? '',
      lastName: params.lastName ?? '',
    };

    return this.prisma.profile.upsert({
      where: { userId },
      update: dataToUpdate,
      create: dataToCreate,
      include: { country: true, state: true, city: true },
    });
  }

  /**
   * Avatar Profile table mein store hota hai.
   */
  async updateAvatar(userId: string, avatarUrl: string) {
    return this.prisma.profile.upsert({
      where: { userId },
      update: { avatarUrl },
      create: {
        userId,
        firstName: '',
        lastName: '',
        avatarUrl,
      },
      select: {
        id: true,
        userId: true,
        avatarUrl: true,
        firstName: true,
        lastName: true,
      },
    });
  }
}
