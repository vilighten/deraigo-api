import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../rbac/decorators/roles.decorator';
import { RolesGuard } from '../rbac/guards/roles.guard';
import { ROLES } from '../../database/seeds/rbac.seed-data';
import { AuditLogService } from './audit-log.service';
import { Pagination } from '../../common/decorators/pagination.decorator';
import type { PaginationParams } from '../../common/interfaces/pagination.interface';

@ApiTags('Audit Logs  (Admin)')
@ApiBearerAuth('access-token')
@Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN)
@UseGuards(RolesGuard)
@Controller({ path: 'admin/audit-logs', version: '1' })
export class AuditLogsController {
  constructor(private readonly auditLogService: AuditLogService) {}

  @Get()
  @ApiOperation({
    summary: 'List audit log entries, optionally filtered by entity',
  })
  async findAll(
    @Pagination() pagination: PaginationParams,
    @Query('entity') entity?: string,
    @Query('actorId') actorId?: string,
  ) {
    return this.auditLogService.findMany({ entity, actorId, pagination });
  }

  @Get('entity/:entity/:entityId')
  @ApiOperation({ summary: 'List audit log entries for one specific record' })
  async findForEntity(
    @Param('entity') entity: string,
    @Param('entityId') entityId: string,
  ) {
    return this.auditLogService.findForEntity(entity, entityId);
  }
}
