import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  SizeRepository,
  ColorRepository,
} from './repositories/attribute.repository';
import {
  CreateSizeDto,
  UpdateSizeDto,
  CreateColorDto,
  UpdateColorDto,
} from './dto/attribute.dto';
import { AuditLogService } from '../../../core/audit-logs/audit-log.service';

@Injectable()
export class SizesService {
  constructor(
    private readonly repo: SizeRepository,
    private readonly auditLogService: AuditLogService,
  ) {}

  findAll(includeInactive = false) {
    return this.repo.findAll(includeInactive);
  }

  async findById(id: string) {
    const size = await this.repo.findById(id);
    if (!size) throw new NotFoundException('Size not found');
    return size;
  }

  async create(dto: CreateSizeDto, actorId?: string) {
    const existing = await this.repo.findByName(dto.name);
    if (existing)
      throw new ConflictException(`Size "${dto.name}" already exists`);
    const created = await this.repo.create(dto);
    await this.auditLogService.log({
      actorId,
      action: 'CREATE',
      entity: 'Size',
      entityId: created.id,
      after: created,
    });
    return created;
  }

  async update(id: string, dto: UpdateSizeDto, actorId?: string) {
    const before = await this.findById(id);
    if (dto.name && dto.name !== before.name) {
      const existing = await this.repo.findByName(dto.name);
      if (existing && existing.id !== id) {
        throw new ConflictException(`Size "${dto.name}" already exists`);
      }
    }
    const updated = await this.repo.update(id, dto);
    await this.auditLogService.log({
      actorId,
      action: 'UPDATE',
      entity: 'Size',
      entityId: id,
      before: { name: before.name, isActive: before.isActive },
      after: updated,
    });
    return updated;
  }

  async remove(id: string, actorId?: string) {
    await this.findById(id);
    const inUse = await this.repo.countVariants(id);
    if (inUse > 0) {
      throw new ConflictException(
        `Cannot delete: ${inUse} variant(s) still reference this size`,
      );
    }
    await this.repo.delete(id);
    await this.auditLogService.log({
      actorId,
      action: 'DELETE',
      entity: 'Size',
      entityId: id,
    });
    return { message: 'Size deleted successfully' };
  }
}

@Injectable()
export class ColorsService {
  constructor(
    private readonly repo: ColorRepository,
    private readonly auditLogService: AuditLogService,
  ) {}

  findAll(includeInactive = false) {
    return this.repo.findAll(includeInactive);
  }

  async findById(id: string) {
    const color = await this.repo.findById(id);
    if (!color) throw new NotFoundException('Color not found');
    return color;
  }

  async create(dto: CreateColorDto, actorId?: string) {
    const existing = await this.repo.findByName(dto.name);
    if (existing)
      throw new ConflictException(`Color "${dto.name}" already exists`);
    const created = await this.repo.create(dto);
    await this.auditLogService.log({
      actorId,
      action: 'CREATE',
      entity: 'Color',
      entityId: created.id,
      after: created,
    });
    return created;
  }

  async update(id: string, dto: UpdateColorDto, actorId?: string) {
    const before = await this.findById(id);
    if (dto.name && dto.name !== before.name) {
      const existing = await this.repo.findByName(dto.name);
      if (existing && existing.id !== id) {
        throw new ConflictException(`Color "${dto.name}" already exists`);
      }
    }
    const updated = await this.repo.update(id, dto);
    await this.auditLogService.log({
      actorId,
      action: 'UPDATE',
      entity: 'Color',
      entityId: id,
      before: { name: before.name, isActive: before.isActive },
      after: updated,
    });
    return updated;
  }

  async remove(id: string, actorId?: string) {
    await this.findById(id);
    const inUse = await this.repo.countVariants(id);
    if (inUse > 0) {
      throw new ConflictException(
        `Cannot delete: ${inUse} variant(s) still reference this color`,
      );
    }
    await this.repo.delete(id);
    await this.auditLogService.log({
      actorId,
      action: 'DELETE',
      entity: 'Color',
      entityId: id,
    });
    return { message: 'Color deleted successfully' };
  }
}
