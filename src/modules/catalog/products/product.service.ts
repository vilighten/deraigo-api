import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ProductRepository } from './repositories/product.repository';
import { TagRepository } from '../tags/repositories/tag.repository';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { QueryProductDto } from './dto/query-product.dto';
import { AuditLogService } from '../../../core/audit-logs/audit-log.service';

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

@Injectable()
export class ProductService {
  constructor(
    private readonly productRepository: ProductRepository,
    private readonly tagRepository: TagRepository,
    private readonly auditLogService: AuditLogService,
  ) {}

  async findAll(query: QueryProductDto) {
    return this.productRepository.findAllPaginated(
      {
        search: query.search,
        categoryId: query.categoryId,
        brandId: query.brandId,
        status: query.status,
        featured: query.featured,
        collectionId: query.collectionId,
        tagId: query.tagId,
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

  findLowStock() {
    return this.productRepository.findLowStock();
  }

  /**
   * Product.tags (String[]) is a fast-read cache of the proper Tag entities
   * — keep it merged with whatever tagIds are attached so storefront
   * filtering by raw string still works without a join.
   */
  private async mergeTagsCache(rawTags: string[] = [], tagIds?: string[]) {
    if (!tagIds?.length) return rawTags;
    const tagNames = await this.tagRepository.findNamesByIds(tagIds);
    return Array.from(new Set([...rawTags, ...tagNames]));
  }

  async create(dto: CreateProductDto, actorId?: string) {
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

    const tags = await this.mergeTagsCache(dto.tags, dto.tagIds);

    const created = await this.productRepository.createWithVariants(
      {
        name: dto.name,
        slug,
        sku: dto.sku,
        shortDescription: dto.shortDescription,
        description: dto.description,
        categoryId: dto.categoryId,
        brandId: dto.brandId,
        tags,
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
        ...(dto.collectionIds?.length
          ? {
              collections: {
                connect: dto.collectionIds.map((cid) => ({ id: cid })),
              },
            }
          : {}),
        ...(dto.tagIds?.length
          ? {
              tagRelations: {
                connect: dto.tagIds.map((tid) => ({ id: tid })),
              },
            }
          : {}),
      },
      dto.variants,
    );

    await this.auditLogService.log({
      actorId,
      action: 'CREATE',
      entity: 'Product',
      entityId: created.id,
      after: created,
    });

    return created;
  }

  async update(id: string, dto: UpdateProductDto, actorId?: string) {
    const before = await this.findById(id);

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

    const tags =
      dto.tags !== undefined || dto.tagIds !== undefined
        ? await this.mergeTagsCache(dto.tags ?? [], dto.tagIds)
        : undefined;

    const updated = await this.productRepository.updateWithVariants(
      id,
      {
        name: dto.name,
        slug: dto.slug,
        sku: dto.sku,
        shortDescription: dto.shortDescription,
        description: dto.description,
        categoryId: dto.categoryId,
        brandId: dto.brandId,
        tags,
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
        ...(dto.collectionIds !== undefined
          ? {
              collections: {
                set: dto.collectionIds.map((cid) => ({ id: cid })),
              },
            }
          : {}),
        ...(dto.tagIds !== undefined
          ? { tagRelations: { set: dto.tagIds.map((tid) => ({ id: tid })) } }
          : {}),
      },
      dto.variants,
    );

    await this.auditLogService.log({
      actorId,
      action: 'UPDATE',
      entity: 'Product',
      entityId: id,
      before: { name: before.name, slug: before.slug, status: before.status },
      after: updated,
    });

    return updated;
  }

  async remove(id: string, actorId?: string) {
    await this.findById(id);
    await this.productRepository.update(id, {
      status: 'ARCHIVED',
      deletedAt: new Date(),
    });

    await this.auditLogService.log({
      actorId,
      action: 'DELETE',
      entity: 'Product',
      entityId: id,
    });

    return { message: 'Product archived successfully' };
  }

  async adjustStock(id: string, delta: number, actorId?: string) {
    const updated = await this.productRepository.adjustStock(id, delta);
    await this.auditLogService.log({
      actorId,
      action: 'UPDATE',
      entity: 'Product',
      entityId: id,
      after: { stockDelta: delta, newStock: updated.stock },
    });
    return updated;
  }

  async adjustVariantStock(variantId: string, delta: number, actorId?: string) {
    const updated = await this.productRepository.adjustVariantStock(
      variantId,
      delta,
    );
    await this.auditLogService.log({
      actorId,
      action: 'UPDATE',
      entity: 'ProductVariant',
      entityId: variantId,
      after: { stockDelta: delta, newStock: updated.stock },
    });
    return updated;
  }
}
