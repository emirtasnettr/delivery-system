import { IsString, IsOptional, IsDateString, IsEnum } from 'class-validator';
import { DeliveryStatus } from '@prisma/client';

export class UpdateDeliveryDto {
  @IsOptional()
  @IsEnum(DeliveryStatus)
  status?: DeliveryStatus;

  @IsOptional()
  @IsDateString()
  estimatedDeliveryTime?: string;

  @IsOptional()
  @IsString()
  description?: string;
}
