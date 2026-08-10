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

/** Admin list segments — derived from relations, not a User.role */
export enum UserListType {
  ALL = 'all',
  CUSTOMER = 'customer', // no staff roles
  MEMBER = 'member', // ACTIVE | PENDING membership
  STAFF = 'staff', // has any UserRole
}

export class QueryUsersDto {
  @ApiPropertyOptional({
    enum: UserListType,
    default: UserListType.ALL,
    description: 'all | customer | member | staff',
  })
  @IsOptional()
  @IsEnum(UserListType)
  type?: UserListType = UserListType.ALL;

  @ApiPropertyOptional({
    description: 'Search by email, username or phone',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    description: 'Exact staff role name, e.g. ADMIN, SUPER_ADMIN',
  })
  @IsOptional()
  @IsString()
  role?: string;

  @ApiPropertyOptional({ enum: UserStatus })
  @IsOptional()
  @IsEnum(UserStatus)
  status?: UserStatus;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;

  @ApiPropertyOptional({ default: 'createdAt' })
  @IsOptional()
  @IsString()
  @IsIn(['createdAt', 'email', 'username', 'status', 'updatedAt'])
  sortBy?: string = 'createdAt';

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'desc' })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc' = 'desc';
}
