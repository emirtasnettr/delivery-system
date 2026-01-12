import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  UseGuards,
  Query,
} from '@nestjs/common';
import { DeliveriesService } from './deliveries.service';
import { CreateDeliveryDto } from './dto/create-delivery.dto';
import { UpdateDeliveryDto } from './dto/update-delivery.dto';
import { AssignDeliveryDto } from './dto/assign-delivery.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole, DeliveryStatus } from '@prisma/client';

@Controller('deliveries')
export class DeliveriesController {
  constructor(private readonly deliveriesService: DeliveriesService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CUSTOMER)
  create(@Body() createDeliveryDto: CreateDeliveryDto, @CurrentUser() user: any) {
    return this.deliveriesService.create(user.userId, createDeliveryDto);
  }

  @Post('admin')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  createByAdmin(@Body() createDeliveryDto: CreateDeliveryDto) {
    return this.deliveriesService.createByAdmin(createDeliveryDto);
  }

  @Post('public')
  createPublic(@Body() createDeliveryDto: CreateDeliveryDto) {
    // Public endpoint for landing page (no auth required)
    return this.deliveriesService.createByAdmin(createDeliveryDto);
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  findAll(@CurrentUser() user: any) {
    return this.deliveriesService.findAll(user.role, user.userId);
  }

  @Get('pool')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.COURIER)
  findPool() {
    return this.deliveriesService.findPool();
  }

  @Get('urgent')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  findUrgent() {
    return this.deliveriesService.findUrgent();
  }

  @Get('uninvoiced/:customerId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  findUninvoiced(@Param('customerId') customerId: string) {
    return this.deliveriesService.findUninvoicedDeliveries(customerId);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  findOne(@Param('id') id: string, @CurrentUser() user: any) {
    return this.deliveriesService.findOne(id, user.role, user.userId);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  update(@Param('id') id: string, @Body() updateDeliveryDto: UpdateDeliveryDto) {
    return this.deliveriesService.update(id, updateDeliveryDto);
  }

  @Patch(':id/assign')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.COURIER)
  assign(@Param('id') id: string, @Body() assignDeliveryDto: AssignDeliveryDto, @CurrentUser() user: any) {
    if (user.role === 'COURIER') {
      assignDeliveryDto.userId = user.userId;
    }
    return this.deliveriesService.assign(id, assignDeliveryDto);
  }

  @Patch(':id/unassign')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  unassign(@Param('id') id: string) {
    return this.deliveriesService.unassign(id);
  }

  @Patch(':id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.COURIER)
  updateStatus(
    @Param('id') id: string,
    @Body('status') status: DeliveryStatus,
    @CurrentUser() user: any,
  ) {
    return this.deliveriesService.updateStatus(id, status, user.userId, user.role === UserRole.ADMIN);
  }

  @Patch(':id/cancel')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.CUSTOMER)
  cancel(@Param('id') id: string, @Body('cancellationReason') cancellationReason?: string) {
    return this.deliveriesService.cancel(id, cancellationReason);
  }
}
