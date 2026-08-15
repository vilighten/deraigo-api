import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class RefreshTokenDto {
  // Optional kyunki agar refresh token httpOnly cookie mein aa raha hai
  // to body mein dobara bhejne ki zaroorat nahi.
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  refreshToken?: string;
}
