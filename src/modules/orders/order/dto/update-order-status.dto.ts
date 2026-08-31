import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import {
  OrderTimelineStatus,
  ShippingStatus,
} from '../../../../generated/prisma/client';

export class UpdateOrderStatusDto {
  @ApiProperty({ enum: ShippingStatus })
  @IsEnum(ShippingStatus)
  shippingStatus!: ShippingStatus;

  @ApiProperty({ enum: OrderTimelineStatus })
  @IsEnum(OrderTimelineStatus)
  timelineStatus!: OrderTimelineStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  trackingNumber?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  courier?: string;
}
