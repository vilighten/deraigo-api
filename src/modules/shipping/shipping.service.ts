import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma/prisma.service';
import {
  CreateShippingZoneDto,
  UpdateShippingZoneDto,
} from './dto/shipping-zone.dto';

@Injectable()
export class ShippingService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return this.prisma.shippingZone.findMany({
      orderBy: { name: 'asc' },
      include: { rates: { where: { isActive: true } } },
    });
  }

  async findById(id: string) {
    const zone = await this.prisma.shippingZone.findUnique({
      where: { id },
      include: { rates: true },
    });
    if (!zone) throw new NotFoundException('Shipping zone not found');
    return zone;
  }

  /**
   * Finds the applicable shipping charge for a given city - falls back to
   * the store-wide default (Setting.shippingCharges) if no zone matches.
   */
  async getChargeForCity(city: string): Promise<number> {
    const zone = await this.prisma.shippingZone.findFirst({
      where: {
        isActive: true,
        cities: { has: city },
      },
      include: {
        rates: {
          where: { isActive: true },
          include: { method: true },
          orderBy: { price: 'asc' },
        },
      },
    });

    if (zone?.rates?.length) {
      // Prefer STANDARD method if available, otherwise cheapest rate
      const standard = zone.rates.find((r) => r.method?.type === 'STANDARD');
      return (standard ?? zone.rates[0]).price;
    }

    const settings = await this.prisma.setting.findFirst();
    return settings?.shippingCharges ?? 0;
  }

  async getChargeForCityAndMethod(
    city: string,
    methodId?: string,
  ): Promise<number> {
    const zone = await this.prisma.shippingZone.findFirst({
      where: {
        isActive: true,
        cities: { has: city },
      },
    });

    if (!zone) {
      const settings = await this.prisma.setting.findFirst();
      return settings?.shippingCharges ?? 0;
    }

    const rate = await this.prisma.shippingRate.findFirst({
      where: {
        zoneId: zone.id,
        isActive: true,
        ...(methodId ? { methodId } : {}),
      },
      orderBy: { price: 'asc' },
    });

    if (rate) return rate.price;

    const settings = await this.prisma.setting.findFirst();
    return settings?.shippingCharges ?? 0;
  }

  async create(dto: CreateShippingZoneDto) {
    const existing = await this.prisma.shippingZone.findUnique({
      where: { name: dto.name },
    });
    if (existing) {
      throw new ConflictException(`Zone "${dto.name}" already exists`);
    }

    // DTO se `charges` hata do agar abhi bhi exist karta ho
    const { charges: _ignored, ...data } = dto as any;

    return this.prisma.shippingZone.create({
      data: {
        name: data.name,
        cities: data.cities ?? [],
        isActive: data.isActive ?? true,
      },
    });
  }

  async update(id: string, dto: UpdateShippingZoneDto) {
    await this.findById(id);

    const { charges: _ignored, ...data } = dto as any;

    return this.prisma.shippingZone.update({
      where: { id },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.cities !== undefined && { cities: data.cities }),
        ...(data.isActive !== undefined && { isActive: data.isActive }),
      },
    });
  }

  async remove(id: string) {
    await this.findById(id);
    await this.prisma.shippingZone.delete({ where: { id } });
    return { message: 'Shipping zone deleted successfully' };
  }
}
