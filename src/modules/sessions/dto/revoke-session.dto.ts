import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class RevokeSessionDto {
  @ApiPropertyOptional({ example: 'Suspicious activity reported' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  reason?: string;
}
