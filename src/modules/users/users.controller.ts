// import {
//   Body,
//   Controller,
//   Delete,
//   Get,
//   HttpCode,
//   HttpStatus,
//   Param,
//   Patch,
//   Post,
//   Put,
// } from '@nestjs/common';
// import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
// import { Roles } from '../../common/decorators/roles.decorator';
// import { Permissions } from '../../common/decorators/permissions.decorator';
// import { Pagination } from '../../common/decorators/pagination.decorator';
// import type { PaginationParams } from '../../common/interfaces/pagination.interface';
// import { UsersService } from './users.service';
// import {
//   AssignRoleDto,
//   CreateUserDto,
//   UpdateUserDto,
//   UpdateUserStatusDto,
// } from './dto/user-management.dto';

// @ApiTags('Users (Admin)')
// @ApiBearerAuth('access-token')
// @Roles('SUPER_ADMIN', 'ADMIN')
// @Controller({ path: 'users', version: '1' })
// export class UsersController {
//   constructor(private readonly usersService: UsersService) {}

//   @Get()
//   @Permissions('users.read')
//   @ApiOperation({ summary: 'List users with pagination, search and sorting' })
//   findAll(@Pagination() pagination: PaginationParams) {
//     return this.usersService.findAll(pagination);
//   }

//   @Get(':id')
//   @Permissions('users.read')
//   @ApiOperation({ summary: 'Get a single user with profile and roles' })
//   findOne(@Param('id') id: string) {
//     return this.usersService.findById(id);
//   }

//   @Post()
//   @Permissions('users.create')
//   @ApiOperation({ summary: 'Create a new user (admin-created account)' })
//   create(@Body() dto: CreateUserDto) {
//     return this.usersService.create(dto);
//   }

//   @Put(':id')
//   @Permissions('users.update')
//   @ApiOperation({ summary: 'Update a user' })
//   update(@Param('id') id: string, @Body() dto: UpdateUserDto) {
//     return this.usersService.update(id, dto);
//   }

//   @Patch(':id/status')
//   @Permissions('users.update')
//   @ApiOperation({ summary: 'Change a user status (active/inactive/suspended)' })
//   updateStatus(@Param('id') id: string, @Body() dto: UpdateUserStatusDto) {
//     return this.usersService.updateStatus(id, dto);
//   }

//   @Post(':id/roles')
//   @Permissions('users.update')
//   @ApiOperation({ summary: 'Assign a role to a user' })
//   assignRole(@Param('id') id: string, @Body() dto: AssignRoleDto) {
//     return this.usersService.assignRole(id, dto);
//   }

//   @Delete(':id/roles/:roleName')
//   @HttpCode(HttpStatus.OK)
//   @Permissions('users.update')
//   @ApiOperation({ summary: 'Remove a role from a user' })
//   removeRole(@Param('id') id: string, @Param('roleName') roleName: string) {
//     return this.usersService.removeRole(id, roleName);
//   }

//   @Delete(':id')
//   @Permissions('users.delete')
//   @ApiOperation({ summary: 'Soft-delete a user' })
//   remove(@Param('id') id: string) {
//     return this.usersService.softDelete(id);
//   }

//   @Post(':id/restore')
//   @HttpCode(HttpStatus.OK)
//   @Permissions('users.update')
//   @ApiOperation({ summary: 'Restore a soft-deleted user' })
//   restore(@Param('id') id: string) {
//     return this.usersService.restore(id);
//   }
// }
