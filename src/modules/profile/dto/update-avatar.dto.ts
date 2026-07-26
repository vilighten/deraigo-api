import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, IsUrl } from 'class-validator';

export class UpdateAvatarDto {
  @ApiProperty({
    example: 'https://res.cloudinary.com/deraigo/image/upload/avatar.jpg',
  })
  @IsString()
  @IsNotEmpty()
  @IsUrl()
  avatarUrl!: string;
}
