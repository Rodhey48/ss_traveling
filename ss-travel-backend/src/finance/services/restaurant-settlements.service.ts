import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, DataSource, EntityManager } from 'typeorm';
import {
  SpjEntity,
  SpjLegEntity,
  AccountEntity,
  CashAccountEntity,
  BankAccountEntity,
  RestaurantEntity,
  JournalSourceType,
  AccountingEventEntity,
  SpjFinancialStatus,
} from '../../@models';
import {
  SpjMealRecordEntity,
  SpjMealRecordStatus,
} from '../../@models/trips/spj-meal-record.entity';
import { RestaurantSettlementBatchEntity } from '../../@models/finance/restaurant-settlement-batch.entity';
import { AccountingPostingService } from './accounting-posting.service';
import { JournalReversalService } from './journal-reversal.service';
import { MoneyHelper } from '../../@common/helpers/money.helper';
import {
  RecordSpjMealDto,
  CreateRestaurantSettlementBatchDto,
  RestaurantSettlementFilterDto,
} from '../../@dto/finance/restaurant-settlement.dto';

@Injectable()
export class RestaurantSettlementsService {
  constructor(
    @InjectRepository(SpjEntity)
    private readonly spjRepo: Repository<SpjEntity>,

    @InjectRepository(SpjLegEntity)
    private readonly legRepo: Repository<SpjLegEntity>,

    @InjectRepository(RestaurantEntity)
    private readonly restaurantRepo: Repository<RestaurantEntity>,

    @InjectRepository(SpjMealRecordEntity)
    private readonly mealRecordRepo: Repository<SpjMealRecordEntity>,

    @InjectRepository(RestaurantSettlementBatchEntity)
    private readonly batchRepo: Repository<RestaurantSettlementBatchEntity>,

    @InjectRepository(AccountEntity)
    private readonly accountRepo: Repository<AccountEntity>,

    @InjectRepository(CashAccountEntity)
    private readonly cashAccountRepo: Repository<CashAccountEntity>,

    @InjectRepository(BankAccountEntity)
    private readonly bankAccountRepo: Repository<BankAccountEntity>,

    private readonly accountingPostingService: AccountingPostingService,
    private readonly journalReversalService: JournalReversalService,
    private readonly dataSource: DataSource,
  ) {}

  /**
   * Mencatat / memperbarui kupon makan riil pada SPJ leg (dengan akrual Beban 51102 vs Utang 21101)
   */
  async recordSpjMeal(
    spjId: string,
    dto: RecordSpjMealDto,
    userId: string,
  ): Promise<SpjMealRecordEntity> {
    const spj = await this.spjRepo.findOne({
      where: { id: spjId },
      relations: ['legs'],
    });

    if (!spj) {
      throw new NotFoundException(`SPJ ID '${spjId}' tidak ditemukan.`);
    }

    if (spj.financialStatus === SpjFinancialStatus.SETTLED) {
      throw new BadRequestException(
        'Tidak dapat mencatat atau mengubah kupon servis makan pada SPJ yang sudah selesai direkonsiliasi (SETTLED).',
      );
    }

    const restaurant = await this.restaurantRepo.findOne({
      where: { id: dto.restaurantId },
    });

    if (!restaurant) {
      throw new NotFoundException(
        `Restoran ID '${dto.restaurantId}' tidak ditemukan.`,
      );
    }

    let leg: SpjLegEntity | null = null;
    if (dto.spjLegId) {
      leg = await this.legRepo.findOne({ where: { id: dto.spjLegId, spjId } });
    } else if (spj.legs && spj.legs.length > 0) {
      leg = spj.legs[0];
    }

    const manifestPax = leg?.passengerCount || dto.actualPax;
    const actualPax = Number(dto.actualPax) || 0;
    const ratePerPax =
      dto.ratePerPax && Number(dto.ratePerPax) > 0
        ? Number(dto.ratePerPax)
        : Number(restaurant.ratePerPax) || 25000;
    const totalAmount = Number(
      MoneyHelper.mul(MoneyHelper.toAmount(ratePerPax), actualPax),
    );

    // Sync juga ke kolom leg agar legacy report tetap akurat
    if (leg) {
      leg.mealPaxCount = actualPax;
      if (dto.discrepancyNotes !== undefined) {
        leg.mealDiscrepancyNotes = dto.discrepancyNotes || '';
      }
      await this.legRepo.save(leg);
    }

    let record = await this.mealRecordRepo.findOne({
      where: {
        spjId,
        ...(leg?.id ? { spjLegId: leg.id } : {}),
      },
    });

    const accounts = await this.accountRepo.find({
      where: { code: In(['51102', '21101']) },
    });
    const accMap = new Map<string, AccountEntity>();
    for (const a of accounts) {
      accMap.set(a.code, a);
    }
    const expenseAcc = accMap.get('51102');
    const payableAcc = accMap.get('21101');

    if (!record) {
      record = this.mealRecordRepo.create({
        companyId: spj.companyId,
        spjId,
        spjLegId: leg?.id,
        restaurantId: restaurant.id,
        manifestPax,
        actualPax,
        ratePerPax,
        totalAmount,
        status: SpjMealRecordStatus.UNPAID,
        discrepancyNotes: dto.discrepancyNotes,
      });
    } else {
      if (record.journalId) {
        throw new BadRequestException(
          'Catatan kupon servis makan ini telah dibukukan ke Jurnal Umum GL dan tidak dapat diubah.',
        );
      }
      if (record.status === SpjMealRecordStatus.PAID) {
        throw new BadRequestException(
          'Kupon makan yang sudah lunas ditransfer tidak dapat diubah.',
        );
      }
      record.restaurantId = restaurant.id;
      record.manifestPax = manifestPax;
      record.actualPax = actualPax;
      record.ratePerPax = ratePerPax;
      record.totalAmount = totalAmount;
      record.discrepancyNotes = dto.discrepancyNotes;
    }

    return this.mealRecordRepo.save(record);
  }

  /**
   * Finalisasi akrual servis makan restoran mitra saat kasir pool menyelesaikan SPJ (SETTLED)
   */
  async syncSpjMealAccruals(
    spjId: string,
    actorId: string,
    explicitJournalDate?: string,
    manager?: EntityManager,
  ): Promise<void> {
    const spj = await this.spjRepo.findOne({ where: { id: spjId } });
    if (!spj) return;

    const mealRepo = manager
      ? manager.getRepository(SpjMealRecordEntity)
      : this.mealRecordRepo;
    const records = await mealRepo.find({
      where: { spjId },
      relations: ['restaurant'],
    });

    const accounts = await this.accountRepo.find({
      where: { code: In(['51102', '21101']) },
    });
    const accMap = new Map<string, AccountEntity>();
    for (const a of accounts) {
      accMap.set(a.code, a);
    }
    const expenseAcc = accMap.get('51102');
    const payableAcc = accMap.get('21101');
    if (!expenseAcc || !payableAcc) return;

    const effectiveJournalDate =
      explicitJournalDate ||
      (spj.operationallyCompletedAt
        ? new Date(spj.operationallyCompletedAt).toISOString().split('T')[0]
        : spj.issuedAt
          ? new Date(spj.issuedAt).toISOString().split('T')[0]
          : new Date().toISOString().split('T')[0]);

    for (const record of records) {
      const totalAmount = Number(record.totalAmount || 0);
      if (totalAmount > 0 && !record.journalId && record.restaurant) {
        try {
          const jv = await this.accountingPostingService.postJournal(
            {
              journalDate: effectiveJournalDate,
              sourceType: JournalSourceType.SPJ,
              sourceId: spj.id,
              description: `Akrual Beban Servis Makan Penumpang (${record.actualPax} Pax @ Rp ${Number(record.ratePerPax).toLocaleString('id-ID')}) - ${record.restaurant.name} SPJ ${spj.spjNo}`,
              lines: [
                {
                  accountId: expenseAcc.id,
                  debit: totalAmount,
                  credit: 0,
                  description: `Beban Servis Makan ${record.restaurant.name} SPJ ${spj.spjNo}`,
                  tripId: spj.id,
                  vehicleId: spj.vehicleId,
                  businessUnitId: spj.businessUnitId,
                  profitCenterId: spj.profitCenterId,
                  costCenterId: spj.costCenterId,
                },
                {
                  accountId: payableAcc.id,
                  debit: 0,
                  credit: totalAmount,
                  description: `Utang Servis Makan Restoran ${record.restaurant.name} SPJ ${spj.spjNo}`,
                  tripId: spj.id,
                  vehicleId: spj.vehicleId,
                  businessUnitId: spj.businessUnitId,
                  profitCenterId: spj.profitCenterId,
                  costCenterId: spj.costCenterId,
                },
              ],
              idempotencyKey: `SPJ-MEAL-ACCRUAL-${spj.id}-${record.id}`,
            },
            actorId,
            manager,
          );
          record.journalId = jv.id;
          await mealRepo.save(record);
        } catch (err) {
          console.error(
            'Error posting meal accrual journal during settlement:',
            err,
          );
        }
      }
    }
  }

  /**
   * Mengambil data kupon makan pada 1 SPJ
   */
  async getSpjMealRecords(spjId: string): Promise<SpjMealRecordEntity[]> {
    return this.mealRecordRepo.find({
      where: { spjId },
      relations: [
        'restaurant',
        'spjLeg',
        'settlementBatch',
        'settlementBatch.journal',
      ],
      order: { createdAt: 'ASC' },
    });
  }

  /**
   * Menghapus catatan servis makan dan membalikkan jurnal akrualnya
   */
  async deleteSpjMealRecord(
    recordId: string,
    userId: string,
  ): Promise<boolean> {
    const record = await this.mealRecordRepo.findOne({
      where: { id: recordId },
      relations: ['spj'],
    });

    if (!record) {
      throw new NotFoundException(
        `Data kupon makan '${recordId}' tidak ditemukan.`,
      );
    }

    if (record.spj?.financialStatus === SpjFinancialStatus.SETTLED) {
      throw new BadRequestException(
        'Tidak dapat menghapus kupon makan pada SPJ yang sudah selesai direkonsiliasi (SETTLED).',
      );
    }

    if (record.status === SpjMealRecordStatus.PAID) {
      throw new BadRequestException(
        'Kupon makan yang sudah lunas ditransfer gelondongan tidak dapat dihapus.',
      );
    }

    if (record.journalId) {
      throw new BadRequestException(
        'Kupon servis makan ini telah dibukukan ke Jurnal Umum GL dan tidak dapat dihapus.',
      );
    }

    // Bersihkan juga cache mealPaxCount pada leg SPJ
    if (record.spjLegId) {
      const leg = await this.legRepo.findOne({
        where: { id: record.spjLegId },
      });
      if (leg) {
        leg.mealPaxCount = undefined as any;
        leg.mealDiscrepancyNotes = undefined as any;
        await this.legRepo.save(leg);
      }
    }

    await this.mealRecordRepo.remove(record);
    return true;
  }

  /**
   * Mengambil daftar SPJ yang belum dibayar kupon makannya (Siap Bayar Gelondongan)
   */
  async getPendingMealRecords(
    filter?: RestaurantSettlementFilterDto,
  ): Promise<SpjMealRecordEntity[]> {
    const sortDirection = filter?.sortDirection === 'ASC' ? 'ASC' : 'DESC';
    const qb = this.mealRecordRepo
      .createQueryBuilder('meal')
      .leftJoinAndSelect('meal.spj', 'spj')
      .leftJoinAndSelect('spj.vehicle', 'vehicle')
      .leftJoinAndSelect('meal.spjLeg', 'leg')
      .leftJoinAndSelect('meal.restaurant', 'restaurant')
      .where('meal.status = :status', { status: SpjMealRecordStatus.UNPAID })
      .andWhere('meal.total_amount > 0')
      .andWhere('spj.financialStatus = :settledStatus', {
        settledStatus: SpjFinancialStatus.SETTLED,
      })
      .andWhere(
        `NOT EXISTS (
          SELECT 1 FROM ap_invoice_lines ail
          INNER JOIN ap_invoices ai ON ai.id = ail.invoice_id
          WHERE ail.trip_id = meal.spj_id
            AND ai.vendor_id = meal.restaurant_id
            AND ai.status != 'CANCELLED'
        )`,
      );

    if (filter?.restaurantId) {
      qb.andWhere('meal.restaurant_id = :restId', {
        restId: filter.restaurantId,
      });
    }

    if (filter?.search) {
      qb.andWhere(
        '(spj.spjNo ILIKE :search OR restaurant.name ILIKE :search OR leg.origin ILIKE :search OR leg.destination ILIKE :search)',
        { search: `%${filter.search}%` },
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

    qb.orderBy('spj.issuedAt', sortDirection).addOrderBy(
      'meal.createdAt',
      sortDirection,
    );
    return qb.getMany();
  }

  /**
   * Membayar tagihan restoran beberapa SPJ secara GELONDONGAN (Bulk Transfer Bank)
   */
  async createBatchSettlement(
    dto: CreateRestaurantSettlementBatchDto,
    userId: string,
  ): Promise<RestaurantSettlementBatchEntity> {
    if (!dto.spjMealRecordIds || dto.spjMealRecordIds.length === 0) {
      throw new BadRequestException(
        'Pilih minimal satu SPJ untuk dibayar gelondongan.',
      );
    }

    const records = await this.mealRecordRepo.find({
      where: {
        id: In(dto.spjMealRecordIds),
      },
      relations: ['spj', 'spjLeg', 'restaurant'],
    });

    if (records.length === 0) {
      throw new BadRequestException(
        'Tidak ada data kupon makan valid yang siap dibayar.',
      );
    }

    const hasDifferentRestaurant = records.some(
      (r) => r.restaurantId && r.restaurantId !== dto.restaurantId,
    );
    if (hasDifferentRestaurant) {
      throw new BadRequestException(
        'Seluruh kupon makan yang dipilih dalam satu batch pembayaran harus berasal dari restoran mitra yang sama.',
      );
    }

    const hasUnsettledSpj = records.some(
      (r) => r.spj?.financialStatus !== SpjFinancialStatus.SETTLED,
    );
    if (hasUnsettledSpj) {
      throw new BadRequestException(
        'Terdapat SPJ yang belum selesai direkonsiliasi kasir pool (SETTLED). Pelunasan transfer bank restoran hanya dapat dilakukan setelah SPJ selesai dan jurnal akrual utang 21101 resmi terbentuk.',
      );
    }

    // Jika seluruh record ternyata sudah PAID dan sudah terikat settlementBatchId, kembalikan batch yang sudah ada (Idempotent response)
    const allPaid = records.every(
      (r) => r.status === SpjMealRecordStatus.PAID && r.settlementBatchId,
    );
    if (allPaid && records[0].settlementBatchId) {
      return this.getBatchDetail(records[0].settlementBatchId);
    }

    const restaurant = await this.restaurantRepo.findOne({
      where: { id: dto.restaurantId },
    });

    if (!restaurant) {
      throw new NotFoundException(
        `Restoran ID '${dto.restaurantId}' tidak ditemukan.`,
      );
    }

    let targetCreditAccountId: string | undefined;
    let paymentSourceLabel = 'Bank/Kas';

    const bankAccount = await this.bankAccountRepo.findOne({
      where: { id: dto.bankAccountId },
      relations: ['account'],
    });

    const isBank = !!(bankAccount && bankAccount.accountId);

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
      where: { code: '21101' },
    });

    if (!payableAcc) {
      throw new NotFoundException(
        'Akun COA 21101 (Utang Usaha Vendor Restoran Mitra) tidak ditemukan.',
      );
    }

    const totalAmount = records.reduce(
      (acc, r) => Number(MoneyHelper.add(acc, r.totalAmount)),
      0,
    );
    const totalCoupons = records.reduce(
      (acc, r) => acc + (r.actualPax || 0),
      0,
    );
    const uniqueSpjIds = new Set(records.map((r) => r.spjId));
    const totalSpjs = uniqueSpjIds.size;

    const savedBatchId = await this.dataSource.transaction(async (manager) => {
      const dateStr = dto.paymentDate.replace(/-/g, '').slice(0, 6);
      const countToday = await manager.count(RestaurantSettlementBatchEntity);
      const batchNo = `BATCH-RM-${dateStr}-${String(countToday + 1).padStart(4, '0')}`;
      const idempotencyKey = `BATCH-RM-PAY-${batchNo}`;

      // 1. Cek apakah batch sudah tersimpan sebelumnya
      const existingBatch = await manager.findOne(
        RestaurantSettlementBatchEntity,
        {
          where: { batchNo },
        },
      );
      if (existingBatch) {
        return existingBatch.id;
      }

      // 2. Cek apakah ada accounting event / jurnal yang sudah pernah terposting dengan kunci idempotensi ini
      const existingEvent = await manager.findOne(AccountingEventEntity, {
        where: { idempotencyKey },
      });

      let journalId: string;
      const adminFee = dto.adminFee ? Number(dto.adminFee) : 0;
      const adminFeeAcc =
        adminFee > 0 && isBank
          ? await manager.findOne(AccountEntity, {
              where: [{ code: '59103' }, { code: '59102' }],
            })
          : null;

      if (existingEvent && existingEvent.journalEntryId) {
        // Pulihkan dari jurnal yang sudah ada
        journalId = existingEvent.journalEntryId;
      } else {
        const lines: any[] = [
          {
            accountId: payableAcc.id,
            debit: totalAmount,
            credit: 0,
            description: `Pelunasan Utang Restoran ${restaurant.name} (${batchNo})`,
          },
        ];

        if (adminFee > 0 && isBank && adminFeeAcc) {
          lines.push({
            accountId: adminFeeAcc.id,
            debit: adminFee,
            credit: 0,
            description: `Biaya Admin Transfer Bank (${batchNo})`,
          });
        }

        const totalCreditBank = Number(
          MoneyHelper.add(totalAmount, adminFee > 0 && isBank ? adminFee : 0),
        );

        lines.push({
          accountId: targetCreditAccountId,
          debit: 0,
          credit: totalCreditBank,
          description: `Pengeluaran ${paymentSourceLabel} untuk Kupon Makan Restoran${adminFee > 0 && isBank ? ` (+ Admin Rp ${adminFee.toLocaleString('id-ID')})` : ''}`,
        });

        const jv = await this.accountingPostingService.postJournal(
          {
            journalDate: dto.paymentDate,
            sourceType: JournalSourceType.BANK_TRANSACTION,
            description: `Pembayaran Gelondongan Kupon Makan (${batchNo}) - ${restaurant.name} (${totalSpjs} SPJ / ${totalCoupons} Kupon)`,
            lines,
            idempotencyKey,
          },
          userId,
          manager,
        );
        journalId = jv.id;
      }

      const batch = manager.create(RestaurantSettlementBatchEntity, {
        companyId: records[0].companyId,
        batchNo,
        restaurantId: restaurant.id,
        restaurantName: restaurant.name,
        totalSpjs,
        totalCoupons,
        totalAmount,
        adminFee: adminFee > 0 && isBank ? adminFee : 0,
        paymentDate: dto.paymentDate,
        bankAccountId: dto.bankAccountId,
        referenceNumber: dto.referenceNumber,
        receiptUrl: dto.receiptUrl,
        journalId,
        status: 'COMPLETED',
        notes: dto.notes,
        createdById: userId,
      });

      const savedBatch = await manager.save(batch);

      for (const r of records) {
        r.status = SpjMealRecordStatus.PAID;
        r.settlementBatchId = savedBatch.id;
        await manager.save(r);
      }

      return savedBatch.id;
    });

    return this.getBatchDetail(savedBatchId);
  }

  /**
   * Mengambil riwayat batch pembayaran gelondongan restoran
   */
  async getBatches(
    filter?: RestaurantSettlementFilterDto,
  ): Promise<RestaurantSettlementBatchEntity[]> {
    const sortDirection = filter?.sortDirection === 'ASC' ? 'ASC' : 'DESC';
    const qb = this.batchRepo
      .createQueryBuilder('batch')
      .leftJoinAndSelect('batch.journal', 'journal')
      .leftJoinAndSelect('batch.restaurant', 'restaurant')
      .leftJoinAndSelect('batch.bankAccount', 'bankAccount')
      .leftJoinAndSelect('batch.createdBy', 'createdBy');

    if (filter?.dateFrom) {
      qb.andWhere('batch.paymentDate >= :dateFrom', {
        dateFrom: filter.dateFrom,
      });
    }
    if (filter?.dateTo) {
      qb.andWhere('batch.paymentDate <= :dateTo', { dateTo: filter.dateTo });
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
   * Mengambil rincian 1 batch pembayaran restoran beserta teks WhatsApp remitan
   */
  async getBatchDetail(batchId: string): Promise<any> {
    const batch = await this.batchRepo.findOne({
      where: { id: batchId },
      relations: [
        'journal',
        'restaurant',
        'bankAccount',
        'createdBy',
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

    // Format WhatsApp remitan rincian kupon
    let waText = `*REKAPITULASI PEMBAYARAN KUPON SERVIS MAKAN PENUMPANG*\n`;
    waText += `*PT SS TRAVELINK OFFICIAL*\n`;
    waText += `----------------------------------------\n`;
    waText += `No. Batch: ${batch.batchNo}\n`;
    waText += `Restoran Mitra: ${batch.restaurantName}\n`;
    waText += `Tanggal Transfer: ${batch.paymentDate}\n`;
    waText += `Rekening Asal: ${batch.bankAccount?.name || 'Bank BCA'}\n`;
    waText += `Ref Transfer: ${batch.referenceNumber || '-'}\n`;
    waText += `Total SPJ Bus: ${batch.totalSpjs} Perjalanan\n`;
    waText += `Total Kupon Makan: ${batch.totalCoupons} Kupon\n`;
    waText += `*TOTAL DITRANSFER: Rp ${batch.totalAmount.toLocaleString('id-ID')}*\n`;
    waText += `----------------------------------------\n`;
    waText += `*Rincian Perjalanan Bus:*\n`;

    if (batch.items && batch.items.length > 0) {
      batch.items.forEach((item, idx) => {
        const spjNo = item.spj?.spjNo || 'SPJ';
        const busNo = item.spj?.vehicle?.plateNumber || 'Bus';
        const route = item.spjLeg
          ? `${item.spjLeg.origin} ➔ ${item.spjLeg.destination}`
          : 'Rute';
        waText += `${idx + 1}. ${spjNo} (${busNo}): ${route} | ${item.actualPax} Kupon x Rp ${item.ratePerPax.toLocaleString('id-ID')} = Rp ${item.totalAmount.toLocaleString('id-ID')}\n`;
      });
    }

    waText += `----------------------------------------\n`;
    waText += `Bukti transfer terlampir. Terima kasih atas kerjasama yang terjalin baik dengan PT SS Travelink Official.`;

    return {
      ...batch,
      whatsappRemittanceText: waText,
    };
  }

  /**
   * Mengambil daftar seluruh restoran mitra
   */
  async getRestaurants(): Promise<RestaurantEntity[]> {
    return this.restaurantRepo.find({
      where: { isActive: true },
      order: { name: 'ASC' },
    });
  }
}
