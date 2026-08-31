import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation } from '@nestjs/swagger';
import { CurrentUser } from '../../../core/auth/decorators/current-user.decorator';
import { Roles } from '../../../core/rbac/decorators/roles.decorator';
import { RequireFeature } from '../../../core/feature-flags/feature-flag.guard';
import { WalletService } from './wallet.service';
import { CreateWithdrawalDto } from './dto/create-withdrawal.dto';
import { ProcessWithdrawalDto } from './dto/process-withdrawal.dto';

@ApiTags('Wallet')
@ApiBearerAuth('access-token')
@Controller({ path: 'wallet', version: '1' })
export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  @Get('me')
  getMyWallet(@CurrentUser('sub') userId: string) {
    return this.walletService.getMyWallet(userId);
  }

  @Get('me/transactions')
  getMyTransactions(
    @CurrentUser('sub') userId: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.walletService.getMyTransactions(
      userId,
      page ? parseInt(page, 10) : undefined,
      limit ? parseInt(limit, 10) : undefined,
    );
  }

  @RequireFeature('wallet-withdrawals', 'store')
  @Post('withdrawals')
  requestWithdrawal(
    @CurrentUser('sub') userId: string,
    @Body() dto: CreateWithdrawalDto,
  ) {
    return this.walletService.requestWithdrawal(userId, dto);
  }

  @Roles('SUPER_ADMIN', 'ADMIN')
  @Get('withdrawals')
  @ApiOperation({
    summary:
      'List withdrawals. Filter status=APPROVED for the Payouts queue (approved but not yet paid).',
  })
  listWithdrawals(
    @Query('status') status?: string,
    @Query('userId') userId?: string,
  ) {
    return this.walletService.listWithdrawals({ status, userId });
  }

  @Roles('SUPER_ADMIN', 'ADMIN')
  @Get('withdrawals/:id')
  getWithdrawalDetail(
    @CurrentUser('sub') actorId: string,
    @Param('id') id: string,
  ) {
    return this.walletService.getWithdrawalDetail(id, actorId);
  }

  @Roles('SUPER_ADMIN', 'ADMIN')
  @Patch('withdrawals/:id')
  @ApiOperation({ summary: 'Approve or reject a pending withdrawal' })
  processWithdrawal(
    @CurrentUser('sub') actorId: string,
    @Param('id') id: string,
    @Body() dto: ProcessWithdrawalDto,
  ) {
    return this.walletService.processWithdrawal(id, dto, actorId);
  }

  @Roles('SUPER_ADMIN', 'ADMIN')
  @Patch('withdrawals/:id/pay')
  @ApiOperation({
    summary: 'Mark an approved withdrawal as paid (the Payouts action)',
  })
  markPaid(@CurrentUser('sub') actorId: string, @Param('id') id: string) {
    return this.walletService.markWithdrawalPaid(id, actorId);
  }

  @Roles('SUPER_ADMIN', 'ADMIN')
  @Get('user/:userId')
  getWalletForAdmin(@Param('userId') userId: string) {
    return this.walletService.getWalletForAdmin(userId);
  }
}
