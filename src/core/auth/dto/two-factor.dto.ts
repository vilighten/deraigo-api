import { ApiProperty } from '@nestjs/swagger';
import { IsString, Length, MinLength } from 'class-validator';

export class ConfirmEnableTwoFactorDto {
  @ApiProperty({ example: '123456' })
  @IsString()
  @Length(6, 6)
  otp!: string;
}

export class DisableTwoFactorDto {
  @ApiProperty({ example: 'CurrentPassw0rd' })
  @IsString()
  @MinLength(8)
  password!: string;
}
