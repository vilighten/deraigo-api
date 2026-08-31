import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../../common/decorators/public.decorator';
import { Roles } from '../../../core/rbac/decorators/roles.decorator';
import { ProductImagesService } from './product-images.service';
import {
  CreateProductImageDto,
  ReorderProductImagesDto,
} from './dto/product-image.dto';

@ApiTags('Product Images')
@Controller({ path: 'product-images', version: '1' })
export class ProductImagesController {
  constructor(private readonly service: ProductImagesService) {}

  @Public()
  @Get('product/:productId')
  @ApiOperation({ summary: 'List images for a product, in display order' })
  findByProduct(@Param('productId') productId: string) {
    return this.service.findByProduct(productId);
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Post()
  @ApiOperation({
    summary:
      'Add an image to a product. sortOrder auto-appends to the end if omitted.',
  })
  create(@Body() dto: CreateProductImageDto) {
    return this.service.create(dto);
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Put('reorder')
  @ApiOperation({ summary: "Bulk update sortOrder for a product's images" })
  reorder(@Body() dto: ReorderProductImagesDto) {
    return this.service.reorder(dto);
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Delete(':id')
  @ApiOperation({ summary: 'Delete a product image' })
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}
