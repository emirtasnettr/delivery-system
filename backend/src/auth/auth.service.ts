import { Injectable, UnauthorizedException, ConflictException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { UserRole } from '@prisma/client';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    private prisma: PrismaService,
  ) {}

  async validateUser(email: string, password: string): Promise<any> {
    const user = await this.usersService.findByEmail(email);
    if (user && (await bcrypt.compare(password, user.password))) {
      const { password, ...result } = user;
      return result;
    }
    return null;
  }

  async login(loginDto: LoginDto) {
    const user = await this.validateUser(loginDto.email, loginDto.password);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload = { email: user.email, sub: user.id, role: user.role };
    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
      },
    };
  }

  async register(registerDto: RegisterDto) {
    // Check if email already exists
    const existingUser = await this.usersService.findByEmail(registerDto.email);
    if (existingUser) {
      throw new ConflictException('Bu e-posta adresi zaten kullanılıyor');
    }

    // Validate required fields based on role
    if (registerDto.role === UserRole.CUSTOMER) {
      if (!registerDto.customerType) {
        throw new BadRequestException('Müşteri türü seçilmelidir');
      }
      if (registerDto.customerType === 'INDIVIDUAL') {
        if (!registerDto.fullName || !registerDto.phone) {
          throw new BadRequestException('Bireysel müşteri için ad soyad ve telefon gereklidir');
        }
      } else {
        if (!registerDto.companyName || !registerDto.taxNumber || !registerDto.authorizedPersonName) {
          throw new BadRequestException('Kurumsal müşteri için firma ünvanı, vergi numarası ve yetkili kişi adı gereklidir');
        }
      }
    } else if (registerDto.role === UserRole.COURIER) {
      if (!registerDto.fullName || !registerDto.phone) {
        throw new BadRequestException('Kurye için ad soyad ve telefon gereklidir');
      }
    }

    const hashedPassword = await bcrypt.hash(registerDto.password, 10);
    
    try {
      const user = await this.prisma.user.create({
        data: {
          email: registerDto.email,
          password: hashedPassword,
          role: registerDto.role,
        },
      });

      // Create customer profile if role is CUSTOMER
      if (registerDto.role === UserRole.CUSTOMER) {
        await this.prisma.customer.create({
          data: {
            userId: user.id,
            type: registerDto.customerType,
            fullName: registerDto.customerType === 'INDIVIDUAL' 
              ? registerDto.fullName 
              : registerDto.authorizedPersonName,
            phone: registerDto.customerType === 'INDIVIDUAL'
              ? registerDto.phone
              : registerDto.authorizedPersonPhone,
            companyType: registerDto.customerType === 'CORPORATE' 
              ? registerDto.companyType 
              : null,
            companyName: registerDto.customerType === 'CORPORATE' 
              ? registerDto.companyName 
              : null,
            taxOffice: registerDto.customerType === 'CORPORATE' 
              ? registerDto.taxOffice 
              : null,
            taxNumber: registerDto.customerType === 'CORPORATE' 
              ? registerDto.taxNumber 
              : null,
            authorizedPersonName: registerDto.customerType === 'CORPORATE' 
              ? registerDto.authorizedPersonName 
              : null,
            authorizedPersonPhone: registerDto.customerType === 'CORPORATE' 
              ? registerDto.authorizedPersonPhone 
              : null,
            authorizedPersonEmail: registerDto.customerType === 'CORPORATE' 
              ? registerDto.authorizedPersonEmail 
              : null,
          },
        });
      }

      // Create courier profile if role is COURIER
      if (registerDto.role === UserRole.COURIER) {
        await this.prisma.courier.create({
          data: {
            userId: user.id,
            fullName: registerDto.fullName,
            phone: registerDto.phone,
          },
        });
      }

      const payload = { email: user.email, sub: user.id, role: user.role };
      return {
        access_token: this.jwtService.sign(payload),
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
        },
      };
    } catch (error: any) {
      if (error.code === 'P2002') {
        throw new ConflictException('Bu e-posta adresi zaten kullanılıyor');
      }
      throw error;
    }
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    const user = await this.usersService.findById(userId);
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    // Verify current password
    const isPasswordValid = await bcrypt.compare(currentPassword, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Mevcut şifre yanlış');
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update password
    await this.prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });

    return { message: 'Şifre başarıyla değiştirildi' };
  }
}
