import { Module } from '@nestjs/common';
import { CategoryModule } from './categories/category.module';
import { BrandsModule } from './brands/brands.module';
import { AttributesModule } from './attributes/attributes.module';
import { CollectionsModule } from './collections/collections.module';
import { TagsModule } from './tags/tags.module';
import { ProductsModule } from './products/products.module';
import { ReviewsModule } from './reviews/reviews.module';

/**
 * Aggregator — AppModule / Orders only import CatalogModule.
 */
@Module({
  imports: [
    CategoryModule,
    BrandsModule,
    AttributesModule,
    CollectionsModule,
    TagsModule,
    ProductsModule,
    ReviewsModule,
  ],
  exports: [
    CategoryModule,
    BrandsModule,
    AttributesModule,
    CollectionsModule,
    TagsModule,
    ProductsModule,
    ReviewsModule,
  ],
})
export class CatalogModule {}
