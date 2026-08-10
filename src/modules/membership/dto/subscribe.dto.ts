import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { PaymentProvider } from '../../../generated/prisma/client';

export class SubscribeDto {
  @ApiPropertyOptional({
    enum: PaymentProvider,
    description:
      'Required when subscribing to a paid plan. Ignored for free plans.',
  })
  @IsOptional()
  @IsEnum(PaymentProvider)
  provider?: PaymentProvider;
}
