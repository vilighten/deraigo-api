import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsEnum,
  IsOptional,
  IsString,
  ArrayMinSize,
  MaxLength,
} from 'class-validator';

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

  @ApiPropertyOptional({
    description: 'Optional reason stored in the audit log',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}
