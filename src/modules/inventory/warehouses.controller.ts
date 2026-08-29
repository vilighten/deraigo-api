import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';
import { Roles } from '../../core/rbac/decorators/roles.decorator';
import { PrismaService } from '../../database/prisma/prisma.service';

class CreateWarehouseDto {
  @IsString() @MaxLength(100) name!: string;
  @IsOptional() @IsString() address?: string;
  @IsOptional() @IsString() city?: string;
}
class UpdateWarehouseDto {
  @IsOptional() @IsString() name?: string;
  @IsOptional() @IsString() address?: string;
  @IsOptional() @IsString() city?: string;
  @IsOptional() @IsBoolean() isActive?: boolean;
}

@Roles('SUPER_ADMIN', 'ADMIN')
@Controller('warehouses')
export class WarehousesController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  findAll() {
    return this.prisma.warehouse.findMany({ orderBy: { name: 'asc' } });
  }

  @Post()
  create(@Body() dto: CreateWarehouseDto) {
    return this.prisma.warehouse.create({ data: dto });
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() dto: UpdateWarehouseDto) {
    return this.prisma.warehouse.update({ where: { id }, data: dto });
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.prisma.warehouse.delete({ where: { id } });
  }

  @Get(':id/stock')
  getStock(@Param('id') id: string) {
    return this.prisma.warehouseStock.findMany({
      where: { warehouseId: id },
      include: {
        variant: {
          include: { product: { select: { name: true, thumbnail: true } } },
        },
      },
    });
  }
}
