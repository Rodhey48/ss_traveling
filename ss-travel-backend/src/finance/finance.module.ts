import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  AccountEntity,
  CashAccountEntity,
  BankAccountEntity,
  FundTransferEntity,
  FiscalYearEntity,
  FiscalPeriodEntity,
  PeriodCloseCheckEntity,
  DocumentSequenceEntity,
  JournalEntryEntity,
  JournalLineEntity,
  AccountingEventEntity,
  ApInvoiceEntity,
  ApInvoiceLineEntity,
  ApPaymentEntity,
  ApAllocationEntity,
  ArInvoiceEntity,
  ArInvoiceLineEntity,
  ArReceiptEntity,
  ArAllocationEntity,
  RestaurantEntity,
  CustomerEntity,
  SpjEntity,
  SpjLegEntity,
  VehicleEntity,
  CrewCashDiscrepancyEntity,
  CashTransactionEntity,
  CoordinatorEntity,
  CoordinatorFeeRuleEntity,
  CoordinationFeeBatchEntity,
  SpjCoordinationFeeEntity,
  RestaurantSettlementBatchEntity,
  SpjMealRecordEntity,
  TransactionTemplateEntity,
} from '../@models';
import { CrewMealPaymentEntity } from '../@models/trips/crew-meal-payment.entity';
import { AccountsService } from './services/accounts.service';
import { CashBankService } from './services/cash-bank.service';
import { FundTransfersService } from './services/fund-transfers.service';
import { FiscalPeriodsService } from './services/fiscal-periods.service';
import { DocumentSequenceService } from './services/document-sequence.service';
import { AccountingPostingService } from './services/accounting-posting.service';
import { JournalReversalService } from './services/journal-reversal.service';
import { ApService } from './services/ap.service';
import { ArService } from './services/ar.service';
import { FinancialReportsService } from './services/financial-reports.service';
import { TripProfitabilityService } from './services/trip-profitability.service';
import { PeriodClosingService } from './services/period-closing.service';
import { PettyCashService } from './services/petty-cash.service';
import { CoordinationFeesService } from './services/coordination-fees.service';
import { RestaurantSettlementsService } from './services/restaurant-settlements.service';
import { CrewSettlementsService } from './services/crew-settlements.service';
import { TransactionTemplatesService } from './services/transaction-templates.service';
import { AccountsController } from './controllers/accounts.controller';
import { CashAccountsController } from './controllers/cash-accounts.controller';
import { BankAccountsController } from './controllers/bank-accounts.controller';
import { FundTransfersController } from './controllers/fund-transfers.controller';
import { FiscalPeriodsController } from './controllers/fiscal-periods.controller';
import { DocumentSequenceController } from './controllers/document-sequence.controller';
import { JournalsController } from './controllers/journals.controller';
import { ApController } from './controllers/ap.controller';
import { ArController } from './controllers/ar.controller';
import { FinancialReportsController } from './controllers/financial-reports.controller';
import { TripProfitabilityController } from './controllers/trip-profitability.controller';
import { PeriodClosingController } from './controllers/period-closing.controller';
import { PettyCashController } from './controllers/petty-cash.controller';
import { CoordinationFeesController } from './controllers/coordination-fees.controller';
import { RestaurantSettlementsController } from './controllers/restaurant-settlements.controller';
import { CrewSettlementsController } from './controllers/crew-settlements.controller';
import { TransactionTemplatesController } from './controllers/transaction-templates.controller';
import { JWTService } from '../@services/jwt/jwt.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      AccountEntity,
      CashAccountEntity,
      BankAccountEntity,
      FundTransferEntity,
      FiscalYearEntity,
      FiscalPeriodEntity,
      PeriodCloseCheckEntity,
      DocumentSequenceEntity,
      JournalEntryEntity,
      JournalLineEntity,
      AccountingEventEntity,
      ApInvoiceEntity,
      ApInvoiceLineEntity,
      ApPaymentEntity,
      ApAllocationEntity,
      ArInvoiceEntity,
      ArInvoiceLineEntity,
      ArReceiptEntity,
      ArAllocationEntity,
      RestaurantEntity,
      CustomerEntity,
      SpjEntity,
      SpjLegEntity,
      VehicleEntity,
      CrewCashDiscrepancyEntity,
      CashTransactionEntity,
      CoordinatorEntity,
      CoordinatorFeeRuleEntity,
      CoordinationFeeBatchEntity,
      SpjCoordinationFeeEntity,
      RestaurantSettlementBatchEntity,
      SpjMealRecordEntity,
      CrewMealPaymentEntity,
      TransactionTemplateEntity,
    ]),
  ],
  controllers: [
    AccountsController,
    CashAccountsController,
    BankAccountsController,
    FundTransfersController,
    FiscalPeriodsController,
    DocumentSequenceController,
    JournalsController,
    ApController,
    ArController,
    FinancialReportsController,
    TripProfitabilityController,
    PeriodClosingController,
    PettyCashController,
    CoordinationFeesController,
    RestaurantSettlementsController,
    CrewSettlementsController,
    TransactionTemplatesController,
  ],
  providers: [
    AccountsService,
    CashBankService,
    FundTransfersService,
    FiscalPeriodsService,
    DocumentSequenceService,
    AccountingPostingService,
    JournalReversalService,
    ApService,
    ArService,
    FinancialReportsService,
    TripProfitabilityService,
    PeriodClosingService,
    PettyCashService,
    CoordinationFeesService,
    RestaurantSettlementsService,
    CrewSettlementsService,
    TransactionTemplatesService,
    JWTService,
  ],
  exports: [
    AccountsService,
    CashBankService,
    FundTransfersService,
    FiscalPeriodsService,
    DocumentSequenceService,
    AccountingPostingService,
    JournalReversalService,
    ApService,
    ArService,
    FinancialReportsService,
    TripProfitabilityService,
    PeriodClosingService,
    PettyCashService,
    CoordinationFeesService,
    RestaurantSettlementsService,
    CrewSettlementsService,
    TransactionTemplatesService,
  ],
})
export class FinanceModule {}
