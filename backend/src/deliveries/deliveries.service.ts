import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateDeliveryDto } from './dto/create-delivery.dto';
import { UpdateDeliveryDto } from './dto/update-delivery.dto';
import { AssignDeliveryDto } from './dto/assign-delivery.dto';
import { DeliveryStatus, PaymentMethod } from '@prisma/client';
import { DistrictsService } from '../districts/districts.service';

@Injectable()
export class DeliveriesService {
  constructor(
    private prisma: PrismaService,
    private districtsService: DistrictsService,
  ) {}

  async create(userId: string, createDeliveryDto: CreateDeliveryDto) {
    // Get customer by userId to check credit
    const customer = await this.prisma.customer.findUnique({
      where: { userId },
    });

    if (!customer) {
      throw new NotFoundException('Customer not found. Please ensure you have a customer profile.');
    }

    // Validate sender address - either senderAddressId or manual fields must be provided
    if (!createDeliveryDto.senderAddressId) {
      if (!createDeliveryDto.senderAddressLine || !createDeliveryDto.senderDistrict || 
          !createDeliveryDto.senderPhone || !createDeliveryDto.senderName) {
        throw new BadRequestException(
          'Gönderici adresi bilgileri eksik. Lütfen kayıtlı bir adres seçin veya manuel olarak girin.'
        );
      }
    }

    // Calculate delivery fee based on receiver district
    const district = await this.districtsService.findByName(
      createDeliveryDto.receiverDistrict,
    );
    
    const deliveryFee = Number(district.deliveryFee);
    
    // Determine payment method - default to CREDIT if customer has enough balance, otherwise BANK_TRANSFER
    let paymentMethod = createDeliveryDto.paymentMethod;
    if (!paymentMethod) {
      if (customer.creditEnabled && Number(customer.creditBalance) >= deliveryFee) {
        paymentMethod = PaymentMethod.CREDIT;
      } else {
        paymentMethod = PaymentMethod.BANK_TRANSFER;
      }
    }

    // If payment method is CREDIT, check balance and deduct
    if (paymentMethod === PaymentMethod.CREDIT) {
      if (!customer.creditEnabled) {
        throw new BadRequestException('Kredi sistemi aktif değil. Lütfen Havale/EFT seçin.');
      }
      
      if (Number(customer.creditBalance) < deliveryFee) {
        throw new BadRequestException(
          `Yetersiz kredi bakiyesi. Mevcut: ${Number(customer.creditBalance).toFixed(2)} ₺, Gerekli: ${deliveryFee} ₺`
        );
      }

      // Deduct credit
      await this.prisma.customer.update({
        where: { id: customer.id },
        data: {
          creditBalance: {
            decrement: deliveryFee,
          },
          creditSpent: {
            increment: deliveryFee,
          },
        },
      });
    }

    // If payment method is CURRENT_ACCOUNT, check if customer has current account enabled
    if (paymentMethod === PaymentMethod.CURRENT_ACCOUNT) {
      if (!customer.currentAccountEnabled) {
        throw new BadRequestException('Cari hesap aktif değil. Lütfen başka bir ödeme yöntemi seçin.');
      }
    }

    // If senderAddressId is provided, get address details
    let senderData: any = {};

    if (createDeliveryDto.senderAddressId) {
      const senderAddress = await this.prisma.address.findUnique({
        where: { id: createDeliveryDto.senderAddressId },
      });
      if (!senderAddress || senderAddress.customerId !== customer.id) {
        throw new NotFoundException('Seçilen gönderici adresi bulunamadı veya size ait değil.');
      }
      senderData = {
        senderAddressId: senderAddress.id,
        senderAddressLine: senderAddress.addressLine,
        senderDistrict: senderAddress.district,
        senderCity: senderAddress.city,
        senderPhone: customer.phone || '',
        senderName: customer.fullName || customer.companyName || '',
      };
    } else {
      senderData = {
        senderAddressId: null,
        senderAddressLine: createDeliveryDto.senderAddressLine!,
        senderDistrict: createDeliveryDto.senderDistrict!,
        senderCity: createDeliveryDto.senderCity || 'İstanbul',
        senderPhone: createDeliveryDto.senderPhone!,
        senderName: createDeliveryDto.senderName!,
      };
    }
    
    const delivery = await this.prisma.delivery.create({
      data: {
        customerId: customer.id,
        receiverAddressId: createDeliveryDto.receiverAddressId || null,
        ...senderData,
        receiverAddressLine: createDeliveryDto.receiverAddressLine,
        receiverDistrict: createDeliveryDto.receiverDistrict,
        receiverCity: createDeliveryDto.receiverCity || 'İstanbul',
        receiverPhone: createDeliveryDto.receiverPhone,
        receiverName: createDeliveryDto.receiverName,
        deliveryFee: deliveryFee,
        paymentMethod: paymentMethod,
        description: createDeliveryDto.description,
        status: DeliveryStatus.PLANNED,
      },
      include: {
        customer: {
          include: {
            user: true,
          },
        },
        courier: {
          include: {
            user: true,
          },
        },
        senderAddress: true,
        receiverAddress: true,
      },
    });

    return delivery;
  }

  async createByAdmin(createDeliveryDto: CreateDeliveryDto) {
    // Admin için müşteri olmadan teslimat oluşturma
    // İlçeler arası fiyatlandırma kullan
    let deliveryFee = 0;
    
    if (createDeliveryDto.senderDistrict && createDeliveryDto.receiverDistrict) {
      try {
        const price = await this.districtsService.getPriceByNames(
          createDeliveryDto.senderDistrict,
          createDeliveryDto.receiverDistrict,
        );
        if (price) {
          deliveryFee = Number(price.price);
        }
      } catch (error) {
        // Fiyat bulunamazsa varsayılan fiyat kullan
        const district = await this.districtsService.findByName(createDeliveryDto.receiverDistrict);
        deliveryFee = Number(district.deliveryFee);
      }
    } else {
      const district = await this.districtsService.findByName(createDeliveryDto.receiverDistrict);
      deliveryFee = Number(district.deliveryFee);
    }

    // Payment method - default to BANK_TRANSFER for admin
    const paymentMethod = createDeliveryDto.paymentMethod || PaymentMethod.BANK_TRANSFER;

    // Validate sender address fields
    if (!createDeliveryDto.senderAddressLine || !createDeliveryDto.senderDistrict || 
        !createDeliveryDto.senderPhone || !createDeliveryDto.senderName) {
      throw new BadRequestException(
        'Gönderici adresi bilgileri eksik.'
      );
    }

    // Admin için müşteri seçimi - customerId varsa kullan, yoksa ilk aktif müşteriyi kullan
    let customerId: string;
    
    if (createDeliveryDto.customerId) {
      // Seçilen müşteriyi kontrol et
      const selectedCustomer = await this.prisma.customer.findUnique({
        where: { id: createDeliveryDto.customerId },
      });
      
      if (!selectedCustomer || !selectedCustomer.isActive) {
        throw new BadRequestException('Seçilen müşteri bulunamadı veya aktif değil.');
      }
      
      customerId = createDeliveryDto.customerId;
    } else {
      // Varsayılan olarak ilk aktif müşteriyi kullan
      const firstCustomer = await this.prisma.customer.findFirst({
        where: { isActive: true },
      });

      if (!firstCustomer) {
        throw new BadRequestException('Sistemde aktif müşteri bulunamadı. Lütfen önce bir müşteri oluşturun.');
      }

      customerId = firstCustomer.id;
    }

    const delivery = await this.prisma.delivery.create({
      data: {
        customerId: customerId,
        senderAddressId: null,
        senderAddressLine: createDeliveryDto.senderAddressLine,
        senderDistrict: createDeliveryDto.senderDistrict,
        senderCity: createDeliveryDto.senderCity || 'İstanbul',
        senderPhone: createDeliveryDto.senderPhone,
        senderName: createDeliveryDto.senderName,
        receiverAddressId: null,
        receiverAddressLine: createDeliveryDto.receiverAddressLine,
        receiverDistrict: createDeliveryDto.receiverDistrict,
        receiverCity: createDeliveryDto.receiverCity || 'İstanbul',
        receiverPhone: createDeliveryDto.receiverPhone,
        receiverName: createDeliveryDto.receiverName,
        deliveryFee: deliveryFee,
        paymentMethod: paymentMethod,
        description: createDeliveryDto.description,
        status: DeliveryStatus.PLANNED,
      },
      include: {
        customer: {
          include: {
            user: true,
          },
        },
        courier: {
          include: {
            user: true,
          },
        },
        senderAddress: true,
        receiverAddress: true,
      },
    });

    return delivery;
  }

  async findAll(userRole: string, userId?: string) {
    const where: any = {};
    
    if (userRole === 'CUSTOMER') {
      const customer = await this.prisma.customer.findUnique({
        where: { userId },
      });
      if (customer) {
        where.customerId = customer.id;
      }
    } else if (userRole === 'COURIER') {
      const courier = await this.prisma.courier.findUnique({
        where: { userId },
      });
      if (courier) {
        where.courierId = courier.id;
      }
    }

    const deliveries = await this.prisma.delivery.findMany({
      where,
      include: {
        customer: {
          include: {
            user: true,
          },
        },
        courier: {
          include: {
            user: true,
          },
        },
        senderAddress: true,
        receiverAddress: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    // Add earnings information for each delivery
    const deliveriesWithEarnings = await Promise.all(
      deliveries.map(async (delivery) => {
        if (delivery.courierId) {
          const earnings = await this.prisma.earnings.findUnique({
            where: { deliveryId: delivery.id },
          });
          return {
            ...delivery,
            earningsAmount: earnings ? Number(earnings.amount) : null,
          };
        }
        return delivery;
      })
    );

    return deliveriesWithEarnings;
  }

  async findPool() {
    return this.prisma.delivery.findMany({
      where: {
        status: DeliveryStatus.PLANNED,
        courierId: null,
      },
      include: {
        customer: {
          include: {
            user: true,
          },
        },
        senderAddress: true,
        receiverAddress: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findUrgent() {
    // 30 dakika = 30 * 60 * 1000 milliseconds
    const thirtyMinutesAgo = new Date(Date.now() - 30 * 60 * 1000);
    
    return this.prisma.delivery.findMany({
      where: {
        status: DeliveryStatus.PLANNED,
        courierId: null,
        createdAt: {
          lte: thirtyMinutesAgo,
        },
      },
      include: {
        customer: {
          include: {
            user: true,
          },
        },
        courier: {
          include: {
            user: true,
          },
        },
        senderAddress: true,
        receiverAddress: true,
      },
      orderBy: { createdAt: 'asc' }, // En eski olanlar önce
    });
  }

  async findOne(id: string, userRole?: string, userId?: string) {
    const delivery = await this.prisma.delivery.findUnique({
      where: { id },
      include: {
        customer: {
          include: {
            user: true,
          },
        },
        courier: {
          include: {
            user: true,
          },
        },
        senderAddress: true,
        receiverAddress: true,
      },
    });

    if (!delivery) {
      throw new NotFoundException(`Delivery with ID ${id} not found`);
    }

    // Check permissions
    if (userRole === 'CUSTOMER') {
      const customer = await this.prisma.customer.findUnique({
        where: { userId },
      });
      if (delivery.customerId !== customer?.id) {
        throw new ForbiddenException('You do not have access to this delivery');
      }
    } else if (userRole === 'COURIER') {
      const courier = await this.prisma.courier.findUnique({
        where: { userId },
      });
      if (delivery.courierId !== courier?.id) {
        throw new ForbiddenException('You do not have access to this delivery');
      }
    }

    // Add earnings information if courier is assigned
    if (delivery.courierId) {
      const earnings = await this.prisma.earnings.findUnique({
        where: { deliveryId: delivery.id },
      });
      return {
        ...delivery,
        earningsAmount: earnings ? Number(earnings.amount) : null,
      };
    }

    return delivery;
  }

  async update(id: string, updateDeliveryDto: UpdateDeliveryDto) {
    await this.findOne(id);
    return this.prisma.delivery.update({
      where: { id },
      data: updateDeliveryDto,
      include: {
        customer: {
          include: {
            user: true,
          },
        },
        courier: {
          include: {
            user: true,
          },
        },
        senderAddress: true,
        receiverAddress: true,
      },
    });
  }

  async assign(id: string, assignDeliveryDto: AssignDeliveryDto) {
    const delivery = await this.findOne(id);
    
    if (assignDeliveryDto.courierId) {
      // Admin assigns to courier
      const courier = await this.prisma.courier.findUnique({
        where: { id: assignDeliveryDto.courierId },
      });
      if (!courier) {
        throw new NotFoundException('Courier not found');
      }

      // Determine earnings amount - use provided amount or calculate from percentage
      let earningsAmount: number;
      if (assignDeliveryDto.earningsAmount !== undefined && assignDeliveryDto.earningsAmount !== null) {
        // Admin provided specific amount
        earningsAmount = Number(assignDeliveryDto.earningsAmount);
      } else {
        // Calculate from courier's default percentage
        const earningsPercentage = Number(courier.earningsPercentage || 50);
        earningsAmount = Number(delivery.deliveryFee) * (earningsPercentage / 100);
      }

      // Prepare delivery update data
      const updateData: any = {
        courierId: assignDeliveryDto.courierId,
        status: DeliveryStatus.ASSIGNED_TO_COURIER,
        assignedAt: new Date(),
      };

      // Add estimated delivery time if provided
      if (assignDeliveryDto.estimatedDeliveryTime) {
        updateData.estimatedDeliveryTime = new Date(assignDeliveryDto.estimatedDeliveryTime);
      }

      // Update delivery
      const updatedDelivery = await this.prisma.delivery.update({
        where: { id },
        data: updateData,
        include: {
          customer: {
            include: {
              user: true,
            },
          },
          courier: {
            include: {
              user: true,
            },
          },
          senderAddress: true,
          receiverAddress: true,
        },
      });

      // Create or update earnings record for this delivery (deliveryId is unique)
      try {
        await this.prisma.earnings.create({
          data: {
            courierId: courier.id,
            deliveryId: delivery.id,
            amount: earningsAmount,
            paymentStatus: 'UNPAID',
          },
        });
      } catch (error: any) {
        // If earnings record already exists, update it
        if (error.code === 'P2002') {
          await this.prisma.earnings.update({
            where: { deliveryId: delivery.id },
            data: {
              courierId: courier.id,
              amount: earningsAmount,
            },
          });
        } else {
          throw error;
        }
      }

      return updatedDelivery;
    } else {
      // Courier self-assigns
      const courier = await this.prisma.courier.findUnique({
        where: { userId: assignDeliveryDto.userId },
      });
      if (!courier) {
        throw new NotFoundException('Courier profile not found');
      }

      // Calculate earnings from courier's default percentage
      const earningsPercentage = Number(courier.earningsPercentage || 50);
      const earningsAmount = Number(delivery.deliveryFee) * (earningsPercentage / 100);

      // Prepare delivery update data
      const updateData: any = {
        courierId: courier.id,
        status: DeliveryStatus.ASSIGNED_TO_COURIER,
        assignedAt: new Date(),
      };

      // Add estimated delivery time if provided
      if (assignDeliveryDto.estimatedDeliveryTime) {
        updateData.estimatedDeliveryTime = new Date(assignDeliveryDto.estimatedDeliveryTime);
      }

      // Update delivery
      const updatedDelivery = await this.prisma.delivery.update({
        where: { id },
        data: updateData,
        include: {
          customer: {
            include: {
              user: true,
            },
          },
          courier: {
            include: {
              user: true,
            },
          },
          senderAddress: true,
          receiverAddress: true,
        },
      });

      // Create or update earnings record for this delivery (deliveryId is unique)
      try {
        await this.prisma.earnings.create({
          data: {
            courierId: courier.id,
            deliveryId: delivery.id,
            amount: earningsAmount,
            paymentStatus: 'UNPAID',
          },
        });
      } catch (error: any) {
        // If earnings record already exists, update it
        if (error.code === 'P2002') {
          await this.prisma.earnings.update({
            where: { deliveryId: delivery.id },
            data: {
              courierId: courier.id,
              amount: earningsAmount,
            },
          });
        } else {
          throw error;
        }
      }

      return updatedDelivery;
    }
  }

  async unassign(id: string) {
    const delivery = await this.findOne(id);
    
    // Delete earnings record if exists (cascade should handle this, but let's be explicit)
    try {
      await this.prisma.earnings.delete({
        where: { deliveryId: id },
      });
    } catch (error: any) {
      // Earnings record might not exist, that's okay
      if (error.code !== 'P2025') {
        throw error;
      }
    }
    
    return this.prisma.delivery.update({
      where: { id },
      data: {
        courierId: null,
        status: DeliveryStatus.PLANNED,
        assignedAt: null,
      },
      include: {
        customer: {
          include: {
            user: true,
          },
        },
        courier: {
          include: {
            user: true,
          },
        },
        senderAddress: true,
        receiverAddress: true,
      },
    });
  }

  async updateStatus(id: string, status: DeliveryStatus, userId?: string, isAdmin: boolean = false) {
    const delivery = await this.findOne(id);
    
    // Verify courier ownership if updating status (only for couriers, not admins)
    if (userId && !isAdmin) {
      const courier = await this.prisma.courier.findUnique({
        where: { userId },
      });
      if (delivery.courierId !== courier?.id) {
        throw new ForbiddenException('You can only update your own deliveries');
      }
    }

    const updateData: any = { status };
    
    if (status === DeliveryStatus.DELIVERED) {
      updateData.deliveredAt = new Date();
      
      // Earnings record should already exist from assignment
      // If not, create one (for backward compatibility)
      if (delivery.courierId) {
        const existingEarnings = await this.prisma.earnings.findUnique({
          where: { deliveryId: delivery.id },
        });
        
        if (!existingEarnings) {
          const courier = await this.prisma.courier.findUnique({
            where: { id: delivery.courierId },
          });
          
          // Calculate earnings from courier's default percentage
          const earningsPercentage = Number(courier?.earningsPercentage || 50);
          const earningsAmount = Number(delivery.deliveryFee) * (earningsPercentage / 100);
          
          await this.prisma.earnings.create({
            data: {
              courierId: delivery.courierId,
              deliveryId: delivery.id,
              amount: earningsAmount,
              paymentStatus: 'UNPAID',
            },
          });
        }
      }
    }

    return this.prisma.delivery.update({
      where: { id },
      data: updateData,
      include: {
        customer: {
          include: {
            user: true,
          },
        },
        courier: {
          include: {
            user: true,
          },
        },
        senderAddress: true,
        receiverAddress: true,
      },
    });
  }

  async cancel(id: string, cancellationReason?: string) {
    const delivery = await this.findOne(id);
    
    const updateData: any = { 
      status: DeliveryStatus.CANCELLED,
    };
    
    if (cancellationReason) {
      updateData.cancellationReason = cancellationReason;
    }

    return this.prisma.delivery.update({
      where: { id },
      data: updateData,
      include: {
        customer: {
          include: {
            user: true,
          },
        },
        courier: {
          include: {
            user: true,
          },
        },
        senderAddress: true,
        receiverAddress: true,
      },
    });
  }

  async findUninvoicedDeliveries(customerId: string) {
    // Find deliveries that don't have an invoice (invoiceId is null)
    return this.prisma.delivery.findMany({
      where: {
        customerId,
        invoiceId: null,
      },
      include: {
        courier: {
          include: {
            user: true,
          },
        },
        senderAddress: true,
        receiverAddress: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
