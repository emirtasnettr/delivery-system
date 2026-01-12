import { IsString, IsOptional, IsDateString, IsEnum, MinLength } from 'class-validator';
import { PaymentMethod } from '@prisma/client';

export class CreateDeliveryDto {
  @IsOptional()
  @IsString()
  customerId?: string;

  @IsOptional()
  @IsString()
  senderAddressId?: string;

  @IsOptional()
  @IsString()
  receiverAddressId?: string;

  // Manual sender address (required if senderAddressId is not provided)
  @IsOptional()
  @IsString()
  senderAddressLine?: string;

  @IsOptional()
  @IsString()
  senderDistrict?: string;

  @IsOptional()
  @IsString()
  senderCity?: string;

  @IsOptional()
  @IsString()
  senderPhone?: string;

  @IsOptional()
  @IsString()
  senderName?: string;

  // Manual receiver address
  @IsString()
  receiverAddressLine: string;

  @IsString()
  receiverDistrict: string;

  @IsOptional()
  @IsString()
  receiverCity?: string;

  @IsString()
  receiverPhone: string;

  @IsString()
  receiverName: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(['UP_TO_5KG', 'UP_TO_10KG', 'UP_TO_20KG', 'OVER_50KG'])
  weight?: string;

  @IsOptional()
  @IsEnum(['MOTORCYCLE', 'CAR'])
  vehicleType?: string;

  @IsString()
  @MinLength(10, { message: 'Gönderi içeriği en az 10 karakter olmalıdır' })
  packageContent: string;

  @IsOptional()
  @IsEnum(PaymentMethod)
  paymentMethod?: PaymentMethod;
}
