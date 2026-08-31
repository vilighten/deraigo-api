import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class RedeemGiftCardDto {
  @ApiProperty()
  @IsString()
  code!: string;

  @ApiPropertyOptional({ description: 'Required if the card has a PIN set' })
  @IsOptional()
  @IsString()
  pin?: string;

  @ApiProperty({ example: 500 })
  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  amount!: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  orderId?: string;
}
