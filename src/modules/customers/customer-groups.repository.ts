import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma/prisma.service';

@Injectable()
export class CustomerGroupsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return this.prisma.customerGroup.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { users: true } } },
    });
  }

  async findById(id: string) {
    return this.prisma.customerGroup.findUnique({ where: { id } });
  }

  create(data: { name: string; description?: string }) {
    return this.prisma.customerGroup.create({ data });
  }

  update(id: string, data: { name?: string; description?: string }) {
    return this.prisma.customerGroup.update({ where: { id }, data });
  }

  delete(id: string) {
    return this.prisma.customerGroup.delete({ where: { id } });
  }

  // upsert = idempotent add. @@unique([userId, groupId]) on
  // UserCustomerGroup generates this compound-key input name automatically.
  async addCustomerToGroup(userId: string, groupId: string) {
    return this.prisma.customerGroup.update({
      where: { id: groupId },
      data: { users: { connect: { id: userId } } },
    });
  }

  async removeCustomerFromGroup(userId: string, groupId: string) {
    await this.prisma.customerGroup.update({
      where: { id: groupId },
      data: { users: { disconnect: { id: userId } } },
    });
  }
}
