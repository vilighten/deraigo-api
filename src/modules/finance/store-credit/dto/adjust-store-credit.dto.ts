import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import {
  StoreCreditSource,
  StoreCreditTransactionType,
} from '../../../../generated/prisma/client';

export class AdjustStoreCreditDto {
  @ApiProperty()
  @IsString()
  userId!: string;

  @ApiProperty({
    enum: StoreCreditTransactionType,
    description: 'ISSUED/ADJUSTED add to balance, REDEEMED/EXPIRED subtract',
  })
  @IsEnum(StoreCreditTransactionType)
  type!: StoreCreditTransactionType;

  @ApiProperty({
    enum: StoreCreditSource,
    default: StoreCreditSource.ADMIN_ADJUSTMENT,
  })
  @IsEnum(StoreCreditSource)
  source!: StoreCreditSource;

  @ApiProperty({ example: 500 })
  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  amount!: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(300)
  note?: string;

  @ApiPropertyOptional({ description: 'Optional expiry for this credit issuance' })
  @IsOptional()
  expiresAt?: Date;
}
