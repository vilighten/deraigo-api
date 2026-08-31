import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class CreateGiftCardDto {
  @ApiProperty({ example: 2000 })
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  initialValue!: number;

  @ApiPropertyOptional({
    description: '4-6 digit PIN — stored hashed, never returned in plaintext after creation',
  })
  @IsOptional()
  @IsString()
  pin?: string;

  @ApiPropertyOptional({ description: 'User id to issue this card to' })
  @IsOptional()
  @IsString()
  issuedToId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  expiresAt?: string;
}
