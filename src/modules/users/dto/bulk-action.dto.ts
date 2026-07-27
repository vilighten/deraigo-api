import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsEnum,
  IsOptional,
  IsString,
  ArrayMinSize,
} from 'class-validator';
import { UserStatus } from '../../../generated/prisma/client';

export enum BulkAction {
  SUSPEND = 'SUSPEND',
  ACTIVATE = 'ACTIVATE',
  BAN = 'BAN',
  DELETE = 'DELETE',
  RESTORE = 'RESTORE',
}

export class BulkActionDto {
  @ApiProperty({ type: [String], example: ['uuid1', 'uuid2'] })
  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  ids!: string[];

  @ApiProperty({ enum: BulkAction })
  @IsEnum(BulkAction)
  action!: BulkAction;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  reason?: string;
}
