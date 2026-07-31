import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class PermanentDeleteDto {
  @ApiPropertyOptional({ description: 'Type DELETE to confirm' })
  @IsOptional()
  @IsString()
  confirmation?: string;
}
