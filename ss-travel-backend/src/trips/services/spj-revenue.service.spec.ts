import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { SpjRevenueService } from './spj-revenue.service';
import {
  SpjEntity,
  SpjLegEntity,
  SpjRevenueDeclarationEntity,
  CrewMealPaymentEntity,
  SpjCrewAssignmentEntity,
  SpjRevenueDeclarationType,
  SpjRevenueDeclarationStatus,
  SpjFinancialStatus,
  CrewMealPaymentCategory,
  CrewAssignmentRole,
} from '../../@models/trips';
import { AccountEntity } from '../../@models/finance/account.entity';
import { AgentEntity, AgentType, AgentSettlementType } from '../../@models/master-rules/agent.entity';
import { BankAccountEntity } from '../../@models/finance/bank-account.entity';
import { AccountingPostingService } from '../../finance/services/accounting-posting.service';
import { JournalReversalService } from '../../finance/services/journal-reversal.service';
import { DocumentSequenceService } from '../../finance/services/document-sequence.service';
import { ArInvoiceEntity } from '../../@models/finance/ar-invoice.entity';
import { ArInvoiceLineEntity } from '../../@models/finance/ar-invoice-line.entity';
import { ApInvoiceEntity } from '../../@models/finance/ap-invoice.entity';
import { ApInvoiceLineEntity } from '../../@models/finance/ap-invoice-line.entity';

describe('SpjRevenueService', () => {
  let service: SpjRevenueService;
  let spjRepo: any;
  let legRepo: any;
  let revRepo: any;
  let mealPaymentRepo: any;
  let crewRepo: any;
  let accountRepo: any;
  let agentRepo: any;
  let bankAccountRepo: any;
  let arInvoiceRepo: any;
  let arLineRepo: any;
  let apInvoiceRepo: any;
  let apLineRepo: any;
  let documentSequenceService: any;
  let postingService: any;

  beforeEach(async () => {
    spjRepo = {
      findOne: jest.fn(),
    };

    legRepo = {
      findOne: jest.fn().mockResolvedValue({ id: 'mock-leg', passengerCount: 0 }),
      save: jest.fn((e) => Promise.resolve(e)),
    };

    revRepo = {
      find: jest.fn(),
      findOne: jest.fn(),
      create: jest.fn((dto) => ({ id: 'mock-rev-id', ...dto })),
      save: jest.fn((entity) => Promise.resolve({ id: entity.id || 'mock-rev-id', ...entity })),
      remove: jest.fn(),
    };

    mealPaymentRepo = {
      create: jest.fn((dto) => ({ id: 'mock-meal-pay-id', ...dto })),
      save: jest.fn((entity) => Promise.resolve({ id: 'mock-meal-pay-id', ...entity })),
    };

    crewRepo = {
      findOne: jest.fn(),
    };

    accountRepo = {
      find: jest.fn().mockResolvedValue([
        { id: 'acc-12103', code: '12103' },
        { id: 'acc-41101', code: '41101' },
        { id: 'acc-54101', code: '54101' },
        { id: 'acc-22101', code: '22101' },
        { id: 'acc-11121', code: '11121' },
      ]),
      findOne: jest.fn(),
    };

    agentRepo = {
      findOne: jest.fn().mockResolvedValue({
        id: 'agent-1',
        name: 'Agen Lebak Bulus',
        agentType: AgentType.OFFLINE,
        settlementType: AgentSettlementType.CASH_TO_CREW,
      }),
    };

    bankAccountRepo = {
      findOne: jest.fn(),
    };

    arInvoiceRepo = {
      create: jest.fn((dto) => ({ id: 'mock-ar-id', ...dto })),
      save: jest.fn((entity) => Promise.resolve({ id: entity.id || 'mock-ar-id', ...entity })),
      findOne: jest.fn(),
      find: jest.fn().mockResolvedValue([]),
      delete: jest.fn(),
    };

    arLineRepo = {
      create: jest.fn((dto) => ({ id: 'mock-ar-line-id', ...dto })),
      save: jest.fn((entity) => Promise.resolve({ id: entity.id || 'mock-ar-line-id', ...entity })),
      delete: jest.fn(),
    };

    apInvoiceRepo = {
      create: jest.fn((dto) => ({ id: 'mock-ap-id', ...dto })),
      save: jest.fn((entity) => Promise.resolve({ id: entity.id || 'mock-ap-id', ...entity })),
      findOne: jest.fn(),
      find: jest.fn().mockResolvedValue([]),
      delete: jest.fn(),
    };

    apLineRepo = {
      create: jest.fn((dto) => ({ id: 'mock-ap-line-id', ...dto })),
      save: jest.fn((entity) => Promise.resolve({ id: entity.id || 'mock-ap-line-id', ...entity })),
      delete: jest.fn(),
    };

    documentSequenceService = {
      getNextDocumentNumber: jest.fn().mockImplementation((type, period, prefix) =>
        Promise.resolve(`${prefix}/0001`),
      ),
    };

    postingService = {
      postJournal: jest.fn().mockResolvedValue({ id: 'journal-uuid-1', journalNo: 'JV/2611/0001' }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SpjRevenueService,
        { provide: getRepositoryToken(SpjEntity), useValue: spjRepo },
        { provide: getRepositoryToken(SpjLegEntity), useValue: legRepo },
        { provide: getRepositoryToken(SpjRevenueDeclarationEntity), useValue: revRepo },
        { provide: getRepositoryToken(CrewMealPaymentEntity), useValue: mealPaymentRepo },
        { provide: getRepositoryToken(SpjCrewAssignmentEntity), useValue: crewRepo },
        { provide: getRepositoryToken(AccountEntity), useValue: accountRepo },
        { provide: getRepositoryToken(AgentEntity), useValue: agentRepo },
        { provide: getRepositoryToken(BankAccountEntity), useValue: bankAccountRepo },
        { provide: getRepositoryToken(ArInvoiceEntity), useValue: arInvoiceRepo },
        { provide: getRepositoryToken(ArInvoiceLineEntity), useValue: arLineRepo },
        { provide: getRepositoryToken(ApInvoiceEntity), useValue: apInvoiceRepo },
        { provide: getRepositoryToken(ApInvoiceLineEntity), useValue: apLineRepo },
        { provide: DocumentSequenceService, useValue: documentSequenceService },
        { provide: AccountingPostingService, useValue: postingService },
        {
          provide: JournalReversalService,
          useValue: { reverseJournal: jest.fn().mockResolvedValue({ id: 'rev-jnl-1' }) },
        },
      ],
    }).compile();

    service = module.get<SpjRevenueService>(SpjRevenueService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('harus mencatat kargo motor dengan komisi dinamis kru 20% dan mendaftarkan hak komisi kru', async () => {
      spjRepo.findOne.mockResolvedValue({
        id: 'spj-1',
        companyId: 'comp-1',
        crewAssignments: [
          { id: 'assign-1', role: CrewAssignmentRole.DRIVER, crewId: 'driver-1-id' },
        ],
      });

      const result = await service.create(
        'spj-1',
        {
          declarationType: SpjRevenueDeclarationType.CARGO_MOTORCYCLE,
          amount: '350000.00',
          sourceReference: 'RESI-MTR-001',
          crewCommissionPercentage: '20.00',
          cargoSenderName: 'Pak Andi',
          cargoReceiverName: 'Bu Siti',
        },
        'conductor-1-id',
      );

      expect(revRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          declarationType: SpjRevenueDeclarationType.CARGO_MOTORCYCLE,
          amount: '350000.00',
          crewCommissionPercentage: '20.00',
          crewCommissionAmount: '70000.00', // 20% x 350.000 = 70.000
        }),
      );
      expect(revRepo.save).toHaveBeenCalled();

      // Otomasi pendaftaran hak komisi kru
      expect(mealPaymentRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          crewId: 'driver-1-id',
          paymentCategory: CrewMealPaymentCategory.CARGO_COMMISSION,
          amount: '70000.00',
        }),
      );
      expect(mealPaymentRepo.save).toHaveBeenCalled();
      expect(result).toBeDefined();
    });

    it('harus mencatat penjualan tiket agen dan memposting jurnal otomatis secara atomik', async () => {
      spjRepo.findOne.mockResolvedValue({
        id: 'spj-1',
        spjNo: 'SPJ/AKAP/2611/0001',
        companyId: 'comp-1',
        vehicleId: 'veh-1',
        crewAssignments: [],
      });

      const result = await service.create(
        'spj-1',
        {
          declarationType: SpjRevenueDeclarationType.TICKET_AGENT,
          amount: '1250000.00',
          agentId: 'agent-1',
          ticketCount: 5,
          ticketPrice: '250000.00',
          agentCommissionAmount: '100000.00',
          settlementType: AgentSettlementType.CASH_TO_CREW,
          sourceReference: 'MNF-LBB-05',
        },
        'admin-user-1',
      );

      expect(agentRepo.findOne).toHaveBeenCalledWith({ where: { id: 'agent-1' } });
      // Jurnal tidak lagi diposting saat create (draf operasional, diposting saat settlement)
      expect(postingService.postJournal).not.toHaveBeenCalled();
      expect(revRepo.save).toHaveBeenCalled();
      expect(result).toBeDefined();
    });

    it('harus memposting jurnal dan AR/AP saat finalizeAgentTicket dipanggil pada saat settlement', async () => {
      spjRepo.findOne.mockResolvedValue({
        id: 'spj-1',
        spjNo: 'SPJ/AKAP/2611/0001',
        companyId: 'comp-1',
      });
      accountRepo.find.mockResolvedValue([
        { id: 'acc-12103', code: '12103' },
        { id: 'acc-41101', code: '41101' },
        { id: 'acc-54101', code: '54101' },
        { id: 'acc-22101', code: '22101' },
      ]);
      agentRepo.findOne.mockResolvedValue({
        id: 'agent-1',
        name: 'Agen Lebak Bulus',
        agentType: AgentType.OFFLINE,
      });

      const decl: any = {
        id: 'rev-agent-1',
        spjId: 'spj-1',
        declarationType: SpjRevenueDeclarationType.TICKET_AGENT,
        agentId: 'agent-1',
        amount: '1250000.00',
        ticketCount: 5,
        ticketPrice: '250000.00',
        agentCommissionAmount: '100000.00',
        settlementType: AgentSettlementType.CASH_TO_CREW,
      };

      const finResult = await service.finalizeAgentTicket(decl, 'cashier-1');
      expect(postingService.postJournal).toHaveBeenCalled();
      expect(finResult.journalId).toBe('journal-uuid-1');
    });
  });

  describe('update', () => {
    it('harus memperbarui draf deklarasi penerimaan jika belum SETTLED atau VERIFIED', async () => {
      revRepo.findOne.mockResolvedValue({
        id: 'rev-1',
        spjId: 'spj-1',
        amount: '1000000.00',
        ticketCount: 4,
        status: SpjRevenueDeclarationStatus.DECLARED,
        spj: { financialStatus: SpjFinancialStatus.PENDING_SETTLEMENT },
      });

      const updated = await service.update(
        'rev-1',
        { amount: '1250000.00', ticketCount: 5 },
        'user-1',
      );

      expect(revRepo.save).toHaveBeenCalled();
      expect(updated).toBeDefined();
    });
  });

  describe('verify', () => {
    it('harus menolak verifikasi manual untuk CASH_TO_CREW untuk mencegah double counting dengan Kasir Pool', async () => {
      revRepo.findOne.mockResolvedValue({
        id: 'rev-cash-crew',
        settlementType: AgentSettlementType.CASH_TO_CREW,
        status: SpjRevenueDeclarationStatus.DECLARED,
      });

      await expect(
        service.verify(
          'rev-cash-crew',
          { status: SpjRevenueDeclarationStatus.VERIFIED },
          'finance-1',
        ),
      ).rejects.toThrow('Setoran tunai kru (CASH_TO_CREW) ditagihkan dan diverifikasi oleh Kasir Pool');
    });

    it('harus memposting jurnal pelunasan bank saat verifikasi BANK_TRANSFER disetujui Finance', async () => {
      revRepo.findOne.mockResolvedValue({
        id: 'rev-bank',
        settlementType: AgentSettlementType.BANK_TRANSFER,
        amount: '1250000.00',
        spjId: 'spj-1',
        status: SpjRevenueDeclarationStatus.DECLARED,
        agent: { name: 'Agen Tiket.com', agentType: AgentType.ONLINE_OTA },
        spj: { spjNo: 'SPJ/001' },
      });

      bankAccountRepo.findOne.mockResolvedValue({
        id: 'bank-bca-id',
        bankName: 'BCA',
        accountId: 'gl-bank-bca-id',
      });

      accountRepo.find.mockResolvedValue([
        { id: 'gl-piutang-ota', code: '12102' },
        { id: 'gl-bank-bca-id', code: '11121' },
      ]);

      const result = await service.verify(
        'rev-bank',
        {
          status: SpjRevenueDeclarationStatus.VERIFIED,
          bankAccountId: 'bank-bca-id',
        },
        'finance-1',
      );

      expect(postingService.postJournal).toHaveBeenCalledWith(
        expect.objectContaining({
          sourceType: 'BANK_TRANSACTION',
          idempotencyKey: 'SPJ-AGENT-BANK-SETTLE-rev-bank',
        }),
        'finance-1',
      );
      expect(result.status).toBe(SpjRevenueDeclarationStatus.VERIFIED);
    });

    it('harus menolak jika deklarasi penerimaan sudah pernah diverifikasi sebelumnya', async () => {
      revRepo.findOne.mockResolvedValue({
        id: 'rev-already-verified',
        status: SpjRevenueDeclarationStatus.VERIFIED,
      });

      await expect(
        service.verify(
          'rev-already-verified',
          { status: SpjRevenueDeclarationStatus.VERIFIED },
          'finance-1',
        ),
      ).rejects.toThrow('Deklarasi penerimaan ini sudah diverifikasi sebelumnya.');
    });
  });
});
