import { IsBoolean, IsOptional, IsString, Matches } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateNotificationPreferencesDto {
  // ---- Channel master switches ----

  @ApiPropertyOptional({
    description: 'Enable email notifications',
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  emailEnabled?: boolean;

  @ApiPropertyOptional({
    description: 'Enable SMS notifications',
    example: false,
  })
  @IsOptional()
  @IsBoolean()
  smsEnabled?: boolean;

  @ApiPropertyOptional({
    description: 'Enable push notifications',
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  pushEnabled?: boolean;

  @ApiPropertyOptional({
    description: 'Enable in-app notifications',
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  inAppEnabled?: boolean;

  // ---- Per-type toggles ----

  @ApiPropertyOptional({ description: 'Order status update notifications' })
  @IsOptional()
  @IsBoolean()
  orderUpdates?: boolean;

  @ApiPropertyOptional({ description: 'Marketing/promotion notifications' })
  @IsOptional()
  @IsBoolean()
  promotions?: boolean;

  @ApiPropertyOptional({ description: 'Wallet credit/debit alerts' })
  @IsOptional()
  @IsBoolean()
  walletAlerts?: boolean;

  @ApiPropertyOptional({ description: 'Support ticket reply notifications' })
  @IsOptional()
  @IsBoolean()
  supportReplies?: boolean;

  @ApiPropertyOptional({
    description: 'Membership/points activity notifications',
  })
  @IsOptional()
  @IsBoolean()
  membershipAlerts?: boolean;

  // ---- Quiet hours ----

  @ApiPropertyOptional({
    description: 'Enable quiet hours (suppress non-urgent pushes)',
  })
  @IsOptional()
  @IsBoolean()
  quietHoursEnabled?: boolean;

  @ApiPropertyOptional({
    description: '24h "HH:mm" start time',
    example: '22:00',
  })
  @IsOptional()
  @IsString()
  @Matches(/^([01]\d|2[0-3]):([0-5]\d)$/, {
    message: 'quietHoursStart must be HH:mm (24h)',
  })
  quietHoursStart?: string;

  @ApiPropertyOptional({
    description: '24h "HH:mm" end time',
    example: '08:00',
  })
  @IsOptional()
  @IsString()
  @Matches(/^([01]\d|2[0-3]):([0-5]\d)$/, {
    message: 'quietHoursEnd must be HH:mm (24h)',
  })
  quietHoursEnd?: string;
}
