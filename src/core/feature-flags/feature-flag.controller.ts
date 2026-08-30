import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { IsBoolean, IsOptional, IsString } from 'class-validator';
import { Roles } from '../rbac/decorators/roles.decorator';
import { ROLES } from '../../database/seeds/rbac.seed-data';
import { PrismaService } from '../../database/prisma/prisma.service';
import { FeatureFlagsService } from './feature-flags.service';

class CreateFeatureFlagDto {
  @IsString() key!: string;
  @IsString() name!: string;
  @IsOptional() @IsString() description?: string;
}

class UpdateFeatureFlagDto {
  @IsOptional() @IsBoolean() isEnabledStore?: boolean;
  @IsOptional() @IsBoolean() isEnabledInsider?: boolean;
  @IsOptional() @IsBoolean() isEnabledAdmin?: boolean;
}

@Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN)
@Controller({ path: 'feature-flags', version: '1' })
export class FeatureFlagController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly flagsService: FeatureFlagsService,
  ) {}

  @Get()
  findAll() {
    return this.prisma.featureFlag.findMany({ orderBy: { key: 'asc' } });
  }

  @Post()
  create(@Body() dto: CreateFeatureFlagDto) {
    return this.prisma.featureFlag.create({ data: dto });
  }

  @Patch(':key')
  async update(@Param('key') key: string, @Body() dto: UpdateFeatureFlagDto) {
    const updated = await this.prisma.featureFlag.update({
      where: { key },
      data: dto,
    });
    // Cache ko turant clear karein — warna admin ko 60 second tak purana
    // (stale) value dikhta rahega, guard bhi purana decision leta rahega.
    await this.flagsService.invalidate(key);
    return updated;
  }
}
