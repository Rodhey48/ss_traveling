import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  Optional,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, In } from 'typeorm';
import {
  CrewCashSettlementEntity,
  CrewCashRemittanceEntity,
  CrewCashRemittanceAllocationEntity,
  CrewCashDiscrepancyEntity,
  CrewCashSettlementStatus,
  SettlementUjStatus,
  SettlementRevenueStatus,
  RemittanceStatus,
  SpjEntity,
  SpjFinancialStatus,
  SpjOperationalStatus,
  SpjExpenseType,
  TripServiceType,
  SpjRevenueDeclarationEntity,
  SpjRevenueDeclarationStatus,
  CrewMealPaymentEntity,
  CrewMealPaymentCategory,
  CrewMealPaymentStatus,
  SpjExpensePaymentSource,
  CashAccountEntity,
  BankAccountEntity,
  AccountEntity,
  JournalSourceType,
  ArInvoiceEntity,
  ArInvoiceStatus,
  AgentSettlementType,
  SpjUjEntity,
  SpjUjReturnEntity,
  SpjUjStatus,
  CrewAssignmentRole,
  SpjPaymentMethod,
  SpjRevenueDeclarationType,
  RemittancePaymentMethod,
} from '../../@models';
import { AccountingPostingService } from '../../finance/services/accounting-posting.service';
import { DocumentSequenceService } from '../../finance/services/document-sequence.service';
import { CoordinationFeesService } from '../../finance/services/coordination-fees.service';
import { SpjRevenueService } from '../../trips/services/spj-revenue.service';
import { RestaurantSettlementsService } from '../../finance/services/restaurant-settlements.service';
import { MoneyHelper } from '../../@common/helpers/money.helper';
import { CreateSettlementDto, CashierFilterQueryDto } from '../../@dto/cashier';

const dateAfterInclusiveEnd = (date: string): string => {
  const end = new Date(`${date}T00:00:00.000Z`);
  end.setUTCDate(end.getUTCDate() + 1);
  return `${end.toISOString().slice(0, 10)}T00:00:00+07:00`;
};

const dateAtJakartaStart = (date: string): string => `${date}T00:00:00+07:00`;

export interface SettlementSummaryResult {
  spj: SpjEntity;
  existingSettlement: CrewCashSettlementEntity | null;
  // Kantong 1: Uang Jalan
  kantong1Uj: {
    totalDisbursed: number;
    totalSpent: number;
    totalReturned: number;
    totalCashReturned?: number;
    totalRolloverReturned?: number;
    balance: number;
    status: SettlementUjStatus;
    breakdownExpenses: Array<{
      type: string;
      amount: number;
      fuelLiters?: number;
      odometerKm?: number;
      notes?: string;
    }>;
  };
  // Kantong 2: Penerimaan Bruto Perusahaan (Anti-Netting)
  kantong2Revenue: {
    totalExpected: number;
    totalRemitted: number;
    balance: number;
    status: SettlementRevenueStatus;
    breakdownDeclarations: Array<{
      id: string;
      type: string;
      amount: number;
      sourceReference?: string;
      crewCommissionAmount?: number;
      allocatedAmount: number;
      status: string;
    }>;
    remittances: CrewCashRemittanceEntity[];
  };
  // Posisi Kas Kasir Pool
  cashDesk: {
    totalCashReceived: number; // Sisa UJ + Setoran Kas Tiket & Kargo
    totalCrewCompensationPayable: number; // Hak kru yang belum dibayar (Uang makan / komisi kargo)
    netCashPosition: number; // Kas diterima - Kas dibayar kru
    pendingMealPayments: CrewMealPaymentEntity[];
  };
  discrepancies: CrewCashDiscrepancyEntity[];
}

@Injectable()
export class CashierSettlementService {
  constructor(
    @InjectRepository(CrewCashSettlementEntity)
    private readonly settlementRepo: Repository<CrewCashSettlementEntity>,
    @InjectRepository(CrewCashRemittanceEntity)
    private readonly remittanceRepo: Repository<CrewCashRemittanceEntity>,
    @InjectRepository(CrewCashRemittanceAllocationEntity)
    private readonly allocationRepo: Repository<CrewCashRemittanceAllocationEntity>,
    @InjectRepository(CrewCashDiscrepancyEntity)
    private readonly discrepancyRepo: Repository<CrewCashDiscrepancyEntity>,
    @InjectRepository(SpjEntity)
    private readonly spjRepo: Repository<SpjEntity>,
    @InjectRepository(CashAccountEntity)
    private readonly cashAccountRepo: Repository<CashAccountEntity>,
    @InjectRepository(AccountEntity)
    private readonly accountRepo: Repository<AccountEntity>,
    private readonly accountingPostingService: AccountingPostingService,
    private readonly documentSequenceService: DocumentSequenceService,
    private readonly dataSource: DataSource,
    @Optional()
    private readonly coordinationFeesService?: CoordinationFeesService,
    @Optional()
    private readonly revenueService?: SpjRevenueService,
    @Optional()
    private readonly restaurantSettlementsService?: RestaurantSettlementsService,
  ) {}

  /**
   * Menampilkan daftar SPJ yang menunggu penyelesaian di Meja Kasir Pool
   */
  async getPendingSpjs(
    query: CashierFilterQueryDto,
  ): Promise<{ items: any[]; total: number }> {
    const qb = this.spjRepo
      .createQueryBuilder('spj')
      .leftJoinAndSelect('spj.vehicle', 'vehicle')
      .leftJoinAndSelect('spj.route', 'route')
      .leftJoinAndSelect('spj.legs', 'legs')
      .leftJoinAndSelect('spj.crewAssignments', 'crewAssignments')
      .leftJoinAndSelect('crewAssignments.crew', 'crew')
      .leftJoinAndSelect('spj.settlements', 'settlements')
      .where('spj.financialStatus IN (:...statuses)', {
        statuses: [
          SpjFinancialStatus.PENDING_SETTLEMENT,
          SpjFinancialStatus.UNDER_REVIEW,
          SpjFinancialStatus.DISCREPANCY,
        ],
      });

    if (query.search) {
      qb.andWhere(
        '(spj.spjNo ILIKE :search OR vehicle.code ILIKE :search OR vehicle.plateNumber ILIKE :search)',
        {
          search: `%${query.search}%`,
        },
      );
    }

    if (query.status) {
      qb.andWhere('settlements.status = :settleStatus', {
        settleStatus: query.status,
      });
    }

    const dateExpression =
      'COALESCE(spj.operationallyCompletedAt, spj.issuedAt, spj.createdAt)';
    if (query.startDate) {
      qb.andWhere(`${dateExpression} >= :startDate`, {
        startDate: dateAtJakartaStart(query.startDate),
      });
    }
    if (query.endDate) {
      qb.andWhere(`${dateExpression} < :endDateExclusive`, {
        endDateExclusive: dateAfterInclusiveEnd(query.endDate),
      });
    }

    const direction = query.sortDirection || 'DESC';
    qb.orderBy('spj.operationallyCompletedAt', direction, 'NULLS LAST')
      .addOrderBy('spj.issuedAt', direction, 'NULLS LAST')
      .addOrderBy('spj.createdAt', direction);

    const page = query.page || 1;
    const limit = query.limit || 10;
    qb.skip((page - 1) * limit).take(limit);

    const [items, total] = await qb.getManyAndCount();
    return { items, total };
  }

  /**
   * Menampilkan riwayat seluruh settlement kas kasir
   */
  async getSettlements(
    query: CashierFilterQueryDto,
  ): Promise<{ items: CrewCashSettlementEntity[]; total: number }> {
    const qb = this.settlementRepo
      .createQueryBuilder('s')
      .leftJoinAndSelect('s.spj', 'spj')
      .leftJoinAndSelect('spj.vehicle', 'vehicle')
      .leftJoinAndSelect('s.cashier', 'cashier')
      .leftJoinAndSelect('s.reviewedBy', 'reviewedBy')
      .leftJoinAndSelect('s.journalEntry', 'journalEntry')
      .leftJoinAndSelect('s.remittances', 'remittances')
      .leftJoinAndSelect('s.discrepancies', 'discrepancies');

    if (query.status) {
      qb.andWhere('s.status = :status', { status: query.status });
    }

    if (query.search) {
      qb.andWhere('(s.settlementNo ILIKE :search OR spj.spjNo ILIKE :search)', {
        search: `%${query.search}%`,
      });
    }

    const dateExpression = 'COALESCE(s.submittedAt, s.createdAt)';
    if (query.startDate) {
      qb.andWhere(`${dateExpression} >= :startDate`, {
        startDate: dateAtJakartaStart(query.startDate),
      });
    }
    if (query.endDate) {
      qb.andWhere(`${dateExpression} < :endDateExclusive`, {
        endDateExclusive: dateAfterInclusiveEnd(query.endDate),
      });
    }

    const direction = query.sortDirection || 'DESC';
    qb.orderBy('s.submittedAt', direction, 'NULLS LAST').addOrderBy(
      's.createdAt',
      direction,
    );

    const page = query.page || 1;
    const limit = query.limit || 10;
    qb.skip((page - 1) * limit).take(limit);

    const [items, total] = await qb.getManyAndCount();
    return { items, total };
  }

  /**
   * Menghitung dan menyajikan kalkulasi Dua Kantong Kas Kru (Anti-Netting) secara real-time
   */
  async calculateSettlement(
    spjId: string,
    manager?: any,
  ): Promise<SettlementSummaryResult> {
    const spj =
      manager && typeof manager.findOne === 'function'
        ? await manager.findOne(SpjEntity, {
            where: { id: spjId },
            relations: [
              'vehicle',
              'legs',
              'crewAssignments',
              'crewAssignments.crew',
              'ujs',
              'ujs.disbursements',
              'ujs.returns',
              'expenses',
              'revenueDeclarations',
              'crewMealPayments',
              'settlements',
              'discrepancies',
            ],
          })
        : await this.spjRepo.findOne({
            where: { id: spjId },
            relations: [
              'vehicle',
              'legs',
              'crewAssignments',
              'crewAssignments.crew',
              'ujs',
              'ujs.disbursements',
              'ujs.returns',
              'expenses',
              'revenueDeclarations',
              'crewMealPayments',
              'settlements',
              'discrepancies',
            ],
          });

    if (!spj) {
      throw new NotFoundException(`SPJ dengan ID '${spjId}' tidak ditemukan.`);
    }

    // Ambil settlement terakhir jika ada
    const existingSettlement =
      spj.settlements && spj.settlements.length > 0
        ? spj.settlements.sort(
            (a, b) =>
              new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
          )[0]
        : null;

    // Ambil setoran aktual remittances
    const remittances =
      manager && typeof manager.find === 'function'
        ? await manager.find(CrewCashRemittanceEntity, {
            where: { spjId },
            relations: ['allocations', 'depositorCrew', 'cashAccount'],
            order: { createdAt: 'ASC' },
          })
        : await this.remittanceRepo.find({
            where: { spjId },
            relations: ['allocations', 'depositorCrew', 'cashAccount'],
            order: { createdAt: 'ASC' },
          });

    // 1. KANTONG 1: Uang Jalan (Plafon vs Nota vs Sisa Fisik Kembali)
    let totalUjDisbursed = 0;
    let totalUjReturned = 0;
    let totalUjCashReturned = 0;
    let totalUjRolloverReturned = 0;

    if (spj.ujs && spj.ujs.length > 0) {
      for (const uj of spj.ujs) {
        if (uj.disbursements) {
          for (const d of uj.disbursements) {
            totalUjDisbursed = Number(
              MoneyHelper.add(totalUjDisbursed, d.amount),
            );
          }
        }
        if (uj.returns) {
          for (const r of uj.returns) {
            totalUjReturned = Number(
              MoneyHelper.add(totalUjReturned, r.amount),
            );
            if (r.paymentMethod === SpjPaymentMethod.ROLLOVER) {
              totalUjRolloverReturned = Number(
                MoneyHelper.add(totalUjRolloverReturned, r.amount),
              );
            } else {
              totalUjCashReturned = Number(
                MoneyHelper.add(totalUjCashReturned, r.amount),
              );
            }
          }
        }
      }
    }

    // Biaya UJ yang sah (disetujui dan paymentSource = UJ)
    let totalUjSpent = 0;
    const breakdownExpenses: Array<{
      type: string;
      amount: number;
      fuelLiters?: number;
      odometerKm?: number;
      notes?: string;
    }> = [];

    if (spj.expenses && spj.expenses.length > 0) {
      for (const exp of spj.expenses) {
        if (exp.paymentSource === SpjExpensePaymentSource.UJ) {
          totalUjSpent = Number(MoneyHelper.add(totalUjSpent, exp.amount));
          breakdownExpenses.push({
            type: exp.expenseType,
            amount: Number(exp.amount),
            fuelLiters: exp.fuelLiters ? Number(exp.fuelLiters) : undefined,
            odometerKm: exp.odometerKm,
            notes: exp.notes,
          });
        }
      }
    }

    // Saldo UJ = Disbursed - Spent - Returned (0 = BALANCED)
    const ujBalance = Number(
      MoneyHelper.sub(
        totalUjDisbursed,
        MoneyHelper.add(totalUjSpent, totalUjReturned),
      ),
    );
    const ujStatus = MoneyHelper.isEqual(ujBalance, 0)
      ? SettlementUjStatus.BALANCED
      : SettlementUjStatus.DISCREPANCY;

    // 2. KANTONG 2: Penerimaan Bruto Perusahaan (Anti-Netting)
    let totalRevenueExpected = 0;
    const breakdownDeclarations: Array<{
      id: string;
      type: string;
      amount: number;
      settlementType?: string;
      isCashHeldByCrew?: boolean;
      hasJournal?: boolean;
      sourceReference?: string;
      crewCommissionAmount?: number;
      allocatedAmount: number;
      status: string;
    }> = [];

    if (spj.revenueDeclarations && spj.revenueDeclarations.length > 0) {
      for (const rev of spj.revenueDeclarations) {
        // HANYA jika kru memegang fisik kas tunai (CASH_TO_CREW atau tiket langsung/kargo) yang ditagihkan kasir ke kru!
        const isCashHeldByCrew =
          !rev.settlementType || rev.settlementType === 'CASH_TO_CREW';

        const revAmount = Number(rev.amount);
        if (isCashHeldByCrew) {
          totalRevenueExpected = Number(
            MoneyHelper.add(totalRevenueExpected, revAmount),
          );
        }

        // Cari total alokasi dari remittances untuk deklarasi ini
        let allocated = 0;
        for (const rem of remittances) {
          if (rem.allocations) {
            for (const alloc of rem.allocations) {
              if (alloc.revenueDeclarationId === rev.id) {
                allocated = Number(
                  MoneyHelper.add(allocated, alloc.allocatedAmount),
                );
              }
            }
          }
        }

        breakdownDeclarations.push({
          id: rev.id,
          type: rev.declarationType,
          amount: revAmount,
          settlementType: rev.settlementType,
          isCashHeldByCrew,
          hasJournal: !!rev.journalId,
          sourceReference: rev.sourceReference,
          crewCommissionAmount: rev.crewCommissionAmount
            ? Number(rev.crewCommissionAmount)
            : 0,
          allocatedAmount: allocated,
          status: rev.status,
        });
      }
    }

    let totalRevenueRemitted = 0;
    for (const rem of remittances) {
      if (rem.status === RemittanceStatus.VERIFIED) {
        totalRevenueRemitted = Number(
          MoneyHelper.add(totalRevenueRemitted, rem.amount),
        );
      }
    }

    const revenueBalance = Number(
      MoneyHelper.sub(totalRevenueExpected, totalRevenueRemitted),
    );

    // Cek apakah ada temuan selisih yang dicatat di crew_cash_discrepancies
    const discrepancies =
      manager && typeof manager.find === 'function'
        ? await manager.find(CrewCashDiscrepancyEntity, {
            where: { spjId },
            relations: ['reportedBy', 'responsibleCrew', 'resolvedBy'],
          })
        : await this.discrepancyRepo.find({
            where: { spjId },
            relations: ['reportedBy', 'responsibleCrew', 'resolvedBy'],
          });

    let revenueStatus = SettlementRevenueStatus.PENDING;
    if (MoneyHelper.isEqual(revenueBalance, 0)) {
      revenueStatus = SettlementRevenueStatus.MATCHED;
    } else if (discrepancies.length > 0) {
      revenueStatus = SettlementRevenueStatus.DISCREPANCY_RECORDED;
    }

    // 3. Posisi Kas Kasir Pool (Uang Masuk Fisik Kasir vs Pembayaran Tunai Kru)
    const totalCashReceived = Number(
      MoneyHelper.add(totalUjCashReturned, totalRevenueRemitted),
    );

    // Hak kompensasi kru yang berstatus PENDING
    let totalCrewCompensationPayable = 0;
    const pendingMealPayments: CrewMealPaymentEntity[] = [];

    if (spj.crewMealPayments && spj.crewMealPayments.length > 0) {
      for (const pay of spj.crewMealPayments) {
        if (pay.status === CrewMealPaymentStatus.PENDING) {
          totalCrewCompensationPayable = Number(
            MoneyHelper.add(totalCrewCompensationPayable, pay.amount),
          );
          pendingMealPayments.push(pay);
        }
      }
    }

    const netCashPosition = Number(
      MoneyHelper.sub(totalCashReceived, totalCrewCompensationPayable),
    );

    return {
      spj,
      existingSettlement,
      kantong1Uj: {
        totalDisbursed: totalUjDisbursed,
        totalSpent: totalUjSpent,
        totalReturned: totalUjReturned,
        totalCashReturned: totalUjCashReturned,
        totalRolloverReturned: totalUjRolloverReturned,
        balance: ujBalance,
        status: ujStatus,
        breakdownExpenses,
      },
      kantong2Revenue: {
        totalExpected: totalRevenueExpected,
        totalRemitted: totalRevenueRemitted,
        balance: revenueBalance,
        status: revenueStatus,
        breakdownDeclarations,
        remittances,
      },
      cashDesk: {
        totalCashReceived,
        totalCrewCompensationPayable,
        netCashPosition,
        pendingMealPayments,
      },
      discrepancies,
    };
  }

  /**
   * Memproses penyelesaian kas di meja kasir pool secara atomik
   */
  async processSettlement(
    dto: CreateSettlementDto,
    cashierId: string,
  ): Promise<CrewCashSettlementEntity> {
    const result = await this.dataSource.transaction(async (manager) => {
      const spj = await manager.findOne<SpjEntity>(SpjEntity, {
        where: { id: dto.spjId },
        relations: [
          'vehicle',
          'businessUnit',
          'profitCenter',
          'revenueDeclarations',
          'crewMealPayments',
          'crewAssignments',
        ],
      });

      if (!spj) {
        throw new NotFoundException(`SPJ '${dto.spjId}' tidak ditemukan.`);
      }

      if (spj.financialStatus === SpjFinancialStatus.SETTLED) {
        throw new ConflictException(
          `SPJ '${spj.spjNo}' sudah berstatus SETTLED dan tidak dapat diubah.`,
        );
      }

      // Validasi Guard Integritas Operasional: Armada bus wajib tercatat tiba di pool (COMPLETED)
      if (spj.operationalStatus !== SpjOperationalStatus.COMPLETED) {
        throw new BadRequestException(
          `Gagal Rekonsiliasi: SPJ '${spj.spjNo}' belum menyelesaikan perjalanan (status operasional saat ini: '${spj.operationalStatus}'). Armada bus wajib tercatat tiba di garasi pool (COMPLETED) sebelum pertanggungjawaban fisik kas dan penerbitan bukti kas BKM dapat diselesaikan.`,
        );
      }

      // Validasi Akun Penerima (Kas Pool atau Rekening Bank Perusahaan)
      const targetAccountId = dto.bankAccountId || dto.cashAccountId;
      if (!targetAccountId) {
        throw new BadRequestException(
          'Pilih akun kas pool atau rekening bank perusahaan penerima.',
        );
      }

      let cashAccount: CashAccountEntity | null = null;
      let bankAccount: BankAccountEntity | null = null;

      if (
        dto.bankAccountId ||
        dto.paymentMethod === RemittancePaymentMethod.BANK_TRANSFER
      ) {
        bankAccount = await manager.findOne<BankAccountEntity>(
          BankAccountEntity,
          {
            where: { id: targetAccountId },
            relations: ['account'],
          },
        );
      }

      if (!bankAccount) {
        cashAccount = await manager.findOne<CashAccountEntity>(
          CashAccountEntity,
          {
            where: { id: targetAccountId },
            relations: ['account'],
          },
        );
      }

      if (!bankAccount && !cashAccount) {
        bankAccount = await manager.findOne<BankAccountEntity>(
          BankAccountEntity,
          {
            where: { id: targetAccountId },
            relations: ['account'],
          },
        );
      }

      if (!cashAccount && !bankAccount) {
        throw new NotFoundException(
          `Akun kas pool atau rekening bank penerima '${targetAccountId}' tidak ditemukan.`,
        );
      }

      const isBank = Boolean(bankAccount);

      // 0. Simpan Pengembalian Sisa UJ (Tunai ke Kasir / Transfer Bank Perusahaan)
      if (dto.ujReturnAmount && Number(dto.ujReturnAmount) > 0) {
        const uj = await manager.findOne(SpjUjEntity, {
          where: { spjId: spj.id },
        });

        if (uj) {
          const retAmount = MoneyHelper.toAmount(dto.ujReturnAmount);
          const defaultDriver =
            spj.crewAssignments?.find(
              (c) => c.role === CrewAssignmentRole.DRIVER,
            ) || spj.crewAssignments?.[0];

          const ujReturn = manager.create(SpjUjReturnEntity, {
            spjUjId: uj.id,
            crewAssignmentId: defaultDriver?.id,
            amount: retAmount,
            paymentMethod: isBank
              ? SpjPaymentMethod.BANK_TRANSFER
              : SpjPaymentMethod.CASH,
            cashAccountId: cashAccount ? cashAccount.id : undefined,
            bankAccountId: bankAccount ? bankAccount.id : undefined,
            receivedBy: cashierId,
            receiptRef: dto.transferReference
              ? `TRF/${dto.transferReference}`
              : isBank
                ? `TRF-UJ/${spj.spjNo}`
                : `RET-UJ/${spj.spjNo}`,
            notes: isBank
              ? `Pengembalian sisa UJ via transfer rekening ${bankAccount?.bankName || 'Bank'}${dto.transferReference ? ' (Ref: ' + dto.transferReference + ')' : ''}`
              : 'Pengembalian sisa fisik UJ di meja kasir pool',
          });

          await manager.save(ujReturn);

          uj.totalReturned = MoneyHelper.add(uj.totalReturned, retAmount);
          uj.balance = MoneyHelper.sub(
            MoneyHelper.sub(uj.totalDisbursed, uj.totalSpent),
            uj.totalReturned,
          );

          if (MoneyHelper.isZero(uj.balance)) {
            uj.status = SpjUjStatus.BALANCED;
          }

          await manager.save(uj);
        }
      }

      // 1. Simpan Remittances jika dikirim dalam payload
      const periodKey = this.getPeriodKey(new Date());
      if (dto.remittances && dto.remittances.length > 0) {
        for (const remDto of dto.remittances) {
          const isRemBank =
            remDto.paymentMethod === RemittancePaymentMethod.BANK_TRANSFER ||
            (!remDto.paymentMethod && isBank);

          let remBank = bankAccount;
          if (isRemBank && remDto.bankAccountId) {
            remBank =
              (await manager.findOne<BankAccountEntity>(BankAccountEntity, {
                where: { id: remDto.bankAccountId },
                relations: ['account'],
              })) || bankAccount;
          }

          let remCash = cashAccount;
          if (!isRemBank && remDto.cashAccountId) {
            remCash =
              (await manager.findOne<CashAccountEntity>(CashAccountEntity, {
                where: { id: remDto.cashAccountId },
                relations: ['account'],
              })) || cashAccount;
          }

          const remNo =
            await this.documentSequenceService.getNextDocumentNumber(
              'REMITTANCE',
              periodKey,
              `REM/${periodKey}`,
              4,
              spj.companyId,
              manager,
            );

          const remRef = remDto.transferReference || dto.transferReference;

          const remittance = manager.create(CrewCashRemittanceEntity, {
            companyId: spj.companyId,
            remittanceNo: remNo,
            spjId: spj.id,
            depositorCrewId: remDto.depositorCrewId,
            amount: remDto.amount,
            cashAccountId: !isRemBank && remCash ? remCash.id : undefined,
            receivedByCashierId: cashierId,
            remittedAt: new Date(),
            paymentMethod: isRemBank
              ? RemittancePaymentMethod.BANK_TRANSFER
              : RemittancePaymentMethod.CASH,
            status: RemittanceStatus.VERIFIED,
            notes: isRemBank
              ? [
                  remDto.notes,
                  `Transfer ke ${remBank?.bankName || 'Bank'}${remRef ? ' (Ref: ' + remRef + ')' : ''}`,
                ]
                  .filter(Boolean)
                  .join(' | ')
              : remDto.notes,
          });

          const savedRemittance: CrewCashRemittanceEntity =
            await manager.save(remittance);

          // Simpan alokasi ke deklarasi penerimaan
          if (remDto.allocations && remDto.allocations.length > 0) {
            for (const allocDto of remDto.allocations) {
              const allocation = manager.create(
                CrewCashRemittanceAllocationEntity,
                {
                  remittanceId: savedRemittance.id,
                  revenueDeclarationId: allocDto.revenueDeclarationId,
                  allocatedAmount: allocDto.allocatedAmount,
                  notes: allocDto.notes,
                },
              );
              await manager.save(allocation);
            }
          }
        }
      }

      // 2. Hitung kembali kondisi Dua Kantong Kas Kru (menggunakan manager agar data remittance yang baru di-insert terlihat)
      const summary = await this.calculateSettlement(spj.id, manager);

      const totalDisbursed = summary.kantong1Uj.totalDisbursed;
      const totalSpent = summary.kantong1Uj.totalSpent;
      const totalReturned = summary.kantong1Uj.totalReturned;
      const ujBalance = summary.kantong1Uj.balance;
      const ujStatus = summary.kantong1Uj.status;

      const totalRevenueExpected = summary.kantong2Revenue.totalExpected;
      const totalRevenueRemitted = summary.kantong2Revenue.totalRemitted;
      const revenueBalance = summary.kantong2Revenue.balance;
      const revenueStatus = summary.kantong2Revenue.status;

      const totalCashReceived = summary.cashDesk.totalCashReceived;

      // 3. Siapkan atau update dokumen Settlement
      let settlement = await manager.findOne<CrewCashSettlementEntity>(
        CrewCashSettlementEntity,
        {
          where: { spjId: spj.id },
        },
      );

      if (!settlement) {
        const settlementNo =
          await this.documentSequenceService.getNextDocumentNumber(
            'SETTLEMENT',
            periodKey,
            `SETTLE/${periodKey}`,
            4,
            spj.companyId,
            manager,
          );

        settlement = manager.create(CrewCashSettlementEntity, {
          companyId: spj.companyId,
          settlementNo,
          spjId: spj.id,
          cashierId,
          submittedAt: new Date(),
          status: CrewCashSettlementStatus.SUBMITTED,
        });
      }

      settlement.totalUjDisbursed = totalDisbursed;
      settlement.totalUjSpent = totalSpent;
      settlement.totalUjReturned = totalReturned;
      settlement.ujBalance = ujBalance;
      settlement.ujStatus = ujStatus;

      settlement.totalRevenueExpected = totalRevenueExpected;
      settlement.totalRevenueRemitted = totalRevenueRemitted;
      settlement.revenueBalance = revenueBalance;
      settlement.revenueStatus = revenueStatus;

      settlement.totalCashReceived = totalCashReceived;
      if (isBank) {
        settlement.notes = [
          dto.notes,
          `Diterima via Transfer Bank ${bankAccount?.bankName} (${bankAccount?.accountName || bankAccount?.code || ''})${dto.transferReference ? ' - Ref: ' + dto.transferReference : ''}`,
        ]
          .filter(Boolean)
          .join(' | ');
      } else {
        settlement.notes = dto.notes || settlement.notes;
      }

      const savedSettlement: CrewCashSettlementEntity =
        await manager.save(settlement);

      // Tautkan seluruh remittances ke settlement ini
      await manager
        .createQueryBuilder()
        .update(CrewCashRemittanceEntity)
        .set({ settlementId: savedSettlement.id })
        .where('spjId = :sId', { sId: spj.id })
        .execute();

      // 4. Periksa Gerbang Verifikasi Settlement:
      const isEligibleForVerification =
        ujStatus === SettlementUjStatus.BALANCED &&
        (revenueStatus === SettlementRevenueStatus.MATCHED ||
          revenueStatus === SettlementRevenueStatus.DISCREPANCY_RECORDED);

      let totalCashPaid = 0;

      if (isEligibleForVerification) {
        // Terbitkan nomor BKM kasir
        if (!savedSettlement.bkmNo) {
          savedSettlement.bkmNo =
            await this.documentSequenceService.getNextDocumentNumber(
              'BKM',
              periodKey,
              `BKM/${periodKey}`,
              4,
              spj.companyId,
              manager,
            );
        }

        // Jika kasir membayar tunai hak kru
        if (
          dto.cashPaidToCrew &&
          summary.cashDesk.pendingMealPayments.length > 0
        ) {
          savedSettlement.bkkNo =
            await this.documentSequenceService.getNextDocumentNumber(
              'BKK',
              periodKey,
              `BKK/${periodKey}`,
              4,
              spj.companyId,
              manager,
            );

          for (const pay of summary.cashDesk.pendingMealPayments) {
            pay.status = CrewMealPaymentStatus.PAID;
            pay.paidAt = new Date();
            pay.cashAccountId = dto.cashAccountId;
            pay.receiptRef = savedSettlement.bkkNo;
            totalCashPaid = Number(MoneyHelper.add(totalCashPaid, pay.amount));
            await manager.save(pay);
          }
        }

        savedSettlement.totalCashPaid = totalCashPaid;
        savedSettlement.status = CrewCashSettlementStatus.VERIFIED;
        savedSettlement.reviewedById = cashierId;
        savedSettlement.reviewedAt = new Date();

        await manager.save(savedSettlement);

        const effectiveJournalDate =
          dto.journalDate ||
          (spj.operationallyCompletedAt
            ? new Date(spj.operationallyCompletedAt).toISOString().split('T')[0]
            : spj.issuedAt
              ? new Date(spj.issuedAt).toISOString().split('T')[0]
              : new Date().toISOString().split('T')[0]);

        // 5. Finalisasi pembukuan tiket agen ke GL & Update status deklarasi penerimaan menjadi VERIFIED
        const declarations =
          manager && typeof manager.find === 'function'
            ? await manager.find(SpjRevenueDeclarationEntity, {
                where: { spjId: spj.id },
                relations: ['agent', 'seatClass', 'spjLeg'],
              })
            : [];
        for (const decl of declarations) {
          const isAgentTicket =
            decl.declarationType === SpjRevenueDeclarationType.TICKET_AGENT ||
            decl.declarationType === SpjRevenueDeclarationType.AGENT_DEPOSIT ||
            !!decl.agentId;

          if (isAgentTicket && !decl.journalId && this.revenueService) {
            try {
              decl.spj = spj;
              await this.revenueService.finalizeAgentTicket(
                decl,
                cashierId,
                manager,
                effectiveJournalDate,
              );
            } catch (agentErr) {
              console.error(
                'Error finalizing agent ticket during settlement:',
                agentErr,
              );
            }
          }

          if (decl.status !== SpjRevenueDeclarationStatus.VERIFIED) {
            decl.status = SpjRevenueDeclarationStatus.VERIFIED;
            decl.verifiedBy = cashierId;
            decl.verifiedAt = new Date();
            await manager.save(decl);
          }
        }

        // 5b. Finalisasi servis makan restoran mitra (akrual GL)
        if (this.restaurantSettlementsService) {
          try {
            await this.restaurantSettlementsService.syncSpjMealAccruals(
              spj.id,
              cashierId,
              effectiveJournalDate,
              manager,
            );
          } catch (mealErr) {
            console.error(
              'Error syncing meal accruals during settlement:',
              mealErr,
            );
          }
        }

        // 6. Sinkronisasi AR Invoice tiket agen yang dititipkan tunai ke kru (CASH_TO_CREW)
        // Karena kasir pool telah menerima fisik kasnya, invoice AR resmi lunas (PAID)
        const arInvoices =
          manager && typeof manager.find === 'function'
            ? await manager.find(ArInvoiceEntity, {
                where: {
                  tripId: spj.id,
                  settlementType: AgentSettlementType.CASH_TO_CREW,
                },
              })
            : [];
        for (const ar of arInvoices) {
          if (ar.status !== ArInvoiceStatus.PAID) {
            ar.status = ArInvoiceStatus.PAID;
            ar.paidAmount = ar.totalAmount;
            await manager.save(ar);
          }
        }

        // 7. Posting Jurnal Rekonsiliasi SPJ Otomatis via AccountingPostingService
        const journal = await this.postSettlementReconciliationJournal(
          savedSettlement,
          spj,
          cashAccount,
          summary,
          cashierId,
          manager,
          effectiveJournalDate,
          bankAccount,
          dto.transferReference,
        );

        savedSettlement.journalEntryId = journal.id;
        await manager.save(savedSettlement);

        // Update status SPJ menjadi SETTLED
        spj.financialStatus = SpjFinancialStatus.SETTLED;
        spj.operationalStatus = SpjOperationalStatus.COMPLETED;
        spj.closedAt = new Date();
        await manager.save(spj);
      } else {
        savedSettlement.status = CrewCashSettlementStatus.SUBMITTED;
        await manager.save(savedSettlement);

        spj.financialStatus = SpjFinancialStatus.DISCREPANCY;
        await manager.save(spj);
      }

      return savedSettlement;
    });

    // Otomasi pembekuan & posting jurnal akrual Uang Koordinasi Lapangan saat kasir menyelesaikan SPJ (SETTLED)
    if (
      this.coordinationFeesService &&
      result.status === CrewCashSettlementStatus.VERIFIED
    ) {
      try {
        const effectiveJournalDate =
          dto.journalDate ||
          (result.spj?.operationallyCompletedAt
            ? new Date(result.spj.operationallyCompletedAt)
                .toISOString()
                .split('T')[0]
            : result.spj?.issuedAt
              ? new Date(result.spj.issuedAt).toISOString().split('T')[0]
              : new Date().toISOString().split('T')[0]);
        await this.coordinationFeesService.syncSpjCoordinationFees(
          dto.spjId,
          cashierId,
          effectiveJournalDate,
          true,
        );
      } catch (korErr) {
        console.error(
          'Error syncing coordination fees on cashier settlement:',
          korErr,
        );
      }
    }

    return result;
  }

  /**
   * Memposting Jurnal Rekonsiliasi Akhir SPJ secara atomik
   */
  async postSettlementReconciliationJournal(
    settlement: CrewCashSettlementEntity,
    spj: SpjEntity,
    cashAccount: CashAccountEntity | null,
    summary: SettlementSummaryResult,
    actorId: string,
    manager: any,
    explicitJournalDate?: string,
    bankAccount?: BankAccountEntity | null,
    transferReference?: string,
  ) {
    const accounts = await this.accountRepo.find({
      where: {
        code: In([
          '11101', // Kas Operasional Pool
          '13101', // UJ Kru Perjalanan Bus
          '51101', // Beban BBM
          '51102', // Beban Service Makan Penumpang Restoran Mitra
          '52101', // Beban Tol
          '52102', // Beban Parkir, TPR, & Penyeberangan
          '52103', // Beban Cuci & Perlengkapan Armada
          '52104', // Beban Snack, Amenity, & Fasilitas Onboard
          '52105', // Beban Koordinasi Lapangan & Pengurus Jalur
          '52106', // Beban Akomodasi & Penginapan Kru Bus
          '53101', // Beban Uang Makan Kru
          '53102', // Beban Premi Kru
          '53103', // Beban Bonus Full Seat
          '53104', // Beban Komisi Kargo Kru
          '54102', // Beban Fee Korlap
          '55101', // Beban Servis & Perawatan Rutin Armada (Derek/Bengkel)
          '55104', // Beban Ban Bus (Baru & Vulkanisir / Tambal Ban)
          '58101', // Beban Selisih Kasir Pool
          '41101', // Pendapatan Tiket AKAP
          '42101', // Pendapatan Sewa Bus Pariwisata / Charter
          '43101', // Pendapatan Kargo
          '23101', // Utang Kompensasi Kru
          '12101', // Piutang Sewa Bus Pariwisata / Charter
          '12102', // Piutang Agen Online (OTA)
          '12103', // Piutang Agen Offline (Loket)
        ]),
      },
    });

    const accountMap = new Map<string, AccountEntity>();
    for (const acc of accounts) {
      accountMap.set(acc.code, acc);
    }

    const isBank = Boolean(bankAccount);
    const receivingGlAccountId =
      bankAccount?.accountId || cashAccount?.accountId;
    const receivingAccountName = bankAccount
      ? `Bank ${bankAccount.bankName} (${bankAccount.accountName || bankAccount.code})`
      : cashAccount
        ? `Kas ${cashAccount.name}`
        : 'Kas Operasional Pool';

    const kasPoolAcc = receivingGlAccountId
      ? await this.accountRepo.findOne({ where: { id: receivingGlAccountId } })
      : accountMap.get('11101');

    const ujAcc = accountMap.get('13101');
    const bbmAcc = accountMap.get('51101');
    const rmAcc = accountMap.get('51102');
    const tolAcc = accountMap.get('52101');
    const parkirAcc = accountMap.get('52102') || accountMap.get('52103');
    const cuciAcc = accountMap.get('52103') || parkirAcc;
    const amenityAcc = accountMap.get('52104') || bbmAcc;
    const korlapAcc = accountMap.get('52105') || accountMap.get('54102');
    const lodgingAcc = accountMap.get('52106') || parkirAcc;
    const banAcc = accountMap.get('55104') || accountMap.get('55101') || bbmAcc;
    const repairAcc = accountMap.get('55101') || bbmAcc;

    const tiketAcc = accountMap.get('41101');
    const kargoAcc = accountMap.get('43101');
    const charterAcc = accountMap.get('42101') || accountMap.get('12101');

    if (!kasPoolAcc || !ujAcc) {
      throw new BadRequestException(
        'Akun Kas/Bank Penerima atau UJ Kru tidak ditemukan dalam bagan akun COA.',
      );
    }

    // Auto-map Cost Center & Dimensi SPJ
    let costCenterId = spj.costCenterId;
    if (!costCenterId) {
      const ccCode =
        spj.serviceType === TripServiceType.AKAP
          ? 'CC-OPS-AKAP'
          : 'CC-OPS-WISATA';
      if (typeof manager?.query === 'function') {
        const ccRows = await manager.query(
          `SELECT id FROM "cost_centers" WHERE code = $1 LIMIT 1`,
          [ccCode],
        );
        if (ccRows && ccRows.length > 0) costCenterId = ccRows[0].id;
      }
    }
    const businessUnitId = spj.businessUnitId;
    const profitCenterId = spj.profitCenterId;

    const lines: any[] = [];

    // --- SISI DEBIT ---
    const netCashDesk = Number(
      MoneyHelper.sub(settlement.totalCashReceived, settlement.totalCashPaid),
    );

    // Hitung proporsi Kas Tunai vs Bank Transfer yang diterima
    let totalCashReceivedPart = 0;
    let totalBankReceivedPart = 0;

    // Dari Remittances
    if (
      summary.kantong2Revenue.remittances &&
      summary.kantong2Revenue.remittances.length > 0
    ) {
      for (const rem of summary.kantong2Revenue.remittances) {
        if (rem.paymentMethod === RemittancePaymentMethod.BANK_TRANSFER) {
          totalBankReceivedPart = Number(
            MoneyHelper.add(totalBankReceivedPart, rem.amount),
          );
        } else {
          totalCashReceivedPart = Number(
            MoneyHelper.add(totalCashReceivedPart, rem.amount),
          );
        }
      }
    }

    // Dari UJ Returns
    if (
      summary.kantong1Uj.totalReturned &&
      Number(summary.kantong1Uj.totalReturned) > 0
    ) {
      if (isBank && !cashAccount) {
        totalBankReceivedPart = Number(
          MoneyHelper.add(
            totalBankReceivedPart,
            summary.kantong1Uj.totalCashReturned || 0,
          ),
        );
      } else {
        totalCashReceivedPart = Number(
          MoneyHelper.add(
            totalCashReceivedPart,
            summary.kantong1Uj.totalCashReturned || 0,
          ),
        );
      }
    }

    // Fallback jika tidak ada data detail per metode
    if (
      totalCashReceivedPart === 0 &&
      totalBankReceivedPart === 0 &&
      settlement.totalCashReceived > 0
    ) {
      if (isBank) {
        totalBankReceivedPart = Number(settlement.totalCashReceived);
      } else {
        totalCashReceivedPart = Number(settlement.totalCashReceived);
      }
    }

    // Kas Tunai Bersih (setelah dikurangi hak kru dibayar tunai dari laci)
    const netCashPool = Number(
      MoneyHelper.sub(totalCashReceivedPart, settlement.totalCashPaid),
    );

    // 1. Debit Akun Kas Pool jika kas fisik laci bertambah
    if (MoneyHelper.isGreaterThan(netCashPool, 0)) {
      const poolGl = cashAccount?.accountId
        ? (await this.accountRepo.findOne({
            where: { id: cashAccount.accountId },
          })) || kasPoolAcc
        : accountMap.get('11101') || kasPoolAcc;

      lines.push({
        accountId: poolGl.id,
        debit: netCashPool,
        credit: 0,
        description: `Penerimaan kas fisik meja kasir SPJ ${spj.spjNo} (${settlement.bkmNo || 'BKM'})`,
        tripId: spj.id,
        vehicleId: spj.vehicleId,
        businessUnitId,
        profitCenterId,
        costCenterId,
      });
    }

    // 2. Debit Akun Bank jika ada transfer non-tunai masuk
    if (MoneyHelper.isGreaterThan(totalBankReceivedPart, 0)) {
      const bankGl = bankAccount?.accountId
        ? (await this.accountRepo.findOne({
            where: { id: bankAccount.accountId },
          })) || kasPoolAcc
        : accountMap.get('11121') || kasPoolAcc;

      lines.push({
        accountId: bankGl.id,
        debit: totalBankReceivedPart,
        credit: 0,
        description: `Penerimaan transfer rekening ${receivingAccountName} SPJ ${spj.spjNo} (${settlement.bkmNo || 'BKM'})${transferReference ? ' - Ref: ' + transferReference : ''}`,
        tripId: spj.id,
        vehicleId: spj.vehicleId,
        businessUnitId,
        profitCenterId,
        costCenterId,
      });
    }

    // 3. Fallback jika netCashDesk bertambah tetapi belum masuk baris debit manapun
    if (
      totalCashReceivedPart === 0 &&
      totalBankReceivedPart === 0 &&
      MoneyHelper.isGreaterThan(netCashDesk, 0)
    ) {
      lines.push({
        accountId: kasPoolAcc.id,
        debit: netCashDesk,
        credit: 0,
        description: isBank
          ? `Penerimaan transfer rekening ${receivingAccountName} SPJ ${spj.spjNo} (${settlement.bkmNo || 'BKM'})${transferReference ? ' - Ref: ' + transferReference : ''}`
          : `Penerimaan kas fisik meja kasir SPJ ${spj.spjNo} (${settlement.bkmNo || 'BKM'})`,
        tripId: spj.id,
        vehicleId: spj.vehicleId,
        businessUnitId,
        profitCenterId,
        costCenterId,
      });
    }

    for (const exp of summary.kantong1Uj.breakdownExpenses) {
      let acc = bbmAcc;
      if (exp.type === SpjExpenseType.FUEL) {
        acc = bbmAcc;
      } else if (exp.type === SpjExpenseType.RESTAURANT_MEAL_SERVICE) {
        acc = rmAcc || bbmAcc;
      } else if (exp.type === SpjExpenseType.TOLL) {
        acc = tolAcc || bbmAcc;
      } else if (
        exp.type === SpjExpenseType.PARKING ||
        exp.type === SpjExpenseType.PARKING_TOURISM ||
        exp.type === SpjExpenseType.RETRIBUTION
      ) {
        acc = parkirAcc || bbmAcc;
      } else if (exp.type === SpjExpenseType.CREW_LODGING) {
        acc = lodgingAcc || parkirAcc || bbmAcc;
      } else if (exp.type === SpjExpenseType.COORDINATOR_FEE) {
        acc = korlapAcc || bbmAcc;
      } else if (exp.type === SpjExpenseType.EMERGENCY_REPAIR) {
        acc = banAcc || repairAcc || bbmAcc;
      } else if (exp.type === SpjExpenseType.TOWING) {
        acc = repairAcc || bbmAcc;
      } else if (exp.type === SpjExpenseType.OTHER) {
        acc = cuciAcc || parkirAcc || bbmAcc;
      }

      if (acc) {
        lines.push({
          accountId: acc.id,
          debit: exp.amount,
          credit: 0,
          description: `${exp.type} operasional SPJ ${spj.spjNo}${exp.notes ? ' - ' + exp.notes : ''}`,
          tripId: spj.id,
          vehicleId: spj.vehicleId,
          businessUnitId,
          profitCenterId,
          costCenterId,
        });
      }
    }

    // Alokasi transfer saldo UJ ke SPJ Pengganti saat breakdown armada
    const totalRolloverReturned = summary.kantong1Uj.totalRolloverReturned || 0;
    if (ujAcc && MoneyHelper.isGreaterThan(totalRolloverReturned, 0)) {
      lines.push({
        accountId: ujAcc.id,
        debit: totalRolloverReturned,
        credit: 0,
        description: `Alokasi estafet rollover sisa UJ SPJ ${spj.spjNo} ke SPJ pengganti`,
        tripId: spj.id,
        vehicleId: spj.vehicleId,
        businessUnitId,
        profitCenterId,
        costCenterId,
      });
    }

    // Tambahkan Beban Kompensasi Kru yang dibayarkan tunai oleh kasir meja garasi
    if (
      MoneyHelper.isGreaterThan(settlement.totalCashPaid, 0) &&
      summary.cashDesk.pendingMealPayments
    ) {
      for (const pay of summary.cashDesk.pendingMealPayments) {
        let acc = accountMap.get('53101'); // Default Uang Makan Kru
        if (pay.paymentCategory === CrewMealPaymentCategory.TRIP_INCENTIVE) {
          acc = accountMap.get('53102') || acc;
        } else if (
          pay.paymentCategory === CrewMealPaymentCategory.FULL_SEAT_BONUS
        ) {
          acc = accountMap.get('53103') || acc;
        } else if (
          pay.paymentCategory === CrewMealPaymentCategory.CARGO_COMMISSION
        ) {
          acc = accountMap.get('53104') || acc;
        } else if (
          pay.paymentCategory === CrewMealPaymentCategory.PERPAL_ALLOWANCE ||
          pay.paymentCategory === CrewMealPaymentCategory.HOTEL_ALLOWANCE
        ) {
          acc = accountMap.get('52106') || acc;
        }

        if (acc && MoneyHelper.isGreaterThan(pay.amount, 0)) {
          lines.push({
            accountId: acc.id,
            debit: Number(pay.amount),
            credit: 0,
            description: `${acc.name} - ${pay.crew?.name || 'Kru'} (${pay.paymentCategory}) SPJ ${spj.spjNo}`,
            tripId: spj.id,
            vehicleId: spj.vehicleId,
            businessUnitId,
            profitCenterId,
            costCenterId,
          });
        }
      }
    }

    // Akrual Kompensasi Kru yang belum dibayar tunai di kasir meja garasi (akan ditransfer via Bank Payroll)
    const unpaidCrewPayments =
      manager && typeof manager.find === 'function'
        ? await manager.find(CrewMealPaymentEntity, {
            where: {
              spjId: spj.id,
              status: CrewMealPaymentStatus.PENDING,
            },
            relations: ['crew'],
          })
        : [];

    const utangKruAcc = accountMap.get('23101');
    let totalUnpaidCrew = 0;

    for (const pay of unpaidCrewPayments) {
      const pAmt = Number(pay.amount);
      if (pAmt > 0) {
        let acc = accountMap.get('53101'); // Default Uang Makan Kru
        if (pay.paymentCategory === CrewMealPaymentCategory.TRIP_INCENTIVE) {
          acc = accountMap.get('53102') || acc;
        } else if (
          pay.paymentCategory === CrewMealPaymentCategory.FULL_SEAT_BONUS
        ) {
          acc = accountMap.get('53103') || acc;
        } else if (
          pay.paymentCategory === CrewMealPaymentCategory.CARGO_COMMISSION
        ) {
          acc = accountMap.get('53104') || acc;
        } else if (
          pay.paymentCategory === CrewMealPaymentCategory.PERPAL_ALLOWANCE ||
          pay.paymentCategory === CrewMealPaymentCategory.HOTEL_ALLOWANCE
        ) {
          acc = accountMap.get('52106') || acc;
        }

        if (acc) {
          lines.push({
            accountId: acc.id,
            debit: pAmt,
            credit: 0,
            description: `Akrual ${acc.name} - ${pay.crew?.name || 'Kru'} (${pay.paymentCategory}) SPJ ${spj.spjNo}`,
            tripId: spj.id,
            vehicleId: spj.vehicleId,
            businessUnitId,
            profitCenterId,
            costCenterId,
          });
          totalUnpaidCrew = Number(MoneyHelper.add(totalUnpaidCrew, pAmt));
        }
      }
    }

    if (utangKruAcc && totalUnpaidCrew > 0) {
      lines.push({
        accountId: utangKruAcc.id,
        debit: 0,
        credit: totalUnpaidCrew,
        description: `Akrual Utang Kompensasi & Hak Kru Operasional SPJ ${spj.spjNo}`,
        tripId: spj.id,
        vehicleId: spj.vehicleId,
        businessUnitId,
        profitCenterId,
        costCenterId,
      });
    }

    // --- SISI KREDIT ---
    if (MoneyHelper.isGreaterThan(settlement.totalUjDisbursed, 0)) {
      lines.push({
        accountId: ujAcc.id,
        debit: 0,
        credit: settlement.totalUjDisbursed,
        description: `Pelunasan tuntas Uang Jalan SPJ ${spj.spjNo}`,
        tripId: spj.id,
        vehicleId: spj.vehicleId,
        businessUnitId,
        profitCenterId,
        costCenterId,
      });
    }

    let totalDirectTiketRev = 0;
    let totalCharterRev = 0;
    let totalAgentTiketPiutangSettled = 0;
    let totalKargoRev = 0;

    for (const decl of summary.kantong2Revenue.breakdownDeclarations) {
      if ((decl as any).isCashHeldByCrew === false) {
        // Uang fisik tidak dipegang kru (sudah transfer bank / tempo AR), tidak disetor kasir
        continue;
      }

      if (decl.type.includes('CARGO')) {
        totalKargoRev = Number(MoneyHelper.add(totalKargoRev, decl.amount));
      } else if (decl.type === 'CHARTER_CASH') {
        totalCharterRev = Number(MoneyHelper.add(totalCharterRev, decl.amount));
      } else if (
        (decl as any).hasJournal ||
        decl.type === 'TICKET_AGENT' ||
        decl.type === 'AGENT_DEPOSIT'
      ) {
        // Tiket agen yang sudah terbentuk jurnal piutangnya: Kasir mengkredit Piutang Agen (12103)
        totalAgentTiketPiutangSettled = Number(
          MoneyHelper.add(totalAgentTiketPiutangSettled, decl.amount),
        );
      } else {
        totalDirectTiketRev = Number(
          MoneyHelper.add(totalDirectTiketRev, decl.amount),
        );
      }
    }

    if (tiketAcc && MoneyHelper.isGreaterThan(totalDirectTiketRev, 0)) {
      lines.push({
        accountId: tiketAcc.id,
        debit: 0,
        credit: totalDirectTiketRev,
        description: `Pendapatan tiket kas tunai perjalanan SPJ ${spj.spjNo}`,
        tripId: spj.id,
        vehicleId: spj.vehicleId,
        businessUnitId,
        profitCenterId,
        costCenterId,
      });
    }

    if (charterAcc && MoneyHelper.isGreaterThan(totalCharterRev, 0)) {
      lines.push({
        accountId: charterAcc.id,
        debit: 0,
        credit: totalCharterRev,
        description: `Penerimaan kas pelunasan sewa bus pariwisata SPJ ${spj.spjNo}`,
        tripId: spj.id,
        vehicleId: spj.vehicleId,
        businessUnitId,
        profitCenterId,
        costCenterId,
      });
    }

    const piutangAgenOfflineAcc = accountMap.get('12103');
    if (
      piutangAgenOfflineAcc &&
      MoneyHelper.isGreaterThan(totalAgentTiketPiutangSettled, 0)
    ) {
      lines.push({
        accountId: piutangAgenOfflineAcc.id,
        debit: 0,
        credit: totalAgentTiketPiutangSettled,
        description: `Pelunasan setoran kas tiket agen offline SPJ ${spj.spjNo}`,
        tripId: spj.id,
        vehicleId: spj.vehicleId,
        businessUnitId,
        profitCenterId,
        costCenterId,
      });
    }

    if (kargoAcc && MoneyHelper.isGreaterThan(totalKargoRev, 0)) {
      lines.push({
        accountId: kargoAcc.id,
        debit: 0,
        credit: totalKargoRev,
        description: `Pendapatan paket kargo bagasi SPJ ${spj.spjNo}`,
        tripId: spj.id,
        vehicleId: spj.vehicleId,
        businessUnitId,
        profitCenterId,
        costCenterId,
      });
    }

    if (MoneyHelper.isLessThan(netCashDesk, 0)) {
      lines.push({
        accountId: kasPoolAcc.id,
        debit: 0,
        credit: Math.abs(netCashDesk),
        description: `Pengeluaran kas fisik meja kasir SPJ ${spj.spjNo} (${settlement.bkkNo || 'BKK'})`,
        tripId: spj.id,
        vehicleId: spj.vehicleId,
        businessUnitId,
        profitCenterId,
        costCenterId,
      });
    }

    const effectiveJournalDate =
      explicitJournalDate ||
      (spj.operationallyCompletedAt
        ? new Date(spj.operationallyCompletedAt).toISOString().split('T')[0]
        : spj.issuedAt
          ? new Date(spj.issuedAt).toISOString().split('T')[0]
          : new Date().toISOString().split('T')[0]);

    return this.accountingPostingService.postJournal(
      {
        journalDate: effectiveJournalDate,
        sourceType: JournalSourceType.SETTLEMENT,
        sourceId: settlement.id,
        description: `Rekonsiliasi Kasir & Settlement SPJ ${spj.spjNo} (${settlement.settlementNo})`,
        lines,
      },
      actorId,
      manager,
    );
  }

  /**
   * Kemerdekaan Tutup Buku Bulanan (Period Closing Unblocked - Akun Penampung 11999)
   */
  async postUnblockedPendingSettlement(
    settlementId: string,
    actorId: string,
  ): Promise<CrewCashSettlementEntity> {
    return this.dataSource.transaction(async (manager) => {
      const settlement = await manager.findOne<CrewCashSettlementEntity>(
        CrewCashSettlementEntity,
        {
          where: { id: settlementId },
          relations: ['spj', 'spj.vehicle'],
        },
      );

      if (!settlement) {
        throw new NotFoundException(
          `Settlement '${settlementId}' tidak ditemukan.`,
        );
      }

      if (settlement.status === CrewCashSettlementStatus.VERIFIED) {
        throw new BadRequestException('Settlement ini sudah terverifikasi.');
      }

      const account11999 = await this.accountRepo.findOne({
        where: { code: '11999' },
      });
      const kasPoolAcc = await this.accountRepo.findOne({
        where: { code: '11101' },
      });

      if (!account11999 || !kasPoolAcc) {
        throw new BadRequestException(
          'Akun penampung 11999 atau 11101 tidak ditemukan dalam COA.',
        );
      }

      let costCenterId = settlement.spj?.costCenterId;
      if (!costCenterId && settlement.spj) {
        const ccCode =
          settlement.spj.serviceType === TripServiceType.AKAP
            ? 'CC-OPS-AKAP'
            : 'CC-OPS-WISATA';
        if (typeof manager?.query === 'function') {
          const ccRows = await manager.query(
            `SELECT id FROM "cost_centers" WHERE code = $1 LIMIT 1`,
            [ccCode],
          );
          if (ccRows && ccRows.length > 0) costCenterId = ccRows[0].id;
        }
      }
      const businessUnitId = settlement.spj?.businessUnitId;
      const profitCenterId = settlement.spj?.profitCenterId;

      const diff = settlement.ujBalance || settlement.revenueBalance || 0;

      const lines = [
        {
          accountId: kasPoolAcc.id,
          debit: settlement.totalCashReceived,
          credit: 0,
          description: `Kas fisik riil diterima kasir pool SPJ ${settlement.spj?.spjNo}`,
          tripId: settlement.spj?.id,
          vehicleId: settlement.spj?.vehicleId,
          businessUnitId,
          profitCenterId,
          costCenterId,
        },
        {
          accountId: account11999.id,
          debit: diff,
          credit: 0,
          description: `Selisih kas operasional sementara dalam investigasi (Unblock Tutup Buku Bulanan)`,
          tripId: settlement.spj?.id,
          vehicleId: settlement.spj?.vehicleId,
          businessUnitId,
          profitCenterId,
          costCenterId,
        },
        {
          accountId: kasPoolAcc.id,
          debit: 0,
          credit: Number(MoneyHelper.add(settlement.totalCashReceived, diff)),
          description: `Kliring alokasi penerimaan SPJ ${settlement.spj?.spjNo}`,
          tripId: settlement.spj?.id,
          vehicleId: settlement.spj?.vehicleId,
          businessUnitId,
          profitCenterId,
          costCenterId,
        },
      ];

      const journal = await this.accountingPostingService.postJournal(
        {
          journalDate: new Date().toISOString().split('T')[0],
          sourceType: JournalSourceType.SETTLEMENT,
          sourceId: settlement.id,
          description: `Posting Penampung Selisih 11999 Unblocked Tutup Buku SPJ ${settlement.spj?.spjNo}`,
          lines,
        },
        actorId,
        manager,
      );

      settlement.journalEntryId = journal.id;
      settlement.notes =
        (settlement.notes || '') +
        ' | Selisih ditampung sementara di akun 11999 untuk unblock tutup buku bulanan.';
      await manager.save(settlement);

      return settlement;
    });
  }

  private getPeriodKey(date: Date): string {
    const yy = String(date.getFullYear()).slice(-2);
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    return `${yy}${mm}`;
  }
}
