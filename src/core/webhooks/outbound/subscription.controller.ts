import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { WebhookSubscriptionService } from './subscription.service';
import { CreateWebhookSubscriptionDto } from './dto/create-subscription.dto';
import { RequireSurface } from '../../auth/decorators/require-surface.decorator';
import { RolesGuard } from '../../rbac/guards/roles.guard';
import { PermissionsGuard } from '../../rbac/guards/permissions.guard';
import { Roles } from '../../rbac/decorators/roles.decorator';
import { Permissions } from '../../rbac/decorators/permissions.decorator';
import { LoginSurface } from '../../../generated/prisma/client';
import { ROLES } from '../../../database/seeds/rbac.seed-data';

/**
 * Webhook management lives under the 'settings' permission module in the
 * seed catalog (see rbac.seed-data.ts PERMISSION_MODULES — there is no
 * dedicated 'webhooks' module) since it's part of Admin > Settings >
 * Webhooks in the architecture doc's sidebar layout.
 */
@Controller({ path: 'admin/webhook-subscriptions', version: '1' })
@RequireSurface(LoginSurface.ADMIN)
@Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN)
@UseGuards(RolesGuard, PermissionsGuard)
export class WebhookSubscriptionController {
  constructor(private readonly subscriptionService: WebhookSubscriptionService) {}

  @Post()
  @Permissions('settings.create')
  async create(@Body() dto: CreateWebhookSubscriptionDto) {
    return this.subscriptionService.create(dto);
  }

  @Get()
  @Permissions('settings.read')
  async list() {
    return this.subscriptionService.list();
  }

  @Patch(':id/active')
  @Permissions('settings.update')
  async setActive(@Param('id') id: string, @Body('isActive') isActive: boolean) {
    return this.subscriptionService.setActive(id, isActive);
  }

  @Get(':id/logs')
  @Permissions('settings.read')
  async logs(@Param('id') id: string) {
    return this.subscriptionService.listLogs(id);
  }
}
