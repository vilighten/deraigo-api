import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../core/auth/decorators/current-user.decorator';
import { Roles } from '../../core/rbac/decorators/roles.decorator';
import { AddressService } from './address.service';
import { CreateAddressDto, UpdateAddressDto } from './dto/address.dto';

@ApiTags('Addresses')
@ApiBearerAuth('access-token')
@Controller({ path: 'addresses', version: '1' })
export class AddressController {
  constructor(private readonly addressService: AddressService) {}

  /* ========== SELF (current user) ========== */

  @Get()
  @ApiOperation({ summary: "List the current user's addresses" })
  findAll(@CurrentUser('sub') userId: string) {
    return this.addressService.findAll(userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single address by id' })
  findOne(@CurrentUser('sub') userId: string, @Param('id') id: string) {
    return this.addressService.findOne(userId, id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new address' })
  create(@CurrentUser('sub') userId: string, @Body() dto: CreateAddressDto) {
    return this.addressService.create(userId, dto);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update an address' })
  update(
    @CurrentUser('sub') userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateAddressDto,
  ) {
    return this.addressService.update(userId, id, dto);
  }

  @Patch(':id/default')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark this address as the default address' })
  setDefault(@CurrentUser('sub') userId: string, @Param('id') id: string) {
    return this.addressService.setDefault(userId, id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete an address' })
  remove(@CurrentUser('sub') userId: string, @Param('id') id: string) {
    return this.addressService.remove(userId, id);
  }

  /* ========== ADMIN (any user) ========== */
  /* Static path "user/..." must be BEFORE generic :id if conflicts — 
     here prefix is different so OK */

  @Get('user/:userId')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @ApiOperation({ summary: "Admin: list a user's addresses" })
  adminFindAll(@Param('userId') userId: string) {
    return this.addressService.findAll(userId);
  }

  @Post('user/:userId')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @ApiOperation({ summary: 'Admin: create address for a user' })
  adminCreate(@Param('userId') userId: string, @Body() dto: CreateAddressDto) {
    return this.addressService.create(userId, dto);
  }

  @Put('user/:userId/:addressId')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @ApiOperation({ summary: 'Admin: update a user address' })
  adminUpdate(
    @Param('userId') userId: string,
    @Param('addressId') addressId: string,
    @Body() dto: UpdateAddressDto,
  ) {
    return this.addressService.update(userId, addressId, dto);
  }

  @Patch('user/:userId/:addressId/default')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Admin: set default address' })
  adminSetDefault(
    @Param('userId') userId: string,
    @Param('addressId') addressId: string,
  ) {
    return this.addressService.setDefault(userId, addressId);
  }

  @Delete('user/:userId/:addressId')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @ApiOperation({ summary: 'Admin: delete a user address' })
  adminRemove(
    @Param('userId') userId: string,
    @Param('addressId') addressId: string,
  ) {
    return this.addressService.remove(userId, addressId);
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Put('user/:userId/:addressId')
  updateForAdmin(
    @Param('userId') userId: string,
    @Param('addressId') addressId: string,
    @Body() dto: UpdateAddressDto,
  ) {
    return this.addressService.updateAdmin(userId, addressId, dto);
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Delete('user/:userId/:addressId')
  removeForAdmin(
    @Param('userId') userId: string,
    @Param('addressId') addressId: string,
  ) {
    return this.addressService.removeAdmin(userId, addressId);
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Patch('user/:userId/:addressId/default')
  setDefaultForAdmin(
    @Param('userId') userId: string,
    @Param('addressId') addressId: string,
  ) {
    return this.addressService.setDefaultAdmin(userId, addressId);
  }
}
