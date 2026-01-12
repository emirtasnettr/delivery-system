import { IsString, IsNumber, IsBoolean, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateDistrictDto {
  @IsString()
  name: string;

  @IsNumber()
  @Type(() => Number)
  deliveryFee: number;

  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  isActive?: boolean;
}
