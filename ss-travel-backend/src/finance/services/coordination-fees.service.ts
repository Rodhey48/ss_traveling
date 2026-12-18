import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, Not, DataSource } from 'typeorm';
import {
  SpjEntity,
  SpjLegEntity,
  AccountEntity,
  CashAccountEntity,
  BankAccountEntity,
  JournalSourceType,
  SpjOperationalStatus,
  SpjFinancialStatus,
  SpjRevenueDeclarationType,
  AccountingEventEntity,
} from '../../@models';
import { CoordinatorEntity } from '../../@models/master-rules/coordinator.entity';
import { CoordinatorFeeRuleEntity } from '../../@models/master-rules/coordinator-fee-rule.entity';
import {
  SpjCoordinationFeeEntity,
  SpjCoordinationFeeStatus,
} from '../../@models/trips/spj-coordination-fee.entity';
import {
  CoordinationFeeBatchEntity,
  CoordinationFeeBatchStatus,
} from '../../@models/finance/coordination-fee-batch.entity';
import { AccountingPostingService } from './accounting-posting.service';
import { DocumentSequenceService } from './document-sequence.service';
import { JournalReversalService } from './journal-reversal.service';
import { MoneyHelper } from '../../@common/helpers/money.helper';
import {
  CreateCoordinationFeeBatchDto,
  CoordinationFeeFilterDto,
  UpdateCoordinatorFeeRuleDto,
} from '../../@dto/finance/coordination-fee.dto';

@Injectable()
export class CoordinationFeesService {
  constructor(
    @InjectRepository(SpjEntity)
    private readonly spjRepo: Repository<SpjEntity>,

    @InjectRepository(SpjLegEntity)
    private readonly legRepo: Repository<SpjLegEntity>,

    @InjectRepository(CoordinatorEntity)
    private readonly coordinatorRepo: Repository<CoordinatorEntity>,

    @InjectRepository(CoordinatorFeeRuleEntity)
    private readonly ruleRepo: Repository<CoordinatorFeeRuleEntity>,

    @InjectRepository(SpjCoordinationFeeEntity)
    private readonly spjFeeRepo: Repository<SpjCoordinationFeeEntity>,

    @InjectRepository(CoordinationFeeBatchEntity)
    private readonly batchRepo: Repository<CoordinationFeeBatchEntity>,

    @InjectRepository(AccountEntity)
    private readonly accountRepo: Repository<AccountEntity>,

    @InjectRepository(CashAccountEntity)
    private readonly cashAccountRepo: Repository<CashAccountEntity>,

    @InjectRepository(BankAccountEntity)
    private readonly bankAccountRepo: Repository<BankAccountEntity>,

    private readonly accountingPostingService: AccountingPostingService,
    private readonly sequenceService: DocumentSequenceService,
    private readonly journalReversalService: JournalReversalService,
    private readonly dataSource: DataSource,
  ) {}

  /**
   * Menghitung dan menyinkronkan kewajiban Uang Koordinasi Lapangan atas SPJ
   * (Diakui sebagai Beban 52105 vs Utang 22102)
   */
  async syncSpjCoordinationFees(
    spjId: string,
    userId?: string,
    explicitJournalDate?: string,
    allowSettled = false,
  ): Promise<SpjCoordinationFeeEntity[]> {
    const spj = await this.spjRepo.findOne({
      where: { id: spjId },
      relations: [
        'legs',
        'revenueDeclarations',
        'revenueDeclarations.agent',
        'coordinationFees',
      ],
    });

    if (!spj) {
      throw new NotFoundException(`SPJ ID '${spjId}' tidak ditemukan.`);
    }

    if (!allowSettled && spj.financialStatus === SpjFinancialStatus.SETTLED) {
      throw new BadRequestException(
        'Tidak dapat menyinkronkan fee koordinasi pada SPJ yang sudah selesai direkonsiliasi (SETTLED).',
      );
    }

    if (!spj.legs || spj.legs.length === 0) {
      return [];
    }

    const rules = await this.ruleRepo.find({
      where: spj.companyId
        ? { companyId: spj.companyId, isActive: true }
        : { isActive: true },
      relations: ['coordinator', 'coordinatorUser'],
    });

    const ruleFallback = rules.find(
      (r) => r.origin === 'ALL' && r.destination === 'ALL',
    );

    const accounts = await this.accountRepo.find({
      where: { code: In(['52105', '22102']) },
    });
    const accMap = new Map<string, AccountEntity>();
    for (const a of accounts) {
      accMap.set(a.code, a);
    }

    const expenseAcc = accMap.get('52105');
    const payableAcc = accMap.get('22102');

    const effectiveJournalDate =
      explicitJournalDate ||
      (spj.operationallyCompletedAt
        ? new Date(spj.operationallyCompletedAt).toISOString().split('T')[0]
        : spj.issuedAt
          ? new Date(spj.issuedAt).toISOString().split('T')[0]
          : new Date().toISOString().split('T')[0]);

    const result: SpjCoordinationFeeEntity[] = [];

    for (const leg of spj.legs) {
      let rule = spj.routeId
        ? rules.find((r) => r.routeId === spj.routeId)
        : null;
      if (!rule) {
        rule = rules.find(
          (r) =>
            r.origin.toUpperCase() === leg.origin.toUpperCase() &&
            r.destination.toUpperCase() === leg.destination.toUpperCase(),
        );
      }
      // Fallback 1: Pencocokan parsial / koridor kota (misal 'KM 214 Tol Cipali' / 'Ciputat' -> JAKARTA, 'Terminal Giwangan' -> YOGYAKARTA)
      if (!rule) {
        const legOrig = (leg.origin || '').toUpperCase();
        const legDest = (leg.destination || '').toUpperCase();
        rule = rules.find((r) => {
          const rOrig = r.origin.toUpperCase();
          const rDest = r.destination.toUpperCase();
          const origMatches =
            legOrig.includes(rOrig) ||
            rOrig.includes(legOrig) ||
            (rOrig === 'JAKARTA' &&
              (legOrig.includes('CIPALI') ||
                legOrig.includes('CIPUTAT') ||
                legOrig.includes('TANGERANG') ||
                legOrig.includes('BEKASI')));
          const destMatches =
            legDest.includes(rDest) ||
            rDest.includes(legDest) ||
            (rDest === 'YOGYAKARTA' &&
              (legDest.includes('GIWANGAN') ||
                legDest.includes('JOGJA') ||
                legDest.includes('MAGELANG')));
          return origMatches && destMatches;
        });
      }
      // Fallback 2: Pencocokan rute induk SPJ
      if (!rule && spj.route) {
        const rOrig = (spj.route.origin || '').toUpperCase();
        const rDest = (spj.route.destination || '').toUpperCase();
        rule = rules.find(
          (r) =>
            rOrig.includes(r.origin.toUpperCase()) &&
            rDest.includes(r.destination.toUpperCase()),
        );
      }
      if (!rule) {
        rule = ruleFallback;
      }

      const feePerPax = rule?.feePerPax || 10000;

      // Cari apakah sudah ada entitas koordinasi fee untuk leg ini
      let feeEntity = await this.spjFeeRepo.findOne({
        where: {
          spjId,
          spjLegId: leg.id,
        },
      });

      // Update coordinator jika sebelumnya belum terisi
      if (feeEntity && !feeEntity.coordinatorId && rule?.coordinatorId) {
        feeEntity.coordinatorId = rule.coordinatorId;
        feeEntity.coordinatorUserId = rule.coordinatorUserId;
      }

      // Filter deklarasi tiket riil pada leg ini (atau leg keberangkatan awal jika belum terikat)
      const legTicketDeclarations = (spj.revenueDeclarations || []).filter(
        (r) => {
          const hasTickets = Number(r.ticketCount) > 0;
          const isTicketType =
            r.declarationType === SpjRevenueDeclarationType.TICKET_CASH ||
            r.declarationType === SpjRevenueDeclarationType.TICKET_AGENT ||
            r.declarationType === SpjRevenueDeclarationType.AGENT_DEPOSIT ||
            hasTickets;

          if (!isTicketType) return false;

          if (r.spjLegId) {
            return r.spjLegId === leg.id;
          }
          return spj.legs?.[0]?.id === leg.id;
        },
      );

      let ticketCount = legTicketDeclarations.reduce(
        (acc, r) => acc + (Number(r.ticketCount) || 0),
        0,
      );

      // Jika tidak ada deklarasi pendapatan tiket sama sekali pada SPJ ini, baru fallback ke passengerCount leg
      if (
        ticketCount === 0 &&
        (!spj.revenueDeclarations || spj.revenueDeclarations.length === 0)
      ) {
        ticketCount = leg.passengerCount || 0;
      }

      // JIKA TIKET 0 (misal leg arah sebaliknya belum ada tiket yang terjual):
      if (ticketCount <= 0) {
        if (feeEntity && feeEntity.status === SpjCoordinationFeeStatus.UNPAID) {
          if (feeEntity.journalId) {
            try {
              await this.journalReversalService.reverseJournal(
                feeEntity.journalId,
                {
                  reason: `Pembatalan Akrual Uang Koordinasi Rute ${leg.origin}-${leg.destination} (0 Tiket Terjual) SPJ ${spj.spjNo}`,
                },
                userId,
                undefined,
                true,
              );
            } catch (err) {
              console.error(
                'Error reversing coordination fee journal on zero tickets:',
                err,
              );
            }
          }
          await this.spjFeeRepo.remove(feeEntity);
        }
        continue;
      }

      const totalFee = Number(
        MoneyHelper.mul(MoneyHelper.toAmount(feePerPax), ticketCount),
      );

      // Rincian saluran tiket untuk dasar hitung transparan
      const cashPax = legTicketDeclarations
        .filter(
          (r) =>
            r.settlementType === 'CASH_TO_CREW' ||
            r.declarationType === SpjRevenueDeclarationType.TICKET_CASH,
        )
        .reduce((sum, r) => sum + (Number(r.ticketCount) || 0), 0);

      const bankPax = legTicketDeclarations
        .filter(
          (r) =>
            r.settlementType === 'BANK_TRANSFER' ||
            (r.declarationType === SpjRevenueDeclarationType.TICKET_AGENT &&
              r.settlementType !== 'CASH_TO_CREW'),
        )
        .reduce((sum, r) => sum + (Number(r.ticketCount) || 0), 0);

      const channelDetails: string[] = [];
      if (cashPax > 0) channelDetails.push(`${cashPax} Tunai`);
      if (bankPax > 0) {
        const agentNames = Array.from(
          new Set(
            legTicketDeclarations
              .filter(
                (r) => r.settlementType === 'BANK_TRANSFER' && r.agent?.name,
              )
              .map((r) => r.agent?.name),
          ),
        );
        const agentSuffix =
          agentNames.length > 0 ? ` (${agentNames.join(', ')})` : '';
        channelDetails.push(`${bankPax} Transfer Bank${agentSuffix}`);
      }
      const breakdownText =
        channelDetails.length > 0
          ? channelDetails.join(' + ')
          : `${ticketCount} Tiket`;
      const notes = `Dasar Hitung: ${ticketCount} Pax (${breakdownText}) × Rp ${feePerPax.toLocaleString('id-ID')} = Rp ${totalFee.toLocaleString('id-ID')} | Rute ${leg.origin} ➔ ${leg.destination}`;

      // Titik Beku (Freeze Point) Jurnal GL:
      // Hanya diposting ke Buku Besar jika perjalanan sudah selesai (COMPLETED).
      // Selama IN_PROGRESS, tagihan dihitung dinamis di tabel tanpa mempolusi GL dengan multi-reversal.
      const isTripFinalized =
        spj.operationalStatus === SpjOperationalStatus.COMPLETED;

      if (!feeEntity) {
        feeEntity = this.spjFeeRepo.create({
          companyId: spj.companyId,
          spjId,
          spjLegId: leg.id,
          origin: leg.origin,
          destination: leg.destination,
          ticketCount,
          feePerPax,
          totalFee,
          coordinatorId: rule?.coordinatorId,
          coordinatorUserId: rule?.coordinatorUserId,
          status: SpjCoordinationFeeStatus.UNPAID,
          notes,
        });
      } else {
        // Jika perjalanan sudah final, tagihan UNPAID, nominal berubah, dan ada jurnal lama:
        // Balikkan jurnal lama secara otomatis agar GL tetap sinkron
        if (
          isTripFinalized &&
          feeEntity.status === SpjCoordinationFeeStatus.UNPAID &&
          feeEntity.journalId &&
          Number(feeEntity.totalFee) !== totalFee
        ) {
          try {
            await this.journalReversalService.reverseJournal(
              feeEntity.journalId,
              {
                reason: `Revisi Uang Koordinasi SPJ ${spj.spjNo} dari ${feeEntity.ticketCount} Pax (Rp ${Number(feeEntity.totalFee).toLocaleString('id-ID')}) ke ${ticketCount} Pax (Rp ${totalFee.toLocaleString('id-ID')})`,
              },
              userId,
              undefined,
              true, // allowOperationalReversal
            );
            feeEntity.journalId = undefined;
          } catch (revErr) {
            console.error(
              'Error reversing outdated coordination fee accrual journal:',
              revErr,
            );
          }
        }

        feeEntity.origin = leg.origin;
        feeEntity.destination = leg.destination;
        feeEntity.ticketCount = ticketCount;
        feeEntity.feePerPax = feePerPax;
        feeEntity.totalFee = totalFee;
        feeEntity.notes = notes;
        if (rule?.coordinatorId) {
          feeEntity.coordinatorId = rule.coordinatorId;
        }
        if (rule?.coordinatorUserId) {
          feeEntity.coordinatorUserId = rule.coordinatorUserId;
        }
      }

      // Otomasi Jurnal Akrual Beban Koordinasi Lapangan (Matching Principle)
      // Hanya dijalankan jika trip sudah COMPLETED / SETTLED
      if (
        isTripFinalized &&
        totalFee > 0 &&
        !feeEntity.journalId &&
        expenseAcc &&
        payableAcc
      ) {
        try {
          const jv = await this.accountingPostingService.postJournal(
            {
              journalDate: effectiveJournalDate,
              sourceType: JournalSourceType.SPJ,
              sourceId: spj.id,
              description: `Akrual Beban Koordinasi Lapangan (${ticketCount} Pax @ Rp ${feePerPax.toLocaleString('id-ID')}) SPJ ${spj.spjNo}`,
              lines: [
                {
                  accountId: expenseAcc.id,
                  debit: totalFee,
                  credit: 0,
                  description: `Beban Koordinasi Lapangan Rute ${leg.origin}-${leg.destination} SPJ ${spj.spjNo}`,
                  tripId: spj.id,
                  vehicleId: spj.vehicleId,
                  businessUnitId: spj.businessUnitId,
                  profitCenterId: spj.profitCenterId,
                  costCenterId: spj.costCenterId,
                },
                {
                  accountId: payableAcc.id,
                  debit: 0,
                  credit: totalFee,
                  description: `Utang Koordinasi Lapangan Rute ${leg.origin}-${leg.destination} SPJ ${spj.spjNo}`,
                  tripId: spj.id,
                  vehicleId: spj.vehicleId,
                  businessUnitId: spj.businessUnitId,
                  profitCenterId: spj.profitCenterId,
                  costCenterId: spj.costCenterId,
                },
              ],
              idempotencyKey: `SPJ-KOR-ACCRUAL-${spj.id}-${leg.id}-${Date.now()}`,
            },
            userId,
          );
          feeEntity.journalId = jv.id;
        } catch (err) {
          console.error('Error posting coordination fee accrual journal:', err);
        }
      }

      await this.spjFeeRepo.save(feeEntity);
      result.push(feeEntity);
    }

    const activeFeeIds = result.map((r) => r.id);
    if (activeFeeIds.length > 0) {
      const obsoleteFees = await this.spjFeeRepo.find({
        where: {
          spjId,
          id: Not(In(activeFeeIds)),
          status: SpjCoordinationFeeStatus.UNPAID,
        },
      });

      for (const obs of obsoleteFees) {
        if (obs.journalId) {
          try {
            await this.journalReversalService.reverseJournal(
              obs.journalId,
              {
                reason: `Pembersihan Akrual Uang Koordinasi Obsolete SPJ ${spj.spjNo}`,
              },
              userId,
            );
          } catch (err) {
            console.error('Error reversing obsolete fee journal:', err);
          }
        }
        await this.spjFeeRepo.remove(obs);
      }
    }

    return this.getSpjCoordinationFees(spjId);
  }

  /**
   * Menghapus kewajiban koordinasi secara manual dan membatalkan jurnal akrualnya
   */
  async deleteCoordinationFee(feeId: string, userId: string): Promise<boolean> {
    const fee = await this.spjFeeRepo.findOne({
      where: { id: feeId },
      relations: ['spj'],
    });

    if (!fee) {
      throw new NotFoundException(
        `Data fee koordinasi '${feeId}' tidak ditemukan.`,
      );
    }

    if (fee.spj?.financialStatus === SpjFinancialStatus.SETTLED) {
      throw new BadRequestException(
        'Tidak dapat menghapus fee koordinasi pada SPJ yang sudah selesai direkonsiliasi (SETTLED).',
      );
    }

    if (fee.status === SpjCoordinationFeeStatus.PAID) {
      throw new BadRequestException(
        'Kewajiban koordinasi yang sudah lunas ditransfer gelondongan tidak dapat dihapus.',
      );
    }

    if (fee.journalId) {
      try {
        await this.journalReversalService.reverseJournal(
          fee.journalId,
          {
            reason: `Penghapusan Manual Uang Koordinasi Rute ${fee.origin}-${fee.destination} SPJ ${fee.spj?.spjNo || '-'}`,
          },
          userId,
        );
      } catch (err) {
        console.error(
          'Error reversing coordination fee journal on manual delete:',
          err,
        );
      }
    }

    await this.spjFeeRepo.remove(fee);
    return true;
  }

  /**
   * Mengambil seluruh rincian uang koordinasi pada 1 SPJ
   */
  async getSpjCoordinationFees(
    spjId: string,
  ): Promise<SpjCoordinationFeeEntity[]> {
    return this.spjFeeRepo.find({
      where: { spjId },
      relations: [
        'spjLeg',
        'settlementBatch',
        'settlementBatch.journal',
        'coordinator',
        'coordinatorUser',
        'journal',
        'spj',
        'spj.revenueDeclarations',
        'spj.revenueDeclarations.agent',
      ],
      order: { createdAt: 'ASC' },
    });
  }

  /**
   * Mengambil daftar seluruh SPJ yang belum dibayar koordinasinya (Siap Bayar Gelondongan)
   */
  async getPendingCoordinationFees(
    query?: CoordinationFeeFilterDto,
  ): Promise<SpjCoordinationFeeEntity[]> {
    const sortDirection = query?.sortDirection === 'ASC' ? 'ASC' : 'DESC';
    const qb = this.spjFeeRepo
      .createQueryBuilder('fee')
      .leftJoinAndSelect('fee.spj', 'spj')
      .leftJoinAndSelect('spj.vehicle', 'vehicle')
      .leftJoinAndSelect('fee.spjLeg', 'leg')
      .leftJoinAndSelect('fee.coordinator', 'coordinator')
      .leftJoinAndSelect('fee.coordinatorUser', 'coordinatorUser')
      .leftJoinAndSelect('fee.journal', 'journal')
      .leftJoinAndSelect('spj.revenueDeclarations', 'revenueDeclarations')
      .leftJoinAndSelect('revenueDeclarations.agent', 'agent')
      .where('fee.status = :status', {
        status: SpjCoordinationFeeStatus.UNPAID,
      })
      .andWhere('fee.total_fee > 0');

    if (query?.routeId) {
      qb.andWhere('spj.routeId = :routeId', { routeId: query.routeId });
    }

    if (query?.coordinatorId) {
      qb.andWhere(
        '(fee.coordinatorId = :coordinatorId OR coordinator.id = :coordinatorId)',
        {
          coordinatorId: query.coordinatorId,
        },
      );
    }

    if (query?.origin) {
      qb.andWhere('fee.origin ILIKE :origin', { origin: `%${query.origin}%` });
    }

    if (query?.destination) {
      qb.andWhere('fee.destination ILIKE :destination', {
        destination: `%${query.destination}%`,
      });
    }

    if (query?.search) {
      qb.andWhere(
        '(spj.spjNo ILIKE :search OR leg.origin ILIKE :search OR leg.destination ILIKE :search OR coordinator.name ILIKE :search OR coordinator.organizationName ILIKE :search OR coordinatorUser.name ILIKE :search)',
        { search: `%${query.search}%` },
      );
    }

    if (query?.dateFrom) {
      qb.andWhere('spj.issuedAt >= :dateFrom', {
        dateFrom: `${query.dateFrom}T00:00:00+07:00`,
      });
    }
    if (query?.dateTo) {
      const end = new Date(`${query.dateTo}T00:00:00.000Z`);
      end.setUTCDate(end.getUTCDate() + 1);
      qb.andWhere('spj.issuedAt < :dateToExclusive', {
        dateToExclusive: `${end.toISOString().slice(0, 10)}T00:00:00+07:00`,
      });
    }

    qb.orderBy('spj.issuedAt', sortDirection).addOrderBy(
      'fee.createdAt',
      sortDirection,
    );
    return qb.getMany();
  }

  /**
   * Membayar uang koordinasi beberapa SPJ secara GELONDONGAN (Bulk Transfer Settlement via Bank)
   */
  async createBatchSettlement(
    dto: CreateCoordinationFeeBatchDto,
    userId: string,
  ): Promise<CoordinationFeeBatchEntity> {
    if (!dto.spjCoordinationFeeIds || dto.spjCoordinationFeeIds.length === 0) {
      throw new BadRequestException(
        'Pilih minimal satu SPJ untuk dibayar gelondongan.',
      );
    }

    const fees = await this.spjFeeRepo.find({
      where: {
        id: In(dto.spjCoordinationFeeIds),
      },
      relations: ['spj', 'spjLeg', 'coordinator', 'coordinatorUser'],
    });

    if (fees.length === 0) {
      throw new BadRequestException(
        'Tidak ada kewajiban koordinasi valid yang siap dibayar.',
      );
    }

    if (dto.coordinatorId) {
      const hasDifferentCoordinator = fees.some(
        (f) => f.coordinatorId && f.coordinatorId !== dto.coordinatorId,
      );
      if (hasDifferentCoordinator) {
        throw new BadRequestException(
          'Seluruh kewajiban koordinasi yang dipilih dalam satu batch pembayaran harus berasal dari koordinator lapangan yang sama.',
        );
      }
    }

    // Jika seluruh fee ternyata sudah PAID dan sudah terikat settlementBatchId, kembalikan batch yang sudah ada (Idempotent response)
    const allPaid = fees.every(
      (f) => f.status === SpjCoordinationFeeStatus.PAID && f.settlementBatchId,
    );
    if (allPaid && fees[0].settlementBatchId) {
      return this.getBatchDetail(fees[0].settlementBatchId);
    }

    let targetCreditAccountId: string | undefined;
    let paymentSourceLabel = 'Bank/Kas';

    const bankAccount = await this.bankAccountRepo.findOne({
      where: { id: dto.bankAccountId },
      relations: ['account'],
    });

    if (bankAccount && bankAccount.accountId) {
      targetCreditAccountId = bankAccount.accountId;
      paymentSourceLabel = `Bank ${bankAccount.accountName || bankAccount.bankName}`;
    } else {
      const cashAccount = await this.cashAccountRepo.findOne({
        where: { id: dto.bankAccountId },
        relations: ['account'],
      });
      if (cashAccount && cashAccount.accountId) {
        targetCreditAccountId = cashAccount.accountId;
        paymentSourceLabel = `Kas ${cashAccount.name}`;
      }
    }

    if (!targetCreditAccountId) {
      throw new NotFoundException('Akun rekening bank kantor tidak valid.');
    }

    const payableAcc = await this.accountRepo.findOne({
      where: { code: '22102' },
    });

    if (!payableAcc) {
      throw new NotFoundException(
        'Akun COA 22102 (Utang Jasa Koordinator Lapangan) tidak ditemukan.',
      );
    }

    // Hitung total gelondongan
    const totalAmount = fees.reduce(
      (acc, f) => Number(MoneyHelper.add(acc, f.totalFee)),
      0,
    );
    const totalTickets = fees.reduce((acc, f) => acc + (f.ticketCount || 0), 0);
    const uniqueSpjIds = new Set(fees.map((f) => f.spjId));
    const totalSpjs = uniqueSpjIds.size;

    let coordinator = fees.find((f) => f.coordinator)?.coordinator;
    if (!coordinator && dto.coordinatorId) {
      coordinator =
        (await this.coordinatorRepo.findOne({
          where: { id: dto.coordinatorId },
        })) || undefined;
    }
    const coordinatorUser = fees.find(
      (f) => f.coordinatorUser,
    )?.coordinatorUser;
    const coordinatorName =
      coordinator?.name ||
      coordinatorUser?.name ||
      `Koordinator Rute ${dto.origin}-${dto.destination}`;

    const savedBatchId = await this.dataSource.transaction(async (manager) => {
      // Generate batch number
      const dateStr = dto.paymentDate.replace(/-/g, '').slice(0, 6);
      const countToday = await manager.count(CoordinationFeeBatchEntity);
      const batchNo = `BATCH-KOR-${dateStr}-${String(countToday + 1).padStart(4, '0')}`;
      const idempotencyKey = `BATCH-KOR-PAY-${batchNo}`;

      // 1. Cek apakah batch sudah tersimpan sebelumnya
      const existingBatch = await manager.findOne(CoordinationFeeBatchEntity, {
        where: { batchNo },
      });
      if (existingBatch) {
        return existingBatch.id;
      }

      // 2. Cek apakah ada accounting event / jurnal yang sudah pernah terposting dengan kunci idempotensi ini
      const existingEvent = await manager.findOne(AccountingEventEntity, {
        where: { idempotencyKey },
      });

      let journalId: string;
      if (existingEvent && existingEvent.journalEntryId) {
        journalId = existingEvent.journalEntryId;
      } else {
        const jv = await this.accountingPostingService.postJournal(
          {
            journalDate: dto.paymentDate,
            sourceType: JournalSourceType.BANK_TRANSACTION,
            description: `Pembayaran Gelondongan Fee Koordinasi Rute ${dto.origin}-${dto.destination} (${batchNo}) - ${totalSpjs} SPJ / ${totalTickets} Tiket`,
            lines: [
              {
                accountId: payableAcc.id,
                debit: totalAmount,
                credit: 0,
                description: `Pelunasan Utang Koordinasi Lapangan Rute ${dto.origin}-${dto.destination} (${batchNo})`,
              },
              {
                accountId: targetCreditAccountId,
                debit: 0,
                credit: totalAmount,
                description: `Pengeluaran ${paymentSourceLabel} untuk Fee Koordinasi Gelondongan`,
              },
            ],
            idempotencyKey,
          },
          userId,
          manager,
        );
        journalId = jv.id;
      }

      // Simpan data batch beserta snapshot rekening penerima
      const batch = manager.create(CoordinationFeeBatchEntity, {
        companyId: fees[0].companyId,
        batchNo,
        origin: dto.origin,
        destination: dto.destination,
        coordinatorId: coordinator?.id,
        coordinatorUserId: coordinatorUser?.id,
        coordinatorName,
        coordinatorBankName: coordinator?.bankName,
        coordinatorBankAccountNo: coordinator?.bankAccountNumber,
        coordinatorBankAccountHolder: coordinator?.bankAccountHolder,
        coordinatorPhone: coordinator?.phone,
        totalSpjs,
        totalTickets,
        totalAmount,
        paymentDate: dto.paymentDate,
        bankAccountId: dto.bankAccountId,
        referenceNumber: dto.referenceNumber,
        receiptUrl: dto.receiptUrl,
        journalId,
        status: CoordinationFeeBatchStatus.COMPLETED,
        notes: dto.notes,
        createdById: userId,
      });

      const savedBatch = await manager.save(batch);

      // Update seluruh fee yang dibayar
      for (const f of fees) {
        f.status = SpjCoordinationFeeStatus.PAID;
        f.settlementBatchId = savedBatch.id;
        await manager.save(f);
      }

      return savedBatch.id;
    });

    return this.getBatchDetail(savedBatchId);
  }

  /**
   * Mengambil riwayat batch pembayaran gelondongan
   */
  async getBatches(
    query?: CoordinationFeeFilterDto,
  ): Promise<CoordinationFeeBatchEntity[]> {
    const sortDirection = query?.sortDirection === 'ASC' ? 'ASC' : 'DESC';
    const qb = this.batchRepo
      .createQueryBuilder('batch')
      .leftJoinAndSelect('batch.journal', 'journal')
      .leftJoinAndSelect('batch.bankAccount', 'bankAccount')
      .leftJoinAndSelect('batch.createdBy', 'createdBy')
      .leftJoinAndSelect('batch.coordinator', 'coordinator')
      .leftJoinAndSelect('batch.coordinatorUser', 'coordinatorUser');

    if (query?.dateFrom) {
      qb.andWhere('batch.paymentDate >= :dateFrom', {
        dateFrom: query.dateFrom,
      });
    }
    if (query?.dateTo) {
      qb.andWhere('batch.paymentDate <= :dateTo', { dateTo: query.dateTo });
    }
    qb.orderBy('batch.paymentDate', sortDirection).addOrderBy(
      'batch.createdAt',
      sortDirection,
    );

    const batches = await qb.getMany();

    for (const b of batches) {
      if (!b.bankAccount && b.bankAccountId) {
        const bank = await this.bankAccountRepo.findOne({
          where: { id: b.bankAccountId },
        });
        if (bank) {
          b.bankAccount = {
            id: bank.id,
            name: `${bank.bankName} - ${bank.accountName}`,
            code: bank.code,
          } as any;
        }
      }
    }

    return batches;
  }

  /**
   * Mengambil rincian 1 batch beserta teks remitan WhatsApp
   */
  async getBatchDetail(batchId: string): Promise<any> {
    const batch = await this.batchRepo.findOne({
      where: { id: batchId },
      relations: [
        'journal',
        'bankAccount',
        'createdBy',
        'coordinator',
        'coordinatorUser',
        'items',
        'items.spj',
        'items.spj.vehicle',
        'items.spjLeg',
      ],
    });

    if (!batch) {
      throw new NotFoundException(`Batch ID '${batchId}' tidak ditemukan.`);
    }

    if (!batch.bankAccount && batch.bankAccountId) {
      const bank = await this.bankAccountRepo.findOne({
        where: { id: batch.bankAccountId },
      });
      if (bank) {
        batch.bankAccount = {
          id: bank.id,
          name: `${bank.bankName} - ${bank.accountName}`,
          code: bank.code,
        } as any;
      }
    }

    // Format pesan WhatsApp rincian siap kirim
    let waText = `*REKAPITULASI PEMBAYARAN UANG KOORDINASI LAPANGAN*\n`;
    waText += `*PT SS TRAVELINK OFFICIAL*\n`;
    waText += `----------------------------------------\n`;
    waText += `No. Batch: ${batch.batchNo}\n`;
    waText += `Rute Korlap: ${batch.origin} ➔ ${batch.destination}\n`;
    waText += `Penerima: ${batch.coordinatorName}\n`;
    if (batch.coordinator?.organizationName) {
      waText += `Organisasi/Paguyuban: ${batch.coordinator.organizationName}\n`;
    }
    if (batch.coordinatorPhone) {
      waText += `No. WhatsApp: ${batch.coordinatorPhone}\n`;
    }
    waText += `Tanggal Transfer: ${batch.paymentDate}\n`;
    waText += `Rekening Asal: ${batch.bankAccount?.name || 'Bank Kantor'}\n`;
    if (batch.coordinatorBankName) {
      waText += `Rekening Tujuan: ${batch.coordinatorBankName} - ${batch.coordinatorBankAccountNo} (A.N. ${batch.coordinatorBankAccountHolder})\n`;
    }
    waText += `Ref Transfer: ${batch.referenceNumber || '-'}\n`;
    waText += `Total SPJ: ${batch.totalSpjs} Trip Bus\n`;
    waText += `Total Penumpang: ${batch.totalTickets} Pax\n`;
    waText += `*TOTAL DITRANSFER: Rp ${batch.totalAmount.toLocaleString('id-ID')}*\n`;
    waText += `----------------------------------------\n`;
    waText += `*Rincian SPJ Perjalanan:*\n`;

    if (batch.items && batch.items.length > 0) {
      batch.items.forEach((item, idx) => {
        const spjNo = item.spj?.spjNo || 'SPJ';
        const busNo = item.spj?.vehicle?.plateNumber || 'Bus';
        const route = item.spjLeg
          ? `${item.spjLeg.origin} ➔ ${item.spjLeg.destination}`
          : 'Rute';
        waText += `${idx + 1}. ${spjNo} (${busNo}): ${route} | ${item.ticketCount} Pax x Rp ${item.feePerPax.toLocaleString('id-ID')} = Rp ${item.totalFee.toLocaleString('id-ID')}\n`;
      });
    }

    waText += `----------------------------------------\n`;
    waText += `Terima kasih atas kerja samanya mengawal kelancaran operasional bus PT SS Travelink Official.\nSalam hangat, Tim Keuangan & Operasional.`;

    return {
      ...batch,
      whatsappRemittanceText: waText,
    };
  }

  /**
   * Mengambil daftar aturan tarif koordinasi
   */
  async getRules(): Promise<CoordinatorFeeRuleEntity[]> {
    return this.ruleRepo.find({
      relations: ['coordinator', 'coordinatorUser', 'route'],
      order: { origin: 'ASC', destination: 'ASC' },
    });
  }

  /**
   * Memperbarui aturan tarif koordinasi
   */
  async updateRule(
    id: string,
    dto: UpdateCoordinatorFeeRuleDto,
  ): Promise<CoordinatorFeeRuleEntity> {
    const rule = await this.ruleRepo.findOne({ where: { id } });
    if (!rule) {
      throw new NotFoundException(`Aturan tarif ID '${id}' tidak ditemukan.`);
    }

    if (dto.feePerPax !== undefined) {
      rule.feePerPax = Number(dto.feePerPax);
    }
    if (dto.coordinatorId !== undefined) {
      rule.coordinatorId = dto.coordinatorId || undefined;
    }
    if (dto.coordinatorUserId !== undefined) {
      rule.coordinatorUserId = dto.coordinatorUserId;
    }

    return this.ruleRepo.save(rule);
  }

  /**
   * Memperbarui informasi nomor referensi transfer bank atau catatan pada batch pembayaran koordinasi
   */
  async updateBatch(
    batchId: string,
    dto: { referenceNumber?: string; receiptUrl?: string; notes?: string },
  ): Promise<any> {
    const batch = await this.batchRepo.findOne({ where: { id: batchId } });
    if (!batch) {
      throw new NotFoundException(`Batch ID '${batchId}' tidak ditemukan.`);
    }

    if (dto.referenceNumber !== undefined) {
      batch.referenceNumber = dto.referenceNumber;
    }
    if (dto.receiptUrl !== undefined) {
      batch.receiptUrl = dto.receiptUrl;
    }
    if (dto.notes !== undefined) {
      batch.notes = dto.notes;
    }

    await this.batchRepo.save(batch);
    return this.getBatchDetail(batchId);
  }
}
