import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
} from '@nestjs/common';
import { BankAccountsService } from './bank-accounts.service';
import { CreateBankAccountDto } from './dto/create-bank-account.dto';
import { UpdateBankAccountDto } from './dto/update-bank-account.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Controller('bank-accounts')
@UseGuards(JwtAuthGuard, RolesGuard)
export class BankAccountsController {
  constructor(
    private readonly bankAccountsService: BankAccountsService,
    private prisma: PrismaService,
  ) {}

  @Post()
  @Roles(UserRole.COURIER)
  async create(@Body() createBankAccountDto: CreateBankAccountDto, @CurrentUser() user: any) {
    const courier = await this.prisma.courier.findUnique({
      where: { userId: user.userId },
    });
    return this.bankAccountsService.create(courier.id, createBankAccountDto);
  }

  @Get()
  @Roles(UserRole.COURIER)
  async findAll(@CurrentUser() user: any) {
    const courier = await this.prisma.courier.findUnique({
      where: { userId: user.userId },
    });
    return this.bankAccountsService.findAll(courier.id);
  }

  @Get(':id')
  @Roles(UserRole.COURIER)
  async findOne(@Param('id') id: string, @CurrentUser() user: any) {
    const courier = await this.prisma.courier.findUnique({
      where: { userId: user.userId },
    });
    return this.bankAccountsService.findOne(id, courier.id);
  }

  @Patch(':id')
  @Roles(UserRole.COURIER)
  async update(
    @Param('id') id: string,
    @Body() updateBankAccountDto: UpdateBankAccountDto,
    @CurrentUser() user: any,
  ) {
    const courier = await this.prisma.courier.findUnique({
      where: { userId: user.userId },
    });
    return this.bankAccountsService.update(id, courier.id, updateBankAccountDto);
  }

  @Delete(':id')
  @Roles(UserRole.COURIER)
  async remove(@Param('id') id: string, @CurrentUser() user: any) {
    const courier = await this.prisma.courier.findUnique({
      where: { userId: user.userId },
    });
    return this.bankAccountsService.remove(id, courier.id);
  }
}
