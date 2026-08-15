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
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../core/rbac/decorators/roles.decorator';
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
  @ApiOperation({ summary: 'List products at/below their low-stock threshold' })
  findLowStock() {
    return this.productService.findLowStock();
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Get a single product with variants' })
  findOne(@Param('id') id: string) {
    return this.productService.findById(id);
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Post()
  @ApiOperation({ summary: 'Create a product' })
  create(@Body() dto: CreateProductDto) {
    return this.productService.create(dto);
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Put(':id')
  @ApiOperation({ summary: 'Update a product' })
  update(@Param('id') id: string, @Body() dto: UpdateProductDto) {
    return this.productService.update(id, dto);
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Delete(':id')
  @ApiOperation({
    summary: 'Archive a product (soft-delete - preserves order history)',
  })
  remove(@Param('id') id: string) {
    return this.productService.remove(id);
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Patch(':id/stock')
  adjustStock(@Param('id') id: string, @Body() dto: { delta: number }) {
    return this.productService.adjustStock(id, dto.delta);
  }
}
