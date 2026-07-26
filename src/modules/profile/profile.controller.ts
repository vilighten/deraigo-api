import { Body, Controller, Get, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ProfileService } from './profile.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UpdateAvatarDto } from './dto/update-avatar.dto';

@ApiTags('Profile')
@ApiBearerAuth('access-token')
@Controller({ path: 'profile', version: '1' })
export class ProfileController {
  constructor(private readonly profileService: ProfileService) {}

  @Get('me')
  @ApiOperation({ summary: "Get the current user's profile" })
  getMyProfile(@CurrentUser('sub') userId: string) {
    return this.profileService.getMyProfile(userId);
  }

  @Patch('me')
  @ApiOperation({ summary: "Update the current user's profile" })
  updateMyProfile(
    @CurrentUser('sub') userId: string,
    @Body() dto: UpdateProfileDto,
  ) {
    return this.profileService.updateMyProfile(userId, dto);
  }

  @Patch('me/avatar')
  @ApiOperation({ summary: "Update the current user's avatar" })
  updateAvatar(
    @CurrentUser('sub') userId: string,
    @Body() dto: UpdateAvatarDto,
  ) {
    return this.profileService.updateAvatar(userId, dto.avatarUrl);
  }
}
