import {
  ConflictException,
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { CategoryRepository } from './repositories/category.repository';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { QueryCategoryDto } from './dto/query-category.dto';

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

@Injectable()
export class CategoryService {
  constructor(private readonly categoryRepository: CategoryRepository) {}

  async findAll(query: QueryCategoryDto) {
    return this.categoryRepository.findAllWithFilters(query);
  }

  async findById(id: string) {
    const category = await this.categoryRepository.findByIdWithDetails(id);
    if (!category) throw new NotFoundException('Category not found');
    return category;
  }

  async create(dto: CreateCategoryDto) {
    const slug = dto.slug ? slugify(dto.slug) : slugify(dto.name);

    const existing = await this.categoryRepository.findBySlug(slug);
    if (existing)
      throw new ConflictException(
        `Category with slug "${slug}" already exists`,
      );

    return this.categoryRepository.create({
      name: dto.name,
      slug,
      image: dto.image,
      description: dto.description,
      parentCategoryId: dto.parentCategoryId,
      featured: dto.featured ?? false,
    });
  }

  async update(id: string, dto: UpdateCategoryDto) {
    await this.findById(id);

    if (dto.slug) {
      const slug = slugify(dto.slug);
      const existing = await this.categoryRepository.findBySlug(slug);
      if (existing && existing.id !== id) {
        throw new ConflictException(
          `Category with slug "${slug}" already exists`,
        );
      }
      dto.slug = slug;
    }

    return this.categoryRepository.update(id, {
      name: dto.name,
      slug: dto.slug,
      image: dto.image,
      description: dto.description,
      parentCategoryId: dto.parentCategoryId,
      featured: dto.featured,
    });
  }

  async remove(id: string) {
    await this.findById(id);

    const productCount = await this.categoryRepository.countProducts(id);
    if (productCount > 0) {
      throw new BadRequestException(
        `Cannot delete category - ${productCount} product(s) still reference it. Reassign or delete them first.`,
      );
    }

    await this.categoryRepository.softDelete(id);
    return { message: 'Category deleted successfully' };
  }
}
