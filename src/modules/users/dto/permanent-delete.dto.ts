import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

/**
 * Optional body for DELETE /users/:id/permanent.
 * Caller may send confirmation: "DELETE" as an extra safety check
 * before the irreversible hard-delete runs.
 */
export class PermanentDeleteDto {
  /**
   * Must equal the string "DELETE" when the service enforces
   * explicit confirmation (optional at the DTO level).
   */
  @ApiPropertyOptional({ description: 'Type DELETE to confirm' })
  @IsOptional()
  @IsString()
  confirmation?: string;
}
