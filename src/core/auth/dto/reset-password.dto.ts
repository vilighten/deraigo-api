import { ApiProperty } from '@nestjs/swagger';
import { IsString, Length, Matches, MinLength } from 'class-validator';
import { Transform } from 'class-transformer';
import { IsEmail } from 'class-validator';
import { Match } from '../validators/match.validator';

export class ResetPasswordDto {
  @ApiProperty({ example: 'muzammal.saeed@example.com' })
  @IsEmail()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.toLowerCase().trim() : value,
  )
  email!: string;

  @ApiProperty({ example: '123456' })
  @IsString()
  @Length(6, 6)
  otp!: string;

  @ApiProperty({ example: 'N3wStr0ng!Passw0rd' })
  @IsString()
  @MinLength(8)
  @Matches(/((?=.*\d)|(?=.*\W+))(?![.\n])(?=.*[A-Z])(?=.*[a-z]).*$/, {
    message:
      'Password must contain at least one uppercase letter, one lowercase letter, and one number or symbol',
  })
  newPassword!: string;

  @ApiProperty({ example: 'N3wStr0ng!Passw0rd' })
  @IsString()
  @Match('newPassword', { message: 'Passwords do not match' })
  confirmNewPassword!: string;
}
