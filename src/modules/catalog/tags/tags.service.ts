import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { TagRepository } from './repositories/tag.repository';
import { CreateTagDto, UpdateTagDto } from './dto/tag.dto';
import { AuditLogService } from '../../../core/audit-logs/audit-log.service';

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

@Injectable()
export class TagsService {
  constructor(
    private readonly repo: TagRepository,
    private readonly auditLogService: AuditLogService,
  ) {}

  findAll(search?: string) {
    return this.repo.findAll(search);
  }

  async findById(id: string) {
    const tag = await this.repo.findById(id);
    if (!tag) throw new NotFoundException('Tag not found');
    return tag;
  }

  async create(dto: CreateTagDto, actorId?: string) {
    const slug = dto.slug ? slugify(dto.slug) : slugify(dto.name);
    const existing = await this.repo.findBySlug(slug);
    if (existing) {
      throw new ConflictException(`Tag with slug "${slug}" already exists`);
    }

    const created = await this.repo.create({ name: dto.name, slug });
    await this.auditLogService.log({
      actorId,
      action: 'CREATE',
      entity: 'Tag',
      entityId: created.id,
      after: created,
    });
    return created;
  }

  async update(id: string, dto: UpdateTagDto, actorId?: string) {
    const before = await this.findById(id);
    let slug = before.slug;
    if (dto.slug) {
      slug = slugify(dto.slug);
      const existing = await this.repo.findBySlug(slug);
      if (existing && existing.id !== id) {
        throw new ConflictException(`Tag with slug "${slug}" already exists`);
      }
    }
    const updated = await this.repo.update(id, { name: dto.name, slug });
    await this.auditLogService.log({
      actorId,
      action: 'UPDATE',
      entity: 'Tag',
      entityId: id,
      before: { name: before.name, slug: before.slug },
      after: updated,
    });
    return updated;
  }

  async remove(id: string, actorId?: string) {
    await this.findById(id);
    // Note: this only detaches the Tag entity from products (m-n join row
    // auto-cleaned by Prisma). Product.tags (String[] cache) is NOT
    // retroactively cleaned here — re-save affected products via
    // ProductService.update to refresh the cache if needed.
    const productCount = await this.repo.countProducts(id);
    await this.repo.delete(id);
    await this.auditLogService.log({
      actorId,
      action: 'DELETE',
      entity: 'Tag',
      entityId: id,
      before: { wasAttachedToProducts: productCount },
    });
    return {
      message: 'Tag deleted successfully',
      detachedFromProducts: productCount,
    };
  }
}
