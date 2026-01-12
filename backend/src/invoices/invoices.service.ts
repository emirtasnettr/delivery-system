import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import * as fs from 'fs';
import * as path from 'path';
import { NotificationType, NotificationStatus } from '@prisma/client';

@Injectable()
export class InvoicesService {
  constructor(private prisma: PrismaService) {}

  async create(customerId: string, createInvoiceDto: CreateInvoiceDto, file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('PDF file is required');
    }

    // Validate file type
    if (file.mimetype !== 'application/pdf') {
      throw new BadRequestException('Only PDF files are allowed');
    }

    // Create uploads directory if it doesn't exist
    const uploadsDir = path.join(process.cwd(), 'uploads', 'invoices');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    // Generate unique filename
    const filename = `${Date.now()}-${file.originalname}`;
    const filePath = path.join(uploadsDir, filename);

    // Save file
    fs.writeFileSync(filePath, file.buffer);

    // Generate invoice number
    const invoiceNumber = `INV-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;

    // Get customer to find user ID for notification
    const customer = await this.prisma.customer.findUnique({
      where: { id: customerId },
      include: { user: true },
    });

    if (!customer) {
      throw new NotFoundException('Customer not found');
    }

    // Create invoice with delivery relationships if provided
    const invoice = await this.prisma.invoice.create({
      data: {
        customerId,
        invoiceNumber,
        amount: createInvoiceDto.amount,
        filePath: `/uploads/invoices/${filename}`,
        deliveries: createInvoiceDto.deliveryIds && createInvoiceDto.deliveryIds.length > 0
          ? {
              connect: createInvoiceDto.deliveryIds.map(id => ({ id })),
            }
          : undefined,
      },
      include: {
        customer: {
          include: {
            user: true,
          },
        },
        deliveries: true,
      },
    });

    // Create notification for customer
    await this.prisma.notification.create({
      data: {
        userId: customer.userId,
        type: NotificationType.INVOICE_CREATED,
        status: NotificationStatus.UNREAD,
        title: 'Yeni Fatura',
        message: `${invoice.invoiceNumber} numaralı fatura eklendi.`,
        link: `/dashboard/invoices`,
        invoiceId: invoice.id,
      },
    });

    return invoice;
  }

  async findAll(customerId?: string) {
    const where = customerId ? { customerId } : {};
    return this.prisma.invoice.findMany({
      where,
      include: {
        customer: {
          include: {
            user: true,
          },
        },
        deliveries: {
          include: {
            courier: {
              include: {
                user: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string, customerId?: string) {
    const where: any = { id };
    if (customerId) {
      where.customerId = customerId;
    }

    const invoice = await this.prisma.invoice.findUnique({
      where,
      include: {
        customer: {
          include: {
            user: true,
          },
        },
        deliveries: {
          include: {
            courier: {
              include: {
                user: true,
              },
            },
          },
        },
      },
    });

    if (!invoice) {
      throw new NotFoundException(`Invoice with ID ${id} not found`);
    }

    return invoice;
  }

  getFilePath(invoice: any): string {
    return path.join(process.cwd(), invoice.filePath);
  }
}
