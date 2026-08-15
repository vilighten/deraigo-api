import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';

export class SendBulkNotificationDto {
  @IsString()
  @MaxLength(100)
  title!: string;

  @IsString()
  @MaxLength(500)
  message!: string;

  @IsEnum(['ORDER_UPDATE', 'SYSTEM_ALERT', 'PROMOTION'])
  type!: string;

  @IsOptional()
  @IsString()
  targetRole?: string;

  @IsOptional()
  @IsString()
  redirectUrl?: string;
}
