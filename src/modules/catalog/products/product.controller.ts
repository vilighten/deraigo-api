import {
  Body,
  Controller,
  Patch,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../../common/decorators/public.decorator';
import { CurrentUser } from '../../../core/auth/decorators/current-user.decorator';
import { Roles } from '../../../core/rbac/decorators/roles.decorator';
import { ProductService } from './product.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { QueryProductDto } from './dto/query-product.dto';

@ApiTags('Products')
@Controller({ path: 'products', version: '1' })
export class ProductController {
  constructor(private readonly productService: ProductService) {}

  @Public()
  @Get()
  @ApiOperation({
    summary:
      'List products - filterable, paginated (public - storefront + admin)',
  })
  findAll(@Query() query: QueryProductDto) {
    return this.productService.findAll(query);
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Get('low-stock')
  @ApiOperation({
    summary: 'Low-stock report across simple products AND variants',
  })
  findLowStock() {
    return this.productService.findLowStock();
  }

  @Public()
  @Get(':id')
  @ApiOperation({
    summary:
      'Get a single product with variants, images, collections, and tags',
  })
  findOne(@Param('id') id: string) {
    return this.productService.findById(id);
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Post()
  @ApiOperation({ summary: 'Create a product' })
  create(@CurrentUser('sub') actorId: string, @Body() dto: CreateProductDto) {
    return this.productService.create(dto, actorId);
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Put(':id')
  @ApiOperation({
    summary:
      'Update a product. Variant sync is upsert-safe: pass `id` on a variant ' +
      'to update it in place, omit `id` to create a new one — any existing ' +
      'variant NOT included is soft-deleted (order/stock history preserved).',
  })
  update(
    @CurrentUser('sub') actorId: string,
    @Param('id') id: string,
    @Body() dto: UpdateProductDto,
  ) {
    return this.productService.update(id, dto, actorId);
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Delete(':id')
  @ApiOperation({
    summary: 'Archive a product (soft-delete - preserves order history)',
  })
  remove(@CurrentUser('sub') actorId: string, @Param('id') id: string) {
    return this.productService.remove(id, actorId);
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Patch(':id/stock')
  @ApiOperation({ summary: 'Adjust stock for a simple (no-variant) product' })
  adjustStock(
    @CurrentUser('sub') actorId: string,
    @Param('id') id: string,
    @Body() dto: { delta: number },
  ) {
    return this.productService.adjustStock(id, dto.delta, actorId);
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Patch('variants/:variantId/stock')
  @ApiOperation({ summary: 'Adjust stock for a specific variant' })
  adjustVariantStock(
    @CurrentUser('sub') actorId: string,
    @Param('variantId') variantId: string,
    @Body() dto: { delta: number },
  ) {
    return this.productService.adjustVariantStock(
      variantId,
      dto.delta,
      actorId,
    );
  }
}
