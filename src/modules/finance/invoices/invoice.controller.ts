import { Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation } from '@nestjs/swagger';
import { CurrentUser } from '../../../core/auth/decorators/current-user.decorator';
import { Roles } from '../../../core/rbac/decorators/roles.decorator';
import { InvoiceService } from './invoice.service';

@ApiTags('Invoices')
@ApiBearerAuth('access-token')
@Roles('SUPER_ADMIN', 'ADMIN')
@Controller({ path: 'invoices', version: '1' })
export class InvoiceController {
  constructor(private readonly service: InvoiceService) {}

  @Get()
  findAll(
    @Query('status') status?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.service.findAll(
      { status, search },
      page ? parseInt(page, 10) : undefined,
      limit ? parseInt(limit, 10) : undefined,
    );
  }

  @Get(':id')
  findById(@Param('id') id: string) {
    return this.service.findById(id);
  }

  @Post('generate/:orderId')
  @ApiOperation({ summary: 'Generate an invoice snapshot for an order' })
  generate(
    @Param('orderId') orderId: string,
    @CurrentUser('sub') actorId: string,
  ) {
    return this.service.generateForOrder(orderId, actorId);
  }
}
