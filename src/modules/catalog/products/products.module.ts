import { Module } from '@nestjs/common';
import { ProductController } from './product.controller';
import { ProductService } from './product.service';
import { ProductRepository } from './repositories/product.repository';
import { ProductImagesController } from './product-images.controller';
import { ProductImagesService } from './product-images.service';
import { ProductImageRepository } from './repositories/product-image.repository';
import { BrandsModule } from '../brands/brands.module';
import { CategoryModule } from '../categories/category.module';
import { TagsModule } from '../tags/tags.module';
import { AttributesModule } from '../attributes/attributes.module';

@Module({
  imports: [BrandsModule, CategoryModule, TagsModule, AttributesModule],
  controllers: [ProductController, ProductImagesController],
  providers: [
    ProductService,
    ProductRepository,
    ProductImagesService,
    ProductImageRepository,
  ],
  exports: [ProductService, ProductRepository],
})
export class ProductsModule {}
