import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../../core/rbac/decorators/roles.decorator';
import { CurrentUser } from '../../../core/auth/decorators/current-user.decorator';
import { RefundsService } from './refunds.service';
import { CreateRefundDto, ProcessRefundDto } from './dto/refund.dto';

@ApiTags('Refunds')
@ApiBearerAuth('access-token')
@Roles('SUPER_ADMIN', 'ADMIN')
@Controller({ path: 'refunds', version: '1' })
export class RefundsController {
  constructor(private readonly refundsService: RefundsService) {}

  @Get()
  @ApiOperation({
    summary: 'List all refund requests, optionally filtered by status',
  })
  findAll(@Query('status') status?: string) {
    return this.refundsService.findAll(status);
  }

  @Get('order/:orderId')
  @ApiOperation({ summary: 'List refunds for a specific order' })
  findByOrder(@Param('orderId') orderId: string) {
    return this.refundsService.findByOrder(orderId);
  }

  @Post()
  @ApiOperation({
    summary:
      'Request a refund for an order — optionally linked to a Return/RMA request',
  })
  create(@Body() dto: CreateRefundDto, @CurrentUser('sub') actorId: string) {
    return this.refundsService.create(dto, actorId);
  }

  @Post(':id/process')
  @ApiOperation({
    summary: 'Approve (process) or reject a pending refund request',
  })
  process(
    @Param('id') id: string,
    @Body() dto: ProcessRefundDto,
    @CurrentUser('sub') actorId: string,
  ) {
    return this.refundsService.process(id, dto, actorId);
  }
}
