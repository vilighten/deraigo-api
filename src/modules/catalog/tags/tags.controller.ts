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
import { TagsService } from './tags.service';
import { CreateTagDto, UpdateTagDto } from './dto/tag.dto';

@ApiTags('Tags')
@Controller({ path: 'tags', version: '1' })
export class TagsController {
  constructor(private readonly service: TagsService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'List tags (public - storefront filters + admin)' })
  findAll(@Query('search') search?: string) {
    return this.service.findAll(search);
  }

  @Public()
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.service.findById(id);
  }

  @Post()
  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @ApiOperation({ summary: 'Create a tag' })
  create(@CurrentUser('sub') actorId: string, @Body() dto: CreateTagDto) {
    return this.service.create(dto, actorId);
  }

  @Put(':id')
  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @ApiOperation({ summary: 'Update a tag' })
  update(
    @CurrentUser('sub') actorId: string,
    @Param('id') id: string,
    @Body() dto: UpdateTagDto,
  ) {
    return this.service.update(id, dto, actorId);
  }

  @Delete(':id')
  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @ApiOperation({ summary: 'Delete a tag' })
  remove(@CurrentUser('sub') actorId: string, @Param('id') id: string) {
    return this.service.remove(id, actorId);
  }
}
