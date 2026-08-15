import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CouponRepository } from './coupon.repository';
import { CreateCouponDto } from './dto/create-coupon.dto';
import { UpdateCouponDto } from './dto/update-coupon.dto';
import { PaginationParams } from '../../common/interfaces/pagination.interface';

@Injectable()
export class CouponService {
  constructor(private readonly couponRepository: CouponRepository) {}

  async findAll(
    filters: { search?: string; isActive?: boolean },
    pagination: PaginationParams,
  ) {
    return this.couponRepository.findAllPaginated(filters, pagination);
  }

  async findById(id: string) {
    const coupon = await this.couponRepository.findById(id);
    if (!coupon) throw new NotFoundException('Coupon not found');
    return coupon;
  }

  async create(dto: CreateCouponDto) {
    const existing = await this.couponRepository.findByCode(dto.code);
    if (existing)
      throw new ConflictException(`Coupon "${dto.code}" already exists`);

    if (dto.type === 'PERCENTAGE' && dto.value > 100) {
      throw new BadRequestException('Percentage discount cannot exceed 100');
    }

    return this.couponRepository.create({
      code: dto.code.toUpperCase(),
      type: dto.type,
      value: dto.value,
      minOrderAmount: dto.minOrderAmount ?? 0,
      maxDiscount: dto.maxDiscount,
      usageLimit: dto.usageLimit ?? 1,
      isActive: dto.isActive ?? true,
      startDate: dto.startDate ? new Date(dto.startDate) : undefined,
      endDate: dto.endDate ? new Date(dto.endDate) : undefined,
    });
  }

  async update(id: string, dto: UpdateCouponDto) {
    await this.findById(id);

    if (dto.type === 'PERCENTAGE' && dto.value && dto.value > 100) {
      throw new BadRequestException('Percentage discount cannot exceed 100');
    }

    return this.couponRepository.update(id, {
      type: dto.type,
      value: dto.value,
      minOrderAmount: dto.minOrderAmount,
      maxDiscount: dto.maxDiscount,
      usageLimit: dto.usageLimit,
      isActive: dto.isActive,
      startDate: dto.startDate ? new Date(dto.startDate) : undefined,
      endDate: dto.endDate ? new Date(dto.endDate) : undefined,
    });
  }

  async remove(id: string) {
    await this.findById(id);
    await this.couponRepository.update(id, { isActive: false });
    return { message: 'Coupon deactivated successfully' };
  }

  /**
   * Public-facing validation - used at checkout before an order is placed,
   * so the storefront can show "invalid/expired coupon" without needing
   * to actually place the order first.
   */
  async validate(code: string, orderSubtotal: number) {
    const coupon = await this.couponRepository.findByCode(code);

    if (!coupon || !coupon.isActive) {
      throw new BadRequestException('Invalid or inactive coupon code');
    }
    if (coupon.startDate && coupon.startDate > new Date()) {
      throw new BadRequestException('This coupon is not active yet');
    }
    if (coupon.endDate && coupon.endDate < new Date()) {
      throw new BadRequestException('This coupon has expired');
    }
    if (coupon.usedCount >= coupon.usageLimit) {
      throw new BadRequestException('This coupon has reached its usage limit');
    }
    if (orderSubtotal < Number(coupon.minOrderAmount)) {
      throw new BadRequestException(
        `Minimum order amount of Rs. ${coupon.minOrderAmount} required for this coupon`,
      );
    }

    const discount =
      coupon.type === 'PERCENTAGE'
        ? Math.min(
            (orderSubtotal * Number(coupon.value)) / 100,
            coupon.maxDiscount ? Number(coupon.maxDiscount) : Infinity,
          )
        : Number(coupon.value);

    return { valid: true, discount, coupon };
  }
}
