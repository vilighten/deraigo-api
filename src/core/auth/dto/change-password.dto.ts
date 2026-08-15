import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches, MinLength } from 'class-validator';
import { Match } from '../validators/match.validator';

export class ChangePasswordDto {
  @ApiProperty({ example: 'CurrentPassw0rd' })
  @IsString()
  currentPassword!: string;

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
