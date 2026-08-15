import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateCustomerGroupDto {
  @ApiProperty({ example: 'VIP' })
  @IsString()
  @MaxLength(100)
  name!: string;

  @ApiPropertyOptional({ example: 'Top 1% spenders' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;
}
