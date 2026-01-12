import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Query,
} from '@nestjs/common';
import { CustomersService } from './customers.service';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { UpdateBalanceDto } from './dto/update-balance.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole } from '@prisma/client';

@Controller('customers')
@UseGuards(JwtAuthGuard, RolesGuard)
export class CustomersController {
  constructor(private readonly customersService: CustomersService) {}

  @Post()
  @Roles(UserRole.ADMIN)
  create(@Body() createCustomerDto: CreateCustomerDto) {
    return this.customersService.create(createCustomerDto);
  }

  @Get()
  @Roles(UserRole.ADMIN)
  findAll(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
  ) {
    const pageNum = page ? parseInt(page, 10) : 1
    const limitNum = limit ? parseInt(limit, 10) : 50
    return this.customersService.findAll(pageNum, limitNum, search)
  }

  @Get('me')
  @Roles(UserRole.CUSTOMER)
  findMe(@CurrentUser() user: any) {
    return this.customersService.findByUserId(user.userId);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN)
  findOne(@Param('id') id: string) {
    return this.customersService.findOne(id);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN)
  update(@Param('id') id: string, @Body() updateCustomerDto: UpdateCustomerDto) {
    return this.customersService.update(id, updateCustomerDto);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN)
  remove(@Param('id') id: string) {
    return this.customersService.remove(id);
  }

  @Patch(':id/balance')
  @Roles(UserRole.ADMIN)
  updateBalance(@Param('id') id: string, @Body() updateBalanceDto: UpdateBalanceDto) {
    return this.customersService.updateBalance(id, updateBalanceDto);
  }

  @Patch(':id/toggle-credit')
  @Roles(UserRole.ADMIN)
  toggleCreditSystem(@Param('id') id: string) {
    return this.customersService.toggleCreditSystem(id);
  }

  @Patch(':id/toggle-current-account')
  @Roles(UserRole.ADMIN)
  toggleCurrentAccount(@Param('id') id: string) {
    return this.customersService.toggleCurrentAccount(id);
  }
}
