import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { BannerPosition } from '../../../generated/prisma/client';

export class CreateBannerDto {
  @ApiProperty({ example: 'Summer Sale' })
  @IsString()
  @MaxLength(100)
  title!: string;

  @ApiPropertyOptional({ example: 'Up to 50% off' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  subtitle?: string;

  @ApiProperty()
  @IsString()
  image!: string;

  @ApiPropertyOptional({ example: '/products?sale=true' })
  @IsOptional()
  @IsString()
  link?: string;

  @ApiProperty({ enum: BannerPosition, default: BannerPosition.HOME })
  @IsEnum(BannerPosition)
  position!: BannerPosition;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  endDate?: string;
}
