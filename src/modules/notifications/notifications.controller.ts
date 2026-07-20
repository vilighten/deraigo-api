import { Controller, Get, Param, Patch, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Pagination } from '../../common/decorators/pagination.decorator';
import type { PaginationParams } from '../../common/interfaces/pagination.interface';
import { NotificationsService } from './notifications.service';

@ApiTags('Notifications')
@ApiBearerAuth('access-token')
@Controller({ path: 'notifications', version: '1' })
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  @ApiOperation({ summary: "List the current user's notifications" })
  findAll(
    @CurrentUser('sub') userId: string,
    @Pagination() pagination: PaginationParams,
  ) {
    return this.notificationsService.findForUser(userId, pagination);
  }

  @Get('unread-count')
  @ApiOperation({
    summary: 'Get unread notification count (for the bell badge)',
  })
  countUnread(@CurrentUser('sub') userId: string) {
    return this.notificationsService.countUnread(userId);
  }

  @Patch(':id/read')
  @ApiOperation({ summary: 'Mark a notification as read' })
  markRead(@Param('id') id: string) {
    return this.notificationsService.markRead(id);
  }

  @Patch('read-all')
  @ApiOperation({ summary: 'Mark all notifications as read' })
  markAllRead(@CurrentUser('sub') userId: string) {
    return this.notificationsService.markAllRead(userId);
  }
}
