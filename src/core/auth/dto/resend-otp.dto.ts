import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsEnum } from 'class-validator';
import { OTP_PURPOSE, type OtpPurposeType } from '../constants/auth.constants';

export class ResendOtpDto {
  @ApiProperty({ example: 'muzammal.saeed@example.com' })
  @IsEmail()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.toLowerCase().trim() : value,
  )
  email!: string;

  @ApiProperty({
    enum: Object.values(OTP_PURPOSE),
    example: OTP_PURPOSE.REGISTRATION,
  })
  @IsEnum(OTP_PURPOSE)
  purpose!: OtpPurposeType;
}
