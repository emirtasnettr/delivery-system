import { IsEmail, IsString, MinLength, IsEnum, IsBoolean, IsOptional } from 'class-validator';
import { CustomerType, CompanyType } from '@prisma/client';

export class CreateCustomerDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(6)
  password: string;

  @IsEnum(CustomerType)
  type: CustomerType;

  // Individual fields
  @IsOptional()
  @IsString()
  fullName?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  // Corporate fields
  @IsOptional()
  @IsEnum(CompanyType)
  companyType?: CompanyType;

  @IsOptional()
  @IsString()
  companyName?: string;

  @IsOptional()
  @IsString()
  taxOffice?: string;

  @IsOptional()
  @IsString()
  taxNumber?: string;

  @IsOptional()
  @IsString()
  authorizedPersonName?: string;

  @IsOptional()
  @IsString()
  authorizedPersonPhone?: string;

  @IsOptional()
  @IsEmail()
  authorizedPersonEmail?: string;

  @IsOptional()
  @IsBoolean()
  creditEnabled?: boolean;
}
