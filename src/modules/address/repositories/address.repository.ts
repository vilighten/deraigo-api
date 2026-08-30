import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma/prisma.service';
import { BaseRepository } from '../../../database/repository/base.repository';
import { Address, Prisma } from '../../../generated/prisma/client';

@Injectable()
export class AddressRepository extends BaseRepository<
  Address,
  Prisma.AddressDelegate
> {
  constructor(prisma: PrismaService) {
    super(prisma, prisma.address);
  }

  async findAllForUser(userId: string): Promise<Address[]> {
    return this.prisma.address.findMany({
      where: { userId, deletedAt: null },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
      include: { country: true, state: true, city: true },
    });
  }

  async findByIdForUser(id: string, userId: string): Promise<Address | null> {
    return this.prisma.address.findFirst({
      where: { id, userId, deletedAt: null },
      include: { country: true, state: true, city: true },
    });
  }

  async clearDefaultForUser(
    userId: string,
    tx?: Prisma.TransactionClient,
  ): Promise<void> {
    const client = tx ?? this.prisma;
    await client.address.updateMany({
      where: { userId, isDefault: true },
      data: { isDefault: false },
    });
  }

  async createForUser(
    userId: string,
    data: Prisma.AddressUncheckedCreateInput,
  ): Promise<Address> {
    return this.prisma.executeInTransaction(async (tx) => {
      if (data.isDefault) {
        await this.clearDefaultForUser(userId, tx);
      }
      return tx.address.create({ data: { ...data, userId } });
    });
  }

  async updateForUser(
    id: string,
    userId: string,
    data: Prisma.AddressUncheckedUpdateInput,
  ): Promise<Address> {
    return this.prisma.executeInTransaction(async (tx) => {
      if (data.isDefault) {
        await this.clearDefaultForUser(userId, tx);
      }
      return tx.address.update({ where: { id }, data });
    });
  }

  async softDeleteForUser(id: string): Promise<Address> {
    return this.prisma.address.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  async setDefault(id: string, userId: string): Promise<Address> {
    return this.prisma.executeInTransaction(async (tx) => {
      await this.clearDefaultForUser(userId, tx);
      return tx.address.update({ where: { id }, data: { isDefault: true } });
    });
  }
}
