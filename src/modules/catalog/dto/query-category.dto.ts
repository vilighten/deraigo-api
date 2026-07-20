import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsEnum, IsOptional, IsString } from 'class-validator';
import { Type } from 'class-transformer';
import { CategoryStatus } from '../../../generated/prisma/client';

export class QueryCategoryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ enum: CategoryStatus })
  @IsOptional()
  @IsEnum(CategoryStatus)
  status?: CategoryStatus;

  @ApiPropertyOptional({ description: 'Only top-level (no parent)' })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  topLevelOnly?: boolean;
}
