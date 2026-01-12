import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCourierDto } from './dto/create-courier.dto';
import { UpdateCourierDto } from './dto/update-courier.dto';

@Injectable()
export class CouriersService {
  constructor(private prisma: PrismaService) {}

  async create(createCourierDto: CreateCourierDto) {
    // Create user first
    const hashedPassword = await require('bcrypt').hash(createCourierDto.password, 10);
    
    const user = await this.prisma.user.create({
      data: {
        email: createCourierDto.email,
        password: hashedPassword,
        role: 'COURIER',
      },
    });

    return this.prisma.courier.create({
      data: {
        userId: user.id,
        fullName: createCourierDto.fullName,
        phone: createCourierDto.phone,
        earningsPercentage: createCourierDto.earningsPercentage ?? 50,
        isActive: createCourierDto.isActive ?? true,
      },
      include: {
        user: true,
      },
    });
  }

  async findAll() {
    return this.prisma.courier.findMany({
      include: {
        user: true,
        _count: {
          select: {
            deliveries: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const courier = await this.prisma.courier.findUnique({
      where: { id },
      include: {
        user: true,
        deliveries: {
          include: {
            customer: {
              include: {
                user: true,
              },
            },
          },
        },
      },
    });
    if (!courier) {
      throw new NotFoundException(`Courier with ID ${id} not found`);
    }
    return courier;
  }

  async findByUserId(userId: string) {
    const courier = await this.prisma.courier.findUnique({
      where: { userId },
      include: {
        user: true,
        deliveries: true,
        bankAccounts: true,
        earnings: {
          include: {
            delivery: true,
          },
        },
      },
    });
    if (!courier) {
      throw new NotFoundException('Courier profile not found');
    }
    return courier;
  }

  async update(id: string, updateCourierDto: UpdateCourierDto) {
    await this.findOne(id);
    return this.prisma.courier.update({
      where: { id },
      data: updateCourierDto,
      include: {
        user: true,
      },
    });
  }

  async remove(id: string) {
    const courier = await this.findOne(id);
    await this.prisma.user.delete({
      where: { id: courier.userId },
    });
    return { message: 'Courier deleted successfully' };
  }

  async toggleActive(id: string) {
    const courier = await this.findOne(id);
    return this.prisma.courier.update({
      where: { id },
      data: { isActive: !courier.isActive },
      include: {
        user: true,
      },
    });
  }
}
