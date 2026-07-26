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
    return this.prisma.shippingZone.findMany({ orderBy: { name: 'asc' } });
  }

  async findById(id: string) {
    const zone = await this.prisma.shippingZone.findUnique({ where: { id } });
    if (!zone) throw new NotFoundException('Shipping zone not found');
    return zone;
  }

  /**
   * Finds the applicable shipping charge for a given city - falls back to
   * the store-wide default (Setting.shippingCharges) if no zone matches.
   */
  async getChargeForCity(city: string): Promise<number> {
    const zone = await this.prisma.shippingZone.findFirst({
      where: { isActive: true, cities: { has: city } },
    });
    if (zone) return zone.charges;

    const settings = await this.prisma.setting.findFirst();
    return settings?.shippingCharges ?? 0;
  }

  async create(dto: CreateShippingZoneDto) {
    const existing = await this.prisma.shippingZone.findUnique({
      where: { name: dto.name },
    });
    if (existing)
      throw new ConflictException(`Zone "${dto.name}" already exists`);

    return this.prisma.shippingZone.create({
      data: { ...dto, isActive: dto.isActive ?? true },
    });
  }

  async update(id: string, dto: UpdateShippingZoneDto) {
    await this.findById(id);
    return this.prisma.shippingZone.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    await this.findById(id);
    await this.prisma.shippingZone.delete({ where: { id } });
    return { message: 'Shipping zone deleted successfully' };
  }
}
