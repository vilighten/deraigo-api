import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { hashPassword } from '../../common/utils/hash.util';
import { flattenRoles } from './interfaces/user-with-relations.interface';
import { UsersRepository } from './repositories/user.repository';
import { QueryUsersDto } from './dto/query-users.dto';
import {
  AssignRoleDto,
  CreateUserDto,
  UpdateUserDto,
  UpdateUserStatusDto,
} from './dto/user-management.dto';
import { AuditLogService } from '../audit-logs/audit-log.service';

@Injectable()
export class UsersService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly auditLogService: AuditLogService,
  ) {}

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

  async findById(id: string) {
    const user = await this.usersRepository.findDetailById(id);
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async getRolesAndPermissions(id: string) {
    const user = await this.usersRepository.findWithRolesById(id);
    if (!user) throw new NotFoundException('User not found');
    return flattenRoles(user);
  }

  async create(dto: CreateUserDto, actorId?: string) {
    const [emailTaken, usernameTaken] = await Promise.all([
      this.usersRepository.findByEmail(dto.email, true),
      this.usersRepository.findByUsername(dto.username, true),
    ]);

    if (emailTaken) throw new ConflictException('Email already registered');
    if (usernameTaken) throw new ConflictException('Username already taken');

    const passwordHash = await hashPassword(dto.password);

    const user = await this.usersRepository.createWithProfileAndRoles({
      email: dto.email,
      username: dto.username,
      phone: dto.phone,
      firstName: dto.firstName,
      lastName: dto.lastName,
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

    return user;
  }

  async update(id: string, dto: UpdateUserDto, actorId?: string) {
    const before = await this.findById(id);

    if (dto.email) {
      const existing = await this.usersRepository.findByEmail(dto.email, true);
      if (existing && existing.id !== id) {
        throw new ConflictException('Email already registered');
      }
    }

    if (dto.username) {
      const existing = await this.usersRepository.findByUsername(
        dto.username,
        true,
      );
      if (existing && existing.id !== id) {
        throw new ConflictException('Username already taken');
      }
    }

    const updated = await this.usersRepository.update(id, {
      email: dto.email?.toLowerCase(),
      username: dto.username?.toLowerCase(),
      phone: dto.phone,
      firstName: dto.firstName,
      lastName: dto.lastName,
    });

    await this.auditLogService.log({
      actorId,
      action: 'UPDATE',
      entity: 'User',
      entityId: id,
      before: { email: before.email, username: before.username },
      after: dto,
    });

    return updated;
  }

  async updateAvatar(id: string, avatarUrl: string) {
    await this.findById(id);
    return this.usersRepository.update(id, { avatarUrl });
  }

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

  async restore(id: string) {
    await this.usersRepository.restore(id);
    return { message: 'User restored successfully' };
  }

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

  async removeRole(id: string, roleName: string) {
    await this.findById(id);

    const role = await this.usersRepository.findRoleByName(roleName);
    if (!role)
      throw new BadRequestException(`Role "${roleName}" does not exist`);

    await this.usersRepository.removeRole(id, role.id);
    return { message: `Role "${roleName}" removed successfully` };
  }

  async listRoles(id: string) {
    await this.findById(id);
    return this.usersRepository.listRolesForUser(id);
  }
}
