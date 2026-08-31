import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { Public } from '../../../common/decorators/public.decorator';
import { Roles } from '../../../core/rbac/decorators/roles.decorator';
import { CurrentUser } from '../../../core/auth/decorators/current-user.decorator';
import { RequireFeature } from '../../../core/feature-flags/feature-flag.guard';
import { OrderService } from './order.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { UpdatePaymentStatusDto } from './dto/update-payment-status.dto';
import { QueryOrderDto } from './dto/query-order.dto';
import { OrderPrintService } from './order-print.service';
import { OrderExportService } from './order-export.service';

@ApiTags('Orders')
@Controller({ path: 'orders', version: '1' })
export class OrderController {
  constructor(
    private readonly orderService: OrderService,
    private readonly orderPrintService: OrderPrintService,
    private readonly orderExportService: OrderExportService,
  ) {}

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
  @Get('me')
  @ApiOperation({ summary: "List the current user's own orders" })
  findMyOrders(
    @CurrentUser('sub') userId: string,
    @Query() query: QueryOrderDto,
  ) {
    return this.orderService.findAll({ ...query, userId });
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN', 'INSIDER')
  @Get(':id')
  @ApiOperation({
    summary: 'Get a single order with items, timeline, returns, refunds',
  })
  findOne(@Param('id') id: string) {
    return this.orderService.findById(id);
  }

  // Guest checkout supported - order creation is public, but if the
  // requester happens to be logged in, the order gets linked to their account.
  @Public()
  @Post()
  @ApiOperation({
    summary: 'Place a new order (guest or logged-in member)',
    description:
      'Pass idempotencyKey to make retried checkout submissions safe — a ' +
      'repeated request with the same key returns the original order.',
  })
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

  @Get(':id/sticker')
  @ApiOperation({
    summary: 'Download a printable 4x6 shipping sticker (PDF) for one order',
  })
  async downloadSticker(@Param('id') id: string, @Res() res: Response) {
    const buffer = await this.orderPrintService.generateSticker(id);
    res.header('Content-Type', 'application/pdf');
    res.header(
      'Content-Disposition',
      `inline; filename="order-${id}-sticker.pdf"`,
    );
    res.send(buffer);
  }

  @RequireFeature('bulk-sticker-printing', 'admin')
  @Post('stickers/bulk')
  @ApiOperation({
    summary: 'Download printable stickers for multiple orders in one PDF',
  })
  async downloadBulkStickers(
    @Body() dto: { orderIds: string[] },
    @Res() res: Response,
  ) {
    const buffer = await this.orderPrintService.generateBulkStickers(
      dto.orderIds,
    );
    res.header('Content-Type', 'application/pdf');
    res.header(
      'Content-Disposition',
      `inline; filename="order-stickers-${Date.now()}.pdf"`,
    );
    res.send(buffer);
  }

  @RequireFeature('order-export', 'admin')
  @Get('export/excel')
  @ApiOperation({
    summary: 'Export the current filtered order list as an Excel file',
  })
  async exportExcel(@Query() query: QueryOrderDto, @Res() res: Response) {
    const buffer = await this.orderExportService.exportToExcel({
      paymentStatus: query.paymentStatus,
      shippingStatus: query.shippingStatus,
      search: query.search,
    });

    res.header(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.header(
      'Content-Disposition',
      `attachment; filename="orders-${Date.now()}.xlsx"`,
    );
    res.send(buffer);
  }

  @RequireFeature('order-export', 'admin')
  @Get('export/csv')
  @ApiOperation({
    summary: 'Export the current filtered order list as a CSV file',
  })
  async exportCsv(@Query() query: QueryOrderDto, @Res() res: Response) {
    const buffer = await this.orderExportService.exportToCsv({
      paymentStatus: query.paymentStatus,
      shippingStatus: query.shippingStatus,
      search: query.search,
    });

    res.header('Content-Type', 'text/csv');
    res.header(
      'Content-Disposition',
      `attachment; filename="orders-${Date.now()}.csv"`,
    );
    res.send(buffer);
  }
}
