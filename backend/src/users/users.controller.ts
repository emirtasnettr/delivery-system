import {
  Controller,
  Get,
  Delete,
  Patch,
  Param,
  Body,
  UseGuards,
  Query,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @Roles(UserRole.ADMIN)
  async findAll(@Query('role') role?: string) {
    if (role) {
      return this.usersService.findByRole(role as UserRole);
    }
    return this.usersService.findAll();
  }

  @Patch(':id/menu-permissions')
  @Roles(UserRole.ADMIN)
  async updateMenuPermissions(@Param('id') id: string, @Body('menuPermissions') menuPermissions: any) {
    return this.usersService.updateMenuPermissions(id, menuPermissions);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN)
  async remove(@Param('id') id: string) {
    return this.usersService.remove(id);
  }
}
