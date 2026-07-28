import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsEnum,
  IsOptional,
  IsString,
  ArrayMinSize,
  MaxLength,
} from 'class-validator';

/**
 * Supported bulk actions for admin user management.
 * Maps 1:1 to the status transitions handled in UsersService.bulkAction().
 */
export enum BulkAction {
  SUSPEND = 'SUSPEND',
  ACTIVATE = 'ACTIVATE',
  BAN = 'BAN',
  DELETE = 'DELETE',
  RESTORE = 'RESTORE',
}

/**
 * Payload for POST /users/bulk.
 * Applies a single action to multiple users in one request.
 */
export class BulkActionDto {
  /** Target user IDs (at least one required). */
  @ApiProperty({ type: [String], example: ['uuid1', 'uuid2'] })
  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  ids!: string[];

  /** Action to apply to every id in the list. */
  @ApiProperty({ enum: BulkAction })
  @IsEnum(BulkAction)
  action!: BulkAction;

  /**
   * Optional reason stored in the audit log
   * (e.g. "policy violation", "inactive for 90 days").
   */
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}
