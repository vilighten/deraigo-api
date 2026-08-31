import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { WithdrawalStatus } from '../../../../generated/prisma/client';

export class ProcessWithdrawalDto {
  @ApiProperty({ enum: WithdrawalStatus })
  @IsEnum(WithdrawalStatus)
  status!: WithdrawalStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  rejectedReason?: string;
}
