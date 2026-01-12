import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { UpdateBalanceDto } from './dto/update-balance.dto';
import { PaymentMethod } from '@prisma/client';

@Injectable()
export class CustomersService {
  constructor(private prisma: PrismaService) {}

  async create(createCustomerDto: CreateCustomerDto) {
    const hashedPassword = await require('bcrypt').hash(createCustomerDto.password, 10);
    
    const user = await this.prisma.user.create({
      data: {
        email: createCustomerDto.email,
        password: hashedPassword,
        role: 'CUSTOMER',
      },
    });

    return this.prisma.customer.create({
      data: {
        userId: user.id,
        type: createCustomerDto.type,
        fullName: createCustomerDto.type === 'INDIVIDUAL' 
          ? createCustomerDto.fullName 
          : createCustomerDto.authorizedPersonName,
        phone: createCustomerDto.type === 'INDIVIDUAL'
          ? createCustomerDto.phone
          : createCustomerDto.authorizedPersonPhone,
        companyType: createCustomerDto.type === 'CORPORATE' 
          ? createCustomerDto.companyType 
          : null,
        companyName: createCustomerDto.type === 'CORPORATE' 
          ? createCustomerDto.companyName 
          : null,
        taxOffice: createCustomerDto.type === 'CORPORATE' 
          ? createCustomerDto.taxOffice 
          : null,
        taxNumber: createCustomerDto.type === 'CORPORATE' 
          ? createCustomerDto.taxNumber 
          : null,
        authorizedPersonName: createCustomerDto.type === 'CORPORATE' 
          ? createCustomerDto.authorizedPersonName 
          : null,
        authorizedPersonPhone: createCustomerDto.type === 'CORPORATE' 
          ? createCustomerDto.authorizedPersonPhone 
          : null,
        authorizedPersonEmail: createCustomerDto.type === 'CORPORATE' 
          ? createCustomerDto.authorizedPersonEmail 
          : null,
        creditEnabled: createCustomerDto.creditEnabled ?? false,
      },
      include: {
        user: true,
      },
    });
  }

  async findAll(page: number = 1, limit: number = 50, search?: string) {
    // Limit max results to 200 (4 pages * 50)
    const maxResults = 200
    const maxLimit = Math.min(limit, 50) // Max 50 per page
    const skip = (page - 1) * maxLimit

    // Build search filter
    const where: any = {}
    if (search && search.trim()) {
      const searchTerm = search.trim()
      where.OR = [
        { fullName: { contains: searchTerm, mode: 'insensitive' } },
        { companyName: { contains: searchTerm, mode: 'insensitive' } },
        { phone: { contains: searchTerm, mode: 'insensitive' } },
        { user: { email: { contains: searchTerm, mode: 'insensitive' } } },
      ]
    }

    // Get total count (limited to 200 for performance)
    const totalCount = await this.prisma.customer.count({
      where,
    })
    const limitedTotalCount = Math.min(totalCount, maxResults)

    // Get customers with pagination
    const customers = await this.prisma.customer.findMany({
      where,
      skip,
      take: maxLimit,
      include: {
        user: true,
        deliveries: {
          where: {
            paymentMethod: PaymentMethod.CURRENT_ACCOUNT,
          },
        },
        currentAccountPayments: true,
        _count: {
          select: {
            deliveries: true,
            addresses: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    // Calculate current account debt for each customer
    // İptal edilen teslimatları borç hesaplamasından çıkar
    const data = customers.map((customer) => {
      const totalDebt = customer.deliveries
        .filter((delivery) => delivery.status !== 'CANCELLED')
        .reduce(
          (sum, delivery) => sum + Number(delivery.deliveryFee),
          0,
        )
      const totalPaid = customer.currentAccountPayments.reduce(
        (sum, payment) => sum + Number(payment.amount),
        0,
      )
      const remainingDebt = totalDebt - totalPaid

      // Remove delivery and payment details from response, just add the debt
      const { deliveries, currentAccountPayments, ...customerWithoutDetails } = customer

      return {
        ...customerWithoutDetails,
        currentAccountDebt: customer.currentAccountEnabled ? remainingDebt : 0,
      }
    })

    return {
      data,
      pagination: {
        page,
        limit: maxLimit,
        total: limitedTotalCount,
        totalPages: Math.ceil(limitedTotalCount / maxLimit),
        hasMore: limitedTotalCount > page * maxLimit,
      },
    }
  }

  async findOne(id: string) {
    const customer = await this.prisma.customer.findUnique({
      where: { id },
      include: {
        user: true,
        addresses: true,
        deliveries: {
          include: {
            courier: {
              include: {
                user: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
        invoices: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });
    if (!customer) {
      throw new NotFoundException(`Customer with ID ${id} not found`);
    }
    return customer;
  }

  async findByUserId(userId: string) {
    const customer = await this.prisma.customer.findUnique({
      where: { userId },
      include: {
        user: true,
        addresses: true,
        deliveries: {
          include: {
            courier: {
              include: {
                user: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
        invoices: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });
    if (!customer) {
      throw new NotFoundException('Customer profile not found');
    }
    return customer;
  }

  async update(id: string, updateCustomerDto: UpdateCustomerDto) {
    const customer = await this.findOne(id);
    
    // Update user email if provided
    if (updateCustomerDto.email) {
      await this.prisma.user.update({
        where: { id: customer.userId },
        data: { email: updateCustomerDto.email },
      });
    }
    
    // Prepare customer data (exclude email)
    const { email, ...customerData } = updateCustomerDto;
    
    return this.prisma.customer.update({
      where: { id },
      data: customerData,
      include: {
        user: true,
      },
    });
  }

  async remove(id: string) {
    const customer = await this.findOne(id);
    await this.prisma.user.delete({
      where: { id: customer.userId },
    });
    return { message: 'Customer deleted successfully' };
  }

  async updateBalance(id: string, updateBalanceDto: UpdateBalanceDto) {
    const customer = await this.findOne(id);
    
    const newBalance = updateBalanceDto.operation === 'add'
      ? Number(customer.creditBalance) + Number(updateBalanceDto.amount)
      : Number(customer.creditBalance) - Number(updateBalanceDto.amount);

    return this.prisma.customer.update({
      where: { id },
      data: {
        creditBalance: newBalance,
      },
      include: {
        user: true,
      },
    });
  }

  async toggleCreditSystem(id: string) {
    const customer = await this.findOne(id);
    return this.prisma.customer.update({
      where: { id },
      data: { creditEnabled: !customer.creditEnabled },
      include: {
        user: true,
      },
    });
  }

  async toggleCurrentAccount(id: string) {
    const customer = await this.findOne(id);
    return this.prisma.customer.update({
      where: { id },
      data: { currentAccountEnabled: !customer.currentAccountEnabled },
      include: {
        user: true,
      },
    });
  }
}
