import { IsString, IsNumber } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateDistrictPriceDto {
  @IsString()
  fromDistrictName: string;

  @IsString()
  toDistrictName: string;

  @IsNumber()
  @Type(() => Number)
  price: number;
}
