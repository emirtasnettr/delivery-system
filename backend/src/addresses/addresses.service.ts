import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAddressDto } from './dto/create-address.dto';
import { UpdateAddressDto } from './dto/update-address.dto';

@Injectable()
export class AddressesService {
  constructor(private prisma: PrismaService) {}

  async create(customerId: string, createAddressDto: CreateAddressDto) {
    // If this is set as default, unset other defaults
    if (createAddressDto.isDefault) {
      await this.prisma.address.updateMany({
        where: { customerId },
        data: { isDefault: false },
      });
    }

    return this.prisma.address.create({
      data: {
        customerId,
        ...createAddressDto,
      },
    });
  }

  async findAll(customerId: string) {
    return this.prisma.address.findMany({
      where: { customerId },
      orderBy: [
        { isDefault: 'desc' },
        { createdAt: 'desc' },
      ],
    });
  }

  async findOne(id: string, customerId?: string) {
    const address = await this.prisma.address.findUnique({
      where: { id },
    });
    
    if (!address) {
      throw new NotFoundException(`Address with ID ${id} not found`);
    }

    if (customerId && address.customerId !== customerId) {
      throw new ForbiddenException('You do not have access to this address');
    }

    return address;
  }

  async update(id: string, customerId: string, updateAddressDto: UpdateAddressDto) {
    await this.findOne(id, customerId);

    // If setting as default, unset other defaults
    if (updateAddressDto.isDefault) {
      await this.prisma.address.updateMany({
        where: { 
          customerId,
          id: { not: id },
        },
        data: { isDefault: false },
      });
    }

    return this.prisma.address.update({
      where: { id },
      data: updateAddressDto,
    });
  }

  async remove(id: string, customerId: string) {
    await this.findOne(id, customerId);
    return this.prisma.address.delete({
      where: { id },
    });
  }
}
