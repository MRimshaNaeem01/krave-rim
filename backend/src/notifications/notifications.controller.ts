import { Controller, Get, Param, Patch, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { NotificationsService } from './notifications.service';

@ApiTags('Notifications')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard)
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly service: NotificationsService) {}

  @Get()
  @ApiOperation({ summary: 'List my notifications' })
  async list(@CurrentUser('userId') userId: string) { return { message: 'Notifications fetched', data: await this.service.list(userId) }; }

  @Get('unread-count')
  @ApiOperation({ summary: 'Get unread notification count' })
  async unread(@CurrentUser('userId') userId: string) { return { message: 'Unread count fetched', data: { count: await this.service.unreadCount(userId) } }; }

  @Patch(':id/read')
  @ApiOperation({ summary: 'Mark notification as read' })
  async read(@CurrentUser('userId') userId: string, @Param('id') id: string) { return { message: 'Marked as read', data: await this.service.markRead(userId, id) }; }

  @Patch('read-all')
  @ApiOperation({ summary: 'Mark all notifications as read' })
  async readAll(@CurrentUser('userId') userId: string) { return { message: 'All marked as read', data: await this.service.markAllRead(userId) }; }
}
