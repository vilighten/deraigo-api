import { ApiProperty } from '@nestjs/swagger';
import { ArrayMinSize, IsArray, IsString } from 'class-validator';

/**
 * Used by PUT /users/:id/roles.
 * Replaces the user's entire role set with exactly this list.
 */
export class ReplaceRolesDto {
  @ApiProperty({ type: [String], example: ['ADMIN', 'INSIDER'] })
  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  roleNames!: string[];
}
