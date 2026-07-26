import { Injectable, NotFoundException } from '@nestjs/common';
import { ProfileRepository } from './repositories/profile.repository';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { AuditLogService } from '../audit-logs/audit-log.service'; // apna actual path

@Injectable()
export class ProfileService {
  constructor(
    private readonly profileRepository: ProfileRepository,
    private readonly auditLogService: AuditLogService,
  ) {}

  async getMyProfile(userId: string) {
    const profile = await this.profileRepository.findByUserId(userId);
    if (!profile) throw new NotFoundException('Profile not found');
    return profile;
  }

  async updateMyProfile(
    userId: string,
    dto: UpdateProfileDto,
    actorId?: string,
  ) {
    const before = await this.profileRepository.findByUserId(userId);
    if (!before) throw new NotFoundException('Profile not found');

    const { firstName, lastName, ...profileFields } = dto;

    const updated = await this.profileRepository.updateForUser(userId, {
      firstName,
      lastName,
      profileData: {
        bio: profileFields.bio,
        gender: profileFields.gender,
        dob: profileFields.dob ? new Date(profileFields.dob) : undefined,
        cnic: profileFields.cnic,
        socialLinks: profileFields.socialLinks,
        timezone: profileFields.timezone,
        language: profileFields.language,
        countryId: profileFields.countryId,
        stateId: profileFields.stateId,
        cityId: profileFields.cityId,
      },
    });

    await this.auditLogService.log({
      actorId: actorId ?? userId,
      action: 'UPDATE',
      entity: 'Profile',
      entityId: userId,
      before: {
        bio: before.bio,
        gender: before.gender,
        dob: before.dob,
        cnic: before.cnic,
        timezone: before.timezone,
        language: before.language,
      },
      after: dto,
    });

    return updated;
  }

  async updateAvatar(userId: string, avatarUrl: string, actorId?: string) {
    const before = await this.profileRepository.findByUserId(userId);
    if (!before) throw new NotFoundException('Profile not found');

    const updated = await this.profileRepository.updateAvatar(
      userId,
      avatarUrl,
    );

    await this.auditLogService.log({
      actorId: actorId ?? userId,
      action: 'UPDATE',
      entity: 'Profile',
      entityId: userId,
      before: { avatarUrl: (before as any).avatarUrl },
      after: { avatarUrl },
    });

    return updated;
  }

  async getProfileByUserId(userId: string) {
    const profile = await this.profileRepository.findByUserId(userId);
    if (!profile) throw new NotFoundException('Profile not found');
    return profile;
  }
}
