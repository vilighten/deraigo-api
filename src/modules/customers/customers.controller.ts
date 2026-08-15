import { Controller, Get, Param, Query, ParseUUIDPipe } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../core/rbac/decorators/roles.decorator';
import { CustomersService } from './customers.service';
import { QueryCustomersDto } from './dto/query-customers.dto';

@ApiTags('Customers (Admin)')
@ApiBearerAuth('access-token')
@Roles('SUPER_ADMIN', 'ADMIN')
@Controller({ path: 'customers', version: '1' })
export class CustomersController {
  constructor(private readonly customersService: CustomersService) {}

  @Get()
  @ApiOperation({ summary: 'List customers (non-staff users)' })
  findAll(@Query() query: QueryCustomersDto) {
    return this.customersService.findAll(query);
  }

  @Get('blocked')
  @ApiOperation({ summary: 'Suspended + banned customers' })
  findBlocked(@Query() query: QueryCustomersDto) {
    return this.customersService.findBlocked(query);
  }

  @Get('deleted')
  @ApiOperation({ summary: 'Soft-deleted customers' })
  findDeleted(@Query() query: QueryCustomersDto) {
    return this.customersService.findDeleted(query);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Customer counts for dashboard cards' })
  stats() {
    return this.customersService.stats();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Customer detail' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.customersService.findOne(id);
  }

  @Get(':id/addresses')
  findAddresses(@Param('id', ParseUUIDPipe) id: string) {
    return this.customersService.findAddresses(id);
  }

  @Get(':id/wishlist')
  findWishlist(@Param('id', ParseUUIDPipe) id: string) {
    return this.customersService.findWishlist(id);
  }
}
