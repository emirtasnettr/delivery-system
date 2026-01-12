import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PaymentStatus } from '@prisma/client';

@Injectable()
export class EarningsService {
  constructor(private prisma: PrismaService) {}

  async findAll(courierId?: string) {
    const where = courierId ? { courierId } : {};
    return this.prisma.earnings.findMany({
      where,
      include: {
        courier: {
          include: {
            user: true,
          },
        },
        delivery: {
          include: {
            customer: {
              include: {
                user: true,
              },
            },
            courier: {
              include: {
                user: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const earnings = await this.prisma.earnings.findUnique({
      where: { id },
      include: {
        courier: {
          include: {
            user: true,
          },
        },
        delivery: {
          include: {
            customer: {
              include: {
                user: true,
              },
            },
            courier: {
              include: {
                user: true,
              },
            },
          },
        },
      },
    });
    if (!earnings) {
      throw new NotFoundException(`Earnings with ID ${id} not found`);
    }
    return earnings;
  }

  async getSummary(courierId: string) {
    const earnings = await this.prisma.earnings.findMany({
      where: { courierId },
    });

    const total = earnings.reduce((sum, e) => sum + Number(e.amount), 0);
    const paid = earnings
      .filter((e) => e.paymentStatus === 'PAID')
      .reduce((sum, e) => sum + Number(e.amount), 0);
    const unpaid = earnings
      .filter((e) => e.paymentStatus === 'UNPAID')
      .reduce((sum, e) => sum + Number(e.amount), 0);

    return {
      total,
      paid,
      unpaid,
      totalJobs: earnings.length,
      paidJobs: earnings.filter((e) => e.paymentStatus === 'PAID').length,
      unpaidJobs: earnings.filter((e) => e.paymentStatus === 'UNPAID').length,
    };
  }

  async updatePaymentStatus(id: string, paymentStatus: PaymentStatus) {
    const earnings = await this.findOne(id);
    return this.prisma.earnings.update({
      where: { id },
      data: {
        paymentStatus,
        paidAt: paymentStatus === 'PAID' ? new Date() : null,
      },
      include: {
        courier: {
          include: {
            user: true,
          },
        },
        delivery: {
          include: {
            customer: {
              include: {
                user: true,
              },
            },
            courier: {
              include: {
                user: true,
              },
            },
          },
        },
      },
    });
  }
}
