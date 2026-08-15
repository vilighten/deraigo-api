import { ApiProperty } from '@nestjs/swagger';
import { IsString, Length } from 'class-validator';

export class LoginVerifyOtpDto {
  @ApiProperty({
    description: 'Temporary login token issued after password check',
  })
  @IsString()
  loginToken!: string;

  @ApiProperty({ example: '123456' })
  @IsString()
  @Length(6, 6)
  otp!: string;
}
