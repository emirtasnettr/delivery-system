import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  Res,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { InvoicesService } from './invoices.service';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import * as fs from 'fs';

@Controller('invoices')
@UseGuards(JwtAuthGuard, RolesGuard)
export class InvoicesController {
  constructor(
    private readonly invoicesService: InvoicesService,
    private prisma: PrismaService,
  ) {}

  @Post()
  @Roles(UserRole.ADMIN)
  @UseInterceptors(FileInterceptor('file'))
  async create(
    @Body() body: any,
    @UploadedFile() file: Express.Multer.File,
  ) {
    // Parse deliveryIds if provided (sent as JSON string in FormData)
    const createInvoiceDto: CreateInvoiceDto = {
      customerId: body.customerId,
      amount: parseFloat(body.amount),
      deliveryIds: body.deliveryIds 
        ? (typeof body.deliveryIds === 'string' ? JSON.parse(body.deliveryIds) : body.deliveryIds)
        : undefined,
    };
    
    return this.invoicesService.create(createInvoiceDto.customerId, createInvoiceDto, file);
  }

  @Get()
  async findAll(@CurrentUser() user: any) {
    if (user.role === 'CUSTOMER') {
      const customer = await this.prisma.customer.findUnique({
        where: { userId: user.userId },
      });
      return this.invoicesService.findAll(customer.id);
    }
    return this.invoicesService.findAll();
  }

  @Get(':id')
  async findOne(@Param('id') id: string, @CurrentUser() user: any) {
    if (user.role === 'CUSTOMER') {
      const customer = await this.prisma.customer.findUnique({
        where: { userId: user.userId },
      });
      return this.invoicesService.findOne(id, customer.id);
    }
    return this.invoicesService.findOne(id);
  }

  @Get(':id/download')
  async download(@Param('id') id: string, @Res() res: Response, @CurrentUser() user: any) {
    let invoice;
    if (user.role === 'CUSTOMER') {
      const customer = await this.prisma.customer.findUnique({
        where: { userId: user.userId },
      });
      invoice = await this.invoicesService.findOne(id, customer.id);
    } else {
      invoice = await this.invoicesService.findOne(id);
    }

    const filePath = this.invoicesService.getFilePath(invoice);
    
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: 'File not found' });
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${invoice.invoiceNumber}.pdf"`);
    
    const fileStream = fs.createReadStream(filePath);
    fileStream.pipe(res);
  }
}
