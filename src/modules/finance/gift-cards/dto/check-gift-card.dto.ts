import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class CheckGiftCardDto {
  @ApiProperty()
  @IsString()
  code!: string;

  @ApiPropertyOptional({ description: 'Required if the card has a PIN set' })
  @IsOptional()
  @IsString()
  pin?: string;
}
