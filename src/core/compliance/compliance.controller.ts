import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ComplianceService } from './compliance.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ClientIp } from '../../common/decorators/client-ip.decorator';
import { RecordConsentDto } from './dto/record-consent.dto';

@Controller({ path: 'compliance', version: '1' })
export class ComplianceController {
  constructor(private readonly complianceService: ComplianceService) {}

  @Post('consent')
  @HttpCode(HttpStatus.NO_CONTENT)
  async recordConsent(
    @CurrentUser('sub') userId: string,
    @Body() dto: RecordConsentDto,
    @ClientIp() ip?: string,
  ) {
    await this.complianceService.recordConsent(userId, dto, ip);
  }

  @Post('data-deletion-request')
  @HttpCode(HttpStatus.CREATED)
  async requestDeletion(
    @CurrentUser('sub') userId: string,
    @Body('reason') reason?: string,
  ) {
    return this.complianceService.requestDataDeletion(userId, reason);
  }
}
