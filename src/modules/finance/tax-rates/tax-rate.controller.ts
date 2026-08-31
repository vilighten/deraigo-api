import { Body, Controller, Delete, Get, Param, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../core/auth/decorators/current-user.decorator';
import { Roles } from '../../../core/rbac/decorators/roles.decorator';
import { TaxRateService } from './tax-rate.service';
import { CreateTaxRateDto, UpdateTaxRateDto } from './dto/tax-rate.dto';

@ApiTags('Tax Rates')
@ApiBearerAuth('access-token')
@Roles('SUPER_ADMIN', 'ADMIN')
@Controller({ path: 'tax-rates', version: '1' })
export class TaxRateController {
  constructor(private readonly service: TaxRateService) {}

  @Get()
  findAll() {
    return this.service.findAll();
  }

  @Post()
  create(@Body() dto: CreateTaxRateDto, @CurrentUser('sub') actorId: string) {
    return this.service.create(dto, actorId);
  }

  @Put(':id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateTaxRateDto,
    @CurrentUser('sub') actorId: string,
  ) {
    return this.service.update(id, dto, actorId);
  }

  @Delete(':id')
  deactivate(@Param('id') id: string, @CurrentUser('sub') actorId: string) {
    return this.service.deactivate(id, actorId);
  }
}
