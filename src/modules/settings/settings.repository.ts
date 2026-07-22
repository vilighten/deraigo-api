import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma/prisma.service';
import { Setting, Prisma } from '../../generated/prisma/client';

@Injectable()
export class SettingsRepository {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Settings is a singleton table - there should only ever be one row.
   * This always returns/creates that single row rather than exposing
   * find-by-id semantics.
   */
  async getOrCreate(): Promise<Setting> {
    const existing = await this.prisma.setting.findFirst();
    if (existing) return existing;

    return this.prisma.setting.create({ data: {} });
  }

  async update(data: Prisma.SettingUpdateInput): Promise<Setting> {
    const current = await this.getOrCreate();
    return this.prisma.setting.update({ where: { id: current.id }, data });
  }
}
