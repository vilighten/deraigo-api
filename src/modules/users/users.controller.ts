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
import type { Response } from 'express';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { UsersService } from './users.service';
import { CreateUserDto, UpdateUserDto } from './dto/user-management.dto';
import { UpdateUserStatusDto } from './dto/update-user-status.dto';
import { ReplaceRolesDto } from './dto/assign-roles.dto';
import { AdminResetPasswordDto } from './dto/admin-reset-password.dto';
import { Toggle2faAdminDto } from './dto/toggle-2fa-admin.dto';
import { BulkActionDto } from './dto/bulk-action.dto';
import { PermanentDeleteDto } from './dto/permanent-delete.dto';
import { QueryUsersDto } from './dto/query-users.dto';

/**
 * Admin User Management endpoints.
 *
 * All routes require SUPER_ADMIN or ADMIN.
 * Permanent delete is further restricted to SUPER_ADMIN only.
 *
 * Static paths (export, bulk) are declared before :id routes.
 */
@ApiTags('Users (Admin)')
@ApiBearerAuth('access-token')
@Roles('SUPER_ADMIN', 'ADMIN')
@Controller({ path: 'users', version: '1' })
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // ─── Static routes (must come before :id) ────────────────────────

  @Get('export')
  @ApiOperation({ summary: 'Export filtered user list as CSV' })
  async exportCsv(@Query() query: QueryUsersDto, @Res() res: Response) {
    const csv = await this.usersService.exportCsv({
      search: query.search,
      role: query.role,
      status: query.status,
    });
    res.header('Content-Type', 'text/csv');
    res.attachment(`users-export-${Date.now()}.csv`);
    res.send(csv);
  }

  @Post('bulk')
  @ApiOperation({
    summary: 'Bulk suspend / activate / ban / delete / restore',
  })
  bulkAction(@Body() dto: BulkActionDto, @CurrentUser('sub') actorId: string) {
    return this.usersService.bulkAction(dto, actorId);
  }

  // ─── List / Detail ───────────────────────────────────────────────

  @Get()
  @ApiOperation({
    summary: 'List users — filterable by role / status / search, paginated',
  })
  findAll(@Query() query: QueryUsersDto) {
    return this.usersService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single user (account fields + roles)' })
  findOne(
    @Param('id') id: string,
    @Query('includeDeleted') includeDeleted?: string,
  ) {
    return this.usersService.findById(id, includeDeleted === 'true');
  }

  @Get(':id/access')
  @ApiOperation({ summary: 'Flattened roles + permissions' })
  getAccess(@Param('id') id: string) {
    return this.usersService.getRolesAndPermissions(id);
  }

  // ─── Create / Update ─────────────────────────────────────────────

  @Post()
  @ApiOperation({ summary: 'Create a new user (account fields only)' })
  create(@Body() dto: CreateUserDto, @CurrentUser('sub') actorId: string) {
    return this.usersService.create(dto, actorId);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update account fields (username / email / phone)' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateUserDto,
    @CurrentUser('sub') actorId: string,
  ) {
    return this.usersService.update(id, dto, actorId);
  }

  // ─── Status ──────────────────────────────────────────────────────

  @Patch(':id/status')
  @ApiOperation({ summary: 'Change status (ACTIVE / SUSPENDED / BANNED)' })
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateUserStatusDto,
    @CurrentUser('sub') actorId: string,
  ) {
    return this.usersService.updateStatus(id, dto, actorId);
  }

  // ─── Password ────────────────────────────────────────────────────

  @Patch(':id/password')
  @ApiOperation({
    summary: 'Admin password reset (invalidates all sessions)',
  })
  resetPassword(
    @Param('id') id: string,
    @Body() dto: AdminResetPasswordDto,
    @CurrentUser('sub') actorId: string,
  ) {
    return this.usersService.resetPassword(id, dto, actorId);
  }

  // ─── 2FA ─────────────────────────────────────────────────────────

  @Patch(':id/2fa')
  @ApiOperation({ summary: 'Force enable / disable two-factor authentication' })
  toggleTwoFactor(
    @Param('id') id: string,
    @Body() dto: Toggle2faAdminDto,
    @CurrentUser('sub') actorId: string,
  ) {
    return this.usersService.toggleTwoFactor(id, dto, actorId);
  }

  // ─── Roles ───────────────────────────────────────────────────────

  @Get(':id/roles')
  @ApiOperation({ summary: "List a user's assigned roles" })
  listRoles(@Param('id') id: string) {
    return this.usersService.listRoles(id);
  }

  @Put(':id/roles')
  @ApiOperation({ summary: "Replace a user's entire role set" })
  replaceRoles(
    @Param('id') id: string,
    @Body() dto: ReplaceRolesDto,
    @CurrentUser('sub') actorId: string,
  ) {
    return this.usersService.replaceRoles(id, dto, actorId);
  }

  @Post(':id/roles/:roleName')
  @ApiOperation({ summary: 'Add a single role (keeps existing)' })
  assignRole(
    @Param('id') id: string,
    @Param('roleName') roleName: string,
    @CurrentUser('sub') actorId: string,
  ) {
    return this.usersService.assignRole(id, roleName, actorId);
  }

  @Delete(':id/roles/:roleName')
  @ApiOperation({ summary: 'Remove a single role' })
  removeRole(
    @Param('id') id: string,
    @Param('roleName') roleName: string,
    @CurrentUser('sub') actorId: string,
  ) {
    return this.usersService.removeRole(id, roleName, actorId);
  }

  // ─── Soft-delete / Restore / Permanent-delete ────────────────────

  @Delete(':id')
  @ApiOperation({ summary: 'Soft-delete a user' })
  remove(@Param('id') id: string, @CurrentUser('sub') actorId: string) {
    return this.usersService.remove(id, actorId);
  }

  @Post(':id/restore')
  @ApiOperation({ summary: 'Restore a soft-deleted user' })
  restore(@Param('id') id: string, @CurrentUser('sub') actorId: string) {
    return this.usersService.restore(id, actorId);
  }

  @Roles('SUPER_ADMIN')
  @Delete(':id/permanent')
  @ApiOperation({
    summary: 'Permanently delete a soft-deleted user (Super Admin only)',
  })
  permanentDelete(
    @Param('id') id: string,
    @Body() dto: PermanentDeleteDto,
    @CurrentUser('sub') actorId: string,
  ) {
    return this.usersService.permanentDelete(id, dto.confirmation, actorId);
  }
}
