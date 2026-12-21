import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { CrewSettlementsService } from './crew-settlements.service';
import {
  AccountEntity,
  CashAccountEntity,
  BankAccountEntity,
  AccountingEventEntity,
} from '../../@models';
import { JournalEntryEntity } from '../../@models/finance/journal-entry.entity';
import { CrewMealPaymentEntity } from '../../@models/trips/crew-meal-payment.entity';
import {
  CrewMealPaymentCategory,
  CrewMealPaymentStatus,
  SpjFinancialStatus,
  CrewPayoutTiming,
} from '../../@models/trips/trip.enums';
import { AccountingPostingService } from './accounting-posting.service';

describe('CrewSettlementsService', () => {
  let service: CrewSettlementsService;
  let paymentRepo: any;
  let accountRepo: any;
  let cashAccountRepo: any;
  let bankAccountRepo: any;
  let journalRepo: any;
  let eventRepo: any;
  let accountingPostingService: any;
  let mockManager: any;

  beforeEach(async () => {
    paymentRepo = {
      find: jest.fn(),
      findOne: jest.fn(),
      createQueryBuilder: jest.fn(),
    };
    accountRepo = {
      find: jest.fn(),
      findOne: jest.fn(),
    };
    cashAccountRepo = {
      findOne: jest.fn(),
    };
    bankAccountRepo = {
      findOne: jest.fn(),
    };
    journalRepo = {
      findOne: jest.fn(),
      find: jest.fn(),
    };
    eventRepo = {
      find: jest.fn(),
      findOne: jest.fn(),
    };
    accountingPostingService = {
      postJournal: jest.fn().mockResolvedValue({ id: 'jv-1', journalNo: 'JV-CREW-001' }),
    };

    mockManager = {
      findOne: jest.fn().mockResolvedValue(null),
      save: jest.fn().mockImplementation((data) => Promise.resolve(data)),
    };

    const mockDataSource = {
      transaction: jest.fn().mockImplementation((cb) => cb(mockManager)),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CrewSettlementsService,
        { provide: getRepositoryToken(CrewMealPaymentEntity), useValue: paymentRepo },
        { provide: getRepositoryToken(AccountEntity), useValue: accountRepo },
        { provide: getRepositoryToken(CashAccountEntity), useValue: cashAccountRepo },
        { provide: getRepositoryToken(BankAccountEntity), useValue: bankAccountRepo },
        { provide: getRepositoryToken(JournalEntryEntity), useValue: journalRepo },
        { provide: getRepositoryToken(AccountingEventEntity), useValue: eventRepo },
        { provide: AccountingPostingService, useValue: accountingPostingService },
        { provide: DataSource, useValue: mockDataSource },
      ],
    }).compile();

    service = module.get<CrewSettlementsService>(CrewSettlementsService);
  });

  describe('getPendingPayments', () => {
    it('harus memfilter query agar hanya mengambil hak kru pada SPJ yang berstatus SETTLED atau EARLY_DISBURSEMENT', async () => {
      const mockQb: any = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        addOrderBy: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([
          {
            id: 'pay-1',
            crewId: 'crew-1',
            paymentCategory: CrewMealPaymentCategory.TRIP_INCENTIVE,
            amount: '250000.00',
            payoutTiming: CrewPayoutTiming.AT_SETTLEMENT,
            crew: { name: 'Pak Slamet' },
            spj: { spjNo: 'SPJ-001', financialStatus: SpjFinancialStatus.SETTLED },
          },
        ]),
      };

      paymentRepo.createQueryBuilder.mockReturnValue(mockQb);

      const result = await service.getPendingPayments();

      expect(paymentRepo.createQueryBuilder).toHaveBeenCalledWith('pay');
      expect(mockQb.andWhere).toHaveBeenCalledWith(
        '(spj.financialStatus = :settledStatus OR pay.payoutTiming = :earlyTiming)',
        {
          settledStatus: SpjFinancialStatus.SETTLED,
          earlyTiming: CrewPayoutTiming.EARLY_DISBURSEMENT,
        },
      );
      expect(result.totalPendingCount).toBe(1);
      expect(result.totalPendingAmount).toBe('250000.00');
    });
  });

  describe('createBatchSettlement', () => {
    it('harus memproses batch pembayaran transfer bank untuk hak kru pada SPJ yang sudah SETTLED (mendebit Utang Kru 23101)', async () => {
      paymentRepo.find.mockResolvedValue([
        {
          id: 'pay-1',
          crewId: 'crew-1',
          paymentCategory: CrewMealPaymentCategory.TRIP_INCENTIVE,
          amount: '250000.00',
          payoutTiming: CrewPayoutTiming.AT_SETTLEMENT,
          crew: { name: 'Pak Slamet' },
          spj: {
            id: 'spj-1',
            spjNo: 'SPJ-001',
            financialStatus: SpjFinancialStatus.SETTLED,
          },
        },
      ]);

      paymentRepo.createQueryBuilder.mockReturnValue({
        select: jest.fn().mockReturnThis(),
        addSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getRawOne: jest.fn().mockResolvedValue({ cnt: '0' }),
      });

      bankAccountRepo.findOne.mockResolvedValue({
        id: 'bank-bca',
        bankName: 'BCA',
        accountId: 'gl-bank-bca',
      });

      accountRepo.find.mockResolvedValue([
        { id: 'gl-53102', code: '53102', name: 'Beban Premi Kru' },
        { id: 'gl-23101', code: '23101', name: 'Utang Kompensasi Kru' },
      ]);

      const result = await service.createBatchSettlement(
        {
          crewPaymentIds: ['pay-1'],
          paymentDate: '2026-12-21',
          bankAccountId: 'bank-bca',
          referenceNumber: 'TRF-BCA-101',
        },
        'user-1',
      );

      expect(accountingPostingService.postJournal).toHaveBeenCalled();
      const journalCall = accountingPostingService.postJournal.mock.calls[0][0];
      // Karena SPJ SETTLED, akun debit yang dipakai adalah Utang Kompensasi Kru 23101
      expect(journalCall.lines[0].accountId).toBe('gl-23101');
      expect(result.batchNo).toContain('BATCH-KRU-');
      expect(result.totalAmount).toBe('250000.00');
    });

    it('harus menolak pembayaran jika ada hak kru reguler (AT_SETTLEMENT) yang SPJ-nya belum selesai (belum SETTLED)', async () => {
      paymentRepo.find.mockResolvedValue([
        {
          id: 'pay-unsettled',
          crewId: 'crew-1',
          paymentCategory: CrewMealPaymentCategory.TRIP_INCENTIVE,
          amount: '250000.00',
          payoutTiming: CrewPayoutTiming.AT_SETTLEMENT,
          crew: { name: 'Pak Slamet' },
          spj: {
            id: 'spj-2',
            spjNo: 'SPJ/AKP/2612/0002',
            financialStatus: SpjFinancialStatus.PENDING_SETTLEMENT,
          },
        },
      ]);

      await expect(
        service.createBatchSettlement(
          {
            crewPaymentIds: ['pay-unsettled'],
            paymentDate: '2026-12-21',
            bankAccountId: 'bank-bca',
          },
          'user-1',
        ),
      ).rejects.toThrow('Terdapat hak kru pada SPJ yang belum selesai direkonsiliasi kasir pool (SETTLED)');
    });
  });
});
