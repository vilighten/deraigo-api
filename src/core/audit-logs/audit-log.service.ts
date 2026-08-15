import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma/prisma.service';
import { AuditAction, Prisma } from '../../generated/prisma/client';

export interface AuditLogEntry {
  actorId?: string | null;
  action: AuditAction;
  entity: string;
  entityId?: string | null;
  before?: Prisma.InputJsonValue | null;
  after?: Prisma.InputJsonValue | null;
  ipAddress?: string | null;
  userAgent?: string | null;
}

/**
 * Every write that matters for compliance/support/debugging goes through
 * here: role/permission changes, financial adjustments, order status
 * changes made by staff, refunds, PII access on the withdrawal-approval
 * screen, etc. Fire-and-forget is fine for AuditLog itself (it must never
 * block or fail the primary operation) — but never skip calling it for a
 * sensitive write.
 */
@Injectable()
export class AuditLogService {
  constructor(private readonly prisma: PrismaService) {}

  async log(entry: AuditLogEntry): Promise<void> {
    await this.prisma.auditLog.create({
      data: {
        actorId: entry.actorId ?? null,
        action: entry.action,
        entity: entry.entity,
        entityId: entry.entityId ?? null,
        before: entry.before ?? Prisma.JsonNull,
        after: entry.after ?? Prisma.JsonNull,
        ipAddress: entry.ipAddress ?? null,
        userAgent: entry.userAgent ?? null,
      },
    });
  }

  async findForEntity(entity: string, entityId: string) {
    return this.prisma.auditLog.findMany({
      where: { entity, entityId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  async findMany(params: {
    entity?: string;
    actorId?: string;
    pagination: { page?: number; limit?: number };
  }) {
    const page = params.pagination.page ?? 1;
    const limit = params.pagination.limit ?? 20;
    const skip = (page - 1) * limit;

    const where = {
      ...(params.entity ? { entity: params.entity } : {}),
      ...(params.actorId ? { actorId: params.actorId } : {}),
    };

    const [data, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    return {
      data,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }
}
