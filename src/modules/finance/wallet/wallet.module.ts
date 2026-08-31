import { Module } from '@nestjs/common';
import { WalletController } from './wallet.controller';
import { WalletService } from './wallet.service';
import { WalletRepository } from './repository/wallet.repository';
import { SettingsModule } from '../../settings/settings.module';
import { NotificationsModule } from '../../../core/notifications/notifications.module';

@Module({
  imports: [SettingsModule, NotificationsModule],
  controllers: [WalletController],
  providers: [WalletService, WalletRepository],
  exports: [WalletService, WalletRepository],
})
export class WalletModule {}
