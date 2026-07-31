import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

export class Toggle2faAdminDto {
  @ApiProperty({ example: false })
  @IsBoolean()
  enabled!: boolean;
}
