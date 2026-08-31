import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../core/auth/decorators/current-user.decorator';
import { Roles } from '../../../core/rbac/decorators/roles.decorator';
import { StoreCreditService } from './store-credit.service';
import { AdjustStoreCreditDto } from './dto/adjust-store-credit.dto';

@ApiTags('Store Credit')
@ApiBearerAuth('access-token')
@Controller({ path: 'store-credit', version: '1' })
export class StoreCreditController {
  constructor(private readonly service: StoreCreditService) {}

  @Get('me')
  getMy(@CurrentUser('sub') userId: string) {
    return this.service.getMyStoreCredit(userId);
  }

  @Get('me/transactions')
  getMyTransactions(
    @CurrentUser('sub') userId: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.service.getMyTransactions(
      userId,
      page ? parseInt(page, 10) : undefined,
      limit ? parseInt(limit, 10) : undefined,
    );
  }

  @Roles('SUPER_ADMIN', 'ADMIN')
  @Get()
  listActive(@Query('page') page?: string, @Query('limit') limit?: string) {
    return this.service.listActive(
      page ? parseInt(page, 10) : undefined,
      limit ? parseInt(limit, 10) : undefined,
    );
  }

  @Roles('SUPER_ADMIN', 'ADMIN')
  @Get('user/:userId')
  getForAdmin(@Param('userId') userId: string) {
    return this.service.getForAdmin(userId);
  }

  @Roles('SUPER_ADMIN', 'ADMIN')
  @Post('adjust')
  adjust(
    @Body() dto: AdjustStoreCreditDto,
    @CurrentUser('sub') actorId: string,
  ) {
    return this.service.adminAdjust(dto, actorId);
  }
}
