import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { PaymentMethod } from '@prisma/client';

@Injectable()
export class CurrentAccountsService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    // Get all customers with current account enabled
    const customers = await this.prisma.customer.findMany({
      where: {
        currentAccountEnabled: true,
      },
      include: {
        user: true,
        deliveries: {
          where: {
            paymentMethod: PaymentMethod.CURRENT_ACCOUNT,
          },
        },
        currentAccountPayments: {
          orderBy: {
            createdAt: 'desc',
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    // Calculate totals for each customer
    const accounts = customers.map((customer) => {
      // Total current account debt (sum of all CURRENT_ACCOUNT deliveries)
      // İptal edilen teslimatları borç hesaplamasından çıkar
      const totalDebt = customer.deliveries
        .filter((delivery) => delivery.status !== 'CANCELLED')
        .reduce(
          (sum, delivery) => sum + Number(delivery.deliveryFee),
          0,
        );

      // Total payments received
      const totalPaid = customer.currentAccountPayments.reduce(
        (sum, payment) => sum + Number(payment.amount),
        0,
      );

      // Remaining debt
      const remainingDebt = totalDebt - totalPaid;

      return {
        customer: {
          id: customer.id,
          fullName: customer.fullName,
          companyName: customer.companyName,
          email: customer.user.email,
          phone: customer.phone,
          type: customer.type,
        },
        totalDebt,
        totalPaid,
        remainingDebt,
        payments: customer.currentAccountPayments,
      };
    });

    return accounts;
  }

  async createPayment(customerId: string, createPaymentDto: CreatePaymentDto) {
    // Verify customer exists and has current account enabled
    const customer = await this.prisma.customer.findUnique({
      where: { id: customerId },
      include: {
        deliveries: {
          where: {
            paymentMethod: PaymentMethod.CURRENT_ACCOUNT,
          },
        },
        currentAccountPayments: true,
      },
    });

    if (!customer) {
      throw new NotFoundException('Müşteri bulunamadı');
    }

    if (!customer.currentAccountEnabled) {
      throw new NotFoundException('Bu müşterinin cari hesabı aktif değil');
    }

    // Calculate current debt - İptal edilen teslimatları borç hesaplamasından çıkar
    const totalDebt = customer.deliveries
      .filter((delivery) => delivery.status !== 'CANCELLED')
      .reduce(
        (sum, delivery) => sum + Number(delivery.deliveryFee),
        0,
      );

    const totalPaid = customer.currentAccountPayments.reduce(
      (sum, payment) => sum + Number(payment.amount),
      0,
    );

    const remainingDebt = totalDebt - totalPaid;

    // Check if payment amount exceeds remaining debt
    if (createPaymentDto.amount > remainingDebt) {
      throw new BadRequestException(
        `Tahsilat tutarı kalan borçtan fazla olamaz. Kalan borç: ${remainingDebt.toFixed(2)} ₺`,
      );
    }

    // Create payment record
    const payment = await this.prisma.currentAccountPayment.create({
      data: {
        customerId: customer.id,
        amount: createPaymentDto.amount,
        notes: createPaymentDto.notes,
      },
      include: {
        customer: {
          include: {
            user: true,
          },
        },
      },
    });

    return payment;
  }
}
