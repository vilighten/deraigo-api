import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AddressRepository } from './repositories/address.repository';
import { CreateAddressDto, UpdateAddressDto } from './dto/address.dto';

@Injectable()
export class AddressService {
  constructor(private readonly addressRepository: AddressRepository) {}

  async findAll(userId: string) {
    return this.addressRepository.findAllForUser(userId);
  }

  async findOne(userId: string, addressId: string) {
    const address = await this.addressRepository.findByIdForUser(
      addressId,
      userId,
    );
    if (!address) throw new NotFoundException('Address not found');
    return address;
  }

  async create(userId: string, dto: CreateAddressDto) {
    return this.addressRepository.createForUser(userId, {
      userId,
      label: dto.label,
      type: dto.type,
      fullName: dto.fullName,
      phone: dto.phone,
      line1: dto.line1,
      line2: dto.line2,
      latitude: dto.latitude,
      longitude: dto.longitude,
      postalCode: dto.postalCode,
      isDefault: dto.isDefault,
      countryId: dto.countryId,
      stateId: dto.stateId,
      cityId: dto.cityId,
    });
  }

  async update(userId: string, addressId: string, dto: UpdateAddressDto) {
    await this.assertOwnership(userId, addressId);

    return this.addressRepository.updateForUser(addressId, userId, {
      label: dto.label,
      type: dto.type,
      fullName: dto.fullName,
      phone: dto.phone,
      line1: dto.line1,
      line2: dto.line2,
      latitude: dto.latitude,
      longitude: dto.longitude,
      postalCode: dto.postalCode,
      isDefault: dto.isDefault,
      countryId: dto.countryId,
      stateId: dto.stateId,
      cityId: dto.cityId,
    });
  }

  async remove(userId: string, addressId: string) {
    await this.assertOwnership(userId, addressId);
    await this.addressRepository.softDeleteForUser(addressId);
    return { message: 'Address deleted successfully' };
  }

  async setDefault(userId: string, addressId: string) {
    await this.assertOwnership(userId, addressId);
    return this.addressRepository.setDefault(addressId, userId);
  }

  private async assertOwnership(
    userId: string,
    addressId: string,
  ): Promise<void> {
    const address = await this.addressRepository.findByIdForUser(
      addressId,
      userId,
    );
    if (!address) throw new NotFoundException('Address not found');
    if (address.userId !== userId) {
      throw new ForbiddenException('You do not have access to this address');
    }
  }

  async findOneAdmin(userId: string, addressId: string) {
    const address = await this.addressRepository.findByIdForUser(
      addressId,
      userId,
    );
    if (!address) throw new NotFoundException('Address not found');
    return address;
  }

  async updateAdmin(userId: string, addressId: string, dto: UpdateAddressDto) {
    const existing = await this.addressRepository.findByIdForUser(
      addressId,
      userId,
    );
    if (!existing) throw new NotFoundException('Address not found');
    return this.addressRepository.updateForUser(addressId, userId, { ...dto });
  }

  async removeAdmin(userId: string, addressId: string) {
    const existing = await this.addressRepository.findByIdForUser(
      addressId,
      userId,
    );
    if (!existing) throw new NotFoundException('Address not found');
    await this.addressRepository.softDeleteForUser(addressId);
    return { message: 'Address deleted successfully' };
  }

  async setDefaultAdmin(userId: string, addressId: string) {
    const existing = await this.addressRepository.findByIdForUser(
      addressId,
      userId,
    );
    if (!existing) throw new NotFoundException('Address not found');
    return this.addressRepository.setDefault(addressId, userId);
  }
}
