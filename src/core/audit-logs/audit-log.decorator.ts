import { SetMetadata } from '@nestjs/common';
import { AuditAction } from '../../generated/prisma/client';

export const AUDIT_METADATA_KEY = 'auditMetadata';

export interface AuditMetadata {
  action: AuditAction;
  entity: string;
}

/**
 * Lightweight marker for controller methods that should be audited. This
 * only tags the route — actual logging still happens explicitly inside the
 * service method via AuditLogService.log(), because AuditLog needs
 * before/after payloads that a generic interceptor can't infer safely for
 * every entity shape. Use this decorator for discoverability / future
 * tooling (e.g. an endpoint inventory of "what's audited"), not as the
 * sole logging mechanism.
 */
export const Audit = (metadata: AuditMetadata) =>
  SetMetadata(AUDIT_METADATA_KEY, metadata);
