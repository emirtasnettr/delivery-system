import {
  Body,
  Controller,
  Get,
  Post,
  Patch,
  Param,
  UseGuards,
} from '@nestjs/common';
import { PackagesService } from './packages.service';
import { CreatePackageRequestDto } from './dto/create-package-request.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Controller('packages')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PackagesController {
  constructor(
    private readonly packagesService: PackagesService,
    private prisma: PrismaService,
  ) {}

  @Post()
  @Roles(UserRole.CUSTOMER)
  async create(@Body() createPackageRequestDto: CreatePackageRequestDto, @CurrentUser() user: any) {
    const customer = await this.prisma.customer.findUnique({
      where: { userId: user.userId },
    });
    return this.packagesService.create(customer.id, createPackageRequestDto);
  }

  @Get()
  @Roles(UserRole.ADMIN)
  findAll() {
    return this.packagesService.findAll();
  }

  @Get('me')
  @Roles(UserRole.CUSTOMER)
  async findMe(@CurrentUser() user: any) {
    const customer = await this.prisma.customer.findUnique({
      where: { userId: user.userId },
    });
    return this.packagesService.findByCustomer(customer.id);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN)
  findOne(@Param('id') id: string) {
    return this.packagesService.findOne(id);
  }

  @Patch(':id/approve')
  @Roles(UserRole.ADMIN)
  approve(@Param('id') id: string) {
    return this.packagesService.approve(id);
  }

  @Patch(':id/reject')
  @Roles(UserRole.ADMIN)
  reject(@Param('id') id: string) {
    return this.packagesService.reject(id);
  }
}
