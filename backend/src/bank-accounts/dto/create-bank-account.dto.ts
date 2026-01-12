import { IsString, IsBoolean, IsOptional } from 'class-validator';

export class CreateBankAccountDto {
  @IsString()
  bankName: string;

  @IsString()
  iban: string;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}
