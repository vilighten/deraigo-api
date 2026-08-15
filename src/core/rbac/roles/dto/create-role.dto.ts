import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

export class CreateRoleDto {
  @ApiProperty({ example: 'INSIDER_SENIOR' })
  @IsString()
  @MaxLength(50)
  @Matches(/^[A-Z0-9_]+$/, {
    message:
      'Role name must be UPPER_SNAKE_CASE (letters, numbers, underscores only)',
  })
  name!: string;

  @ApiPropertyOptional({ example: 'Senior insider with extended read access' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  description?: string;

  @ApiPropertyOptional({
    description: 'Permission names to attach on creation',
    type: [String],
    example: ['products.read', 'orders.read'],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  permissionNames?: string[];
}
