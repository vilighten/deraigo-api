import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import { PartialType } from '@nestjs/swagger';
import { IsBoolean, IsNumber, IsOptional, IsString } from 'class-validator';
import { Roles } from '../rbac/decorators/roles.decorator';
import { ROLES } from '../../database/seeds/rbac.seed-data';
import { PrismaService } from '../../database/prisma/prisma.service';

class CreateTaxRateDto {
  @IsString() name!: string;
  @IsOptional() @IsString() stateId?: string;
  @IsNumber() ratePercentage!: number;
}

class UpdateTaxRateDto extends PartialType(CreateTaxRateDto) {
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

@Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN)
@Controller({ path: 'tax-rates', version: '1' })
export class TaxController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  findAll() {
    return this.prisma.taxRate.findMany({
      include: { state: true },
      orderBy: { updatedAt: 'desc' },
    });
  }

  @Post()
  create(@Body() dto: CreateTaxRateDto) {
    return this.prisma.taxRate.create({ data: dto });
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() dto: UpdateTaxRateDto) {
    return this.prisma.taxRate.update({ where: { id }, data: dto });
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.prisma.taxRate.update({
      where: { id },
      data: { isActive: false },
    });
  }
}
