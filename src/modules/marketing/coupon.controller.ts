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
import { IsNumber, IsString, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../core/rbac/decorators/roles.decorator';
import { Pagination } from '../../common/decorators/pagination.decorator';
import type { PaginationParams } from '../../common/interfaces/pagination.interface';
import { CouponService } from './coupon.service';
import { CreateCouponDto } from './dto/create-coupon.dto';
import { UpdateCouponDto } from './dto/update-coupon.dto';

class ValidateCouponDto {
  @ApiProperty()
  @IsString()
  code!: string;

  @ApiProperty()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  subtotal!: number;
}

@ApiTags('Coupons')
@Controller({ path: 'coupons', version: '1' })
export class CouponController {
  constructor(private readonly couponService: CouponService) {}

  @Public()
  @Post('validate')
  @ApiOperation({
    summary: 'Validate a coupon code against an order subtotal (checkout use)',
  })
  validate(@Body() dto: ValidateCouponDto) {
    return this.couponService.validate(dto.code, dto.subtotal);
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Get()
  @ApiOperation({ summary: 'List coupons - paginated' })
  findAll(
    @Query('search') search: string | undefined,
    @Query('isActive') isActive: string | undefined,
    @Pagination() pagination: PaginationParams,
  ) {
    return this.couponService.findAll(
      {
        search,
        isActive: isActive !== undefined ? isActive === 'true' : undefined,
      },
      pagination,
    );
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Get(':id')
  @ApiOperation({ summary: 'Get a single coupon' })
  findOne(@Param('id') id: string) {
    return this.couponService.findById(id);
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Post()
  @ApiOperation({ summary: 'Create a coupon' })
  create(@Body() dto: CreateCouponDto) {
    return this.couponService.create(dto);
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Put(':id')
  @ApiOperation({ summary: 'Update a coupon' })
  update(@Param('id') id: string, @Body() dto: UpdateCouponDto) {
    return this.couponService.update(id, dto);
  }

  @ApiBearerAuth('access-token')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Delete(':id')
  @ApiOperation({ summary: 'Deactivate a coupon (soft-delete)' })
  remove(@Param('id') id: string) {
    return this.couponService.remove(id);
  }
}
