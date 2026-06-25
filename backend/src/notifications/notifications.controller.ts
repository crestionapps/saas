import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
} from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { AdminGuard } from '../common/admin.guard';

@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(private notificationsService: NotificationsService) {}

  @Post('check')
  check() {
    return this.notificationsService.checkAndCreate();
  }

  @Get()
  findAll() {
    return this.notificationsService.findAll(true);
  }

  @Get('unread-count')
  getUnreadCount() {
    return this.notificationsService.getUnreadCount();
  }

  @Patch(':id/read')
  markAsRead(@Param('id') id: string) {
    return this.notificationsService.markAsRead(+id);
  }

  @Patch('read-all')
  markAllAsRead() {
    return this.notificationsService.markAllAsRead();
  }

  @Patch(':id/dismiss')
  dismiss(@Param('id') id: string) {
    return this.notificationsService.dismiss(+id);
  }

  // Alert rules (admin only)
  @Get('rules')
  getRules() {
    return this.notificationsService.getRules();
  }

  @Post('rules')
  @UseGuards(AdminGuard)
  createRule(@Body() body: any) {
    return this.notificationsService.createRule(body);
  }

  @Patch('rules/:id')
  @UseGuards(AdminGuard)
  updateRule(@Param('id') id: string, @Body() body: any) {
    return this.notificationsService.updateRule(+id, body);
  }

  @Delete('rules/:id')
  @UseGuards(AdminGuard)
  deleteRule(@Param('id') id: string) {
    return this.notificationsService.deleteRule(+id);
  }
}
