import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  MaxLength,
} from 'class-validator';
import { RefundMethod } from '../../../../generated/prisma/client';

export class CreateRefundDto {
  @ApiProperty()
  @IsString()
  orderId!: string;

  @ApiPropertyOptional({
    description:
      'Link this refund to a Return/RMA request. When provided, the return ' +
      'must already be RECEIVED/INSPECTED/RESTOCKED (i.e. the item physically ' +
      'came back) before a refund can be requested against it.',
  })
  @IsOptional()
  @IsUUID()
  returnRequestId?: string;

  @ApiProperty({ example: 500 })
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  amount!: number;

  @ApiProperty({ example: 'Item damaged in transit' })
  @IsString()
  @MaxLength(500)
  reason!: string;

  @ApiPropertyOptional({
    enum: RefundMethod,
    default: RefundMethod.ORIGINAL_PAYMENT,
  })
  @IsOptional()
  @IsEnum(RefundMethod)
  refundMethod?: RefundMethod;
}

export class ProcessRefundDto {
  @ApiProperty({ enum: ['APPROVED', 'REJECTED'] })
  @IsEnum(['APPROVED', 'REJECTED'])
  status!: 'APPROVED' | 'REJECTED';

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  rejectedReason?: string;
}
