import { Module } from '@nestjs/common';
import { BrandsController } from './brands.controller';
import { BrandsService } from './brands.service';
import { BrandRepository } from './repositories/brand.repository';

@Module({
  controllers: [BrandsController],
  providers: [BrandsService, BrandRepository],
  exports: [BrandsService],
})
export class BrandsModule {}
