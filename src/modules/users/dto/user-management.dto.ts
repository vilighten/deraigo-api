import {
  ApiProperty,
  ApiPropertyOptional,
  PartialType,
  OmitType,
} from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsEmail,
  IsEnum,
  IsOptional,
  IsPhoneNumber,
  IsString,
  MaxLength,
  MinLength,
  Matches,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { UserStatus } from '../../../generated/prisma/client';

/**
 * Payload for POST /users — admin-created account.
 * User is marked ACTIVE and email-verified by default in the service.
 */
export class CreateUserDto {
  /**
   * Unique login handle. Normalised to lowercase + trimmed on input.
   * Only letters, numbers, dots and underscores allowed.
   */
  @ApiProperty({ example: 'jane_doe' })
  @IsString()
  @MinLength(3)
  @MaxLength(30)
  @Matches(/^[a-zA-Z0-9_.]+$/, {
    message: 'Username can only contain letters, numbers, dots and underscores',
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.toLowerCase().trim() : value,
  )
  username!: string;

  /** Unique email. Normalised to lowercase + trimmed on input. */
  @ApiProperty({ example: 'jane.doe@example.com' })
  @IsEmail()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.toLowerCase().trim() : value,
  )
  email!: string;

  /** Optional E.164 phone number (e.g. +923001234567). */
  @ApiPropertyOptional({ example: '+923001234567' })
  @IsOptional()
  @IsPhoneNumber()
  phone?: string;

  /** Plain-text password — hashed in the service before persistence. */
  @ApiProperty({ example: 'Str0ng!Passw0rd' })
  @IsString()
  @MinLength(8)
  password!: string;

  /**
   * Role names to assign on create.
   * Defaults to ['MEMBER'] when omitted or empty.
   */
  @ApiPropertyOptional({
    description: 'Role names to assign (defaults to MEMBER if omitted)',
    type: [String],
    example: ['MEMBER'],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  roleNames?: string[];
}

/**
 * Payload for PUT /users/:id.
 * All fields optional. password and roleNames are excluded —
 * those have dedicated endpoints.
 */
export class UpdateUserDto extends PartialType(
  OmitType(CreateUserDto, ['password', 'roleNames'] as const),
) {}

/**
 * Payload for PATCH /users/:id/status.
 * Reason is stored in the audit log for accountability.
 */
export class UpdateUserStatusDto {
  /** Target account status. */
  @ApiProperty({ enum: UserStatus })
  @IsEnum(UserStatus)
  status!: UserStatus;

  /** Internal note explaining why the status was changed. */
  @ApiPropertyOptional({
    description: 'Internal note / reason for the status change',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}

/**
 * Payload for POST /users/:id/roles.
 * Role must already exist in the system (validated in the service).
 */
export class AssignRoleDto {
  /** Exact role name, e.g. ADMIN, MEMBER, SUPPORT. */
  @ApiProperty({ example: 'ADMIN' })
  @IsString()
  roleName!: string;
}

/**
 * Payload for admin toggle of a user's two-factor authentication.
 */
export class Toggle2faAdminDto {
  /** true = enable 2FA, false = disable. */
  @ApiProperty({ example: false })
  @IsBoolean()
  enabled!: boolean;
}
