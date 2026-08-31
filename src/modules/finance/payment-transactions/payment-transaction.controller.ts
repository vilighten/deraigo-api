import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation } from '@nestjs/swagger';
import { Roles } from '../../../core/rbac/decorators/roles.decorator';
import { PaymentTransactionService } from './payment-transaction.service';

@ApiTags('Payment Logs')
@ApiBearerAuth('access-token')
@Roles('SUPER_ADMIN', 'ADMIN')
@Controller({ path: 'payment-transactions', version: '1' })
export class PaymentTransactionController {
  constructor(private readonly service: PaymentTransactionService) {}

  @Get()
  @ApiOperation({
    summary:
      'Reconciliation log of every gateway transaction — read-only; rows ' +
      'are written by payment webhook handlers, not this endpoint.',
  })
  findAll(
    @Query('provider') provider?: string,
    @Query('status') status?: string,
    @Query('purpose') purpose?: string,
    @Query('orderId') orderId?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.service.findAll(
      { provider, status, purpose, orderId },
      page ? parseInt(page, 10) : undefined,
      limit ? parseInt(limit, 10) : undefined,
    );
  }

  @Get(':id')
  findById(@Param('id') id: string) {
    return this.service.findById(id);
  }
}
