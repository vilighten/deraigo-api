import { Module } from '@nestjs/common';
import { GiftCardController } from './gift-card.controller';
import { GiftCardService } from './gift-card.service';
import { GiftCardRepository } from './repository/gift-card.repository';

@Module({
  controllers: [GiftCardController],
  providers: [GiftCardService, GiftCardRepository],
  exports: [GiftCardService, GiftCardRepository],
})
export class GiftCardModule {}
