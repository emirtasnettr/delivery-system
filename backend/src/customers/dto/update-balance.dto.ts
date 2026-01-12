import { IsEnum, IsNumber } from 'class-validator';
import { Type } from 'class-transformer';

export class UpdateBalanceDto {
  @IsEnum(['add', 'subtract'])
  operation: 'add' | 'subtract';

  @IsNumber()
  @Type(() => Number)
  amount: number;
}
