import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { RolesRepository } from './repositories/roles.repository';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { AssignPermissionsDto } from './dto/assign-permissions.dto';

@Injectable()
export class RolesService {
  constructor(private readonly rolesRepository: RolesRepository) {}

  async findAll() {
    return this.rolesRepository.findAllWithCounts();
  }

  async findById(id: string) {
    const role = await this.rolesRepository.findByIdWithPermissions(id);
    if (!role) throw new NotFoundException('Role not found');
    return role;
  }

  async findAllPermissions() {
    return this.rolesRepository.findAllPermissions();
  }

  async create(dto: CreateRoleDto) {
    const existing = await this.rolesRepository.findByName(dto.name);
    if (existing)
      throw new ConflictException(`Role "${dto.name}" already exists`);

    return this.rolesRepository.createWithPermissions({
      name: dto.name,
      description: dto.description,
      permissionNames: dto.permissionNames ?? [],
    });
  }

  async update(id: string, dto: UpdateRoleDto) {
    await this.findById(id);
    return this.rolesRepository.update(id, { description: dto.description });
  }

  async replacePermissions(id: string, dto: AssignPermissionsDto) {
    await this.findById(id);
    // isSystem roles CAN have their permissions edited (that's how you'd
    // fine-tune what SUPER_ADMIN/ADMIN/INSIDER/MEMBER can do) - only
    // deletion of the role itself is blocked below.
    return this.rolesRepository.replacePermissions(id, dto.permissionNames);
  }

  async remove(id: string) {
    const role = await this.findById(id);

    if (role.isSystem) {
      throw new BadRequestException(
        `"${role.name}" is a system role and cannot be deleted`,
      );
    }

    const userCount = await this.rolesRepository.countUsersWithRole(id);
    if (userCount > 0) {
      throw new BadRequestException(
        `Cannot delete role "${role.name}" - it is still assigned to ${userCount} user(s)`,
      );
    }

    await this.rolesRepository.softDelete(id);
    return { message: 'Role deleted successfully' };
  }
}
