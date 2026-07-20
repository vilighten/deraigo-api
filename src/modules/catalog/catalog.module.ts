import { Module } from '@nestjs/common';
import { CategoryController } from './category.controller';
import { CategoryService } from './category.service';
import { CategoryRepository } from './repositories/category.repository';
import { ProductController } from './product.controller';
import { ProductService } from './product.service';
import { ProductRepository } from './repositories/product.repository';

@Module({
  controllers: [CategoryController, ProductController],
  providers: [
    CategoryService,
    CategoryRepository,
    ProductService,
    ProductRepository,
  ],
  exports: [
    CategoryService,
    CategoryRepository,
    ProductService,
    ProductRepository,
  ],
})
export class CatalogModule {}
