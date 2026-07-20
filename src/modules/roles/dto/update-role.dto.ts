import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateRoleDto {
  @ApiPropertyOptional({ example: 'Updated description' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  description?: string;

  // Name is intentionally not editable - roles are referenced by name
  // throughout the codebase (guards, seeders); renaming would silently
  // break access checks. Delete and recreate instead if a rename is needed.
}
