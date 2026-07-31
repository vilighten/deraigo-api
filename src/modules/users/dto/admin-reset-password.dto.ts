import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

/**
 * Payload for PATCH /users/:id/password.
 * No current password required — admin is trusted via Roles guard.
 * All active sessions are invalidated as a side effect.
 */
export class AdminResetPasswordDto {
  @ApiProperty({ example: 'N3wStr0ng!Passw0rd' })
  @IsString()
  @MinLength(8)
  newPassword!: string;
}
