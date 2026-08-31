import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CategoryRepository } from './repositories/category.repository';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { QueryCategoryDto } from './dto/query-category.dto';
import { AuditLogService } from '../../../core/audit-logs/audit-log.service';

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

@Injectable()
export class CategoryService {
  constructor(
    private readonly categoryRepository: CategoryRepository,
    private readonly auditLogService: AuditLogService,
  ) {}

  async findAll(query: QueryCategoryDto) {
    return this.categoryRepository.findAllWithFilters({
      search: query.search,
      status: query.status,
      featured: query.featured,
      parentCategoryId: query.parentCategoryId,
      topLevelOnly: query.topLevelOnly,
    });
  }

  async findTree() {
    return this.categoryRepository.findAllTree();
  }

  async findById(id: string) {
    const category = await this.categoryRepository.findById(id);
    if (!category) throw new NotFoundException('Category not found');
    return category;
  }

  async create(dto: CreateCategoryDto, actorId?: string) {
    const slug = dto.slug ? slugify(dto.slug) : slugify(dto.name);

    const existing = await this.categoryRepository.findBySlug(slug);
    if (existing) {
      throw new ConflictException(
        `Category with slug "${slug}" already exists`,
      );
    }

    if (dto.parentCategoryId) {
      const parent = await this.categoryRepository.findById(
        dto.parentCategoryId,
      );
      if (!parent) throw new NotFoundException('Parent category not found');
    }

    const created = await this.categoryRepository.create({
      name: dto.name,
      slug,
      image: dto.image,
      description: dto.description,
      featured: dto.featured ?? false,
      status: dto.status,
      ...(dto.parentCategoryId
        ? { parentCategory: { connect: { id: dto.parentCategoryId } } }
        : {}),
    });

    await this.auditLogService.log({
      actorId,
      action: 'CREATE',
      entity: 'Category',
      entityId: created.id,
      after: created,
    });

    return created;
  }

  async update(id: string, dto: UpdateCategoryDto, actorId?: string) {
    const before = await this.findById(id);

    let slug = before.slug;
    if (dto.slug) {
      slug = slugify(dto.slug);
      const existing = await this.categoryRepository.findBySlug(slug);
      if (existing && existing.id !== id) {
        throw new ConflictException(
          `Category with slug "${slug}" already exists`,
        );
      }
    }

    if (dto.parentCategoryId) {
      if (dto.parentCategoryId === id) {
        throw new ConflictException('A category cannot be its own parent');
      }
      const parent = await this.categoryRepository.findById(
        dto.parentCategoryId,
      );
      if (!parent) throw new NotFoundException('Parent category not found');
    }

    const updated = await this.categoryRepository.update(id, {
      name: dto.name,
      slug,
      image: dto.image,
      description: dto.description,
      featured: dto.featured,
      status: dto.status,
      ...(dto.parentCategoryId !== undefined
        ? {
            parentCategory: dto.parentCategoryId
              ? { connect: { id: dto.parentCategoryId } }
              : { disconnect: true },
          }
        : {}),
    });

    await this.auditLogService.log({
      actorId,
      action: 'UPDATE',
      entity: 'Category',
      entityId: id,
      before: {
        name: before.name,
        slug: before.slug,
        status: before.status,
        parentCategoryId: before.parentCategoryId,
      },
      after: updated,
    });

    return updated;
  }

  async remove(id: string, actorId?: string) {
    await this.findById(id);

    const [productCount, subCategoryCount] = await Promise.all([
      this.categoryRepository.countProducts(id),
      this.categoryRepository.countSubCategories(id),
    ]);

    if (productCount > 0) {
      throw new ConflictException(
        `Cannot delete: ${productCount} product(s) still reference this category`,
      );
    }
    if (subCategoryCount > 0) {
      throw new ConflictException(
        `Cannot delete: ${subCategoryCount} subcategory(ies) still reference this category`,
      );
    }

    await this.categoryRepository.softDelete(id);

    await this.auditLogService.log({
      actorId,
      action: 'DELETE',
      entity: 'Category',
      entityId: id,
    });

    return { message: 'Category deleted successfully' };
  }
}
