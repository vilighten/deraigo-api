import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional } from 'class-validator';

export class LogoutDto {
  @ApiPropertyOptional({
    description:
      'If true, revokes all sessions/refresh tokens for this user across every device',
    required: false,
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  allDevices?: boolean;
}
