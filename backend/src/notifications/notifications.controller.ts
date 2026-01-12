import {
  Controller,
  Get,
  Patch,
  Param,
  UseGuards,
} from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  async findAll(@CurrentUser() user: any) {
    return this.notificationsService.findAll(user.userId);
  }

  @Get('unread')
  async findUnread(@CurrentUser() user: any) {
    return this.notificationsService.findUnread(user.userId);
  }

  @Get('unread/count')
  async findUnreadCount(@CurrentUser() user: any) {
    const count = await this.notificationsService.findUnreadCount(user.userId);
    return { count };
  }

  @Patch(':id/read')
  async markAsRead(@Param('id') id: string, @CurrentUser() user: any) {
    return this.notificationsService.markAsRead(id, user.userId);
  }

  @Patch(':id/dismiss')
  async dismiss(@Param('id') id: string, @CurrentUser() user: any) {
    return this.notificationsService.dismiss(id, user.userId);
  }
}
