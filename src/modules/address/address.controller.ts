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
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AddressService } from './address.service';
import { CreateAddressDto, UpdateAddressDto } from './dto/address.dto';

@ApiTags('Addresses')
@ApiBearerAuth('access-token')
@Controller({ path: 'addresses', version: '1' })
export class AddressController {
  constructor(private readonly addressService: AddressService) {}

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
}
