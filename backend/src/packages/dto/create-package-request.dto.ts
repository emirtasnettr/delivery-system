import { IsEnum, IsString, IsOptional } from 'class-validator';
import { PackageType } from '@prisma/client';

export class CreatePackageRequestDto {
  @IsEnum(PackageType)
  packageType: PackageType;

  @IsOptional()
  @IsString()
  notes?: string;
}
