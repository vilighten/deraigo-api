// import {
//   BadRequestException,
//   ConflictException,
//   Injectable,
//   NotFoundException,
// } from '@nestjs/common';
// import { Prisma } from '../../generated/prisma/client';
// import { PrismaService } from '../../database/prisma/prisma.service';
// import { PaginationParams } from '../../common/interfaces/pagination.interface';
// import { hashPassword } from '../../common/utils/hash.util';
// import { UserRepository } from './repositories/user.repository';
// import {
//   AssignRoleDto,
//   CreateUserDto,
//   UpdateUserDto,
//   UpdateUserStatusDto,
// } from './dto/user-management.dto';

// @Injectable()
// export class UsersService {
//   constructor(
//     private readonly prisma: PrismaService,
//     private readonly userRepository: UserRepository,
//   ) {}

//   async findAll(pagination: PaginationParams) {
//     const where: Prisma.UserWhereInput = pagination.search
//       ? {
//           OR: [
//             { email: { contains: pagination.search, mode: 'insensitive' } },
//             { username: { contains: pagination.search, mode: 'insensitive' } },
//             { phone: { contains: pagination.search, mode: 'insensitive' } },
//           ],
//         }
//       : {};

//     return this.userRepository.paginate(pagination, where, {
//       profile: true,
//       userRoles: { include: { role: true } },
//     });
//   }

//   async findById(id: string) {
//     const user = await this.prisma.user.findFirst({
//       where: { id, deletedAt: null },
//       include: {
//         profile: true,
//         userRoles: { include: { role: true } },
//       },
//     });

//     if (!user) {
//       throw new NotFoundException('User not found');
//     }

//     return user;
//   }

//   async create(dto: CreateUserDto) {
//     const [emailTaken, usernameTaken] = await Promise.all([
//       this.userRepository.isEmailTaken(dto.email),
//       this.userRepository.isUsernameTaken(dto.username),
//       this.userRepository.isUsernameTaken(dto.username),
//     ]);

//     if (emailTaken) throw new ConflictException('Email already registered');
//     if (usernameTaken) throw new ConflictException('Username already taken');

//     const passwordHash = await hashPassword(dto.password);

//     return this.prisma.executeInTransaction(async (tx) => {
//       const user = await tx.user.create({
//         data: {
//           email: dto.email,
//           firstName: dto.firstName,
//           lastName: dto.lastName,
//           username: dto.username,
//           phone: dto.phone,
//           password: passwordHash,
//           status: dto.status ?? 'ACTIVE',
//         },
//       });

//       const roleNames = dto.roleNames?.length ? dto.roleNames : ['MEMBER'];
//       const roles = await tx.role.findMany({
//         where: { name: { in: roleNames } },
//       });

//       if (roles.length !== roleNames.length) {
//         throw new BadRequestException(
//           'One or more provided role names do not exist',
//         );
//       }

//       await tx.userRole.createMany({
//         data: roles.map((role) => ({ userId: user.id, roleId: role.id })),
//       });

//       return user;
//     });
//   }

//   async update(id: string, dto: UpdateUserDto) {
//     await this.findById(id);

//     if (dto.email) {
//       const taken = await this.userRepository.isEmailTaken(dto.email);
//       if (taken) throw new ConflictException('Email already registered');
//     }
//     if (dto.username) {
//       const taken = await this.userRepository.isUsernameTaken(dto.username);
//       if (taken) throw new ConflictException('Username already taken');
//     }

//     const data: Prisma.UserUpdateInput = {
//       email: dto.email,
//       username: dto.username,
//       phone: dto.phone,
//       status: dto.status,
//     };

//     if (dto.password) {
//       data.password = await hashPassword(dto.password);
//     }

//     return this.userRepository.update(id, data);
//   }

//   async updateStatus(id: string, dto: UpdateUserStatusDto) {
//     await this.findById(id);
//     return this.userRepository.update(id, { status: dto.status });
//   }

//   async assignRole(id: string, dto: AssignRoleDto) {
//     await this.findById(id);

//     const role = await this.prisma.role.findFirst({
//       where: { name: dto.roleName },
//     });
//     if (!role) {
//       throw new BadRequestException(`Role "${dto.roleName}" does not exist`);
//     }

//     await this.prisma.userRole.upsert({
//       where: { userId_roleId: { userId: id, roleId: role.id } },
//       update: {},
//       create: { userId: id, roleId: role.id },
//     });

//     return { message: `Role "${dto.roleName}" assigned successfully` };
//   }

//   async removeRole(id: string, roleName: string) {
//     await this.findById(id);

//     const role = await this.prisma.role.findFirst({
//       where: { name: roleName },
//     });
//     if (!role) {
//       throw new BadRequestException(`Role "${roleName}" does not exist`);
//     }

//     await this.prisma.userRole.deleteMany({
//       where: { userId: id, roleId: role.id },
//     });

//     return { message: `Role "${roleName}" removed successfully` };
//   }

//   async softDelete(id: string) {
//     await this.findById(id);
//     await this.userRepository.softDelete(id);
//     return { message: 'User deleted successfully' };
//   }

//   async restore(id: string) {
//     const user = await this.prisma.user.findFirst({
//       where: { id },
//       // includeDeleted bypasses the soft-delete filter in PrismaService middleware
//       ...({ includeDeleted: true } as Record<string, unknown>),
//     });

//     if (!user) {
//       throw new NotFoundException('User not found');
//     }

//     return this.prisma.user.update({
//       where: { id },
//       data: { deletedAt: null, status: 'ACTIVE' },
//     });
//   }
// }
