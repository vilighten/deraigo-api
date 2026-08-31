import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as argon2 from 'argon2';
import { GiftCardRepository } from './repository/gift-card.repository';
import { AuditLogService } from '../../../core/audit-logs/audit-log.service';
import { CreateGiftCardDto } from './dto/create-gift-card.dto';
import { RedeemGiftCardDto } from './dto/redeem-gift-card.dto';
import { CheckGiftCardDto } from './dto/check-gift-card.dto';

@Injectable()
export class GiftCardService {
  constructor(
    private readonly repo: GiftCardRepository,
    private readonly auditLogService: AuditLogService,
  ) {}

  async create(dto: CreateGiftCardDto, actorId?: string) {
    const code = await this.repo.generateUniqueCode();
    const pinHash = dto.pin
      ? await argon2.hash(dto.pin, { type: argon2.argon2id })
      : undefined;

    const created = await this.repo.create({
      code,
      pinHash,
      initialValue: dto.initialValue,
      issuedToId: dto.issuedToId,
      expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : undefined,
    });

    await this.auditLogService.log({
      actorId,
      action: 'CREATE',
      entity: 'GiftCard',
      entityId: created.id,
      after: { code: created.code, initialValue: dto.initialValue },
    });

    // Code is only ever returned in full at creation time and on the
    // single lookup-by-id admin screen — never in list views.
    return created;
  }

  findAll(filters: { status?: string; issuedToId?: string }) {
    return this.repo.findAll(filters);
  }

  async findById(id: string) {
    const card = await this.repo.findById(id);
    if (!card) throw new NotFoundException('Gift card not found');
    return card;
  }

  /**
   * Public-ish balance check (used at checkout) — validates the PIN if one
   * is set, without ever returning the hash, and returns only what's
   * needed to apply the card (balance, status), not the full row.
   */
  async checkBalance(dto: CheckGiftCardDto) {
    const card = await this.repo.findByCode(dto.code);
    if (!card) throw new NotFoundException('Gift card not found');

    if (card.pinHash) {
      if (!dto.pin) {
        throw new BadRequestException('This gift card requires a PIN');
      }
      const valid = await argon2.verify(card.pinHash, dto.pin);
      if (!valid) throw new BadRequestException('Incorrect PIN');
    }

    return {
      code: card.code,
      status: card.status,
      currentBalance: card.currentBalance,
      expiresAt: card.expiresAt,
    };
  }

  async redeem(dto: RedeemGiftCardDto, actorId?: string) {
    const card = await this.repo.findByCode(dto.code);
    if (!card) throw new NotFoundException('Gift card not found');

    if (card.pinHash) {
      if (!dto.pin) {
        throw new BadRequestException('This gift card requires a PIN');
      }
      const valid = await argon2.verify(card.pinHash, dto.pin);
      if (!valid) throw new BadRequestException('Incorrect PIN');
    }

    const updated = await this.repo.redeem(card.id, dto.amount, dto.orderId);

    await this.auditLogService.log({
      actorId,
      action: 'UPDATE',
      entity: 'GiftCard',
      entityId: card.id,
      after: { redeemed: dto.amount, remainingBalance: updated.currentBalance },
    });

    return {
      code: updated.code,
      status: updated.status,
      currentBalance: updated.currentBalance,
    };
  }

  async disable(id: string, actorId?: string) {
    await this.findById(id);
    const updated = await this.repo.setStatus(id, 'DISABLED');
    await this.auditLogService.log({
      actorId,
      action: 'UPDATE',
      entity: 'GiftCard',
      entityId: id,
      after: { status: 'DISABLED' },
    });
    return updated;
  }

  async enable(id: string, actorId?: string) {
    await this.findById(id);
    const updated = await this.repo.setStatus(id, 'ACTIVE');
    await this.auditLogService.log({
      actorId,
      action: 'UPDATE',
      entity: 'GiftCard',
      entityId: id,
      after: { status: 'ACTIVE' },
    });
    return updated;
  }
}
