import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString, Matches, MinLength } from 'class-validator';

export class CheckUsernameDto {
  @ApiProperty({ example: 'jane_doe' })
  @IsString()
  @MinLength(3)
  @Matches(/^[a-zA-Z0-9_.]+$/)
  @Transform(({ value }) =>
    typeof value === 'string' ? value.toLowerCase().trim() : value,
  )
  username!: string;
}
