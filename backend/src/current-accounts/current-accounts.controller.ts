import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  BadRequestException,
} from '@nestjs/common';
import { CurrentAccountsService } from './current-accounts.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@Controller('current-accounts')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class CurrentAccountsController {
  constructor(
    private readonly currentAccountsService: CurrentAccountsService,
  ) {}

  @Get()
  findAll() {
    return this.currentAccountsService.findAll();
  }

  @Post(':customerId/payment')
  async createPayment(
    @Param('customerId') customerId: string,
    @Body() createPaymentDto: CreatePaymentDto,
  ) {
    try {
      return await this.currentAccountsService.createPayment(
        customerId,
        createPaymentDto,
      );
    } catch (error: any) {
      if (error.message.includes('Tahsilat tutarı')) {
        throw new BadRequestException(error.message);
      }
      throw error;
    }
  }
}
