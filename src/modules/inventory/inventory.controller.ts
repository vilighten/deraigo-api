import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../core/rbac/decorators/roles.decorator';
import { CurrentUser } from '../../core/auth/decorators/current-user.decorator';
import { InventoryService } from './inventory.service';
import { QueryInventoryDto } from './dto/query-inventory.dto';
import { AdjustStockDto } from './dto/adjust-stock.dto';
import { SetStockDto } from './dto/set-stock.dto';
import { UpdateThresholdDto } from './dto/update-threshold.dto';

@ApiTags('Inventory')
@ApiBearerAuth('access-token')
@Roles('SUPER_ADMIN', 'ADMIN')
@Controller({ path: 'inventory', version: '1' })
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Get('stats')
  stats() {
    return this.inventoryService.stats();
  }

  @Get()
  list(@Query() query: QueryInventoryDto) {
    return this.inventoryService.list(query);
  }

  @Get(':variantId/movements')
  movements(@Param('variantId') variantId: string) {
    return this.inventoryService.getMovements(variantId);
  }

  @Post('adjust')
  adjust(@Body() dto: AdjustStockDto, @CurrentUser('sub') actorId: string) {
    return this.inventoryService.adjust(dto, actorId);
  }

  @Post('set')
  setStock(@Body() dto: SetStockDto, @CurrentUser('sub') actorId: string) {
    return this.inventoryService.setStock(dto, actorId);
  }

  @Patch(':variantId/threshold')
  threshold(
    @Param('variantId') variantId: string,
    @Body() dto: UpdateThresholdDto,
  ) {
    return this.inventoryService.updateThreshold(variantId, dto.lowStockAt);
  }
}
