import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ProductRepository } from './repositories/product.repository';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { QueryProductDto } from './dto/query-product.dto';

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

@Injectable()
export class ProductService {
  constructor(private readonly productRepository: ProductRepository) {}

  async findAll(query: QueryProductDto) {
    return this.productRepository.findAllPaginated(
      {
        search: query.search,
        categoryId: query.categoryId,
        status: query.status,
        featured: query.featured,
      },
      {
        page: query.page,
        limit: query.limit,
        sortBy: query.sortBy,
        sortOrder: query.sortOrder,
      },
    );
  }

  async findById(id: string) {
    const product = await this.productRepository.findByIdWithDetails(id);
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  async findLowStock() {
    return this.productRepository.findLowStock();
  }

  async create(dto: CreateProductDto) {
    const slug = dto.slug ? slugify(dto.slug) : slugify(dto.name);

    const [slugTaken, skuTaken] = await Promise.all([
      this.productRepository.findBySlug(slug),
      dto.sku
        ? this.productRepository.findBySku(dto.sku)
        : Promise.resolve(null),
    ]);

    if (slugTaken)
      throw new ConflictException(`Product with slug "${slug}" already exists`);
    if (skuTaken)
      throw new ConflictException(
        `Product with SKU "${dto.sku}" already exists`,
      );

    return this.productRepository.createWithVariants(
      {
        name: dto.name,
        slug,
        sku: dto.sku,
        shortDescription: dto.shortDescription,
        description: dto.description,
        categoryId: dto.categoryId,
        brandId: dto.brand, // <-- was `brand: dto.brand`
        tags: dto.tags ?? [],
        gender: dto.gender,
        price: dto.price,
        comparePrice: dto.comparePrice,
        costPrice: dto.costPrice,
        stock: dto.stock ?? 0,
        lowStockThreshold: dto.lowStockThreshold ?? 5,
        thumbnail: dto.thumbnail,
        images: dto.images ?? [],
        seoTitle: dto.seoTitle,
        seoDescription: dto.seoDescription,
        featured: dto.featured ?? false,
      },
      dto.variants,
    );
  }

  async update(id: string, dto: UpdateProductDto) {
    await this.findById(id);

    if (dto.slug) {
      const slug = slugify(dto.slug);
      const existing = await this.productRepository.findBySlug(slug);
      if (existing && existing.id !== id) {
        throw new ConflictException(
          `Product with slug "${slug}" already exists`,
        );
      }
      dto.slug = slug;
    }

    if (dto.sku) {
      const existing = await this.productRepository.findBySku(dto.sku);
      if (existing && existing.id !== id) {
        throw new ConflictException(
          `Product with SKU "${dto.sku}" already exists`,
        );
      }
    }

    return this.productRepository.updateWithVariants(
      id,
      {
        name: dto.name,
        slug: dto.slug,
        sku: dto.sku,
        shortDescription: dto.shortDescription,
        description: dto.description,
        categoryId: dto.categoryId,
        brandId: dto.brand, // <-- was `brand: dto.brand`
        tags: dto.tags,
        gender: dto.gender,
        price: dto.price,
        comparePrice: dto.comparePrice,
        costPrice: dto.costPrice,
        stock: dto.stock,
        lowStockThreshold: dto.lowStockThreshold,
        thumbnail: dto.thumbnail,
        images: dto.images,
        seoTitle: dto.seoTitle,
        seoDescription: dto.seoDescription,
        featured: dto.featured,
        status: dto.status,
      },
      dto.variants,
    );
  }

  async remove(id: string) {
    await this.findById(id);
    await this.productRepository.update(id, { status: 'ARCHIVED' });
    return { message: 'Product archived successfully' };
  }

  async adjustStock(id: string, delta: number) {
    await this.findById(id);
    return this.productRepository.adjustStock(id, delta);
  }
}
