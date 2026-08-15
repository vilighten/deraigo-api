import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Min,
} from 'class-validator';
import { StockMovementType } from '../../../generated/prisma/client';

export class AdjustStockDto {
  @ApiProperty()
  @IsUUID()
  variantId!: string;

  @ApiProperty({
    description: 'Signed delta. +10 restock, -3 damage/sale',
    example: 10,
  })
  @Type(() => Number)
  @IsInt()
  quantity!: number; // can be negative

  @ApiPropertyOptional({ enum: StockMovementType, default: 'ADJUSTMENT' })
  @IsOptional()
  @IsEnum(StockMovementType)
  type?: StockMovementType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  reason?: string;
}
