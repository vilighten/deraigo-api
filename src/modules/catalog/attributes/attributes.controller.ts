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
import { SizesService, ColorsService } from './attributes.service';
import {
  CreateSizeDto,
  UpdateSizeDto,
  CreateColorDto,
  UpdateColorDto,
} from './dto/attribute.dto';

@ApiTags('Attributes')
@Controller({ path: 'attributes', version: '1' })
export class AttributesController {
  constructor(
    private readonly sizesService: SizesService,
    private readonly colorsService: ColorsService,
  ) {}

  // ---------- Sizes ----------
  @Public()
  @Get('sizes')
  findSizes(@Query('includeInactive') includeInactive?: string) {
    return this.sizesService.findAll(includeInactive === 'true');
  }

  @Public()
  @Get('sizes/:id')
  findSize(@Param('id') id: string) {
    return this.sizesService.findById(id);
  }

  @Post('sizes')
  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  createSize(@CurrentUser('sub') actorId: string, @Body() dto: CreateSizeDto) {
    return this.sizesService.create(dto, actorId);
  }

  @Put('sizes/:id')
  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  updateSize(
    @CurrentUser('sub') actorId: string,
    @Param('id') id: string,
    @Body() dto: UpdateSizeDto,
  ) {
    return this.sizesService.update(id, dto, actorId);
  }

  @Delete('sizes/:id')
  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @ApiOperation({ summary: 'Delete a size (blocked if variants reference it)' })
  removeSize(@CurrentUser('sub') actorId: string, @Param('id') id: string) {
    return this.sizesService.remove(id, actorId);
  }

  // ---------- Colors ----------
  @Public()
  @Get('colors')
  findColors(@Query('includeInactive') includeInactive?: string) {
    return this.colorsService.findAll(includeInactive === 'true');
  }

  @Public()
  @Get('colors/:id')
  findColor(@Param('id') id: string) {
    return this.colorsService.findById(id);
  }

  @Post('colors')
  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  createColor(
    @CurrentUser('sub') actorId: string,
    @Body() dto: CreateColorDto,
  ) {
    return this.colorsService.create(dto, actorId);
  }

  @Put('colors/:id')
  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  updateColor(
    @CurrentUser('sub') actorId: string,
    @Param('id') id: string,
    @Body() dto: UpdateColorDto,
  ) {
    return this.colorsService.update(id, dto, actorId);
  }

  @Delete('colors/:id')
  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @ApiOperation({
    summary: 'Delete a color (blocked if variants reference it)',
  })
  removeColor(@CurrentUser('sub') actorId: string, @Param('id') id: string) {
    return this.colorsService.remove(id, actorId);
  }
}
