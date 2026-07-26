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
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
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

@ApiTags('Users (Admin)')
@ApiBearerAuth('access-token')
@Roles('SUPER_ADMIN', 'ADMIN')
@Controller({ path: 'users', version: '1' })
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @ApiOperation({
    summary: 'List users - filterable by role/status/search, paginated',
  })
  findAll(@Query() query: QueryUsersDto) {
    return this.usersService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single user with profile, addresses, roles' })
  findOne(@Param('id') id: string) {
    return this.usersService.findById(id);
  }

  @Get(':id/access')
  @ApiOperation({
    summary: 'Get a flattened list of roles + permissions for a user',
  })
  getAccess(@Param('id') id: string) {
    return this.usersService.getRolesAndPermissions(id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new user (admin-created account)' })
  create(@Body() dto: CreateUserDto, @CurrentUser('sub') actorId: string) {
    return this.usersService.create(dto, actorId);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a user' })
  update(@Param('id') id: string, @Body() dto: UpdateUserDto) {
    return this.usersService.update(id, dto);
  }

  // @Patch(':id/status')
  // @ApiOperation({
  //   summary: 'Change user status (active/suspended/banned/etc.)',
  // })
  // updateStatus(@Param('id') id: string, @Body() dto: UpdateUserStatusDto) {
  //   return this.usersService.updateStatus(id, dto);
  // }

  @Patch(':id/status')
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateUserStatusDto,
    @CurrentUser('sub') actorId: string,
  ) {
    return this.usersService.updateStatus(id, dto, actorId);
  }

  @Get(':id/roles')
  @ApiOperation({ summary: "List a user's assigned roles" })
  listRoles(@Param('id') id: string) {
    return this.usersService.listRoles(id);
  }

  @Post(':id/roles')
  @ApiOperation({ summary: 'Assign a role to a user' })
  assignRole(@Param('id') id: string, @Body() dto: AssignRoleDto) {
    return this.usersService.assignRole(id, dto);
  }

  @Delete(':id/roles/:roleName')
  @ApiOperation({ summary: 'Remove a role from a user' })
  removeRole(@Param('id') id: string, @Param('roleName') roleName: string) {
    return this.usersService.removeRole(id, roleName);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft-delete a user' })
  remove(@Param('id') id: string, @CurrentUser('sub') actorId: string) {
    return this.usersService.remove(id, actorId);
  }

  @Post(':id/restore')
  @ApiOperation({ summary: 'Restore a soft-deleted user' })
  restore(@Param('id') id: string) {
    return this.usersService.restore(id);
  }
}
