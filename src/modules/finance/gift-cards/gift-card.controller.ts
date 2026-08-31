import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Public } from '../../../common/decorators/public.decorator';
import { CurrentUser } from '../../../core/auth/decorators/current-user.decorator';
import { Roles } from '../../../core/rbac/decorators/roles.decorator';
import { GiftCardService } from './gift-card.service';
import { CreateGiftCardDto } from './dto/create-gift-card.dto';
import { RedeemGiftCardDto } from './dto/redeem-gift-card.dto';
import { CheckGiftCardDto } from './dto/check-gift-card.dto';

@ApiTags('Gift Cards')
@Controller({ path: 'gift-cards', version: '1' })
export class GiftCardController {
  constructor(private readonly service: GiftCardService) {}

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Get()
  findAll(
    @Query('status') status?: string,
    @Query('issuedToId') issuedToId?: string,
  ) {
    return this.service.findAll({ status, issuedToId });
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Get(':id')
  findById(@Param('id') id: string) {
    return this.service.findById(id);
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Post()
  create(@Body() dto: CreateGiftCardDto, @CurrentUser('sub') actorId: string) {
    return this.service.create(dto, actorId);
  }

  @Public()
  @Post('check')
  checkBalance(@Body() dto: CheckGiftCardDto) {
    return this.service.checkBalance(dto);
  }

  @ApiBearerAuth('access-token')
  @Post('redeem')
  redeem(@Body() dto: RedeemGiftCardDto, @CurrentUser('sub') actorId: string) {
    return this.service.redeem(dto, actorId);
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Patch(':id/disable')
  disable(@Param('id') id: string, @CurrentUser('sub') actorId: string) {
    return this.service.disable(id, actorId);
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Patch(':id/enable')
  enable(@Param('id') id: string, @CurrentUser('sub') actorId: string) {
    return this.service.enable(id, actorId);
  }
}
