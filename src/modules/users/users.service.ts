import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { UserStatus } from '../../generated/prisma/client';
import { hashPassword } from '../../common/utils/hash.util';
import { flattenRoles } from './interfaces/user-roles.interface';
import { UsersRepository } from './repositories/users.repository';
import { AuditLogService } from '../audit-logs/audit-log.service';
import { CreateUserDto, UpdateUserDto } from './dto/user-management.dto';
import { UpdateUserStatusDto } from './dto/update-user-status.dto';
import { ReplaceRolesDto } from './dto/assign-roles.dto';
import { AdminResetPasswordDto } from './dto/admin-reset-password.dto';
import { Toggle2faAdminDto } from './dto/toggle-2fa-admin.dto';
import { BulkActionDto, BulkAction } from './dto/bulk-action.dto';
import { QueryUsersDto } from './dto/query-users.dto';
import { Parser } from 'json2csv';

/**
 * Business-logic layer for Admin User Management.
 *
 * Responsibilities:
 *  - Uniqueness validation (username / email)
 *  - Orchestrating repository calls
 *  - Audit logging on every mutation
 *  - Bulk operations & CSV export
 *
 * Profile / Address / Orders / Wallet are handled by their own modules.
 */
@Injectable()
export class UsersService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly auditLogService: AuditLogService,
  ) {}

  // ─── Reads ───────────────────────────────────────────────────────

  async findAll(query: QueryUsersDto) {
    return this.usersRepository.findAllForAdmin(
      { search: query.search, role: query.role, status: query.status },
      {
        page: query.page,
        limit: query.limit,
        sortBy: query.sortBy,
        sortOrder: query.sortOrder,
      },
    );
  }

  async findById(id: string, includeDeleted = false) {
    const user = await this.usersRepository.findDetailById(id, includeDeleted);
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async getRolesAndPermissions(id: string) {
    const user = await this.usersRepository.findWithRolesById(id);
    if (!user) throw new NotFoundException('User not found');
    return flattenRoles(user);
  }

  async listRoles(id: string) {
    await this.findById(id);
    return this.usersRepository.findRolesForUser(id);
  }

  // ─── Create ──────────────────────────────────────────────────────

  async create(dto: CreateUserDto, actorId?: string) {
    // Username first (most unique public identifier)
    const [usernameTaken, emailTaken] = await Promise.all([
      this.usersRepository.findByUsername(dto.username, true),
      this.usersRepository.findByEmail(dto.email, true),
    ]);

    if (usernameTaken) throw new ConflictException('Username already taken');
    if (emailTaken) throw new ConflictException('Email already registered');

    const passwordHash = await hashPassword(dto.password);

    const user = await this.usersRepository.createWithRoles({
      username: dto.username,
      email: dto.email,
      phone: dto.phone,
      passwordHash,
      roleNames: dto.roleNames?.length ? dto.roleNames : ['MEMBER'],
      createdById: actorId,
    });

    await this.auditLogService.log({
      actorId,
      action: 'CREATE',
      entity: 'User',
      entityId: user.id,
      after: { username: user.username, email: user.email },
    });

    return this.findById(user.id);
  }

  // ─── Update (account fields only) ────────────────────────────────

  async update(id: string, dto: UpdateUserDto, actorId?: string) {
    const before = await this.findById(id);

    if (dto.username) {
      const existing = await this.usersRepository.findByUsername(
        dto.username,
        true,
      );
      if (existing && existing.id !== id) {
        throw new ConflictException('Username already taken');
      }
    }

    if (dto.email) {
      const existing = await this.usersRepository.findByEmail(dto.email, true);
      if (existing && existing.id !== id) {
        throw new ConflictException('Email already registered');
      }
    }

    await this.usersRepository.update(id, {
      username: dto.username?.toLowerCase(),
      email: dto.email?.toLowerCase(),
      phone: dto.phone,
    });

    await this.auditLogService.log({
      actorId,
      action: 'UPDATE',
      entity: 'User',
      entityId: id,
      before: { username: before.username, email: before.email },
      after: dto,
    });

    return this.findById(id);
  }

  // ─── Status ──────────────────────────────────────────────────────

  async updateStatus(id: string, dto: UpdateUserStatusDto, actorId?: string) {
    const before = await this.findById(id);
    const updated = await this.usersRepository.updateStatus(id, dto.status);

    await this.auditLogService.log({
      actorId,
      action: 'UPDATE',
      entity: 'User',
      entityId: id,
      before: { status: before.status },
      after: { status: dto.status, reason: dto.reason },
    });

    return updated;
  }

  // ─── Password (admin reset) ──────────────────────────────────────

  async resetPassword(
    id: string,
    dto: AdminResetPasswordDto,
    actorId?: string,
  ) {
    await this.findById(id);

    const passwordHash = await hashPassword(dto.newPassword);
    await this.usersRepository.updatePassword(id, passwordHash);

    // tokenVersion++ invalidates all existing JWTs
    await this.auditLogService.log({
      actorId,
      action: 'PASSWORD_CHANGE',
      entity: 'User',
      entityId: id,
    });

    return {
      message:
        'Password reset successfully. All active sessions have been logged out.',
    };
  }

  // ─── 2FA ─────────────────────────────────────────────────────────

  async toggleTwoFactor(id: string, dto: Toggle2faAdminDto, actorId?: string) {
    await this.findById(id);
    const updated = await this.usersRepository.setTwoFactor(id, dto.enabled);

    await this.auditLogService.log({
      actorId,
      action: 'UPDATE',
      entity: 'User',
      entityId: id,
      after: { twoFactorEnabled: dto.enabled },
    });

    return updated;
  }

  // ─── Roles ───────────────────────────────────────────────────────

  async assignRole(id: string, roleName: string, actorId?: string) {
    await this.findById(id);

    const role = await this.usersRepository.findRoleByName(roleName);
    if (!role) {
      throw new BadRequestException(`Role "${roleName}" does not exist`);
    }

    await this.usersRepository.assignRole(id, role.id);

    await this.auditLogService.log({
      actorId,
      action: 'ROLE_CHANGE',
      entity: 'User',
      entityId: id,
      after: { roleAssigned: roleName },
    });

    return { message: `Role "${roleName}" assigned successfully` };
  }

  async removeRole(id: string, roleName: string, actorId?: string) {
    await this.findById(id);

    const role = await this.usersRepository.findRoleByName(roleName);
    if (!role) {
      throw new BadRequestException(`Role "${roleName}" does not exist`);
    }

    await this.usersRepository.removeRole(id, role.id);

    await this.auditLogService.log({
      actorId,
      action: 'ROLE_CHANGE',
      entity: 'User',
      entityId: id,
      after: { roleRemoved: roleName },
    });

    return { message: `Role "${roleName}" removed successfully` };
  }

  async replaceRoles(id: string, dto: ReplaceRolesDto, actorId?: string) {
    await this.findById(id);

    const roles = await Promise.all(
      dto.roleNames.map((name) => this.usersRepository.findRoleByName(name)),
    );

    const missing = dto.roleNames.filter((_, i) => !roles[i]);
    if (missing.length) {
      throw new BadRequestException(
        `Unknown role name(s): ${missing.join(', ')}`,
      );
    }

    await this.usersRepository.replaceRoles(
      id,
      roles.map((r) => r!.id),
    );

    await this.auditLogService.log({
      actorId,
      action: 'ROLE_CHANGE',
      entity: 'User',
      entityId: id,
      after: { roles: dto.roleNames },
    });

    return { message: 'Roles updated successfully' };
  }

  // ─── Soft-delete / Restore / Permanent-delete ────────────────────

  async remove(id: string, actorId?: string) {
    await this.findById(id);
    await this.usersRepository.softDeleteUser(id, actorId);

    await this.auditLogService.log({
      actorId,
      action: 'DELETE',
      entity: 'User',
      entityId: id,
    });

    return { message: 'User deleted successfully' };
  }

  async restore(id: string, actorId?: string) {
    await this.usersRepository.restore(id);

    await this.auditLogService.log({
      actorId,
      action: 'RESTORE',
      entity: 'User',
      entityId: id,
    });

    return { message: 'User restored successfully' };
  }

  async permanentDelete(
    id: string,
    confirmation: string | undefined,
    actorId?: string,
  ) {
    if (confirmation !== 'DELETE') {
      throw new ForbiddenException(
        'You must type "DELETE" to confirm permanent deletion',
      );
    }

    const user = await this.usersRepository.findDetailById(id, true);
    if (!user) throw new NotFoundException('User not found');

    if (user.deletedAt === null) {
      throw new BadRequestException(
        'User must be soft-deleted before permanent deletion',
      );
    }

    if (actorId && actorId === id) {
      throw new BadRequestException('You cannot permanently delete yourself');
    }

    await this.usersRepository.permanentDelete(id);

    await this.auditLogService.log({
      actorId,
      action: 'DELETE',
      entity: 'User',
      entityId: id,
      after: { permanent: true, email: user.email, username: user.username },
    });

    return { message: 'User permanently deleted' };
  }

  // ─── Bulk ────────────────────────────────────────────────────────

  async bulkAction(dto: BulkActionDto, actorId?: string) {
    const results: {
      succeeded: string[];
      failed: Array<{ id: string; reason: string }>;
    } = {
      succeeded: [],
      failed: [],
    };

    for (const userId of dto.ids) {
      try {
        const exists = await this.usersRepository.findDetailById(userId, true);
        if (!exists) {
          results.failed.push({ id: userId, reason: 'User not found' });
          continue;
        }

        switch (dto.action) {
          case BulkAction.SUSPEND:
            await this.usersRepository.updateStatus(
              userId,
              UserStatus.SUSPENDED,
            );
            break;
          case BulkAction.ACTIVATE:
            await this.usersRepository.updateStatus(userId, UserStatus.ACTIVE);
            break;
          case BulkAction.BAN:
            await this.usersRepository.updateStatus(userId, UserStatus.BANNED);
            break;
          case BulkAction.DELETE:
            await this.usersRepository.softDeleteUser(userId, actorId);
            break;
          case BulkAction.RESTORE:
            await this.usersRepository.restore(userId);
            break;
        }
        results.succeeded.push(userId);
      } catch (error) {
        results.failed.push({
          id: userId,
          reason: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    await this.auditLogService.log({
      actorId,
      action: 'UPDATE',
      entity: 'User',
      after: {
        bulkAction: dto.action,
        reason: dto.reason,
        succeededIds: results.succeeded,
        failedIds: results.failed.map((f) => f.id),
      },
    });

    return {
      message: `${results.succeeded.length} succeeded, ${results.failed.length} failed`,
      succeeded: results.succeeded.length,
      failed: results.failed.length,
      failedDetails: results.failed,
    };
  }

  // ─── Export ──────────────────────────────────────────────────────

  async exportCsv(filters: {
    search?: string;
    role?: string;
    status?: string;
  }): Promise<string> {
    const result = await this.usersRepository.findAllForAdmin(
      filters as never,
      { page: 1, limit: 10000 },
    );

    const rows = result.data.map((u: any) => ({
      id: u.id,
      username: u.username ?? '',
      email: u.email,
      phone: u.phone ?? '',
      status: u.status,
      roles: u.userRoles.map((ur: any) => ur.role.name).join(', '),
      createdAt: u.createdAt.toISOString(),
    }));

    const parser = new Parser({
      fields: [
        'id',
        'username',
        'email',
        'phone',
        'status',
        'roles',
        'createdAt',
      ],
    });

    return parser.parse(rows);
  }
}
