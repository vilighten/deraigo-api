import { Module } from '@nestjs/common';
import { BagController } from './bag.controller';
import { BagService } from './bag.service';
import { BagRepository } from './bag.repository';

@Module({
  controllers: [BagController],
  providers: [BagService, BagRepository],
})
export class BagModule {}
