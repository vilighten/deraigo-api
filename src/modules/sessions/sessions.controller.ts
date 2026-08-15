import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../core/rbac/decorators/roles.decorator';
import { SessionsService } from './sessions.service';
import { QuerySessionsDto } from './dto/query-sessions.dto';
import { RevokeSessionDto } from './dto/revoke-session.dto';

@ApiTags('Sessions (Admin)')
@ApiBearerAuth('access-token')
@Roles('SUPER_ADMIN', 'ADMIN')
@Controller({ path: 'admin/sessions', version: '1' })
export class SessionsController {
  constructor(private readonly sessionsService: SessionsService) {}

  @Get()
  @ApiOperation({
    summary: 'List all sessions - filterable by user/status, paginated',
  })
  findAll(@Query() query: QuerySessionsDto) {
    return this.sessionsService.findAll(query);
  }

  @Get('user/:userId')
  @ApiOperation({ summary: "List a specific user's active sessions" })
  findActiveForUser(@Param('userId') userId: string) {
    return this.sessionsService.findActiveForUser(userId);
  }

  @Post(':id/revoke')
  @ApiOperation({ summary: 'Force-revoke a specific session' })
  revoke(@Param('id') id: string, @Body() dto: RevokeSessionDto) {
    return this.sessionsService.revoke(id, dto);
  }

  @Post('user/:userId/revoke-all')
  @ApiOperation({
    summary: 'Force-revoke every session for a user (e.g. on compromise)',
  })
  revokeAllForUser(
    @Param('userId') userId: string,
    @Body() dto: RevokeSessionDto,
  ) {
    return this.sessionsService.revokeAllForUser(userId, dto);
  }
}
