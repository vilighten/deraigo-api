import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { TaxRateRepository } from './repository/tax-rate.repository';
import { SettingsService } from '../../settings/settings.service';
import { AuditLogService } from '../../../core/audit-logs/audit-log.service';
import { CreateTaxRateDto, UpdateTaxRateDto } from './dto/tax-rate.dto';

@Injectable()
export class TaxRateService {
  constructor(
    private readonly repo: TaxRateRepository,
    private readonly settingsService: SettingsService,
    private readonly auditLogService: AuditLogService,
  ) {}

  findAll() {
    return this.repo.findAll();
  }

  async findById(id: string) {
    const rate = await this.repo.findById(id);
    if (!rate) throw new NotFoundException('Tax rate not found');
    return rate;
  }

  async create(dto: CreateTaxRateDto, actorId?: string) {
    if (dto.stateId) {
      const existing = await this.repo.findActiveByStateId(dto.stateId);
      if (existing) {
        throw new ConflictException(
          'An active tax rate already exists for this state — deactivate it first',
        );
      }
    } else {
      const existing = await this.repo.findActiveNationalDefault();
      if (existing) {
        throw new ConflictException(
          'An active national default tax rate already exists — deactivate it first',
        );
      }
    }

    const created = await this.repo.create(dto);
    await this.auditLogService.log({
      actorId,
      action: 'CREATE',
      entity: 'TaxRate',
      entityId: created.id,
      after: created,
    });
    return created;
  }

  async update(id: string, dto: UpdateTaxRateDto, actorId?: string) {
    await this.findById(id);
    const updated = await this.repo.update(id, dto);
    await this.auditLogService.log({
      actorId,
      action: 'UPDATE',
      entity: 'TaxRate',
      entityId: id,
      after: { ...dto },
    });
    return updated;
  }

  async deactivate(id: string, actorId?: string) {
    await this.findById(id);
    const updated = await this.repo.deactivate(id);
    await this.auditLogService.log({
      actorId,
      action: 'UPDATE',
      entity: 'TaxRate',
      entityId: id,
      after: { isActive: false },
    });
    return updated;
  }

  /**
   * The resolution order documented directly on the TaxRate model in
   * schema-final-v2: exact State match → national-default row (stateId
   * null) → Setting.taxPercentage as final fallback. This is what closes
   * the `tax = 0 // TODO` placeholder left in OrderService.create() —
   * inject TaxRateService there and call this with the customer's
   * resolved stateId once checkout captures one (Order currently only
   * stores customerCity as free text, not a proper stateId — that's a
   * checkout-form gap to close separately, not a TaxRate problem).
   */
  async resolveRate(stateId?: string): Promise<number> {
    if (stateId) {
      const stateRate = await this.repo.findActiveByStateId(stateId);
      if (stateRate) return stateRate.ratePercentage;
    }

    const nationalDefault = await this.repo.findActiveNationalDefault();
    if (nationalDefault) return nationalDefault.ratePercentage;

    const settings = await this.settingsService.get();
    return settings?.taxPercentage ?? 0;
  }
}
