import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CustomerGroupsRepository } from './customer-groups.repository';
import { CreateCustomerGroupDto } from './dto/create-customer-group.dto';
import { UpdateCustomerGroupDto } from './dto/update-customer-group.dto';

@Injectable()
export class CustomerGroupsService {
  constructor(private readonly repo: CustomerGroupsRepository) {}

  findAll() {
    return this.repo.findAll();
  }

  async create(dto: CreateCustomerGroupDto) {
    try {
      return await this.repo.create(dto);
    } catch (err: any) {
      if (err?.code === 'P2002') {
        throw new ConflictException('A group with this name already exists');
      }
      throw err;
    }
  }

  async update(id: string, dto: UpdateCustomerGroupDto) {
    const group = await this.repo.findById(id);
    if (!group) throw new NotFoundException('Group not found');
    return this.repo.update(id, dto);
  }

  async remove(id: string) {
    const group = await this.repo.findById(id);
    if (!group) throw new NotFoundException('Group not found');
    return this.repo.delete(id);
  }

  addCustomer(userId: string, groupId: string) {
    return this.repo.addCustomerToGroup(userId, groupId);
  }

  removeCustomer(userId: string, groupId: string) {
    return this.repo.removeCustomerFromGroup(userId, groupId);
  }
}
