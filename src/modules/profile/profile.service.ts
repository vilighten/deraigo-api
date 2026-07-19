import { Injectable, NotFoundException } from '@nestjs/common';
import { ProfileRepository } from './repositories/profile.repository';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class ProfileService {
  constructor(private readonly profileRepository: ProfileRepository) {}

  async getMyProfile(userId: string) {
    const profile = await this.profileRepository.findByUserId(userId);
    if (!profile) throw new NotFoundException('Profile not found');
    return profile;
  }

  async updateMyProfile(userId: string, dto: UpdateProfileDto) {
    const { firstName, lastName, ...profileFields } = dto;

    return this.profileRepository.updateForUser(userId, {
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
  }

  async getProfileByUserId(userId: string) {
    return this.profileRepository.findByUserId(userId);
  }
}
