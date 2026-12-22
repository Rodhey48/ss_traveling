import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { CoordinationFeesService } from './coordination-fees.service';
import {
  SpjEntity,
  SpjLegEntity,
  AccountEntity,
  CashAccountEntity,
  SpjOperationalStatus,
  SpjFinancialStatus,
} from '../../@models';
import {
  CoordinatorFeeRuleEntity,
} from '../../@models/master-rules/coordinator-fee-rule.entity';
import {
  SpjCoordinationFeeEntity,
  SpjCoordinationFeeStatus,
} from '../../@models/trips/spj-coordination-fee.entity';
import {
  CoordinationFeeBatchEntity,
  CoordinationFeeBatchStatus,
} from '../../@models/finance/coordination-fee-batch.entity';
import { CoordinatorEntity } from '../../@models/master-rules/coordinator.entity';
import { BankAccountEntity } from '../../@models';
import { AccountingPostingService } from './accounting-posting.service';
import { DocumentSequenceService } from './document-sequence.service';
import { JournalReversalService } from './journal-reversal.service';

describe('CoordinationFeesService', () => {
  let service: CoordinationFeesService;
  let spjRepo: any;
  let legRepo: any;
  let coordinatorRepo: any;
  let ruleRepo: any;
  let spjFeeRepo: any;
  let batchRepo: any;
  let accountRepo: any;
  let cashAccountRepo: any;
  let bankAccountRepo: any;
  let accountingPostingService: any;
  let sequenceService: any;
  let journalReversalService: any;
  let mockManager: any;

  beforeEach(async () => {
    spjRepo = {
      findOne: jest.fn(),
    };
    legRepo = {
      find: jest.fn(),
    };
    coordinatorRepo = {
      find: jest.fn(),
      findOne: jest.fn(),
    };
    ruleRepo = {
      find: jest.fn(),
      findOne: jest.fn(),
      save: jest.fn(),
    };
    spjFeeRepo = {
      find: jest.fn(),
      findOne: jest.fn(),
      create: jest.fn().mockImplementation((dto) => ({ id: 'fee-1', ...dto })),
      save: jest.fn().mockImplementation((entity) => Promise.resolve(entity)),
      createQueryBuilder: jest.fn().mockReturnValue({
        delete: jest.fn().mockReturnThis(),
        from: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        execute: jest.fn().mockResolvedValue({}),
      }),
      remove: jest.fn().mockResolvedValue({}),
    };
    batchRepo = {
      find: jest.fn(),
      findOne: jest.fn(),
      count: jest.fn().mockResolvedValue(0),
      create: jest.fn().mockImplementation((dto) => ({ id: 'batch-1', ...dto })),
      save: jest.fn().mockImplementation((entity) => Promise.resolve(entity)),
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
    accountingPostingService = {
      postJournal: jest.fn().mockResolvedValue({ id: 'jv-1', journalNo: 'JV-202611-0001' }),
    };
    sequenceService = {
      nextNumber: jest.fn().mockResolvedValue('BATCH-KOR-202611-0001'),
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
        CoordinationFeesService,
        { provide: getRepositoryToken(SpjEntity), useValue: spjRepo },
        { provide: getRepositoryToken(SpjLegEntity), useValue: legRepo },
        { provide: getRepositoryToken(CoordinatorEntity), useValue: coordinatorRepo },
        { provide: getRepositoryToken(CoordinatorFeeRuleEntity), useValue: ruleRepo },
        { provide: getRepositoryToken(SpjCoordinationFeeEntity), useValue: spjFeeRepo },
        { provide: getRepositoryToken(CoordinationFeeBatchEntity), useValue: batchRepo },
        { provide: getRepositoryToken(AccountEntity), useValue: accountRepo },
        { provide: getRepositoryToken(CashAccountEntity), useValue: cashAccountRepo },
        { provide: getRepositoryToken(BankAccountEntity), useValue: bankAccountRepo },
        { provide: AccountingPostingService, useValue: accountingPostingService },
        { provide: DocumentSequenceService, useValue: sequenceService },
        { provide: JournalReversalService, useValue: journalReversalService },
        { provide: DataSource, useValue: mockDataSource },
      ],
    }).compile();

    service = module.get<CoordinationFeesService>(CoordinationFeesService);
  });

  describe('syncSpjCoordinationFees', () => {
    it('harus menghitung uang koordinasi berdasarkan tiket per leg dan memposting jurnal akrual (52105 vs 22102) jika SPJ SETTLED', async () => {
      spjRepo.findOne.mockResolvedValue({
        id: 'spj-1',
        spjNo: 'SPJ-202611-001',
        companyId: 'comp-1',
        operationalStatus: SpjOperationalStatus.COMPLETED,
        financialStatus: SpjFinancialStatus.SETTLED,
        legs: [
          {
            id: 'leg-1',
            origin: 'JAKARTA',
            destination: 'YOGYAKARTA',
            passengerCount: 20,
          },
        ],
        revenueDeclarations: [
          { spjLegId: 'leg-1', ticketCount: 20 },
        ],
      });

      ruleRepo.find.mockResolvedValue([
        { origin: 'JAKARTA', destination: 'YOGYAKARTA', feePerPax: 10000, isActive: true },
      ]);

      accountRepo.find.mockResolvedValue([
        { id: 'acc-exp', code: '52105', name: 'Beban Koordinasi' },
        { id: 'acc-pay', code: '22102', name: 'Utang Koordinasi' },
      ]);

      spjFeeRepo.findOne.mockResolvedValue(null);
      spjFeeRepo.find.mockResolvedValue([
        {
          id: 'fee-1',
          spjId: 'spj-1',
          origin: 'JAKARTA',
          destination: 'YOGYAKARTA',
          ticketCount: 20,
          feePerPax: 10000,
          totalFee: 200000,
          status: SpjCoordinationFeeStatus.UNPAID,
        },
      ]);

      const result = await service.syncSpjCoordinationFees('spj-1', 'user-1', undefined, true);

      expect(spjFeeRepo.create).toHaveBeenCalled();
      expect(accountingPostingService.postJournal).toHaveBeenCalled();
      expect(result.length).toBe(1);
      expect(result[0].totalFee).toBe(200000);
    });

    it('harus menghitung uang koordinasi dinamis tanpa memposting jurnal akrual ke GL jika SPJ belum SETTLED (COMPLETED tapi belum kasir)', async () => {
      spjRepo.findOne.mockResolvedValue({
        id: 'spj-2',
        spjNo: 'SPJ-202611-002',
        companyId: 'comp-1',
        operationalStatus: SpjOperationalStatus.COMPLETED,
        financialStatus: SpjFinancialStatus.PENDING_SETTLEMENT,
        legs: [
          {
            id: 'leg-1',
            origin: 'JAKARTA',
            destination: 'YOGYAKARTA',
            passengerCount: 6,
          },
        ],
        revenueDeclarations: [
          { spjLegId: 'leg-1', ticketCount: 4, settlementType: 'CASH_TO_CREW' },
          { spjLegId: 'leg-1', ticketCount: 2, settlementType: 'BANK_TRANSFER' },
        ],
      });

      ruleRepo.find.mockResolvedValue([
        { origin: 'JAKARTA', destination: 'YOGYAKARTA', feePerPax: 10000, isActive: true },
      ]);

      accountRepo.find.mockResolvedValue([
        { id: 'acc-exp', code: '52105', name: 'Beban Koordinasi' },
        { id: 'acc-pay', code: '22102', name: 'Utang Koordinasi' },
      ]);

      spjFeeRepo.findOne.mockResolvedValue(null);
      spjFeeRepo.find.mockResolvedValue([
        {
          id: 'fee-2',
          spjId: 'spj-2',
          origin: 'JAKARTA',
          destination: 'YOGYAKARTA',
          ticketCount: 6,
          feePerPax: 10000,
          totalFee: 60000,
          status: SpjCoordinationFeeStatus.UNPAID,
        },
      ]);

      const result = await service.syncSpjCoordinationFees('spj-2', 'user-1');

      expect(spjFeeRepo.create).toHaveBeenCalled();
      // Jurnal akrual TIDAK diposting ke GL selama IN_PROGRESS untuk mencegah polusi jurnal reversal
      expect(accountingPostingService.postJournal).not.toHaveBeenCalled();
      expect(result[0].totalFee).toBe(60000);
    });

    it('harus memposting jurnal akrual dengan explicitJournalDate atau tanggal operasional SPJ', async () => {
      spjRepo.findOne.mockResolvedValue({
        id: 'spj-date-01',
        spjNo: 'SPJ-202611-009',
        companyId: 'comp-1',
        operationalStatus: SpjOperationalStatus.COMPLETED,
        financialStatus: SpjFinancialStatus.SETTLED,
        operationallyCompletedAt: new Date('2026-11-29T20:00:00Z'),
        legs: [
          {
            id: 'leg-1',
            origin: 'JAKARTA',
            destination: 'YOGYAKARTA',
            passengerCount: 10,
          },
        ],
        revenueDeclarations: [
          { spjLegId: 'leg-1', ticketCount: 10 },
        ],
      });

      ruleRepo.find.mockResolvedValue([
        { origin: 'JAKARTA', destination: 'YOGYAKARTA', feePerPax: 10000, isActive: true },
      ]);

      accountRepo.find.mockResolvedValue([
        { id: 'acc-exp', code: '52105', name: 'Beban Koordinasi' },
        { id: 'acc-pay', code: '22102', name: 'Utang Koordinasi' },
      ]);

      spjFeeRepo.findOne.mockResolvedValue(null);
      spjFeeRepo.find.mockResolvedValue([
        {
          id: 'fee-1',
          spjId: 'spj-date-01',
          origin: 'JAKARTA',
          destination: 'YOGYAKARTA',
          ticketCount: 10,
          feePerPax: 10000,
          totalFee: 100000,
          status: SpjCoordinationFeeStatus.UNPAID,
        },
      ]);

      await service.syncSpjCoordinationFees('spj-date-01', 'user-1', '2026-11-30', true);

      expect(accountingPostingService.postJournal).toHaveBeenCalled();
      const lastCall = accountingPostingService.postJournal.mock.calls.slice(-1)[0][0];
      expect(lastCall.journalDate).toBe('2026-11-30');
    });
  });

  describe('createBatchSettlement', () => {
    it('harus memproses pembayaran transfer bank gelondongan atas beberapa SPJ yang sudah SETTLED', async () => {
      spjFeeRepo.find.mockResolvedValue([
        {
          id: 'fee-1',
          spjId: 'spj-1',
          totalFee: 200000,
          ticketCount: 20,
          status: SpjCoordinationFeeStatus.UNPAID,
          spj: { financialStatus: SpjFinancialStatus.SETTLED },
        },
        {
          id: 'fee-2',
          spjId: 'spj-2',
          totalFee: 150000,
          ticketCount: 15,
          status: SpjCoordinationFeeStatus.UNPAID,
          spj: { financialStatus: SpjFinancialStatus.SETTLED },
        },
      ]);

      cashAccountRepo.findOne.mockResolvedValue({
        id: 'bank-bca',
        name: 'Bank BCA Operasional',
        accountId: 'gl-bank-bca',
      });

      accountRepo.findOne.mockResolvedValue({
        id: 'gl-payable',
        code: '22102',
        name: 'Utang Koordinasi',
      });

      batchRepo.findOne.mockResolvedValue({
        id: 'batch-1',
        batchNo: 'BATCH-KOR-202611-0001',
        origin: 'JAKARTA',
        destination: 'YOGYAKARTA',
        totalSpjs: 2,
        totalTickets: 35,
        totalAmount: 350000,
        paymentDate: '2026-11-07',
        status: CoordinationFeeBatchStatus.COMPLETED,
        items: [],
      });

      const result = await service.createBatchSettlement(
        {
          origin: 'JAKARTA',
          destination: 'YOGYAKARTA',
          spjCoordinationFeeIds: ['fee-1', 'fee-2'],
          paymentDate: '2026-11-07',
          bankAccountId: 'bank-bca',
          referenceNumber: 'TRF-BCA-991',
        } as any,
        'user-1',
      );

      expect(accountingPostingService.postJournal).toHaveBeenCalled();
      expect(mockManager.create).toHaveBeenCalled();
      expect(mockManager.save).toHaveBeenCalled();
      expect(result).toBeDefined();
    });

    it('harus menolak pembayaran jika ada SPJ yang belum selesai direkonsiliasi Kasir Pool (belum SETTLED)', async () => {
      spjFeeRepo.find.mockResolvedValue([
        {
          id: 'fee-1',
          spjId: 'spj-1',
          totalFee: 200000,
          ticketCount: 20,
          status: SpjCoordinationFeeStatus.UNPAID,
          spj: { financialStatus: SpjFinancialStatus.PENDING_SETTLEMENT },
        },
      ]);

      await expect(
        service.createBatchSettlement(
          {
            origin: 'JAKARTA',
            destination: 'YOGYAKARTA',
            spjCoordinationFeeIds: ['fee-1'],
            paymentDate: '2026-11-07',
            bankAccountId: 'bank-bca',
          } as any,
          'user-1',
        ),
      ).rejects.toThrow('Terdapat SPJ yang belum selesai direkonsiliasi kasir pool (SETTLED)');
    });
  });

  describe('getBatchDetail', () => {
    it('harus mengembalikan rincian batch dengan teks format WhatsApp yang siap kirim', async () => {
      batchRepo.findOne.mockResolvedValue({
        id: 'batch-1',
        batchNo: 'BATCH-KOR-202611-0001',
        origin: 'JAKARTA',
        destination: 'YOGYAKARTA',
        coordinatorName: 'Pak Koordinator Barat',
        paymentDate: '2026-11-07',
        totalSpjs: 1,
        totalTickets: 20,
        totalAmount: 200000,
        bankAccount: { name: 'Bank BCA Operasional' },
        items: [
          {
            spj: { spjNo: 'SPJ-001', vehicle: { plateNumber: 'B 7701 SS' } },
            spjLeg: { origin: 'JAKARTA', destination: 'YOGYAKARTA' },
            ticketCount: 20,
            feePerPax: 10000,
            totalFee: 200000,
          },
        ],
      });

      const result = await service.getBatchDetail('batch-1');
      expect(result.whatsappRemittanceText).toContain('REKAPITULASI PEMBAYARAN UANG KOORDINASI LAPANGAN');
      expect(result.whatsappRemittanceText).toContain('SPJ-001 (B 7701 SS)');
      expect(result.whatsappRemittanceText).toContain('Rp 200.000');
    });
  });

  describe('Multi-leg PP Coordination Rules & Manual Update', () => {
    it('harus mencocokkan koordinator barat untuk leg keberangkatan dan koordinator timur untuk leg kepulangan pada rute PP', async () => {
      const coordWest = { id: 'coord-west-id', code: 'KOR-BRT-01', name: 'H. Ahmad Sodik' };
      const coordEast = { id: 'coord-east-id', code: 'KOR-TMR-01', name: 'Bambang Triyono' };

      spjRepo.findOne.mockResolvedValue({
        id: 'spj-pp-1',
        spjNo: 'SPJ/AKP/2612/0002',
        companyId: 'comp-1',
        routeId: 'route-master-jkt-yog',
        operationalStatus: SpjOperationalStatus.IN_PROGRESS,
        legs: [
          {
            id: 'leg-dep-1',
            sequenceNo: 1,
            origin: 'JAKARTA',
            destination: 'YOGYAKARTA',
            passengerCount: 7,
          },
          {
            id: 'leg-ret-2',
            sequenceNo: 2,
            origin: 'YOGYAKARTA',
            destination: 'JAKARTA',
            passengerCount: 14,
          },
        ],
        revenueDeclarations: [
          { spjLegId: 'leg-dep-1', ticketCount: 7, settlementType: 'CASH_TO_CREW' },
          { spjLegId: 'leg-ret-2', ticketCount: 14, settlementType: 'CASH_TO_CREW' },
        ],
      });

      ruleRepo.find.mockResolvedValue([
        {
          id: 'rule-west',
          routeId: 'route-master-jkt-yog',
          origin: 'JAKARTA',
          destination: 'YOGYAKARTA',
          coordinatorId: coordWest.id,
          feePerPax: 10000,
          isActive: true,
        },
        {
          id: 'rule-east',
          routeId: 'route-ret-yog-jkt',
          origin: 'YOGYAKARTA',
          destination: 'JAKARTA',
          coordinatorId: coordEast.id,
          feePerPax: 10000,
          isActive: true,
        },
      ]);

      accountRepo.find.mockResolvedValue([
        { id: 'acc-exp', code: '52105', name: 'Beban Koordinasi' },
        { id: 'acc-pay', code: '22102', name: 'Utang Koordinasi' },
      ]);

      spjFeeRepo.findOne.mockResolvedValue(null);
      spjFeeRepo.find.mockResolvedValue([
        {
          id: 'fee-leg-1',
          spjId: 'spj-pp-1',
          spjLegId: 'leg-dep-1',
          origin: 'JAKARTA',
          destination: 'YOGYAKARTA',
          ticketCount: 7,
          feePerPax: 10000,
          totalFee: 70000,
          coordinatorId: coordWest.id,
          status: SpjCoordinationFeeStatus.UNPAID,
        },
        {
          id: 'fee-leg-2',
          spjId: 'spj-pp-1',
          spjLegId: 'leg-ret-2',
          origin: 'YOGYAKARTA',
          destination: 'JAKARTA',
          ticketCount: 14,
          feePerPax: 10000,
          totalFee: 140000,
          coordinatorId: coordEast.id,
          status: SpjCoordinationFeeStatus.UNPAID,
        },
      ]);

      const result = await service.syncSpjCoordinationFees('spj-pp-1', 'user-1');

      expect(spjFeeRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          spjLegId: 'leg-dep-1',
          coordinatorId: coordWest.id,
        }),
      );
      expect(spjFeeRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          spjLegId: 'leg-ret-2',
          coordinatorId: coordEast.id,
        }),
      );
      expect(result.length).toBe(2);
    });

    it('harus memperbarui koordinator, tarif per pax, jumlah tiket, dan catatan via updateCoordinationFee', async () => {
      const mockFee = {
        id: 'fee-to-edit',
        spjId: 'spj-1',
        origin: 'YOGYAKARTA',
        destination: 'JAKARTA',
        ticketCount: 10,
        feePerPax: 10000,
        totalFee: 100000,
        coordinatorId: 'old-coord-id',
        status: SpjCoordinationFeeStatus.UNPAID,
        notes: 'Lama',
        spj: {
          id: 'spj-1',
          spjNo: 'SPJ/AKP/2612/0002',
          operationalStatus: SpjOperationalStatus.IN_PROGRESS,
          financialStatus: SpjFinancialStatus.PENDING_SETTLEMENT,
        },
      };

      const newCoord = { id: 'new-coord-id', name: 'Bambang Triyono', code: 'KOR-TMR-01' };

      spjFeeRepo.findOne
        .mockResolvedValueOnce(mockFee)
        .mockResolvedValueOnce({
          ...mockFee,
          coordinatorId: newCoord.id,
          coordinator: newCoord,
          ticketCount: 14,
          feePerPax: 12000,
          totalFee: 168000,
          notes: 'Catatan disesuaikan',
        });

      coordinatorRepo.findOne.mockResolvedValue(newCoord);
      spjFeeRepo.save.mockImplementation(async (f) => f);

      const updated = await service.updateCoordinationFee(
        'fee-to-edit',
        {
          coordinatorId: newCoord.id,
          ticketCount: 14,
          feePerPax: 12000,
          notes: 'Catatan disesuaikan',
        },
        'user-1',
      );

      expect(coordinatorRepo.findOne).toHaveBeenCalledWith({ where: { id: newCoord.id } });
      expect(spjFeeRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          coordinatorId: newCoord.id,
          ticketCount: 14,
          feePerPax: 12000,
          totalFee: 168000,
          notes: 'Catatan disesuaikan',
        }),
      );
      expect(updated.totalFee).toBe(168000);
    });
  });
});
