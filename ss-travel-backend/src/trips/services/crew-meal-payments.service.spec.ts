import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { CrewMealPaymentsService } from './crew-meal-payments.service';
import {
  SpjEntity,
  CrewMealPaymentEntity,
  SpjCrewAssignmentEntity,
  CrewMealPaymentCategory,
  CrewMealPaymentStatus,
  CrewPayoutTiming,
  SpjPaymentMethod,
  CrewAssignmentRole,
  TripServiceType,
} from '../../@models/trips';
import { AccountEntity } from '../../@models/finance/account.entity';
import { BankAccountEntity } from '../../@models/finance/bank-account.entity';
import { CashAccountEntity } from '../../@models/finance/cash-account.entity';
import { AccountingPostingService } from '../../finance/services/accounting-posting.service';

describe('CrewMealPaymentsService', () => {
  let service: CrewMealPaymentsService;
  let spjRepo: any;
  let paymentRepo: any;
  let crewAssignmentRepo: any;

  beforeEach(async () => {
    spjRepo = {
      findOne: jest.fn(),
    };

    paymentRepo = {
      find: jest.fn(),
      findOne: jest.fn(),
      create: jest.fn((dto) => ({ id: 'mock-pay-id', ...dto })),
      save: jest.fn((entity) => Promise.resolve({ id: entity.id || 'mock-pay-id', ...entity })),
      remove: jest.fn().mockResolvedValue({}),
    };

    crewAssignmentRepo = {
      findOne: jest.fn(),
    };

    const accountRepo = {
      findOne: jest.fn(),
    };

    const bankAccountRepo = {
      findOne: jest.fn(),
    };

    const cashAccountRepo = {
      findOne: jest.fn(),
    };

    const accountingPostingService = {
      postJournal: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CrewMealPaymentsService,
        { provide: getRepositoryToken(SpjEntity), useValue: spjRepo },
        { provide: getRepositoryToken(CrewMealPaymentEntity), useValue: paymentRepo },
        { provide: getRepositoryToken(SpjCrewAssignmentEntity), useValue: crewAssignmentRepo },
        { provide: getRepositoryToken(AccountEntity), useValue: accountRepo },
        { provide: getRepositoryToken(BankAccountEntity), useValue: bankAccountRepo },
        { provide: getRepositoryToken(CashAccountEntity), useValue: cashAccountRepo },
        { provide: AccountingPostingService, useValue: accountingPostingService },
      ],
    }).compile();

    service = module.get<CrewMealPaymentsService>(CrewMealPaymentsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('disburseEarly (Skenario 2: Early transfer premi di tengah tour wisata)', () => {
    it('harus mencatat transfer bank ke keluarga driver saat mid-trip dan status menjadi PAID', async () => {
      const mockPayment: any = {
        id: 'pay-1',
        amount: '800000.00',
        paymentCategory: CrewMealPaymentCategory.TRIP_INCENTIVE,
        status: CrewMealPaymentStatus.PENDING,
      };

      paymentRepo.findOne.mockResolvedValue(mockPayment);

      const result = await service.disburseEarly(
        'pay-1',
        {
          paymentMethod: SpjPaymentMethod.BANK_TRANSFER,
          bankAccountId: 'bank-bca-id',
          receiptRef: 'TRF-BCA-88772',
          notes: 'Transfer uang dapur keluarga Budi Santoso',
        },
        'finance-staff-id',
      );

      expect(paymentRepo.save).toHaveBeenCalled();
      expect(mockPayment.status).toBe(CrewMealPaymentStatus.PAID);
      expect(mockPayment.receiptRef).toBe('TRF-BCA-88772');
      expect(mockPayment.paymentMethod).toBe(SpjPaymentMethod.BANK_TRANSFER);
      expect(result).toBeDefined();
    });
  });

  describe('syncFromCrewAssignments', () => {
    it('harus membuat baris uang makan dan premi dari snapshot penugasan kru', async () => {
      spjRepo.findOne.mockResolvedValue({
        id: 'spj-1',
        companyId: 'comp-1',
        crewAssignments: [
          {
            id: 'assign-1',
            crewId: 'driver-1-id',
            role: CrewAssignmentRole.DRIVER,
            mealAllowanceSnapshot: '150000.00',
            incentiveSnapshot: '250000.00',
            notes: '[Payout: AT_SETTLEMENT]',
          },
        ],
      });

      paymentRepo.findOne.mockResolvedValue(null);
      paymentRepo.find.mockResolvedValue([
        { id: 'p1', amount: '150000.00' },
        { id: 'p2', amount: '250000.00' },
      ]);

      const result = await service.syncFromCrewAssignments('spj-1');
      expect(paymentRepo.create).toHaveBeenCalledTimes(2);
      expect(result.length).toBe(2);
    });
  });

  describe('addPerpalPayment', () => {
    it('harus menambahkan uang perpal untuk personil kru yang menginap di terminal', async () => {
      spjRepo.findOne.mockResolvedValue({
        id: 'spj-1',
        companyId: 'comp-1',
        crewAssignments: [
          { id: 'assign-1', crewId: 'driver-1' },
          { id: 'assign-2', crewId: 'driver-2' },
        ],
      });

      paymentRepo.find.mockResolvedValue([
        { id: 'p1', amount: '100000.00' },
        { id: 'p2', amount: '100000.00' },
      ]);

      const result = await service.addPerpalPayment(
        'spj-1',
        {
          crewAssignmentIds: ['assign-1', 'assign-2'],
          terminalLocation: 'Terminal Giwangan Yogyakarta',
          daysCount: 1,
          amountPerPersonPerDay: '100000.00',
        },
        'user-1',
      );

      expect(paymentRepo.create).toHaveBeenCalledTimes(2);
      expect(paymentRepo.save).toHaveBeenCalled();
      expect(result.length).toBe(2);
    });
  });

  describe('claimFullSeatBonus', () => {
    it('harus mencatat klaim bonus full seat 100% untuk kru jika kapasitas terpenuhi', async () => {
      spjRepo.findOne.mockResolvedValue({
        id: 'spj-1',
        companyId: 'comp-1',
        serviceType: TripServiceType.AKAP,
        vehicle: { capacity: 24 },
        legs: [{ passengerCount: 24 }],
        revenueDeclarations: [],
        crewAssignments: [
          { id: 'assign-1', crewId: 'driver-1' },
        ],
      });

      paymentRepo.findOne.mockResolvedValue(null);
      paymentRepo.find.mockResolvedValue([
        { id: 'p1', amount: '150000.00' },
      ]);

      const result = await service.claimFullSeatBonus(
        'spj-1',
        {
          crewAssignmentIds: ['assign-1'],
          bonusAmountPerPerson: '150000.00',
        },
        'user-1',
      );

      expect(paymentRepo.create).toHaveBeenCalled();
      expect(paymentRepo.save).toHaveBeenCalled();
      expect(result).toBeDefined();
    });

    it('harus melempar BadRequestException jika okupansi belum mencapai kapasitas 100%', async () => {
      spjRepo.findOne.mockResolvedValue({
        id: 'spj-1',
        companyId: 'comp-1',
        serviceType: TripServiceType.AKAP,
        vehicle: { capacity: 24 },
        legs: [{ passengerCount: 4 }],
        revenueDeclarations: [{ ticketCount: 4 }],
        crewAssignments: [
          { id: 'assign-1', crewId: 'driver-1' },
        ],
      });

      await expect(
        service.claimFullSeatBonus(
          'spj-1',
          {
            crewAssignmentIds: ['assign-1'],
            bonusAmountPerPerson: '150000.00',
          },
          'user-1',
        ),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('delete', () => {
    it('harus menghapus baris kompensasi kru yang berstatus PENDING', async () => {
      paymentRepo.findOne.mockResolvedValue({
        id: 'p-1',
        status: CrewMealPaymentStatus.PENDING,
      });

      const result = await service.delete('p-1', 'user-1');
      expect(paymentRepo.remove).toHaveBeenCalled();
      expect(result).toBe(true);
    });

    it('harus menolak penghapusan baris kompensasi yang sudah PAID', async () => {
      paymentRepo.findOne.mockResolvedValue({
        id: 'p-1',
        status: CrewMealPaymentStatus.PAID,
      });

      await expect(service.delete('p-1', 'user-1')).rejects.toThrow(
        'Hak kompensasi yang sudah dicairkan atau terbayar tidak dapat dihapus.',
      );
    });
  });
});
