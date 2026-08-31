import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../../core/rbac/decorators/roles.decorator';
import { CurrentUser } from '../../../core/auth/decorators/current-user.decorator';
import { ReturnsService } from './returns.service';
import { CreateReturnRequestDto } from './dto/create-return-request.dto';
import { ReviewReturnRequestDto } from './dto/review-return-request.dto';
import { InspectReturnRequestDto } from './dto/inspect-return-request.dto';

@ApiTags('Returns / RMA')
@ApiBearerAuth('access-token')
@Controller({ path: 'returns', version: '1' })
export class ReturnsController {
  constructor(private readonly returnsService: ReturnsService) {}

  @Roles('SUPER_ADMIN', 'ADMIN')
  @Get()
  @ApiOperation({
    summary: 'List all return requests, optionally filtered by status',
  })
  findAll(@Query('status') status?: string) {
    return this.returnsService.findAll(status);
  }

  @Get('order/:orderId')
  @ApiOperation({ summary: 'List return requests for a specific order' })
  findByOrder(@Param('orderId') orderId: string) {
    return this.returnsService.findByOrder(orderId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single return request with items' })
  findOne(@Param('id') id: string) {
    return this.returnsService.findById(id);
  }

  @Post()
  @ApiOperation({
    summary: 'Request a return for one or more items on a delivered order',
  })
  create(
    @Body() dto: CreateReturnRequestDto,
    @CurrentUser('sub') userId: string,
  ) {
    return this.returnsService.create(dto, userId);
  }

  @Roles('SUPER_ADMIN', 'ADMIN')
  @Post(':id/review')
  @ApiOperation({ summary: 'Approve or reject a pending return request' })
  review(
    @Param('id') id: string,
    @Body() dto: ReviewReturnRequestDto,
    @CurrentUser('sub') actorId: string,
  ) {
    return this.returnsService.review(id, dto, actorId);
  }

  @Roles('SUPER_ADMIN', 'ADMIN')
  @Post(':id/receive')
  @ApiOperation({ summary: 'Mark the returned package as physically received' })
  markReceived(@Param('id') id: string, @CurrentUser('sub') actorId: string) {
    return this.returnsService.markReceived(id, actorId);
  }

  @Roles('SUPER_ADMIN', 'ADMIN')
  @Post(':id/inspect')
  @ApiOperation({
    summary:
      'Inspect received items and restock the sellable ones back into inventory',
  })
  inspect(
    @Param('id') id: string,
    @Body() dto: InspectReturnRequestDto,
    @CurrentUser('sub') actorId: string,
  ) {
    return this.returnsService.inspectAndRestock(id, dto, actorId);
  }
}
