import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { OrderService } from './order.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { UpdatePaymentStatusDto } from './dto/update-payment-status.dto';
import { QueryOrderDto } from './dto/query-order.dto';

@ApiTags('Orders')
@Controller({ path: 'orders', version: '1' })
export class OrderController {
  constructor(private readonly orderService: OrderService) {}

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN', 'INSIDER')
  @Get()
  @ApiOperation({ summary: 'List orders - filterable, paginated' })
  findAll(@Query() query: QueryOrderDto) {
    return this.orderService.findAll(query);
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Get('stats')
  @ApiOperation({ summary: 'Order summary stats for the dashboard' })
  getStats() {
    return this.orderService.getStats();
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN', 'INSIDER')
  @Get(':id')
  @ApiOperation({ summary: 'Get a single order with items and timeline' })
  findOne(@Param('id') id: string) {
    return this.orderService.findById(id);
  }

  // Guest checkout supported - order creation is public, but if the
  // requester happens to be logged in, the order gets linked to their account.
  @Public()
  @Post()
  @ApiOperation({ summary: 'Place a new order (guest or logged-in member)' })
  create(@Body() dto: CreateOrderDto, @Req() req: Request) {
    const userId = (req as unknown as { user?: { sub: string } }).user?.sub;
    return this.orderService.create(dto, userId);
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Patch(':id/status')
  @ApiOperation({ summary: 'Update shipping status and timeline' })
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateOrderStatusDto,
    @CurrentUser('sub') actorId: string,
  ) {
    return this.orderService.updateStatus(id, dto, actorId);
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Patch(':id/payment-status')
  @ApiOperation({ summary: 'Update payment status' })
  updatePaymentStatus(
    @Param('id') id: string,
    @Body() dto: UpdatePaymentStatusDto,
  ) {
    return this.orderService.updatePaymentStatus(id, dto);
  }

  @ApiBearerAuth('access-token')
  @Get('me')
  @ApiOperation({ summary: "List the current user's own orders" })
  findMyOrders(
    @CurrentUser('sub') userId: string,
    @Query() query: QueryOrderDto,
  ) {
    return this.orderService.findAll({ ...query, userId });
  }
}
