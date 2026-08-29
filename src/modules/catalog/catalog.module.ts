import { Module } from '@nestjs/common';

// Category
import { CategoryController } from './category.controller';
import { CategoryService } from './category.service';
import { CategoryRepository } from './repositories/category.repository';

// Product
import { ProductController } from './product.controller';
import { ProductService } from './product.service';
import { ProductRepository } from './repositories/product.repository';

// Brands
import { BrandsController } from './brands.controller';
import { BrandsService } from './brands.service';
import { BrandRepository } from './repositories/brand.repository';

// Attributes (Sizes + Colors)
import { AttributesController } from './attributes.controller';
import { SizesService, ColorsService } from './attributes.service';
import {
  SizeRepository,
  ColorRepository,
} from './repositories/attribute.repository';

// Collections
import { CollectionsController } from './collections.controller';
import { CollectionsService } from './collections.service';
import { CollectionRepository } from './repositories/collection.repository';

// Tags
import { TagsController } from './tags.controller';
import { TagsService } from './tags.service';
import { TagRepository } from './repositories/tag.repository';

// Product Images
import { ProductImagesController } from './product-images.controller';
import { ProductImagesService } from './product-images.service';
import { ProductImageRepository } from './repositories/product-image.repository';

// Reviews
import { ReviewsService } from './reviews.service';
import { ReviewsController } from './reviews.controller';

@Module({
  controllers: [
    CategoryController,
    ProductController,
    AttributesController,
    BrandsController,
    CollectionsController,
    TagsController,
    ProductImagesController,
    ReviewsController,
  ],
  providers: [
    CategoryService,
    CategoryRepository,
    ProductService,
    ProductRepository,
    SizesService,
    ColorsService,
    SizeRepository,
    ColorRepository,
    BrandsService,
    BrandRepository,
    CollectionsService,
    CollectionRepository,
    TagsService,
    TagRepository,
    ProductImagesService,
    ProductImageRepository,
    ReviewsService,
  ],
  exports: [
    CategoryService,
    CategoryRepository,
    ProductService,
    ProductRepository,
    BrandsService,
    CollectionsService,
    TagsService,
    ReviewsService,
  ],
})
export class CatalogModule {}
