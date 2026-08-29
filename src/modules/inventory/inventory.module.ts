import { Module } from '@nestjs/common';
import { InventoryController } from './inventory.controller';
import { InventoryService } from './inventory.service';
import { WarehousesController } from './warehouses.controller';

@Module({
  controllers: [InventoryController, WarehousesController],
  providers: [InventoryService],
  exports: [InventoryService],
})
export class InventoryModule {}
