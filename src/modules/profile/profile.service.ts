import { Injectable, NotFoundException } from '@nestjs/common';
import { ProfileRepository } from './repositories/profile.repository';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { AuditLogService } from '../../core/audit-logs/audit-log.service';

@Injectable()
export class ProfileService {
  constructor(
    private readonly profileRepository: ProfileRepository,
    private readonly auditLogService: AuditLogService,
  ) {}

  /**
   * Returns the authenticated user's own profile.
   * Used by /me/profile endpoints.
   */
  async getMyProfile(userId: string) {
    const profile = await this.profileRepository.findByUserId(userId);
    if (!profile) throw new NotFoundException('Profile not found');
    return profile;
  }

  /**
   * Self-service profile update.
   * Actor defaults to the same user when not provided (normal client flow).
   */
  async updateMyProfile(
    userId: string,
    dto: UpdateProfileDto,
    actorId?: string,
  ) {
    return this.updateProfile(userId, dto, actorId ?? userId);
  }

  /**
   * Updates only the avatar URL.
   * Separated from full profile update so avatar upload can be atomic
   * and audited independently.
   */
  async updateAvatar(userId: string, avatarUrl: string, actorId?: string) {
    const before = await this.profileRepository.findByUserId(userId);
    // if (!before) throw new NotFoundException('Profile not found');

    const updated = await this.profileRepository.updateAvatar(
      userId,
      avatarUrl,
    );

    // Audit only the changed field to keep the log lean
    await this.auditLogService.log({
      actorId: actorId ?? userId,
      action: 'UPDATE',
      entity: 'Profile',
      entityId: userId,
      before: { avatarUrl: before?.avatarUrl ?? null },
      after: { avatarUrl },
    });

    return updated;
  }

  /**
   * Public / internal lookup by userId.
   * Throws if the profile row does not exist (user may be soft-deleted).
   */
  async getProfileByUserId(userId: string) {
    return this.profileRepository.findByUserId(userId);
    // if (!profile) throw new NotFoundException('Profile not found');
    // return profile;
  }

  // ─── Admin-scoped (User Management) ──────────────────────────────

  /**
   * Admin view of any user's profile.
   * Currently re-uses the same lookup; kept separate for future
   * permission / field-level filtering.
   */

  async getProfileForAdmin(userId: string) {
    return this.getProfileByUserId(userId);
  }

  /**
   * Admin-initiated profile update.
   * actorId is required so the audit log records who performed the change.
   */
  async updateProfileForAdmin(
    userId: string,
    dto: UpdateProfileDto,
    actorId: string,
  ) {
    return this.updateProfile(userId, dto, actorId);
  }

  // ─── Shared implementation ───────────────────────────────────────

  /**
   * Core profile update used by both self-service and admin flows.
   *
   * firstName / lastName live on the User model, while the rest of the
   * fields belong to the Profile model. The repository handles the
   * dual-table write in a single transaction.
   */
  private async updateProfile(
    userId: string,
    dto: UpdateProfileDto,
    actorId: string,
  ) {
    const before = await this.profileRepository.findByUserId(userId);
    if (!before) throw new NotFoundException('Profile not found');

    // Split DTO: name fields → User table, remaining → Profile table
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
      actorId,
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
      after: { ...dto },
    });

    return updated;
  }
}

/**
 * Updates only the avatar URL on the related Profile row.
 */

// async updateAvatar(id: string, avatarUrl: string, actorId?: string) {
//   await this.findById(id);
//   await this.usersRepository.updateAvatar(id, avatarUrl);

//   await this.auditLogService.log({
//     actorId,
//     action: 'UPDATE',
//     entity: 'User',
//     entityId: id,
//     after: { avatarUrl },
//   });

//   return this.findById(id);
// }
