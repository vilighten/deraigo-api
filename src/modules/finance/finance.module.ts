import { Module } from '@nestjs/common';

/**
 * Aggregator — imports every Finance sub-module so other feature modules
 * (Orders, Membership, etc.) can import just FinanceModule instead of five
 * separate imports. Wallet stays where it already lives (flat inside
 * modules/finance/, registered by its own WalletModule) — only the new
 * sub-resources built in this pass live in their own subfolders.
 *
 * Add this to your existing modules/finance/wallet.module.ts imports list,
 * OR replace whatever currently registers WalletModule in app.module.ts
 * with this aggregator instead.
 */
import { WalletModule } from '../finance/wallet/wallet.module';
import { StoreCreditModule } from '../finance/store-credit/store-credit.module';
import { GiftCardModule } from '../finance/gift-cards/gift-card.module';
import { PaymentTransactionModule } from '../finance/payment-transactions/payment-transaction.module';
import { TaxRateModule } from '../finance/tax-rates/tax-rate.module';
import { InvoiceModule } from '../finance/invoices/invoice.module';

@Module({
  imports: [
    WalletModule,
    StoreCreditModule,
    GiftCardModule,
    PaymentTransactionModule,
    TaxRateModule,
    InvoiceModule,
  ],
  exports: [
    WalletModule,
    StoreCreditModule,
    GiftCardModule,
    PaymentTransactionModule,
    TaxRateModule,
    InvoiceModule,
  ],
})
export class FinanceModule {}
