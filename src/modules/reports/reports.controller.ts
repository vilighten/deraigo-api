import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../core/rbac/decorators/roles.decorator';
import { ReportsService } from './reports.service';

@ApiTags('Reports')
@ApiBearerAuth('access-token')
@Roles('SUPER_ADMIN', 'ADMIN')
@Controller({ path: 'reports', version: '1' })
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('sales-trend')
  getSalesTrend(@Query('days') days?: string) {
    return this.reportsService.getSalesTrend(days ? parseInt(days, 10) : 30);
  }

  @Get('top-products')
  getTopProducts(@Query('limit') limit?: string, @Query('days') days?: string) {
    return this.reportsService.getTopProducts(
      limit ? parseInt(limit, 10) : 5,
      days ? parseInt(days, 10) : 30,
    );
  }

  @Get('order-status-breakdown')
  getOrderStatusBreakdown() {
    return this.reportsService.getOrderStatusBreakdown();
  }

  @Get('revenue-by-channel')
  getRevenueByChannel(@Query('days') days?: string) {
    return this.reportsService.getRevenueByChannel(
      days ? parseInt(days, 10) : 30,
    );
  }
}
