import { IsString, IsNumber, IsArray, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateInvoiceDto {
  @IsString()
  customerId: string;

  @IsNumber()
  @Type(() => Number)
  amount: number;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  deliveryIds?: string[]; // Array of delivery IDs that this invoice covers
}
