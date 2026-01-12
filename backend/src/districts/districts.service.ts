import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateDistrictDto } from './dto/create-district.dto';
import { UpdateDistrictDto } from './dto/update-district.dto';

@Injectable()
export class DistrictsService {
  constructor(private prisma: PrismaService) {}

  async create(createDistrictDto: CreateDistrictDto) {
    return this.prisma.district.create({
      data: createDistrictDto,
    });
  }

  async findAll(activeOnly?: boolean) {
    const where = activeOnly ? { isActive: true } : {};
    return this.prisma.district.findMany({
      where,
      orderBy: { name: 'asc' },
    });
  }

  async findOne(id: string) {
    const district = await this.prisma.district.findUnique({
      where: { id },
    });
    if (!district) {
      throw new NotFoundException(`District with ID ${id} not found`);
    }
    return district;
  }

  async findByName(name: string) {
    const district = await this.prisma.district.findUnique({
      where: { name },
    });
    if (!district) {
      throw new NotFoundException(`District with name ${name} not found`);
    }
    return district;
  }

  async update(id: string, updateDistrictDto: UpdateDistrictDto) {
    await this.findOne(id);
    return this.prisma.district.update({
      where: { id },
      data: updateDistrictDto,
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.district.delete({
      where: { id },
    });
  }

  async toggleActive(id: string) {
    const district = await this.findOne(id);
    return this.prisma.district.update({
      where: { id },
      data: { isActive: !district.isActive },
    });
  }

  // District Prices methods
  async getPrice(fromDistrictId: string, toDistrictId: string) {
    const price = await this.prisma.districtPrice.findUnique({
      where: {
        fromDistrictId_toDistrictId: {
          fromDistrictId,
          toDistrictId,
        },
      },
      include: {
        fromDistrict: true,
        toDistrict: true,
      },
    });
    return price;
  }

  async getPriceByNames(fromDistrictName: string, toDistrictName: string) {
    const fromDistrict = await this.findByName(fromDistrictName);
    const toDistrict = await this.findByName(toDistrictName);
    return this.getPrice(fromDistrict.id, toDistrict.id);
  }

  async createOrUpdatePrice(fromDistrictId: string, toDistrictId: string, price: number) {
    return this.prisma.districtPrice.upsert({
      where: {
        fromDistrictId_toDistrictId: {
          fromDistrictId,
          toDistrictId,
        },
      },
      create: {
        fromDistrictId,
        toDistrictId,
        price,
      },
      update: {
        price,
      },
      include: {
        fromDistrict: true,
        toDistrict: true,
      },
    });
  }

  async getAllPrices() {
    return this.prisma.districtPrice.findMany({
      include: {
        fromDistrict: true,
        toDistrict: true,
      },
      orderBy: [
        { fromDistrict: { name: 'asc' } },
        { toDistrict: { name: 'asc' } },
      ],
    });
  }

  async deletePrice(fromDistrictId: string, toDistrictId: string) {
    return this.prisma.districtPrice.delete({
      where: {
        fromDistrictId_toDistrictId: {
          fromDistrictId,
          toDistrictId,
        },
      },
    });
  }

  async createOrUpdatePriceByName(fromDistrictName: string, toDistrictName: string, price: number) {
    const fromDistrict = await this.findByName(fromDistrictName);
    const toDistrict = await this.findByName(toDistrictName);
    return this.createOrUpdatePrice(fromDistrict.id, toDistrict.id, price);
  }

  async deletePriceByNames(fromDistrictName: string, toDistrictName: string) {
    const fromDistrict = await this.findByName(fromDistrictName);
    const toDistrict = await this.findByName(toDistrictName);
    return this.deletePrice(fromDistrict.id, toDistrict.id);
  }

  async updateAllPricesByPercentage(percentage: number) {
    // Tüm fiyatları çek
    const allPrices = await this.prisma.districtPrice.findMany();
    
    // Her fiyatı yüzdelik olarak güncelle
    const updatePromises = allPrices.map((price) => {
      const newPrice = Number(price.price) * (1 + percentage / 100);
      return this.prisma.districtPrice.update({
        where: {
          fromDistrictId_toDistrictId: {
            fromDistrictId: price.fromDistrictId,
            toDistrictId: price.toDistrictId,
          },
        },
        data: {
          price: Math.round(newPrice * 100) / 100, // 2 ondalık basamak
        },
      });
    });

    await Promise.all(updatePromises);
    
    return {
      updated: allPrices.length,
      percentage,
    };
  }
}
