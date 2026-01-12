import { IsNumber, IsString, IsOptional, Min } from 'class-validator';

export class CreatePaymentDto {
  @IsNumber()
  @Min(0.01, { message: 'Tutar 0.01 veya daha büyük olmalıdır' })
  amount: number;

  @IsOptional()
  @IsString()
  notes?: string;
}
