import { IsEmail, IsString, MinLength, IsEnum, IsOptional } from 'class-validator';
import { CustomerType, CompanyType, UserRole } from '@prisma/client';

export class RegisterDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(6)
  password: string;

  @IsEnum(UserRole)
  role: UserRole;

  // Individual fields
  @IsOptional()
  @IsString()
  fullName?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  // Customer type
  @IsOptional()
  @IsEnum(CustomerType)
  customerType?: CustomerType;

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
}
