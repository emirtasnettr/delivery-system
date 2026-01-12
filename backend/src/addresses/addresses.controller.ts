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
import { AddressesService } from './addresses.service';
import { CreateAddressDto } from './dto/create-address.dto';
import { UpdateAddressDto } from './dto/update-address.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Controller('addresses')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AddressesController {
  constructor(
    private readonly addressesService: AddressesService,
    private prisma: PrismaService,
  ) {}

  @Post()
  @Roles(UserRole.CUSTOMER)
  async create(@Body() createAddressDto: CreateAddressDto, @CurrentUser() user: any) {
    const customer = await this.prisma.customer.findUnique({
      where: { userId: user.userId },
    });
    return this.addressesService.create(customer.id, createAddressDto);
  }

  @Get()
  @Roles(UserRole.CUSTOMER)
  async findAll(@CurrentUser() user: any) {
    const customer = await this.prisma.customer.findUnique({
      where: { userId: user.userId },
    });
    return this.addressesService.findAll(customer.id);
  }

  @Get(':id')
  @Roles(UserRole.CUSTOMER)
  async findOne(@Param('id') id: string, @CurrentUser() user: any) {
    const customer = await this.prisma.customer.findUnique({
      where: { userId: user.userId },
    });
    return this.addressesService.findOne(id, customer.id);
  }

  @Patch(':id')
  @Roles(UserRole.CUSTOMER)
  async update(
    @Param('id') id: string,
    @Body() updateAddressDto: UpdateAddressDto,
    @CurrentUser() user: any,
  ) {
    const customer = await this.prisma.customer.findUnique({
      where: { userId: user.userId },
    });
    return this.addressesService.update(id, customer.id, updateAddressDto);
  }

  @Delete(':id')
  @Roles(UserRole.CUSTOMER)
  async remove(@Param('id') id: string, @CurrentUser() user: any) {
    const customer = await this.prisma.customer.findUnique({
      where: { userId: user.userId },
    });
    return this.addressesService.remove(id, customer.id);
  }
}
