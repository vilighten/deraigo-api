import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CollectionRepository } from './repositories/collection.repository';
import {
  CreateCollectionDto,
  UpdateCollectionDto,
  QueryCollectionDto,
} from './dto/collection.dto';
import { AuditLogService } from '../../../core/audit-logs/audit-log.service';

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

@Injectable()
export class CollectionsService {
  constructor(
    private readonly repo: CollectionRepository,
    private readonly auditLogService: AuditLogService,
  ) {}

  findAll(query: QueryCollectionDto) {
    return this.repo.findAll(query);
  }

  async findById(id: string) {
    const collection = await this.repo.findById(id);
    if (!collection) throw new NotFoundException('Collection not found');
    return collection;
  }

  async create(dto: CreateCollectionDto, actorId?: string) {
    const slug = dto.slug ? slugify(dto.slug) : slugify(dto.name);
    const existing = await this.repo.findBySlug(slug);
    if (existing) {
      throw new ConflictException(
        `Collection with slug "${slug}" already exists`,
      );
    }

    const created = await this.repo.create({ ...dto, slug });
    await this.auditLogService.log({
      actorId,
      action: 'CREATE',
      entity: 'Collection',
      entityId: created.id,
      after: created,
    });
    return created;
  }

  async update(id: string, dto: UpdateCollectionDto, actorId?: string) {
    const before = await this.findById(id);

    let slug = before.slug;
    if (dto.slug) {
      slug = slugify(dto.slug);
      const existing = await this.repo.findBySlug(slug);
      if (existing && existing.id !== id) {
        throw new ConflictException(
          `Collection with slug "${slug}" already exists`,
        );
      }
    }

    const updated = await this.repo.update(id, { ...dto, slug });
    await this.auditLogService.log({
      actorId,
      action: 'UPDATE',
      entity: 'Collection',
      entityId: id,
      before: { name: before.name, slug: before.slug },
      after: updated,
    });
    return updated;
  }

  async remove(id: string, actorId?: string) {
    await this.findById(id);
    await this.repo.delete(id);
    await this.auditLogService.log({
      actorId,
      action: 'DELETE',
      entity: 'Collection',
      entityId: id,
    });
    return { message: 'Collection deleted successfully' };
  }
}
