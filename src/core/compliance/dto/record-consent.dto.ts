import { IsBoolean, IsEnum, IsOptional, IsString } from 'class-validator';
import { ConsentType } from '../../../generated/prisma/client';

export class RecordConsentDto {
  @IsEnum(ConsentType)
  type!: ConsentType;

  @IsBoolean()
  granted!: boolean;

  @IsOptional()
  @IsString()
  source?: string;
}
