import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../core/rbac/decorators/roles.decorator';
import { ShippingService } from './shipping.service';
import {
  CreateShippingZoneDto,
  UpdateShippingZoneDto,
} from './dto/shipping-zone.dto';

@ApiTags('Shipping')
@Controller('shipping')
export class ShippingController {
  constructor(private readonly shippingService: ShippingService) {}

  @Public()
  @Get('zones')
  findAll() {
    return this.shippingService.findAll();
  }

  @Public()
  @Get('charge')
  getCharge(@Query('city') city: string, @Query('methodId') methodId?: string) {
    if (methodId) {
      return this.shippingService.getChargeForCityAndMethod(city, methodId);
    }
    return this.shippingService.getChargeForCity(city);
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Get('zones/:id')
  findOne(@Param('id') id: string) {
    return this.shippingService.findById(id);
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Post('zones')
  create(@Body() dto: CreateShippingZoneDto) {
    return this.shippingService.create(dto);
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Put('zones/:id')
  update(@Param('id') id: string, @Body() dto: UpdateShippingZoneDto) {
    return this.shippingService.update(id, dto);
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Delete('zones/:id')
  remove(@Param('id') id: string) {
    return this.shippingService.remove(id);
  }
}
