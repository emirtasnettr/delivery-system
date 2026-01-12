import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePackageRequestDto } from './dto/create-package-request.dto';
import { PackageType, PackageRequestStatus } from '@prisma/client';

@Injectable()
export class PackagesService {
  constructor(private prisma: PrismaService) {}

  private getPackageDetails(packageType: PackageType) {
    const packages = {
      CREDIT_10000: { credit: 10000, bonus: 300 },
      CREDIT_25000: { credit: 25000, bonus: 650 },
      CREDIT_50000: { credit: 50000, bonus: 1500 },
    };
    return packages[packageType];
  }

  async create(customerId: string, createPackageRequestDto: CreatePackageRequestDto) {
    const packageDetails = this.getPackageDetails(createPackageRequestDto.packageType);
    
    return this.prisma.packageRequest.create({
      data: {
        customerId,
        packageType: createPackageRequestDto.packageType,
        creditAmount: packageDetails.credit,
        bonusAmount: packageDetails.bonus,
        notes: createPackageRequestDto.notes,
        status: PackageRequestStatus.PENDING,
      },
      include: {
        customer: {
          include: {
            user: true,
          },
        },
      },
    });
  }

  async findAll() {
    return this.prisma.packageRequest.findMany({
      include: {
        customer: {
          include: {
            user: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findByCustomer(customerId: string) {
    return this.prisma.packageRequest.findMany({
      where: { customerId },
      include: {
        customer: {
          include: {
            user: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const packageRequest = await this.prisma.packageRequest.findUnique({
      where: { id },
      include: {
        customer: {
          include: {
            user: true,
          },
        },
      },
    });
    if (!packageRequest) {
      throw new NotFoundException(`Package request with ID ${id} not found`);
    }
    return packageRequest;
  }

  async approve(id: string) {
    const packageRequest = await this.findOne(id);
    
    if (packageRequest.status !== PackageRequestStatus.PENDING) {
      throw new Error('Package request is not pending');
    }

    // Update customer credit
    await this.prisma.customer.update({
      where: { id: packageRequest.customerId },
      data: {
        creditBalance: {
          increment: packageRequest.creditAmount.plus(
            packageRequest.bonusAmount,
          ),          
        },
      },
    });

    return this.prisma.packageRequest.update({
      where: { id },
      data: {
        status: PackageRequestStatus.APPROVED,
        approvedAt: new Date(),
      },
      include: {
        customer: {
          include: {
            user: true,
          },
        },
      },
    });
  }

  async reject(id: string) {
    const packageRequest = await this.findOne(id);
    
    if (packageRequest.status !== PackageRequestStatus.PENDING) {
      throw new Error('Package request is not pending');
    }

    return this.prisma.packageRequest.update({
      where: { id },
      data: {
        status: PackageRequestStatus.REJECTED,
      },
      include: {
        customer: {
          include: {
            user: true,
          },
        },
      },
    });
  }
}
