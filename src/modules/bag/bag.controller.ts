import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation } from '@nestjs/swagger';
import { CurrentUser } from '../../core/auth/decorators/current-user.decorator';
import { BagService } from './bag.service';
import { AddBagItemDto } from './dto/add-bag-item.dto';
import { UpdateBagItemDto } from './dto/update-bag-item.dto';
import { Roles } from '../../core/rbac/decorators/roles.decorator';

@ApiTags('Bag')
@ApiBearerAuth('access-token')
@Controller({ path: 'bag', version: '1' })
export class BagController {
  constructor(private readonly bagService: BagService) {}

  @Get()
  getMyCart(@CurrentUser('sub') userId: string) {
    return this.bagService.getMyBag(userId);
  }

  @Post('items')
  addItem(@CurrentUser('sub') userId: string, @Body() dto: AddBagItemDto) {
    return this.bagService.addItem(userId, dto);
  }

  @Put('items/:itemId')
  updateItem(
    @CurrentUser('sub') userId: string,
    @Param('itemId') itemId: string,
    @Body() dto: UpdateBagItemDto,
  ) {
    return this.bagService.updateItem(userId, itemId, dto);
  }

  @Delete('items/:itemId')
  removeItem(
    @CurrentUser('sub') userId: string,
    @Param('itemId') itemId: string,
  ) {
    return this.bagService.removeItem(userId, itemId);
  }

  @Delete()
  clear(@CurrentUser('sub') userId: string) {
    return this.bagService.clear(userId);
  }

  @Roles('SUPER_ADMIN', 'ADMIN')
  @Get('user/:userId')
  @ApiOperation({ summary: "Get a specific user's bag (admin)" })
  getForUser(@Param('userId') userId: string) {
    return this.bagService.getMyBag(userId);
  }
}
