import { Controller, Post, Body, UseGuards, Request, Get, ForbiddenException, Patch } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { CurrentUser } from './decorators/current-user.decorator';
import { UserRole } from '@prisma/client';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('register')
  async register(@Body() registerDto: RegisterDto) {
    // Prevent ADMIN role registration from public endpoint
    if (registerDto.role === UserRole.ADMIN) {
      throw new ForbiddenException('Admin users can only be created by existing admins');
    }
    return this.authService.register(registerDto);
  }

  @Post('register/admin')
  @UseGuards(AuthGuard('jwt'))
  async registerAdmin(@Body() registerDto: RegisterDto, @CurrentUser() user: any) {
    // Only allow ADMIN role registration if current user is ADMIN
    if (user.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Only admins can create admin users');
    }
    if (registerDto.role !== UserRole.ADMIN) {
      throw new ForbiddenException('This endpoint is only for creating admin users');
    }
    return this.authService.register(registerDto);
  }

  @Post('login')
  async login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }

  @UseGuards(AuthGuard('jwt'))
  @Get('me')
  async getMe(@CurrentUser() user: any) {
    return { user };
  }

  @UseGuards(AuthGuard('jwt'))
  @Patch('change-password')
  async changePassword(@Body() changePasswordDto: ChangePasswordDto, @CurrentUser() user: any) {
    return this.authService.changePassword(
      user.userId,
      changePasswordDto.currentPassword,
      changePasswordDto.newPassword,
    );
  }
}
