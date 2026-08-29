import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { NotificationType } from '../../../generated/prisma/client';

export class SendBulkNotificationDto {
  @ApiProperty({ maxLength: 100 })
  @IsString()
  @MaxLength(100)
  title!: string;

  @ApiProperty({ maxLength: 500 })
  @IsString()
  @MaxLength(500)
  message!: string;

  @ApiProperty({ enum: NotificationType })
  @IsEnum(NotificationType)
  type!: NotificationType;

  @ApiPropertyOptional({
    description:
      'Staff Role name to target (mutually exclusive with targetAudience)',
    example: 'ADMIN',
  })
  @IsOptional()
  @IsString()
  targetRole?: string;

  @ApiPropertyOptional({
    description:
      'Customer segment to target (mutually exclusive with targetRole)',
    enum: ['ALL_CUSTOMERS', 'ACTIVE_MEMBERS'],
  })
  @IsOptional()
  @IsIn(['ALL_CUSTOMERS', 'ACTIVE_MEMBERS'])
  targetAudience?: 'ALL_CUSTOMERS' | 'ACTIVE_MEMBERS';

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  redirectUrl?: string;
}
