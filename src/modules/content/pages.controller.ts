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
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../core/rbac/decorators/roles.decorator';
import { PagesService } from './pages.service';
import { CreatePageDto, UpdatePageDto } from '../content/dto/page.dto';

@ApiTags('Pages')
@Controller({ path: 'pages', version: '1' })
export class PagesController {
  constructor(private readonly pagesService: PagesService) {}

  @Public()
  @Get()
  findAll() {
    return this.pagesService.findAll(true);
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Get('admin')
  findAllAdmin() {
    return this.pagesService.findAll(false);
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Get('admin/:id')
  findByIdAdmin(@Param('id') id: string) {
    return this.pagesService.findById(id);
  }

  @Public()
  @Get(':slug')
  findBySlug(@Param('slug') slug: string) {
    return this.pagesService.findBySlug(slug);
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Post()
  create(@Body() dto: CreatePageDto) {
    return this.pagesService.create(dto);
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Put(':id')
  update(@Param('id') id: string, @Body() dto: UpdatePageDto) {
    return this.pagesService.update(id, dto);
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.pagesService.remove(id);
  }
}
