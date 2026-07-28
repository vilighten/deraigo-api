import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Res,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { UsersService } from './users.service';
import {
  AssignRoleDto,
  CreateUserDto,
  UpdateUserDto,
  UpdateUserStatusDto,
} from './dto/user-management.dto';
import { QueryUsersDto } from './dto/query-users.dto';
import { BulkActionDto } from './dto/bulk-action.dto';

/**
 * Admin User Management endpoints.
 *
 * All routes require SUPER_ADMIN or ADMIN (class-level @Roles).
 * Permanent delete is further restricted to SUPER_ADMIN only.
 *
 * Static paths (export, bulk) are declared before :id routes so NestJS
 * does not treat those segments as a user id parameter.
 */
@ApiTags('Users (Admin)')
@ApiBearerAuth('access-token')
@Roles('SUPER_ADMIN', 'ADMIN')
@Controller({ path: 'users', version: '1' })
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // ─── List / Export / Bulk ────────────────────────────────────────

  /**
   * Paginated user list with optional search, role, and status filters.
   */
  @Get()
  @ApiOperation({
    summary: 'List users - filterable by role/status/search, paginated',
  })
  findAll(@Query() query: QueryUsersDto) {
    return this.usersService.findAll(query);
  }

  /**
   * Streams the filtered user list as a downloadable CSV file.
   * Must be declared before GET :id so "export" is not captured as an id.
   */
  @Get('export')
  @ApiOperation({ summary: 'Export users as CSV' })
  @Roles('SUPER_ADMIN', 'ADMIN')
  async export(@Query() query: QueryUsersDto, @Res() res: Response) {
    const csv = await this.usersService.exportCsv(query);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=users.csv');
    res.send(csv);
  }

  /**
   * Applies a single action (SUSPEND / ACTIVATE / BAN / DELETE / RESTORE)
   * to multiple users at once. actorId is recorded in the audit log.
   */
  @Post('bulk')
  @ApiOperation({ summary: 'Bulk action on multiple users' })
  @Roles('SUPER_ADMIN', 'ADMIN')
  bulkAction(@Body() dto: BulkActionDto, @CurrentUser('sub') actorId: string) {
    return this.usersService.bulkAction(dto, actorId);
  }

  // ─── Create ──────────────────────────────────────────────────────

  /**
   * Admin-created account. Marks the user ACTIVE and email-verified.
   * Default role is MEMBER when roleNames is empty.
   */
  @Post()
  @ApiOperation({ summary: 'Create a new user (admin-created account)' })
  create(@Body() dto: CreateUserDto, @CurrentUser('sub') actorId: string) {
    return this.usersService.create(dto, actorId);
  }

  // ─── Single user ─────────────────────────────────────────────────

  /**
   * Full user detail including profile, addresses, and roles.
   */
  @Get(':id')
  @ApiOperation({ summary: 'Get a single user with profile, addresses, roles' })
  findOne(@Param('id') id: string) {
    return this.usersService.findById(id);
  }

  /**
   * Flattened roles + permissions for the given user.
   * Useful for the admin access-control panel.
   */
  @Get(':id/access')
  @ApiOperation({
    summary: 'Get a flattened list of roles + permissions for a user',
  })
  getAccess(@Param('id') id: string) {
    return this.usersService.getRolesAndPermissions(id);
  }

  /**
   * Updates core identity fields (email, username, phone, name).
   * actorId is passed so the audit log records who made the change.
   */
  @Put(':id')
  @ApiOperation({
    summary: 'Update core identity fields (email, username, phone)',
  })
  update(@Param('id') id: string, @Body() dto: UpdateUserDto) {
    return this.usersService.update(id, dto);
  }

  /**
   * Changes user status (ACTIVE, SUSPENDED, BANNED, …).
   * Optional reason is stored in the audit log.
   */
  @Patch(':id/status')
  @ApiOperation({ summary: 'Change user status (ACTIVE / SUSPENDED / BANNED)' })
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateUserStatusDto,
    @CurrentUser('sub') actorId: string,
  ) {
    return this.usersService.updateStatus(id, dto, actorId);
  }

  // ─── Roles ───────────────────────────────────────────────────────

  /**
   * Lists all roles currently assigned to the user.
   */
  @Get(':id/roles')
  @ApiOperation({ summary: "List a user's assigned roles" })
  listRoles(@Param('id') id: string) {
    return this.usersService.listRoles(id);
  }

  /**
   * Assigns a role to the user (idempotent).
   */
  @Post(':id/roles')
  @ApiOperation({ summary: 'Assign a role to a user' })
  assignRole(@Param('id') id: string, @Body() dto: AssignRoleDto) {
    return this.usersService.assignRole(id, dto);
  }

  /**
   * Removes a specific role from the user.
   */
  @Delete(':id/roles/:roleName')
  @ApiOperation({ summary: 'Remove a role from a user' })
  removeRole(@Param('id') id: string, @Param('roleName') roleName: string) {
    return this.usersService.removeRole(id, roleName);
  }

  // ─── Soft-delete / Restore / Permanent delete ────────────────────

  /**
   * Soft-deletes a user (sets deletedAt + status=DELETED).
   * Order history and wallet records remain intact.
   */
  @Delete(':id')
  @ApiOperation({ summary: 'Soft-delete a user' })
  remove(@Param('id') id: string, @CurrentUser('sub') actorId: string) {
    return this.usersService.softDelete(id, actorId);
  }

  /**
   * Permanently deletes a user and related data.
   * Irreversible — restricted to SUPER_ADMIN only.
   */
  @Delete(':id/permanent')
  @Roles('SUPER_ADMIN')
  @ApiOperation({ summary: 'Permanently delete a user (irreversible)' })
  permanentDelete(
    @Param('id') id: string,
    @CurrentUser('sub') actorId: string,
  ) {
    return this.usersService.permanentDelete(id, actorId);
  }

  /**
   * Restores a soft-deleted user back to ACTIVE.
   */
  @Post(':id/restore')
  @ApiOperation({ summary: 'Restore a soft-deleted user' })
  restore(@Param('id') id: string) {
    return this.usersService.restore(id);
  }
}
