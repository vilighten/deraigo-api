import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../core/rbac/decorators/roles.decorator';
import { LoginHistoryService } from './login-history.service';
import { QueryLoginHistoryDto } from './dto/query-login-history.dto';

@ApiTags('Login History (Admin)')
@ApiBearerAuth('access-token')
@Roles('SUPER_ADMIN', 'ADMIN', 'INSIDER')
@Controller({ path: 'admin/login-history', version: '1' })
export class LoginHistoryController {
  constructor(private readonly loginHistoryService: LoginHistoryService) {}

  @Get()
  @ApiOperation({
    summary: 'List login history across the platform - filterable, paginated',
  })
  findAll(@Query() query: QueryLoginHistoryDto) {
    return this.loginHistoryService.findAll(query);
  }

  @Get('user/:userId')
  @ApiOperation({
    summary: 'List login history for a specific user (paginated)',
  })
  findForUser(
    @Param('userId') userId: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.loginHistoryService.findForUser(
      userId,
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 20,
    );
  }
}
