import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { UserStatus } from '../../../generated/prisma/client';

/**
 * Query params for GET /users (admin list) and GET /users/export.
 * All fields are optional — sensible defaults are applied when omitted.
 */
export class QueryUsersDto {
  /**
   * Free-text search across username, email, phone, firstName, lastName.
   * Matching is case-insensitive.
   */
  @ApiPropertyOptional({
    description: 'Search by username, email, phone, firstName or lastName',
  })
  @IsOptional()
  @IsString()
  search?: string;

  /** Filter by exact role name (e.g. ADMIN, MEMBER). */
  @ApiPropertyOptional({ description: 'Role name, e.g. ADMIN, MEMBER' })
  @IsOptional()
  @IsString()
  role?: string;

  /** Filter by account status. Soft-deleted users are always excluded. */
  @ApiPropertyOptional({ enum: UserStatus })
  @IsOptional()
  @IsEnum(UserStatus)
  status?: UserStatus;

  /** Page number (1-based). Defaults to 1. */
  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  /**
   * Page size. Capped at 100 to prevent oversized queries.
   * Export endpoint overrides this internally (up to 10 000).
   */
  @ApiPropertyOptional({ default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;

  /** Column to sort by. Must be one of the allowed whitelist values. */
  @ApiPropertyOptional({
    default: 'createdAt',
    description: 'Sort field (createdAt, email, username, status, updatedAt)',
  })
  @IsOptional()
  @IsString()
  @IsIn(['createdAt', 'email', 'username', 'status', 'updatedAt'])
  sortBy?: string = 'createdAt';

  /** Sort direction. Defaults to newest-first. */
  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'desc' })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc' = 'desc';
}
