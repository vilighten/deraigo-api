import { Body, Controller, Get, Param, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../core/auth/decorators/current-user.decorator';
import { Roles } from '../../core/rbac/decorators/roles.decorator';
import { ProfileService } from './profile.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UpdateAvatarDto } from './dto/update-avatar.dto';

/**
 * Profile endpoints.
 *
 * Two scopes:
 *  - Self-service  → /profile/me/*
 *  - Admin         → /profile/:userId/*
 *
 * Literal "me" routes are declared first so NestJS does not treat
 * the string "me" as a :userId parameter.
 */

@ApiTags('Profile')
@ApiBearerAuth('access-token')
@Controller({ path: 'profile', version: '1' })
export class ProfileController {
  constructor(private readonly profileService: ProfileService) {}

  // ─── Self-service ────────────────────────────────────────────────

  /**
   * Returns the authenticated user's own profile.
   */
  @Get('me')
  @ApiOperation({ summary: "Get the current user's profile" })
  getMyProfile(@CurrentUser('sub') userId: string) {
    return this.profileService.getMyProfile(userId);
  }

  /**
   * Self-service profile update (name + profile fields).
   * Actor is inferred from the JWT; no separate actorId needed.
   */
  @Patch('me')
  @ApiOperation({ summary: "Update the current user's profile" })
  updateMyProfile(
    @CurrentUser('sub') userId: string,
    @Body() dto: UpdateProfileDto,
  ) {
    return this.profileService.updateMyProfile(userId, dto);
  }

  /**
   * Updates only the avatar URL for the authenticated user.
   * Kept as a separate endpoint so avatar upload can be atomic.
   */
  @Patch('me/avatar')
  @ApiOperation({ summary: "Update the current user's avatar" })
  updateMyAvatar(
    @CurrentUser('sub') userId: string,
    @Body() dto: UpdateAvatarDto,
  ) {
    return this.profileService.updateAvatar(userId, dto.avatarUrl);
  }

  // ─── Admin-scoped (User Management) ──────────────────────────────
  // :userId routes must come after the literal "me" routes above,
  // otherwise NestJS would try to match "me" as a :userId param.

  /**
   * Admin view of any user's profile.
   * Restricted to SUPER_ADMIN / ADMIN roles.
   */
  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Get(':userId')
  @ApiOperation({ summary: "Get a specific user's profile (admin)" })
  getProfileForAdmin(@Param('userId') userId: string) {
    return this.profileService.getProfileForAdmin(userId);
  }

  /**
   * Admin-initiated profile update.
   * actorId is taken from the JWT so the audit log records who made the change.
   */
  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Patch(':userId')
  @ApiOperation({ summary: "Update a specific user's profile (admin)" })
  updateProfileForAdmin(
    @Param('userId') userId: string,
    @Body() dto: UpdateProfileDto,
    @CurrentUser('sub') actorId: string,
  ) {
    return this.profileService.updateProfileForAdmin(userId, dto, actorId);
  }

  /**
   * Admin avatar update for any user.
   * Passes actorId so the change is attributed correctly in the audit log.
   */
  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Patch(':userId/avatar')
  @ApiOperation({ summary: "Update a specific user's avatar (admin)" })
  updateAvatarForAdmin(
    @Param('userId') userId: string,
    @Body() dto: UpdateAvatarDto,
    @CurrentUser('sub') actorId: string,
  ) {
    return this.profileService.updateAvatar(userId, dto.avatarUrl, actorId);
  }
}
