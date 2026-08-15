import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import {
  IsBoolean,
  IsHexColor,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../core/rbac/decorators/roles.decorator';
import { PrismaService } from '../../database/prisma/prisma.service';

class CreateSizeDto {
  @IsString() @MaxLength(20) name!: string;
  @IsOptional() sortOrder?: number;
}
class CreateColorDto {
  @IsString() @MaxLength(30) name!: string;
  @IsOptional() @IsHexColor() hexCode?: string;
}
class ToggleActiveDto {
  @IsBoolean() isActive!: boolean;
}

@Controller('attributes')
export class AttributesController {
  constructor(private readonly prisma: PrismaService) {}

  // ---------- Sizes ----------
  @Public()
  @Get('sizes')
  findSizes() {
    return this.prisma.size.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
    });
  }

  @Roles('SUPER_ADMIN', 'ADMIN')
  @Post('sizes')
  createSize(@Body() dto: CreateSizeDto) {
    return this.prisma.size.create({ data: dto });
  }

  @Roles('SUPER_ADMIN', 'ADMIN')
  @Put('sizes/:id')
  updateSize(@Param('id') id: string, @Body() dto: ToggleActiveDto) {
    return this.prisma.size.update({ where: { id }, data: dto });
  }

  @Roles('SUPER_ADMIN', 'ADMIN')
  @Delete('sizes/:id')
  removeSize(@Param('id') id: string) {
    return this.prisma.size.delete({ where: { id } });
  }

  // ---------- Colors ----------
  @Public()
  @Get('colors')
  findColors() {
    return this.prisma.color.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
    });
  }

  @Roles('SUPER_ADMIN', 'ADMIN')
  @Post('colors')
  createColor(@Body() dto: CreateColorDto) {
    return this.prisma.color.create({ data: dto });
  }

  @Roles('SUPER_ADMIN', 'ADMIN')
  @Put('colors/:id')
  updateColor(@Param('id') id: string, @Body() dto: ToggleActiveDto) {
    return this.prisma.color.update({ where: { id }, data: dto });
  }

  @Roles('SUPER_ADMIN', 'ADMIN')
  @Delete('colors/:id')
  removeColor(@Param('id') id: string) {
    return this.prisma.color.delete({ where: { id } });
  }
}
