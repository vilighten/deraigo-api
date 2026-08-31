import { Module } from '@nestjs/common';
import { CollectionsController } from './collections.controller';
import { CollectionsService } from './collections.service';
import { CollectionRepository } from './repositories/collection.repository';

@Module({
  controllers: [CollectionsController],
  providers: [CollectionsService, CollectionRepository],
  exports: [CollectionsService],
})
export class CollectionsModule {}
