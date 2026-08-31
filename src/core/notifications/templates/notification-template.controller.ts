import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsEnum, IsString } from 'class-validator';
import { Roles } from '../../rbac/decorators/roles.decorator';
import { PrismaService } from '../../../database/prisma/prisma.service';
import { NotificationChannel } from '../../../generated/prisma/client';

class CreateNotificationTemplateDto {
  @IsString() name!: string;
  @IsString() subject!: string;
  @IsString() body!: string;
  @IsEnum(NotificationChannel) channel!: NotificationChannel;
}

class UpdateNotificationTemplateDto extends CreateNotificationTemplateDto {}

@ApiTags('Notification Templates')
@ApiBearerAuth('access-token')
@Roles('SUPER_ADMIN', 'ADMIN')
@Controller({ path: 'notifications/templates', version: '1' })
export class NotificationTemplateController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  findAll() {
    return this.prisma.notificationTemplate.findMany({
      orderBy: { name: 'asc' },
    });
  }

  @Post()
  create(@Body() dto: CreateNotificationTemplateDto) {
    return this.prisma.notificationTemplate.create({ data: dto });
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() dto: UpdateNotificationTemplateDto) {
    return this.prisma.notificationTemplate.update({
      where: { id },
      data: dto,
    });
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.prisma.notificationTemplate.delete({ where: { id } });
  }
}
