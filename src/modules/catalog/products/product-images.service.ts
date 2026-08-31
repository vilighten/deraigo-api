import { Injectable, NotFoundException } from '@nestjs/common';
import { ProductImageRepository } from './repositories/product-image.repository';
import {
  CreateProductImageDto,
  ReorderProductImagesDto,
} from './dto/product-image.dto';

@Injectable()
export class ProductImagesService {
  constructor(private readonly repo: ProductImageRepository) {}

  findByProduct(productId: string) {
    return this.repo.findByProduct(productId);
  }

  create(dto: CreateProductImageDto) {
    return this.repo.create(dto);
  }

  async remove(id: string) {
    const image = await this.repo.findById(id);
    if (!image) throw new NotFoundException('Image not found');
    await this.repo.delete(id);
    return { message: 'Image deleted successfully' };
  }

  reorder(dto: ReorderProductImagesDto) {
    return this.repo.reorder(dto.items);
  }
}
