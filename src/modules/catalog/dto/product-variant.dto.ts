import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsInt,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Min,
} from 'class-validator';

export class CreateProductVariantDto {
  @ApiPropertyOptional({
    description:
      'Existing variant id — include to update in place, omit to create new. ' +
      'Any existing variant NOT present in the incoming array is soft-deleted ' +
      '(never hard-deleted), since OrderItem/BagItem/WarehouseStock/StockMovement/ ' +
      'PurchaseOrderItem all reference variantId.',
  })
  @IsOptional()
  @IsUUID()
  id?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  sku?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  barcode?: string;

  @ApiPropertyOptional({ description: 'FK to Size table' })
  @IsOptional()
  @IsUUID()
  sizeId?: string;

  @ApiPropertyOptional({ description: 'FK to Color table' })
  @IsOptional()
  @IsUUID()
  colorId?: string;

  @ApiPropertyOptional({
    description:
      'Free-form extra attributes (material, fit, capacity, etc.) — escape ' +
      'hatch so new variant dimensions do not require a schema migration.',
  })
  @IsOptional()
  @IsObject()
  attributes?: Record<string, unknown>;

  @ApiPropertyOptional({ description: 'null/omit = inherit Product.price' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  price?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  comparePrice?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  costPrice?: number;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  stock?: number;

  @ApiPropertyOptional({ default: 5 })
  @IsOptional()
  @IsInt()
  @Min(0)
  lowStockAt?: number;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  trackInventory?: boolean;
}
