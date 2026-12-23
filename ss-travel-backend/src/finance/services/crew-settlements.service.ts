import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, DataSource } from 'typeorm';
import {
  AccountEntity,
  CashAccountEntity,
  BankAccountEntity,
  JournalSourceType,
  AccountingEventEntity,
} from '../../@models';
import { JournalEntryEntity } from '../../@models/finance/journal-entry.entity';
import { CrewMealPaymentEntity } from '../../@models/trips/crew-meal-payment.entity';
import {
  CrewMealPaymentCategory,
  CrewMealPaymentStatus,
  SpjPaymentMethod,
  SpjFinancialStatus,
  CrewPayoutTiming,
} from '../../@models/trips/trip.enums';
import { AccountingPostingService } from './accounting-posting.service';
import { MoneyHelper } from '../../@common/helpers/money.helper';
import {
  CreateCrewSettlementBatchDto,
  CrewSettlementFilterDto,
} from '../../@dto/finance/crew-settlement.dto';

export interface CrewPaymentGroupedByPerson {
  crewId: string;
  crewName: string;
  crewRole?: string;
  phone?: string;
  totalAmount: string;
  itemCount: number;
  items: Array<{
    id: string;
    spjId: string;
    spjNo: string;
    vehicleCode?: string;
    category: CrewMealPaymentCategory;
    categoryLabel: string;
    amount: string;
    payoutTiming: string;
  }>;
}

@Injectable()
export class CrewSettlementsService {
  constructor(
    @InjectRepository(CrewMealPaymentEntity)
    private readonly paymentRepo: Repository<CrewMealPaymentEntity>,

    @InjectRepository(AccountEntity)
    private readonly accountRepo: Repository<AccountEntity>,

    @InjectRepository(CashAccountEntity)
    private readonly cashAccountRepo: Repository<CashAccountEntity>,

    @InjectRepository(BankAccountEntity)
    private readonly bankAccountRepo: Repository<BankAccountEntity>,

    @InjectRepository(JournalEntryEntity)
    private readonly journalRepo: Repository<JournalEntryEntity>,

    @InjectRepository(AccountingEventEntity)
    private readonly eventRepo: Repository<AccountingEventEntity>,

    private readonly accountingPostingService: AccountingPostingService,
    private readonly dataSource: DataSource,
  ) {}

  /**
   * Mengambil daftar kompensasi kru yang belum dicairkan (Status: PENDING)
   * Hanya menampilkan hak kru yang SPJ-nya sudah selesai direkonsiliasi Kasir Pool (SETTLED)
   * atau kompensasi insidental mid-trip yang secara spesifik dijadwalkan EARLY_DISBURSEMENT
   */
  async getPendingPayments(filter?: CrewSettlementFilterDto) {
    const sortDirection = filter?.sortDirection === 'ASC' ? 'ASC' : 'DESC';
    const qb = this.paymentRepo
      .createQueryBuilder('pay')
      .leftJoinAndSelect('pay.crew', 'crew')
      .leftJoinAndSelect('pay.spj', 'spj')
      .leftJoinAndSelect('spj.vehicle', 'vehicle')
      .leftJoinAndSelect('spj.legs', 'legs')
      .leftJoinAndSelect('spj.tripSchedule', 'schedule')
      .where('pay.status = :st', { st: CrewMealPaymentStatus.PENDING })
      .andWhere('pay.amount > 0')
      .andWhere(
        '(spj.financialStatus = :settledStatus OR pay.payoutTiming = :earlyTiming)',
        {
          settledStatus: SpjFinancialStatus.SETTLED,
          earlyTiming: CrewPayoutTiming.EARLY_DISBURSEMENT,
        },
      );

    if (filter?.crewId) {
      qb.andWhere('pay.crew_id = :cId', { cId: filter.crewId });
    }

    if (filter?.spjId) {
      qb.andWhere('pay.spj_id = :sId', { sId: filter.spjId });
    }

    if (filter?.paymentCategory) {
      qb.andWhere('pay.payment_category = :cat', {
        cat: filter.paymentCategory,
      });
    }

    if (filter?.search) {
      qb.andWhere(
        '(crew.name ILIKE :q OR spj.spjNo ILIKE :q OR vehicle.code ILIKE :q)',
        { q: `%${filter.search}%` },
      );
    }

    if (filter?.dateFrom) {
      qb.andWhere('spj.issuedAt >= :dateFrom', {
        dateFrom: `${filter.dateFrom}T00:00:00+07:00`,
      });
    }
    if (filter?.dateTo) {
      const end = new Date(`${filter.dateTo}T00:00:00.000Z`);
      end.setUTCDate(end.getUTCDate() + 1);
      qb.andWhere('spj.issuedAt < :dateToExclusive', {
        dateToExclusive: `${end.toISOString().slice(0, 10)}T00:00:00+07:00`,
      });
    }

    qb.orderBy('spj.issuedAt', sortDirection)
      .addOrderBy('pay.createdAt', sortDirection)
      .addOrderBy('crew.name', sortDirection);

    const payments = await qb.getMany();

    let totalAmount = '0.00';
    const crewMap = new Map<string, CrewPaymentGroupedByPerson>();

    for (const p of payments) {
      totalAmount = MoneyHelper.add(totalAmount, p.amount);

      const cId = p.crewId;
      const cName = p.crew?.name || 'Kru SPJ';
      let catLabel = 'Kompensasi';
      if (p.paymentCategory === CrewMealPaymentCategory.TRIP_INCENTIVE)
        catLabel = 'Premi Ritase';
      else if (p.paymentCategory === CrewMealPaymentCategory.PERPAL_ALLOWANCE)
        catLabel = 'Uang Perpal';
      else if (p.paymentCategory === CrewMealPaymentCategory.HOTEL_ALLOWANCE)
        catLabel = 'Uang Hotel Kru';
      else if (p.paymentCategory === CrewMealPaymentCategory.CARGO_COMMISSION)
        catLabel = 'Komisi Kargo';
      else if (p.paymentCategory === CrewMealPaymentCategory.MEAL_ALLOWANCE)
        catLabel = 'Uang Makan';
      else if (p.paymentCategory === CrewMealPaymentCategory.FULL_SEAT_BONUS)
        catLabel = 'Bonus Full Seat';

      const existing = crewMap.get(cId) || {
        crewId: cId,
        crewName: cName,
        phone: p.crew?.phone,
        totalAmount: '0.00',
        itemCount: 0,
        items: [],
      };

      existing.totalAmount = MoneyHelper.add(existing.totalAmount, p.amount);
      existing.itemCount += 1;
      existing.items.push({
        id: p.id,
        spjId: p.spjId,
        spjNo: p.spj?.spjNo || '-',
        vehicleCode: p.spj?.vehicle?.code,
        category: p.paymentCategory,
        categoryLabel: catLabel,
        amount: MoneyHelper.toAmount(p.amount),
        payoutTiming: p.payoutTiming,
      });

      crewMap.set(cId, existing);
    }

    return {
      totalPendingAmount: totalAmount,
      totalPendingCount: payments.length,
      totalCrewCount: crewMap.size,
      byCrew: Array.from(crewMap.values()),
      items: payments,
    };
  }

  /**
   * Mengeksekusi pembayaran hak kru secara batch via Transfer Bank / Kas
   */
  async createBatchSettlement(
    dto: CreateCrewSettlementBatchDto,
    userId: string,
  ) {
    if (!dto.crewPaymentIds || dto.crewPaymentIds.length === 0) {
      throw new BadRequestException(
        'Pilih minimal satu baris kompensasi kru untuk dibayar.',
      );
    }

    const payments = await this.paymentRepo.find({
      where: {
        id: In(dto.crewPaymentIds),
        status: CrewMealPaymentStatus.PENDING,
      },
      relations: ['crew', 'spj', 'spj.vehicle', 'spj.costCenter'],
    });

    if (payments.length === 0) {
      throw new BadRequestException(
        'Tidak ada data kompensasi kru berstatus PENDING yang valid untuk dicairkan.',
      );
    }

    const hasUnsettledRegularPayments = payments.some(
      (p) =>
        p.payoutTiming !== CrewPayoutTiming.EARLY_DISBURSEMENT &&
        p.spj?.financialStatus !== SpjFinancialStatus.SETTLED,
    );
    if (hasUnsettledRegularPayments) {
      throw new BadRequestException(
        'Terdapat hak kru pada SPJ yang belum selesai direkonsiliasi kasir pool (SETTLED). Pelunasan transfer payroll reguler hanya dapat dilakukan setelah SPJ selesai dan rekonsiliasi kasir tuntas.',
      );
    }

    // Tentukan akun kredit (Bank atau Kas)
    let targetCreditAccountId: string | undefined;
    let paymentSourceLabel = 'Bank/Kas';
    let isBank = false;

    const bankAccount = await this.bankAccountRepo.findOne({
      where: { id: dto.bankAccountId },
      relations: ['account'],
    });

    if (bankAccount && bankAccount.accountId) {
      targetCreditAccountId = bankAccount.accountId;
      paymentSourceLabel = `Bank ${bankAccount.bankName} (${bankAccount.accountNumberMasked || bankAccount.accountNumber})`;
      isBank = true;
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
      throw new BadRequestException(
        'Rekening Bank / Kas sumber pembayaran tidak ditemukan atau belum ditautkan ke COA.',
      );
    }

    // Ambil akun-akun beban kru kelompok 53, beban akomodasi 52106, dan akun liabilitas utang kru 23101
    const accounts = await this.accountRepo.find({
      where: {
        code: In(['53101', '53102', '53103', '53104', '52106', '23101']),
      },
    });
    const accMap = new Map<string, AccountEntity>();
    accounts.forEach((a) => accMap.set(a.code, a));

    // Generate batch number
    const dateStr = dto.paymentDate.replace(/-/g, '').slice(2, 6); // YYMM misal 2612
    const countRaw = await this.paymentRepo
      .createQueryBuilder('p')
      .select('COUNT(DISTINCT p.receipt_ref)', 'cnt')
      .where("p.receipt_ref LIKE 'BATCH-KRU-%'")
      .getRawOne();
    const count = parseInt(countRaw?.cnt || '0', 10);
    const batchNo = `BATCH-KRU-${dateStr}-${String(count + 1).padStart(4, '0')}`;
    const idempotencyKey = `CREW-BATCH-${batchNo}`;

    let totalAmount = '0.00';
    const journalLines: any[] = [];
    const crewBreakdownMap = new Map<
      string,
      {
        crewName: string;
        phone?: string;
        total: string;
        details: Array<{ label: string; amount: string; spjNo: string }>;
      }
    >();

    for (const pay of payments) {
      totalAmount = MoneyHelper.add(totalAmount, pay.amount);

      let targetCode = '53101';
      let catLabel = 'Uang Makan';
      if (pay.paymentCategory === CrewMealPaymentCategory.TRIP_INCENTIVE) {
        targetCode = '53102';
        catLabel = 'Premi Ritase';
      } else if (
        pay.paymentCategory === CrewMealPaymentCategory.FULL_SEAT_BONUS
      ) {
        targetCode = '53103';
        catLabel = 'Bonus Full Seat';
      } else if (
        pay.paymentCategory === CrewMealPaymentCategory.CARGO_COMMISSION
      ) {
        targetCode = '53104';
        catLabel = 'Komisi Kargo';
      } else if (
        pay.paymentCategory === CrewMealPaymentCategory.PERPAL_ALLOWANCE
      ) {
        targetCode = '52106';
        catLabel = 'Uang Perpal';
      } else if (
        pay.paymentCategory === CrewMealPaymentCategory.HOTEL_ALLOWANCE
      ) {
        targetCode = '52106';
        catLabel = 'Uang Hotel Kru';
      }

      // Jika SPJ sudah berstatus SETTLED, beban kru telah diakrualkan ke akun 23101 saat rekonsiliasi kasir pool
      // Maka pembayaran batch mendebit 23101 (Utang Kompensasi Kru) untuk melunasi kewajiban tanpa dobel beban
      const isAccrued = pay.spj?.financialStatus === 'SETTLED';
      const utangAcc = accMap.get('23101');

      let debitAccountId: string;
      let lineDescription: string;

      if (isAccrued && utangAcc) {
        debitAccountId = utangAcc.id;
        lineDescription = `Pelunasan Utang ${catLabel} - ${pay.crew?.name || 'Kru'} (SPJ ${pay.spj?.spjNo || '-'}) [${batchNo}]`;
      } else {
        const debitAcc = accMap.get(targetCode);
        if (!debitAcc) {
          throw new NotFoundException(
            `Akun COA ${targetCode} untuk kompensasi kru tidak ditemukan.`,
          );
        }
        debitAccountId = debitAcc.id;
        lineDescription = `${catLabel} - ${pay.crew?.name || 'Kru'} (SPJ ${pay.spj?.spjNo || '-'}) [${batchNo}]`;
      }

      journalLines.push({
        accountId: debitAccountId,
        debit: Number(pay.amount),
        credit: 0,
        description: lineDescription,
        tripId: pay.spjId,
        vehicleId: pay.spj?.vehicleId,
        costCenterId: pay.spj?.costCenterId,
        businessUnitId: pay.spj?.businessUnitId,
        profitCenterId: pay.spj?.profitCenterId,
      });

      // Breakdown per personil kru
      const cId = pay.crewId;
      const cName = pay.crew?.name || 'Kru SPJ';
      const cGroup = crewBreakdownMap.get(cId) || {
        crewName: cName,
        phone: pay.crew?.phone,
        total: '0.00',
        details: [],
      };
      cGroup.total = MoneyHelper.add(cGroup.total, pay.amount);
      cGroup.details.push({
        label: catLabel,
        amount: MoneyHelper.toAmount(pay.amount),
        spjNo: pay.spj?.spjNo || '-',
      });
      crewBreakdownMap.set(cId, cGroup);
    }

    const firstSpj = payments[0]?.spj;
    const allSameBu = payments.every(
      (p) =>
        p.spj?.businessUnitId &&
        p.spj.businessUnitId === firstSpj?.businessUnitId,
    );
    const allSameCc = payments.every(
      (p) =>
        p.spj?.costCenterId && p.spj.costCenterId === firstSpj?.costCenterId,
    );
    const allSamePc = payments.every(
      (p) =>
        p.spj?.profitCenterId &&
        p.spj.profitCenterId === firstSpj?.profitCenterId,
    );
    const allSameTrip = payments.every(
      (p) => p.spjId && p.spjId === payments[0]?.spjId,
    );

    const adminFee = dto.adminFee ? Number(dto.adminFee) : 0;
    if (adminFee > 0 && isBank) {
      const adminFeeAcc = await this.accountRepo.findOne({
        where: [{ code: '59103' }, { code: '59102' }],
      });
      if (adminFeeAcc) {
        journalLines.push({
          accountId: adminFeeAcc.id,
          debit: adminFee,
          credit: 0,
          description: `Biaya Admin Transfer Bank Kompensasi Kru (${batchNo})`,
        });
      }
    }

    const totalCreditBank = Number(
      MoneyHelper.add(totalAmount, adminFee > 0 && isBank ? adminFee : 0),
    );

    // Baris Kredit Bank
    journalLines.push({
      accountId: targetCreditAccountId,
      debit: 0,
      credit: totalCreditBank,
      description: `Pembayaran Kompensasi Hak Kru (${batchNo}) via ${paymentSourceLabel}${dto.referenceNumber ? ` [Ref: ${dto.referenceNumber}]` : ''}${adminFee > 0 && isBank ? ` (+ Admin Rp ${adminFee.toLocaleString('id-ID')})` : ''}`,
      tripId: allSameTrip ? payments[0].spjId : undefined,
      vehicleId: allSameTrip ? firstSpj?.vehicleId : undefined,
      businessUnitId: allSameBu ? firstSpj?.businessUnitId : undefined,
      costCenterId: allSameCc ? firstSpj?.costCenterId : undefined,
      profitCenterId: allSamePc ? firstSpj?.profitCenterId : undefined,
    });

    const totalCrewCount = crewBreakdownMap.size;

    return this.dataSource.transaction(async (manager) => {
      // 1. Cek apakah ada accounting event / jurnal yang sudah pernah terposting dengan kunci idempotensi ini
      const existingEvent = await manager.findOne(AccountingEventEntity, {
        where: { idempotencyKey },
      });

      let journalId: string;
      let journalNo: string;

      if (existingEvent && existingEvent.journalEntryId) {
        journalId = existingEvent.journalEntryId;
        const jv = await manager.findOne(JournalEntryEntity, {
          where: { id: journalId },
        });
        journalNo = jv?.journalNo || '';
      } else {
        const jv = await this.accountingPostingService.postJournal(
          {
            journalDate: dto.paymentDate,
            sourceType: JournalSourceType.BANK_TRANSACTION,
            description: `Pembayaran Transfer Bank Kompensasi Kru (${batchNo}) - ${totalCrewCount} Personil [${payments.length} Item]`,
            lines: journalLines,
            idempotencyKey,
          },
          userId,
          manager,
        );
        journalId = jv.id;
        journalNo = jv.journalNo;
      }

      // 2. Update status masing-masing record menjadi PAID
      for (let i = 0; i < payments.length; i++) {
        const pay = payments[i];
        pay.status = CrewMealPaymentStatus.PAID;
        pay.paidAt = new Date(dto.paymentDate);
        pay.paidBy = userId;
        pay.paymentMethod = isBank
          ? SpjPaymentMethod.BANK_TRANSFER
          : SpjPaymentMethod.CASH;
        if (isBank) {
          pay.bankAccountId = dto.bankAccountId;
          pay.cashAccountId = undefined;
          pay.adminFee = i === 0 && adminFee > 0 ? adminFee.toString() : '0.00';
        } else {
          pay.cashAccountId = dto.bankAccountId;
          pay.bankAccountId = undefined;
          pay.adminFee = '0.00';
        }
        pay.receiptRef = batchNo;
        if (dto.notes) {
          pay.notes = pay.notes ? `${pay.notes} | ${dto.notes}` : dto.notes;
        }
        await manager.save(pay);
      }

      // 3. Format Template WhatsApp Konfirmasi Bukti Transfer
      const whatsappTemplates = Array.from(crewBreakdownMap.values()).map(
        (c) => {
          const detailLines = c.details
            .map(
              (d) =>
                `  • ${d.label} (SPJ ${d.spjNo}): Rp ${Number(d.amount).toLocaleString('id-ID')}`,
            )
            .join('\n');
          const text =
            `*BUKTI TRANSFER KOMPENSASI KRU SS TRAVEL*\n` +
            `-----------------------------------------\n` +
            `Kepada Yth: *${c.crewName}*\n` +
            `Ref Batch: *${batchNo}*\n` +
            `Tanggal: ${dto.paymentDate}\n` +
            `Sumber Dana: ${paymentSourceLabel}\n` +
            `${dto.referenceNumber ? `No. Mutasi Bank: ${dto.referenceNumber}\n` : ''}` +
            `-----------------------------------------\n` +
            `*Rincian Hak Kompensasi:*\n` +
            `${detailLines}\n` +
            `-----------------------------------------\n` +
            `*TOTAL DITRANSFER: Rp ${Number(c.total).toLocaleString('id-ID')}*\n\n` +
            `_Dana telah berhasil diproses oleh Divisi Keuangan PT SS Traveling. Terima kasih atas dedikasi dan kerja keras Anda di perjalanan._`;

          return {
            crewName: c.crewName,
            phone: c.phone,
            total: c.total,
            text,
          };
        },
      );

      return {
        batchNo,
        totalAmount,
        totalCrew: totalCrewCount,
        totalItems: payments.length,
        paymentDate: dto.paymentDate,
        journalEntryId: journalId,
        journalNo,
        whatsappTemplates,
        breakdownPerCrew: Array.from(crewBreakdownMap.values()),
      };
    });
  }

  /**
   * Mengambil riwayat batch pembayaran hak kru
   */
  async getBatches(filter?: CrewSettlementFilterDto) {
    const sortDirection = filter?.sortDirection === 'ASC' ? 'ASC' : 'DESC';
    const qb = this.paymentRepo
      .createQueryBuilder('p')
      .select('p.receipt_ref', 'batchNo')
      .addSelect('MAX(p.paid_at)', 'paidAt')
      .addSelect('COUNT(p.id)', 'totalItems')
      .addSelect('COUNT(DISTINCT p.crew_id)', 'totalCrew')
      .addSelect('SUM(p.amount)', 'totalAmount')
      .leftJoin('p.bankAccount', 'bank')
      .addSelect('MAX(bank.bankName)', 'bankName')
      .addSelect('MAX(bank.accountNumber)', 'accountNumber')
      .where("p.receipt_ref LIKE 'BATCH-KRU-%'");

    if (filter?.dateFrom) {
      qb.andWhere('p.paid_at >= :dateFrom', {
        dateFrom: `${filter.dateFrom}T00:00:00+07:00`,
      });
    }
    if (filter?.dateTo) {
      const end = new Date(`${filter.dateTo}T00:00:00.000Z`);
      end.setUTCDate(end.getUTCDate() + 1);
      qb.andWhere('p.paid_at < :dateToExclusive', {
        dateToExclusive: `${end.toISOString().slice(0, 10)}T00:00:00+07:00`,
      });
    }

    const rawBatches = await qb
      .groupBy('p.receipt_ref')
      .orderBy('MAX(p.paid_at)', sortDirection)
      .getRawMany();

    const batchKeys = rawBatches.map((b) => `CREW-BATCH-${b.batchNo}`);
    const events =
      batchKeys.length > 0
        ? await this.eventRepo.find({
            where: { idempotencyKey: In(batchKeys) },
            relations: ['journalEntry'],
          })
        : [];
    const eventMap = new Map(
      events.map((e) => [e.idempotencyKey, e.journalEntry]),
    );

    return rawBatches.map((b) => {
      const jv = eventMap.get(`CREW-BATCH-${b.batchNo}`);
      return {
        batchNo: b.batchNo,
        paidAt: b.paidAt,
        totalItems: parseInt(b.totalItems || '0', 10),
        totalCrew: parseInt(b.totalCrew || '0', 10),
        totalAmount: MoneyHelper.toAmount(b.totalAmount || '0'),
        bankName: b.bankName || 'Bank',
        accountNumber: b.accountNumber || '-',
        journalNo: jv?.journalNo,
        journalId: jv?.id,
      };
    });
  }

  /**
   * Mengambil rincian detail 1 batch pembayaran kru
   */
  async getBatchDetail(batchNo: string) {
    const payments = await this.paymentRepo.find({
      where: { receiptRef: batchNo },
      relations: ['crew', 'spj', 'spj.vehicle', 'bankAccount', 'payer'],
      order: { crew: { name: 'ASC' }, createdAt: 'ASC' },
    });

    if (payments.length === 0) {
      throw new NotFoundException(
        `Batch pembayaran kru '${batchNo}' tidak ditemukan.`,
      );
    }

    let totalAmount = '0.00';
    const crewMap = new Map<
      string,
      {
        crewId: string;
        crewName: string;
        phone?: string;
        total: string;
        items: any[];
      }
    >();

    for (const p of payments) {
      totalAmount = MoneyHelper.add(totalAmount, p.amount);
      const cId = p.crewId;
      const cName = p.crew?.name || 'Kru SPJ';
      const c = crewMap.get(cId) || {
        crewId: cId,
        crewName: cName,
        phone: p.crew?.phone,
        total: '0.00',
        items: [],
      };
      c.total = MoneyHelper.add(c.total, p.amount);
      c.items.push({
        id: p.id,
        category: p.paymentCategory,
        amount: MoneyHelper.toAmount(p.amount),
        spjNo: p.spj?.spjNo || '-',
        vehicleCode: p.spj?.vehicle?.code,
      });
      crewMap.set(cId, c);
    }

    const first = payments[0];
    const event = await this.eventRepo.findOne({
      where: { idempotencyKey: `CREW-BATCH-${batchNo}` },
      relations: ['journalEntry'],
    });
    const jv = event?.journalEntry;

    // WhatsApp Templates
    const whatsappTemplates = Array.from(crewMap.values()).map((c) => {
      const detailLines = c.items
        .map(
          (d) =>
            `  • ${d.category} (SPJ ${d.spjNo}): Rp ${Number(d.amount).toLocaleString('id-ID')}`,
        )
        .join('\n');
      const text =
        `*BUKTI TRANSFER KOMPENSASI KRU SS TRAVEL*\n` +
        `-----------------------------------------\n` +
        `Kepada Yth: *${c.crewName}*\n` +
        `Ref Batch: *${batchNo}*\n` +
        `Tanggal: ${first.paidAt ? new Date(first.paidAt).toISOString().split('T')[0] : '-'}\n` +
        `Sumber Dana: Bank ${first.bankAccount?.bankName || 'BCA'}\n` +
        `-----------------------------------------\n` +
        `*Rincian Hak Kompensasi:*\n` +
        `${detailLines}\n` +
        `-----------------------------------------\n` +
        `*TOTAL DITRANSFER: Rp ${Number(c.total).toLocaleString('id-ID')}*\n\n` +
        `_Dana telah berhasil diproses oleh Divisi Keuangan PT SS Traveling._`;

      return {
        crewName: c.crewName,
        phone: c.phone,
        total: c.total,
        text,
      };
    });

    return {
      batchNo,
      paidAt: first.paidAt,
      paidBy: first.payer?.name || 'Finance Staff',
      bankName: first.bankAccount?.bankName || 'Bank',
      accountNumber: first.bankAccount?.accountNumber || '-',
      totalAmount,
      totalCrew: crewMap.size,
      totalItems: payments.length,
      breakdownPerCrew: Array.from(crewMap.values()),
      items: payments,
      whatsappTemplates,
      journalNo: jv?.journalNo,
      journalId: jv?.id,
      journalStatus: jv?.status,
    };
  }
}
