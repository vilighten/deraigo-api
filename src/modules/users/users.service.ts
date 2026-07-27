import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { UserStatus } from '../../generated/prisma/client';
import { hashPassword } from '../../common/utils/hash.util';
import {
  flattenProfileFields,
  flattenRoles,
} from './interfaces/user-with-relations.interface';
import { UsersRepository } from './repositories/user.repository';
import { QueryUsersDto } from './dto/query-users.dto';
import {
  AssignRoleDto,
  CreateUserDto,
  UpdateUserDto,
  UpdateUserStatusDto,
} from './dto/user-management.dto';
import { BulkActionDto } from './dto/bulk-action.dto';
import { AuditLogService } from '../audit-logs/audit-log.service';

/**
 * Business-logic layer for User Management (admin portal).
 *
 * Responsibilities:
 *  - Validation (email/username uniqueness, role existence)
 *  - Orchestrating repository calls
 *  - Audit logging for every mutating action
 *  - Bulk operations & CSV export
 *
 * Controllers stay thin; all rules live here.
 */
@Injectable()
export class UsersService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly auditLogService: AuditLogService,
  ) {}

  // ─── Queries ─────────────────────────────────────────────────────

  /**
   * Paginated admin list with optional search / role / status filters.
   */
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

  /**
   * Full user detail with profile fields flattened for the API response.
   * Throws if the user does not exist or is soft-deleted.
   */
  async findById(id: string) {
    const user = await this.usersRepository.findDetailById(id);
    if (!user) throw new NotFoundException('User not found');
    return flattenProfileFields(user);
  }

  /**
   * Returns the user's assigned roles and derived permissions.
   */
  async getRolesAndPermissions(id: string) {
    const user = await this.usersRepository.findWithRolesById(id);
    if (!user) throw new NotFoundException('User not found');
    return flattenRoles(user);
  }

  // ─── Create ──────────────────────────────────────────────────────

  /**
   * Creates a new user with profile and default/member roles.
   * Uniqueness checks include soft-deleted rows to prevent collisions on restore.
   */
  async create(dto: CreateUserDto, actorId?: string) {
    const [emailTaken, usernameTaken] = await Promise.all([
      this.usersRepository.findByEmail(dto.email, true),
      this.usersRepository.findByUsername(dto.username, true),
    ]);

    if (emailTaken) throw new ConflictException('Email already registered');
    if (usernameTaken) throw new ConflictException('Username already taken');

    const passwordHash = await hashPassword(dto.password);

    const user = await this.usersRepository.createWithProfileAndRoles({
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
      after: { email: user.email, username: user.username },
    });

    return this.findById(user.id);
  }

  // ─── Update ──────────────────────────────────────────────────────

  /**
   * Updates core identity fields (email, username, phone) and
   * profile name fields. Re-checks uniqueness when email/username change.
   */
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

    await this.usersRepository.updateWithProfile(id, {
      email: dto.email?.toLowerCase(),
      username: dto.username?.toLowerCase(),
      phone: dto.phone,
    });

    await this.auditLogService.log({
      actorId,
      action: 'UPDATE',
      entity: 'User',
      entityId: id,
      before: { email: before.email, username: before.username },
      after: dto,
    });

    return this.findById(id);
  }

  /**
   * Changes user status (ACTIVE, SUSPENDED, BANNED, …).
   * Reason is stored in the audit log for accountability.
   */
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

  // ─── Soft-delete / Restore / Permannt-delete ───────────────────────────────────────

  /**
   * Soft-deletes a user. Order history and wallet records are preserved.
   */
  async softDelete(id: string, actorId?: string) {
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

  /**
   * Restores a soft-deleted user back to ACTIVE status.
   */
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

  async permanentDelete(id: string, actorId?: string) {
    // Allow permanent delete even if already soft-deleted
    const exists = await this.usersRepository.existsById(id);
    if (!exists) throw new NotFoundException('User not found');

    if (actorId && actorId === id) {
      throw new BadRequestException('You cannot permanently delete yourself');
    }

    await this.usersRepository.permanentDelete(id);

    await this.auditLogService.log({
      actorId,
      action: 'DELETE',
      entity: 'User',
      entityId: id,
      after: { permanent: true },
    });

    return { message: 'User permanently deleted' };
  }

  // ─── Roles ───────────────────────────────────────────────────────

  /**
   * Assigns a role to the user (idempotent).
   * Throws if the role name does not exist in the system.
   */
  async assignRole(id: string, dto: AssignRoleDto, actorId?: string) {
    await this.findById(id);

    const role = await this.usersRepository.findRoleByName(dto.roleName);
    if (!role)
      throw new BadRequestException(`Role "${dto.roleName}" does not exist`);

    await this.usersRepository.assignRole(id, role.id);

    await this.auditLogService.log({
      actorId,
      action: 'ROLE_CHANGE',
      entity: 'User',
      entityId: id,
      after: { roleAssigned: dto.roleName },
    });

    return { message: `Role "${dto.roleName}" assigned successfully` };
  }

  /**
   * Removes a specific role from the user.
   */
  async removeRole(id: string, roleName: string, actorId?: string) {
    await this.findById(id);

    const role = await this.usersRepository.findRoleByName(roleName);
    if (!role)
      throw new BadRequestException(`Role "${roleName}" does not exist`);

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

  /**
   * Lists all roles currently assigned to the user.
   */
  async listRoles(id: string) {
    await this.findById(id);
    return this.usersRepository.listRolesForUser(id);
  }

  // ─── Bulk operations ─────────────────────────────────────────────

  /**
   * Applies a single action (SUSPEND / ACTIVATE / BAN / DELETE / RESTORE)
   * to multiple users in one call.
   */
  async bulkAction(dto: BulkActionDto, actorId?: string) {
    const { ids, action, reason } = dto;

    const statusMap: Record<string, UserStatus> = {
      SUSPEND: UserStatus.SUSPENDED,
      ACTIVATE: UserStatus.ACTIVE,
      BAN: UserStatus.BANNED,
      DELETE: UserStatus.DELETED,
      RESTORE: UserStatus.ACTIVE,
    };

    if (action === 'DELETE') {
      await this.usersRepository.bulkSoftDelete(ids, actorId);
    } else if (action === 'RESTORE') {
      await this.usersRepository.bulkRestore(ids);
    } else {
      const status = statusMap[action];
      if (!status) {
        throw new BadRequestException(`Unknown bulk action: ${action}`);
      }
      await this.usersRepository.bulkUpdateStatus(ids, status);
    }

    await this.auditLogService.log({
      actorId,
      action: 'UPDATE',
      entity: 'User',
      after: { ids, action, reason },
    });

    return { message: `Bulk ${action} applied to ${ids.length} users` };
  }

  // ─── Export ──────────────────────────────────────────────────────

  /**
   * Exports the filtered user list as a CSV string (max 10 000 rows).
   * Used by the admin "Export" button.
   */
  async exportCsv(query: QueryUsersDto): Promise<string> {
    const result = await this.usersRepository.findAllForAdmin(
      { search: query.search, role: query.role, status: query.status },
      {
        page: 1,
        limit: 10000,
        sortBy: query.sortBy,
        sortOrder: query.sortOrder,
      },
    );

    const header =
      'ID,Email,Username,First Name,Last Name,Status,Roles,Created At\n';

    const rows = result.data.map((u: any) => {
      const firstName = u.profile?.firstName ?? '';
      const lastName = u.profile?.lastName ?? '';
      const roles = u.userRoles?.map((ur: any) => ur.role.name).join('|') ?? '';
      return [
        u.id,
        u.email,
        u.username ?? '',
        firstName,
        lastName,
        u.status,
        roles,
        u.createdAt.toISOString(),
      ]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(',');
    });

    return header + rows.join('\n');
  }
}
