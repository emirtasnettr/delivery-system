import { IsString, IsOptional, IsDateString, IsNumber, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class AssignDeliveryDto {
  @IsOptional()
  @IsString()
  courierId?: string;

  @IsOptional()
  @IsString()
  userId?: string; // For courier self-assignment

  @IsOptional()
  @IsDateString()
  estimatedDeliveryTime?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  earningsAmount?: number; // Amount courier will earn for this delivery
}
