import { Module } from '@nestjs/common';
import { TaxRateController } from './tax-rate.controller';
import { TaxRateService } from './tax-rate.service';
import { TaxRateRepository } from './repository/tax-rate.repository';
import { SettingsModule } from '../../settings/settings.module';

@Module({
  imports: [SettingsModule],
  controllers: [TaxRateController],
  providers: [TaxRateService, TaxRateRepository],
  exports: [TaxRateService, TaxRateRepository],
})
export class TaxRateModule {}
