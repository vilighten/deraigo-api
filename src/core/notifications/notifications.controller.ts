import {
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Body,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../rbac/decorators/roles.decorator';
import { Pagination } from '../../common/decorators/pagination.decorator';
import type { PaginationParams } from '../../common/interfaces/pagination.interface';
import { NotificationsService } from './notifications.service';
import { UpdateNotificationPreferencesDto } from './dto/update-notification-preferences.dto';
import { SendBulkNotificationDto } from './dto/send-bulk-notification.dto';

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
  countUnread(@CurrentUser('sub') userId: string) {
    return this.notificationsService.countUnread(userId);
  }

  @Patch(':id/read')
  markRead(@Param('id') id: string) {
    return this.notificationsService.markRead(id);
  }

  @Patch('read-all')
  markAllRead(@CurrentUser('sub') userId: string) {
    return this.notificationsService.markAllRead(userId);
  }

  @Get('preferences')
  getPreferences(@CurrentUser('sub') userId: string) {
    return this.notificationsService.getPreferences(userId);
  }

  @Patch('preferences')
  updatePreferences(
    @CurrentUser('sub') userId: string,
    @Body() dto: UpdateNotificationPreferencesDto,
  ) {
    return this.notificationsService.updatePreferences(userId, dto);
  }

  @Roles('SUPER_ADMIN', 'ADMIN')
  @Post('send-bulk')
  @ApiOperation({ summary: 'Broadcast a notification to a role/audience' })
  sendBulk(@Body() dto: SendBulkNotificationDto) {
    return this.notificationsService.sendBulk(dto);
  }

  @Roles('SUPER_ADMIN', 'ADMIN')
  @Get('admin/all')
  @ApiOperation({
    summary: 'Every notification across every user (admin view)',
  })
  findAllAdmin(
    @Query('search') search: string | undefined,
    @Pagination() pagination: PaginationParams,
  ) {
    return this.notificationsService.findAllAdmin(search, pagination);
  }

  @Roles('SUPER_ADMIN', 'ADMIN')
  @Get('admin/logs')
  @ApiOperation({ summary: 'Delivery attempt log (email/SMS/push retries)' })
  getDeliveryLogs(
    @Query('status') status: string | undefined,
    @Query('channel') channel: string | undefined,
    @Pagination() pagination: PaginationParams,
  ) {
    return this.notificationsService.getDeliveryLogs(
      { status, channel },
      pagination,
    );
  }
}
