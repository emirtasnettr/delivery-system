import {
  Controller,
  Get,
  Patch,
  Param,
  Body,
  UseGuards,
} from '@nestjs/common';
import { EarningsService } from './earnings.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole, PaymentStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Controller('earnings')
@UseGuards(JwtAuthGuard, RolesGuard)
export class EarningsController {
  constructor(
    private readonly earningsService: EarningsService,
    private prisma: PrismaService,
  ) {}

  @Get()
  async findAll(@CurrentUser() user: any) {
    if (user.role === 'COURIER') {
      const courier = await this.prisma.courier.findUnique({
        where: { userId: user.userId },
      });
      return this.earningsService.findAll(courier.id);
    }
    return this.earningsService.findAll();
  }

  @Get('summary')
  @Roles(UserRole.COURIER)
  async getSummary(@CurrentUser() user: any) {
    const courier = await this.prisma.courier.findUnique({
      where: { userId: user.userId },
    });
    return this.earningsService.getSummary(courier.id);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.earningsService.findOne(id);
  }

  @Patch(':id/payment-status')
  @Roles(UserRole.ADMIN)
  updatePaymentStatus(
    @Param('id') id: string,
    @Body('paymentStatus') paymentStatus: PaymentStatus,
  ) {
    return this.earningsService.updatePaymentStatus(id, paymentStatus);
  }
}
