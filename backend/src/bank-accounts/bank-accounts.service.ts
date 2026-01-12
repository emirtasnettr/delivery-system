import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBankAccountDto } from './dto/create-bank-account.dto';
import { UpdateBankAccountDto } from './dto/update-bank-account.dto';

@Injectable()
export class BankAccountsService {
  constructor(private prisma: PrismaService) {}

  async create(courierId: string, createBankAccountDto: CreateBankAccountDto) {
    // If this is set as default, unset other defaults
    if (createBankAccountDto.isDefault) {
      await this.prisma.bankAccount.updateMany({
        where: { courierId },
        data: { isDefault: false },
      });
    }

    // Get courier's full name
    const courier = await this.prisma.courier.findUnique({
      where: { id: courierId },
    });

    return this.prisma.bankAccount.create({
      data: {
        courierId,
        bankName: createBankAccountDto.bankName,
        iban: createBankAccountDto.iban,
        accountHolderName: courier.fullName, // Auto-filled from courier
        isDefault: createBankAccountDto.isDefault ?? false,
      },
    });
  }

  async findAll(courierId: string) {
    return this.prisma.bankAccount.findMany({
      where: { courierId },
      orderBy: [
        { isDefault: 'desc' },
        { createdAt: 'desc' },
      ],
    });
  }

  async findOne(id: string, courierId?: string) {
    const bankAccount = await this.prisma.bankAccount.findUnique({
      where: { id },
    });
    
    if (!bankAccount) {
      throw new NotFoundException(`Bank account with ID ${id} not found`);
    }

    if (courierId && bankAccount.courierId !== courierId) {
      throw new ForbiddenException('You do not have access to this bank account');
    }

    return bankAccount;
  }

  async update(id: string, courierId: string, updateBankAccountDto: UpdateBankAccountDto) {
    await this.findOne(id, courierId);

    // If setting as default, unset other defaults
    if (updateBankAccountDto.isDefault) {
      await this.prisma.bankAccount.updateMany({
        where: { 
          courierId,
          id: { not: id },
        },
        data: { isDefault: false },
      });
    }

    return this.prisma.bankAccount.update({
      where: { id },
      data: updateBankAccountDto,
    });
  }

  async remove(id: string, courierId: string) {
    await this.findOne(id, courierId);
    return this.prisma.bankAccount.delete({
      where: { id },
    });
  }
}
