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
import { CollectionsService } from './collections.service';
import {
  CreateCollectionDto,
  UpdateCollectionDto,
  QueryCollectionDto,
} from './dto/collection.dto';

@ApiTags('Collections')
@Controller({ path: 'collections', version: '1' })
export class CollectionsController {
  constructor(private readonly service: CollectionsService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'List collections (public - storefront + admin)' })
  findAll(@Query() query: QueryCollectionDto) {
    return this.service.findAll(query);
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Get a collection with its products' })
  findOne(@Param('id') id: string) {
    return this.service.findById(id);
  }

  @Post()
  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @ApiOperation({ summary: 'Create a collection' })
  create(
    @CurrentUser('sub') actorId: string,
    @Body() dto: CreateCollectionDto,
  ) {
    return this.service.create(dto, actorId);
  }

  @Put(':id')
  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @ApiOperation({
    summary:
      'Update a collection. productIds fully replaces membership (not additive).',
  })
  update(
    @CurrentUser('sub') actorId: string,
    @Param('id') id: string,
    @Body() dto: UpdateCollectionDto,
  ) {
    return this.service.update(id, dto, actorId);
  }

  @Delete(':id')
  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @ApiOperation({ summary: 'Delete a collection' })
  remove(@CurrentUser('sub') actorId: string, @Param('id') id: string) {
    return this.service.remove(id, actorId);
  }
}
