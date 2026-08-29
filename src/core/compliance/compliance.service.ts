import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma/prisma.service';
import { AuditLogService } from '../audit-logs/audit-log.service';
import { RecordConsentDto } from './dto/record-consent.dto';
import {
  AuditAction,
  DataDeletionRequestStatus,
} from '../../generated/prisma/client';

/**
 * GDPR-style consent + "right to be forgotten" trail. ConsentLog is
 * append-only — never update/delete an existing row, always insert a new
 * one reflecting the latest choice (so the history itself is the audit
 * trail, not a mutable "current state" column).
 */
@Injectable()
export class ComplianceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLog: AuditLogService,
  ) {}

  async recordConsent(
    userId: string,
    dto: RecordConsentDto,
    ipAddress?: string,
  ): Promise<void> {
    await this.prisma.consentLog.create({
      data: {
        userId,
        type: dto.type,
        granted: dto.granted,
        source: dto.source,
        ipAddress,
      },
    });
  }

  async getLatestConsent(userId: string, type: RecordConsentDto['type']) {
    return this.prisma.consentLog.findFirst({
      where: { userId, type },
      orderBy: { createdAt: 'desc' },
    });
  }

  async requestDataDeletion(
    userId: string,
    reason?: string,
  ): Promise<{ id: string }> {
    const request = await this.prisma.dataDeletionRequest.create({
      data: { userId, reason, status: DataDeletionRequestStatus.PENDING },
    });
    return { id: request.id };
  }

  /**
   * Actual deletion/anonymization pipeline is intentionally NOT implemented
   * here — it touches every module (orders, invoices, reviews, etc.) and
   * needs a case-by-case decision between hard-delete and anonymize
   * (financial records generally must be retained for statutory periods
   * even after a deletion request — anonymize the PII, keep the ledger).
   * This just tracks the workflow state for the admin queue.
   */
  async updateDeletionRequestStatus(
    id: string,
    status: DataDeletionRequestStatus,
    processedById: string,
    rejectedReason?: string,
  ): Promise<void> {
    const before = await this.prisma.dataDeletionRequest.findUniqueOrThrow({
      where: { id },
    });
    await this.prisma.dataDeletionRequest.update({
      where: { id },
      data: { status, processedById, processedAt: new Date(), rejectedReason },
    });
    await this.auditLog.log({
      actorId: processedById,
      action: AuditAction.UPDATE,
      entity: 'DataDeletionRequest',
      entityId: id,
      before: before as any,
      after: { status, rejectedReason } as any,
    });
  }
}
