import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class CreateShippingZoneDto {
  @ApiProperty({ example: 'Lahore Zone' })
  @IsString()
  name!: string;

  @ApiProperty({ type: [String], example: ['Lahore', 'Kasur'] })
  @IsArray()
  @IsString({ each: true })
  cities!: string[];

  @ApiProperty({ example: 200 })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  charges!: number;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateShippingZoneDto extends PartialType(CreateShippingZoneDto) {}
