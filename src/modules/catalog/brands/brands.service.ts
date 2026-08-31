import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BrandRepository } from './repositories/brand.repository';
import { CreateBrandDto, UpdateBrandDto } from './dto/brand.dto';
import { AuditLogService } from '../../../core/audit-logs/audit-log.service';

@Injectable()
export class BrandsService {
  constructor(
    private readonly repo: BrandRepository,
    private readonly auditLogService: AuditLogService,
  ) {}

  findAll(includeInactive = false) {
    return this.repo.findAll(includeInactive);
  }

  async findById(id: string) {
    const brand = await this.repo.findById(id);
    if (!brand) throw new NotFoundException('Brand not found');
    return brand;
  }

  async create(dto: CreateBrandDto, actorId?: string) {
    const existing = await this.repo.findByName(dto.name);
    if (existing) {
      throw new ConflictException(`Brand "${dto.name}" already exists`);
    }

    const created = await this.repo.create(dto);
    await this.auditLogService.log({
      actorId,
      action: 'CREATE',
      entity: 'Brand',
      entityId: created.id,
      after: created,
    });
    return created;
  }

  async update(id: string, dto: UpdateBrandDto, actorId?: string) {
    const before = await this.findById(id);

    if (dto.name && dto.name !== before.name) {
      const existing = await this.repo.findByName(dto.name);
      if (existing && existing.id !== id) {
        throw new ConflictException(`Brand "${dto.name}" already exists`);
      }
    }

    const updated = await this.repo.update(id, dto);
    await this.auditLogService.log({
      actorId,
      action: 'UPDATE',
      entity: 'Brand',
      entityId: id,
      before: { name: before.name, isActive: before.isActive },
      after: updated,
    });
    return updated;
  }

  async remove(id: string, actorId?: string) {
    await this.findById(id);
    const productCount = await this.repo.countProducts(id);
    if (productCount > 0) {
      throw new ConflictException(
        `Cannot delete: ${productCount} product(s) still reference this brand`,
      );
    }
    await this.repo.delete(id);
    await this.auditLogService.log({
      actorId,
      action: 'DELETE',
      entity: 'Brand',
      entityId: id,
    });
    return { message: 'Brand deleted successfully' };
  }
}
