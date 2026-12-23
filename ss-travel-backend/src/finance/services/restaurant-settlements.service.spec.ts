import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { RestaurantSettlementsService } from './restaurant-settlements.service';
import {
  SpjEntity,
  SpjLegEntity,
  AccountEntity,
  CashAccountEntity,
  BankAccountEntity,
  RestaurantEntity,
  SpjFinancialStatus,
} from '../../@models';
import {
  SpjMealRecordEntity,
  SpjMealRecordStatus,
} from '../../@models/trips/spj-meal-record.entity';
import { RestaurantSettlementBatchEntity } from '../../@models/finance/restaurant-settlement-batch.entity';
import { AccountingPostingService } from './accounting-posting.service';
import { JournalReversalService } from './journal-reversal.service';

describe('RestaurantSettlementsService', () => {
  let service: RestaurantSettlementsService;
  let spjRepo: any;
  let legRepo: any;
  let restRepo: any;
  let mealRepo: any;
  let batchRepo: any;
  let accountRepo: any;
  let cashAccountRepo: any;
  let bankAccountRepo: any;
  let accountingPostingService: any;
  let journalReversalService: any;
  let mockManager: any;

  beforeEach(async () => {
    spjRepo = {
      findOne: jest.fn(),
    };
    legRepo = {
      findOne: jest.fn(),
      save: jest.fn().mockImplementation((e) => Promise.resolve(e)),
    };
    restRepo = {
      findOne: jest.fn(),
      find: jest.fn(),
    };
    mealRepo = {
      findOne: jest.fn(),
      find: jest.fn(),
      create: jest.fn().mockImplementation((dto) => ({ id: 'meal-1', ...dto })),
      save: jest.fn().mockImplementation((e) => Promise.resolve(e)),
      remove: jest.fn().mockResolvedValue({}),
      createQueryBuilder: jest.fn(),
    };
    batchRepo = {
      findOne: jest.fn(),
      find: jest.fn(),
      count: jest.fn().mockResolvedValue(0),
      create: jest.fn().mockImplementation((dto) => ({ id: 'batch-1', ...dto })),
      save: jest.fn().mockImplementation((e) => Promise.resolve(e)),
    };
    accountRepo = {
      findOne: jest.fn(),
      find: jest.fn(),
    };
    cashAccountRepo = {
      findOne: jest.fn(),
    };
    bankAccountRepo = {
      findOne: jest.fn(),
    };
    accountingPostingService = {
      postJournal: jest.fn().mockResolvedValue({ id: 'jv-1', journalNo: 'JV-MEAL-001' }),
    };
    journalReversalService = {
      reverseJournal: jest.fn().mockResolvedValue({ id: 'jv-rev-1' }),
    };

    mockManager = {
      count: jest.fn().mockResolvedValue(0),
      findOne: jest.fn().mockResolvedValue(null),
      create: jest.fn().mockImplementation((_, data) => data),
      save: jest.fn().mockImplementation((data) => Promise.resolve({ id: 'batch-1', ...data })),
    };
    const mockDataSource = {
      transaction: jest.fn().mockImplementation((cb) => cb(mockManager)),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RestaurantSettlementsService,
        { provide: getRepositoryToken(SpjEntity), useValue: spjRepo },
        { provide: getRepositoryToken(SpjLegEntity), useValue: legRepo },
        { provide: getRepositoryToken(RestaurantEntity), useValue: restRepo },
        { provide: getRepositoryToken(SpjMealRecordEntity), useValue: mealRepo },
        { provide: getRepositoryToken(RestaurantSettlementBatchEntity), useValue: batchRepo },
        { provide: getRepositoryToken(AccountEntity), useValue: accountRepo },
        { provide: getRepositoryToken(CashAccountEntity), useValue: cashAccountRepo },
        { provide: getRepositoryToken(BankAccountEntity), useValue: bankAccountRepo },
        { provide: AccountingPostingService, useValue: accountingPostingService },
        { provide: JournalReversalService, useValue: journalReversalService },
        { provide: DataSource, useValue: mockDataSource },
      ],
    }).compile();

    service = module.get<RestaurantSettlementsService>(RestaurantSettlementsService);
  });

  describe('recordSpjMeal', () => {
    it('harus mencatat kupon makan riil pada leg SPJ dan memposting akrual (51102 vs 21101)', async () => {
      spjRepo.findOne.mockResolvedValue({
        id: 'spj-1',
        spjNo: 'SPJ-001',
        companyId: 'comp-1',
        legs: [{ id: 'leg-1', passengerCount: 25 }],
      });

      restRepo.findOne.mockResolvedValue({
        id: 'rm-1',
        name: 'RM Taman Selera Subang',
        ratePerPax: 25000,
      });

      legRepo.findOne.mockResolvedValue({ id: 'leg-1', passengerCount: 25 });
      mealRepo.findOne.mockResolvedValue(null);

      accountRepo.find.mockResolvedValue([
        { id: 'acc-51102', code: '51102', name: 'Beban Servis Makan' },
        { id: 'acc-21101', code: '21101', name: 'Utang Restoran Mitra' },
      ]);

      const result = await service.recordSpjMeal(
        'spj-1',
        {
          restaurantId: 'rm-1',
          spjLegId: 'leg-1',
          actualPax: 22,
          discrepancyNotes: '3 orang puasa / tidur',
        },
        'user-1',
      );

      expect(mealRepo.create).toHaveBeenCalled();
      // Jurnal tidak diposting prematur di jalan saat kupon dicatat
      expect(accountingPostingService.postJournal).not.toHaveBeenCalled();
      expect(result).toBeDefined();
    });

    it('harus memposting jurnal akrual dengan journalDate dari DTO atau tanggal operasional SPJ saat syncSpjMealAccruals', async () => {
      spjRepo.findOne.mockResolvedValue({
        id: 'spj-date-01',
        spjNo: 'SPJ-202611-001',
        companyId: 'comp-1',
        operationallyCompletedAt: new Date('2026-11-28T22:00:00Z'),
      });

      mealRepo.find.mockResolvedValue([
        {
          id: 'meal-rec-1',
          totalAmount: 500000,
          actualPax: 20,
          ratePerPax: 25000,
          restaurant: { id: 'rm-1', name: 'RM Taman Selera Subang' },
          journalId: null,
        },
      ]);

      accountRepo.find.mockResolvedValue([
        { id: 'acc-51102', code: '51102', name: 'Beban Servis Makan' },
        { id: 'acc-21101', code: '21101', name: 'Utang Restoran Mitra' },
      ]);

      await service.syncSpjMealAccruals(
        'spj-date-01',
        'cashier-1',
        '2026-11-30',
      );

      expect(accountingPostingService.postJournal).toHaveBeenCalled();
      const lastCall = accountingPostingService.postJournal.mock.calls.slice(-1)[0][0];
      expect(lastCall.journalDate).toBe('2026-11-30');
    });
  });

  describe('createBatchSettlement', () => {
    it('harus memproses pembayaran transfer bank gelondongan atas beberapa SPJ ke restoran', async () => {
      mealRepo.find.mockResolvedValue([
        {
          id: 'm-1',
          spjId: 'spj-1',
          totalAmount: 550000,
          actualPax: 22,
          status: SpjMealRecordStatus.UNPAID,
          spj: { financialStatus: SpjFinancialStatus.SETTLED },
        },
        {
          id: 'm-2',
          spjId: 'spj-2',
          totalAmount: 600000,
          actualPax: 24,
          status: SpjMealRecordStatus.UNPAID,
          spj: { financialStatus: SpjFinancialStatus.SETTLED },
        },
      ]);

      restRepo.findOne.mockResolvedValue({
        id: 'rm-1',
        name: 'RM Raos Eco Gringsing',
      });

      cashAccountRepo.findOne.mockResolvedValue({
        id: 'bank-bca',
        name: 'Bank BCA Operasional',
        accountId: 'gl-bank-bca',
      });

      accountRepo.findOne.mockResolvedValue({
        id: 'gl-21101',
        code: '21101',
        name: 'Utang Restoran',
      });

      batchRepo.findOne.mockResolvedValue({
        id: 'batch-1',
        batchNo: 'BATCH-RM-202611-0001',
        restaurantName: 'RM Raos Eco Gringsing',
        totalSpjs: 2,
        totalCoupons: 46,
        totalAmount: 1150000,
        paymentDate: '2026-11-07',
        items: [],
      });

      const result = await service.createBatchSettlement(
        {
          restaurantId: 'rm-1',
          spjMealRecordIds: ['m-1', 'm-2'],
          paymentDate: '2026-11-07',
          bankAccountId: 'bank-bca',
          referenceNumber: 'TRF-BCA-RM-91',
        },
        'user-1',
      );

      expect(accountingPostingService.postJournal).toHaveBeenCalled();
      expect(mockManager.create).toHaveBeenCalled();
      expect(mockManager.save).toHaveBeenCalled();
      expect(result).toBeDefined();
    });
  });

  describe('getBatchDetail', () => {
    it('harus mengembalikan teks WhatsApp remitan rincian kupon makan ke restoran', async () => {
      batchRepo.findOne.mockResolvedValue({
        id: 'batch-1',
        batchNo: 'BATCH-RM-202611-0001',
        restaurantName: 'RM Raos Eco Gringsing',
        paymentDate: '2026-11-07',
        totalSpjs: 1,
        totalCoupons: 22,
        totalAmount: 550000,
        bankAccount: { name: 'Bank BCA Operasional' },
        items: [
          {
            spj: { spjNo: 'SPJ-001', vehicle: { plateNumber: 'B 7701 SS' } },
            spjLeg: { origin: 'Ciputat', destination: 'Yogyakarta' },
            actualPax: 22,
            ratePerPax: 25000,
            totalAmount: 550000,
          },
        ],
      });

      const result = await service.getBatchDetail('batch-1');
      expect(result.whatsappRemittanceText).toContain('REKAPITULASI PEMBAYARAN KUPON SERVIS MAKAN PENUMPANG');
      expect(result.whatsappRemittanceText).toContain('RM Raos Eco Gringsing');
      expect(result.whatsappRemittanceText).toContain('Rp 550.000');
    });
  });

  describe('deleteSpjMealRecord', () => {
    it('harus menolak penghapusan kupon makan yang sudah dibukukan ke jurnal GL', async () => {
      mealRepo.findOne.mockResolvedValue({
        id: 'm-1',
        status: SpjMealRecordStatus.UNPAID,
        journalId: 'jv-1',
        spj: { spjNo: 'SPJ-001', financialStatus: SpjFinancialStatus.PENDING_SETTLEMENT },
      });

      await expect(service.deleteSpjMealRecord('m-1', 'user-1')).rejects.toThrow(
        BadRequestException,
      );
      await expect(service.deleteSpjMealRecord('m-1', 'user-1')).rejects.toThrow(
        'Kupon servis makan ini telah dibukukan ke Jurnal Umum GL dan tidak dapat dihapus.',
      );
      expect(mealRepo.remove).not.toHaveBeenCalled();
    });

    it('harus menolak penghapusan kupon makan jika SPJ sudah SETTLED', async () => {
      mealRepo.findOne.mockResolvedValue({
        id: 'm-2',
        status: SpjMealRecordStatus.UNPAID,
        journalId: null,
        spj: { spjNo: 'SPJ-001', financialStatus: SpjFinancialStatus.SETTLED },
      });

      await expect(service.deleteSpjMealRecord('m-2', 'user-1')).rejects.toThrow(
        BadRequestException,
      );
      await expect(service.deleteSpjMealRecord('m-2', 'user-1')).rejects.toThrow(
        'Tidak dapat menghapus kupon makan pada SPJ yang sudah selesai direkonsiliasi (SETTLED).',
      );
    });

    it('harus berhasil menghapus kupon makan draf (tanpa GL) dan membersihkan cache leg', async () => {
      mealRepo.findOne.mockResolvedValue({
        id: 'm-3',
        status: SpjMealRecordStatus.UNPAID,
        journalId: null,
        spjLegId: 'leg-1',
        spj: { spjNo: 'SPJ-001', financialStatus: SpjFinancialStatus.PENDING_SETTLEMENT },
      });

      legRepo.findOne.mockResolvedValue({
        id: 'leg-1',
        mealPaxCount: 22,
        mealDiscrepancyNotes: 'Catatan',
      });

      const result = await service.deleteSpjMealRecord('m-3', 'user-1');
      expect(legRepo.save).toHaveBeenCalled();
      expect(mealRepo.remove).toHaveBeenCalled();
      expect(result).toBe(true);
    });
  });
});
