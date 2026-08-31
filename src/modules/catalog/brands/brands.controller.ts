import {
  Body,
  Controller,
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
import { BrandsService } from './brands.service';
import { CreateBrandDto, UpdateBrandDto } from './dto/brand.dto';

@ApiTags('Brands')
@Controller({ path: 'brands', version: '1' })
export class BrandsController {
  constructor(private readonly service: BrandsService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'List brands (public - storefront + admin)' })
  findAll(@Query('includeInactive') includeInactive?: string) {
    return this.service.findAll(includeInactive === 'true');
  }

  @Public()
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.service.findById(id);
  }

  @Post()
  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @ApiOperation({ summary: 'Create a brand' })
  create(@CurrentUser('sub') actorId: string, @Body() dto: CreateBrandDto) {
    return this.service.create(dto, actorId);
  }

  @Put(':id')
  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @ApiOperation({ summary: 'Update a brand' })
  update(
    @CurrentUser('sub') actorId: string,
    @Param('id') id: string,
    @Body() dto: UpdateBrandDto,
  ) {
    return this.service.update(id, dto, actorId);
  }

  @Delete(':id')
  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @ApiOperation({
    summary: 'Delete a brand (blocked if products reference it)',
  })
  remove(@CurrentUser('sub') actorId: string, @Param('id') id: string) {
    return this.service.remove(id, actorId);
  }
}
