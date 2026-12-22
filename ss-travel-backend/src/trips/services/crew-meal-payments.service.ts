import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Optional,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like } from 'typeorm';
import {
  SpjEntity,
  CrewMealPaymentEntity,
  SpjCrewAssignmentEntity,
  CrewMealPaymentCategory,
  CrewMealPaymentStatus,
  CrewPayoutTiming,
  SpjPaymentMethod,
  SpjRevenueDeclarationType,
  CrewAssignmentRole,
  TripServiceType,
  SpjFinancialStatus,
} from '../../@models/trips';
import { AccountEntity } from '../../@models/finance/account.entity';
import { BankAccountEntity } from '../../@models/finance/bank-account.entity';
import { CashAccountEntity } from '../../@models/finance/cash-account.entity';
import { AccountingPostingService } from '../../finance/services/accounting-posting.service';
import { JournalSourceType } from '../../@models/finance/journal-entry.entity';
import {
  CreateCrewMealPaymentDto,
  DisburseEarlyMealPaymentDto,
  AddPerpalPaymentDto,
  ClaimFullSeatBonusDto,
  AddHotelPaymentDto,
} from '../../@dto/trips/crew-meal-payment.dto';
import { MoneyHelper } from '../../@common/helpers/money.helper';

@Injectable()
export class CrewMealPaymentsService {
  constructor(
    @InjectRepository(SpjEntity)
    private readonly spjRepo: Repository<SpjEntity>,
    @InjectRepository(CrewMealPaymentEntity)
    private readonly paymentRepo: Repository<CrewMealPaymentEntity>,
    @InjectRepository(SpjCrewAssignmentEntity)
    private readonly crewAssignmentRepo: Repository<SpjCrewAssignmentEntity>,
    @InjectRepository(AccountEntity)
    private readonly accountRepo: Repository<AccountEntity>,
    @InjectRepository(BankAccountEntity)
    private readonly bankAccountRepo: Repository<BankAccountEntity>,
    @InjectRepository(CashAccountEntity)
    private readonly cashAccountRepo: Repository<CashAccountEntity>,
    @Optional()
    private readonly accountingPostingService?: AccountingPostingService,
  ) {}

  /**
   * Menampilkan seluruh baris hak kompensasi kru SPJ (Uang Makan, Premi Ritase, Bonus Full Seat, Komisi Kargo)
   */
  async findBySpjId(spjId: string): Promise<CrewMealPaymentEntity[]> {
    const existing = await this.paymentRepo.find({
      where: { spjId },
      relations: [
        'crew',
        'crewAssignment',
        'cashAccount',
        'bankAccount',
        'payer',
      ],
      order: {
        paymentCategory: 'ASC',
        createdAt: 'ASC',
      },
    });

    if (existing.length === 0) {
      // Auto-sync dari crew assignments jika belum ada record pembayaran yang tersimpan
      const synced = await this.syncFromCrewAssignments(spjId);
      if (synced && synced.length > 0) {
        return this.paymentRepo.find({
          where: { spjId },
          relations: [
            'crew',
            'crewAssignment',
            'cashAccount',
            'bankAccount',
            'payer',
          ],
          order: {
            paymentCategory: 'ASC',
            createdAt: 'ASC',
          },
        });
      }
    }

    return existing;
  }

  /**
   * Menambahkan baris pembayaran kompensasi kru secara manual
   */
  async create(
    spjId: string,
    dto: CreateCrewMealPaymentDto,
    _userId: string,
  ): Promise<CrewMealPaymentEntity> {
    const spj = await this.spjRepo.findOne({ where: { id: spjId } });
    if (!spj) {
      throw new NotFoundException(`SPJ dengan ID '${spjId}' tidak ditemukan.`);
    }

    const amount = MoneyHelper.toAmount(dto.amount);
    if (MoneyHelper.toDecimal(amount).lte(0)) {
      throw new BadRequestException(
        'Nominal hak kompensasi harus lebih besar dari 0.',
      );
    }

    const payment = this.paymentRepo.create({
      companyId: spj.companyId,
      spjId,
      crewAssignmentId: dto.crewAssignmentId,
      crewId: dto.crewId,
      paymentCategory: dto.paymentCategory,
      amount,
      payoutTiming: dto.payoutTiming || CrewPayoutTiming.AT_SETTLEMENT,
      status: CrewMealPaymentStatus.PENDING,
      notes: dto.notes,
    });

    return this.paymentRepo.save(payment);
  }

  /**
   * Skenario 2: Pencairan Lebih Awal di Tengah Perjalanan (Early Payout via Bank Transfer)
   * Contoh: Transfer uang nafkah keluarga driver di tengah tour pariwisata multi-day
   */
  async disburseEarly(
    paymentId: string,
    dto: DisburseEarlyMealPaymentDto,
    userId: string,
  ): Promise<CrewMealPaymentEntity> {
    const payment = await this.paymentRepo.findOne({
      where: { id: paymentId },
      relations: ['crew', 'spj'],
    });

    if (!payment) {
      throw new NotFoundException(
        `Baris hak kompensasi kru ID '${paymentId}' tidak ditemukan.`,
      );
    }

    if (payment.status === CrewMealPaymentStatus.PAID) {
      throw new BadRequestException(
        'Kompensasi ini telah dicairkan sebelumnya.',
      );
    }

    payment.status = CrewMealPaymentStatus.PAID;
    payment.payoutTiming = CrewPayoutTiming.EARLY_DISBURSEMENT;
    payment.paidAt = new Date();
    payment.paymentMethod = dto.paymentMethod;
    payment.bankAccountId = dto.bankAccountId;
    payment.cashAccountId = dto.cashAccountId;
    payment.paidBy = userId;
    payment.receiptRef = dto.receiptRef;
    if (dto.notes) {
      payment.notes = payment.notes
        ? `${payment.notes} | ${dto.notes}`
        : dto.notes;
    }

    const saved = await this.paymentRepo.save(payment);

    // Posting Jurnal Mid-Trip Payout (Skenario 2 Jurnal #4)
    if (
      this.accountingPostingService &&
      typeof this.accountingPostingService.postJournal === 'function'
    ) {
      try {
        let debitAccountId: string | undefined;
        let targetAccCode = '53101'; // Default: Beban Uang Makan Kru
        if (
          payment.paymentCategory === CrewMealPaymentCategory.TRIP_INCENTIVE
        ) {
          targetAccCode = '53102'; // Beban Premi Kru
        } else if (
          payment.paymentCategory === CrewMealPaymentCategory.FULL_SEAT_BONUS
        ) {
          targetAccCode = '53103'; // Beban Bonus Full Seat
        } else if (
          payment.paymentCategory === CrewMealPaymentCategory.CARGO_COMMISSION
        ) {
          targetAccCode = '53104'; // Beban Komisi Kargo Kru
        } else if (
          payment.paymentCategory === CrewMealPaymentCategory.PERPAL_ALLOWANCE ||
          payment.paymentCategory === CrewMealPaymentCategory.HOTEL_ALLOWANCE
        ) {
          targetAccCode = '52106'; // Beban Akomodasi & Penginapan Kru Bus
        }

        const expenseAcc = await this.accountRepo.findOne({
          where: { code: targetAccCode },
        });
        if (expenseAcc) debitAccountId = expenseAcc.id;

        let creditAccountId: string | undefined;
        if (
          dto.paymentMethod === SpjPaymentMethod.BANK_TRANSFER &&
          dto.bankAccountId
        ) {
          const bank = await this.bankAccountRepo.findOne({
            where: { id: dto.bankAccountId },
          });
          if (bank) creditAccountId = bank.accountId;
        } else if (dto.cashAccountId) {
          const cash = await this.cashAccountRepo.findOne({
            where: { id: dto.cashAccountId },
          });
          if (cash) creditAccountId = cash.accountId;
        }

        if (debitAccountId && creditAccountId) {
          const numAmount = parseFloat(payment.amount);
          if (numAmount > 0) {
            await this.accountingPostingService.postJournal(
              {
                journalDate: new Date().toISOString().split('T')[0],
                sourceType: JournalSourceType.BANK_TRANSACTION,
                sourceId: saved.id,
                description: `Pencairan di Muka Kompensasi Kru (${payment.paymentCategory}) SPJ ${payment.spj?.spjNo || payment.spjId} - ${payment.crew?.name || 'Kru'}`,
                lines: [
                  {
                    accountId: debitAccountId,
                    debit: numAmount,
                    credit: 0,
                    description: `Beban ${targetAccCode} Mid-Trip Payout: ${payment.crew?.name || 'Kru'}`,
                    tripId: payment.spjId,
                    vehicleId: payment.spj?.vehicleId,
                    costCenterId: payment.spj?.costCenterId,
                    businessUnitId: payment.spj?.businessUnitId,
                  },
                  {
                    accountId: creditAccountId,
                    debit: 0,
                    credit: numAmount,
                    description: `Pencairan Bank/Kas Hak Kru: ${payment.crew?.name || 'Kru'}`,
                    tripId: payment.spjId,
                    vehicleId: payment.spj?.vehicleId,
                    costCenterId: payment.spj?.costCenterId,
                    businessUnitId: payment.spj?.businessUnitId,
                  },
                ],
                idempotencyKey: `CREW-EARLY-${saved.id}`,
              },
              userId,
            );
          }
        }
      } catch (err) {
        // Abaikan jika posting gagal agar tidak memblokir operasional di jalan
      }
    }

    return saved;
  }

  /**
   * Otomasi Rate Snapshotting: Menyalin hak uang makan & premi dari penugasan kru ke baris pembayaran permanen
   */
  async syncFromCrewAssignments(
    spjId: string,
  ): Promise<CrewMealPaymentEntity[]> {
    const spj = await this.spjRepo.findOne({
      where: { id: spjId },
      relations: ['crewAssignments', 'revenueDeclarations'],
    });

    if (!spj || !spj.crewAssignments) {
      return [];
    }

    if (spj.financialStatus === SpjFinancialStatus.SETTLED) {
      throw new BadRequestException(
        'Tidak dapat menyinkronkan hak kru pada SPJ yang sudah selesai direkonsiliasi (SETTLED).',
      );
    }

    for (const assignment of spj.crewAssignments) {
      if (!assignment.crewId) continue;

      // 1. Uang Makan
      const mealAmount = MoneyHelper.toAmount(assignment.mealAllowanceSnapshot);
      if (MoneyHelper.toDecimal(mealAmount).gt(0)) {
        const existingMeal = await this.paymentRepo.findOne({
          where: {
            spjId,
            crewAssignmentId: assignment.id,
            paymentCategory: CrewMealPaymentCategory.MEAL_ALLOWANCE,
          },
        });
        if (!existingMeal) {
          const mealPay = this.paymentRepo.create({
            companyId: spj.companyId,
            spjId,
            crewAssignmentId: assignment.id,
            crewId: assignment.crewId,
            paymentCategory: CrewMealPaymentCategory.MEAL_ALLOWANCE,
            amount: mealAmount,
            payoutTiming: CrewPayoutTiming.AT_SETTLEMENT,
            status: CrewMealPaymentStatus.PENDING,
            notes: `Uang Makan (${assignment.role})`,
          });
          await this.paymentRepo.save(mealPay);
        }
      }

      // 2. Premi Ritase / Harian
      const incentiveAmount = MoneyHelper.toAmount(
        assignment.incentiveSnapshot,
      );
      if (MoneyHelper.toDecimal(incentiveAmount).gt(0)) {
        const existingInc = await this.paymentRepo.findOne({
          where: {
            spjId,
            crewAssignmentId: assignment.id,
            paymentCategory: CrewMealPaymentCategory.TRIP_INCENTIVE,
          },
        });
        if (!existingInc) {
          const incPay = this.paymentRepo.create({
            companyId: spj.companyId,
            spjId,
            crewAssignmentId: assignment.id,
            crewId: assignment.crewId,
            paymentCategory: CrewMealPaymentCategory.TRIP_INCENTIVE,
            amount: incentiveAmount,
            payoutTiming: assignment.notes?.includes('EARLY_DISBURSEMENT')
              ? CrewPayoutTiming.EARLY_DISBURSEMENT
              : CrewPayoutTiming.AT_SETTLEMENT,
            status: CrewMealPaymentStatus.PENDING,
            notes: `Premi Ritase/Kompensasi (${assignment.role})`,
          });
          await this.paymentRepo.save(incPay);
        }
      }
    }

    // 3. Self-Healing Komisi Kargo Kru dari Deklarasi Kargo Aktif
    if (spj.revenueDeclarations && spj.revenueDeclarations.length > 0) {
      const cargoDeclarations = spj.revenueDeclarations.filter(
        (r) =>
          (r.declarationType === SpjRevenueDeclarationType.CARGO_MOTORCYCLE ||
            r.declarationType === SpjRevenueDeclarationType.CARGO_BOX) &&
          Number(r.crewCommissionAmount) > 0,
      );

      for (const cd of cargoDeclarations) {
        const existingCargoPayment = await this.paymentRepo.findOne({
          where: [
            {
              spjId,
              paymentCategory: CrewMealPaymentCategory.CARGO_COMMISSION,
              notes: Like(`%[DeclID: ${cd.id}]%`),
            },
            {
              spjId,
              paymentCategory: CrewMealPaymentCategory.CARGO_COMMISSION,
              amount: MoneyHelper.toAmount(cd.crewCommissionAmount),
            },
          ],
        });

        if (!existingCargoPayment) {
          const defaultDriver =
            spj.crewAssignments?.find(
              (c) => c.role === CrewAssignmentRole.DRIVER,
            ) || spj.crewAssignments?.[0];

          if (defaultDriver?.crewId) {
            const cargoTypeName =
              cd.declarationType === SpjRevenueDeclarationType.CARGO_MOTORCYCLE
                ? 'Paket Sepeda Motor'
                : cd.declarationType === SpjRevenueDeclarationType.CARGO_BOX
                  ? 'Paket Kardus'
                  : cd.declarationType;
            const resiText =
              cd.sourceReference && cd.sourceReference !== '-'
                ? ` • No. Resi: ${cd.sourceReference}`
                : '';
            const pctFormatted = `${Number(cd.crewCommissionPercentage)}%`;

            const cargoPay = this.paymentRepo.create({
              companyId: spj.companyId,
              spjId,
              crewAssignmentId: defaultDriver.id,
              crewId: defaultDriver.crewId,
              paymentCategory: CrewMealPaymentCategory.CARGO_COMMISSION,
              amount: MoneyHelper.toAmount(cd.crewCommissionAmount),
              payoutTiming: CrewPayoutTiming.AT_SETTLEMENT,
              status: CrewMealPaymentStatus.PENDING,
              notes: `Komisi Kargo: ${cargoTypeName} (${pctFormatted})${resiText} [DeclID: ${cd.id}]`,
            });
            await this.paymentRepo.save(cargoPay);
          }
        }
      }
    }

    return this.findBySpjId(spjId);
  }

  /**
   * Menambahkan Uang Perpal Kru (Uang Makan Tambahan Menginap di Terminal - Khusus AKAP)
   */
  async addPerpalPayment(
    spjId: string,
    dto: AddPerpalPaymentDto,
    _userId: string,
  ): Promise<CrewMealPaymentEntity[]> {
    const spj = await this.spjRepo.findOne({
      where: { id: spjId },
      relations: ['crewAssignments'],
    });

    if (!spj) {
      throw new NotFoundException(`SPJ ID '${spjId}' tidak ditemukan.`);
    }

    if (spj.financialStatus === SpjFinancialStatus.SETTLED) {
      throw new BadRequestException(
        'Tidak dapat menambahkan uang perpal pada SPJ yang sudah selesai direkonsiliasi (SETTLED).',
      );
    }

    if (spj.serviceType === TripServiceType.WISATA) {
      throw new BadRequestException(
        'Uang perpal menginap di terminal hanya berlaku untuk layanan AKAP. Untuk layanan pariwisata/charter, gunakan Hak Uang Hotel Kru.',
      );
    }

    const days = Math.max(1, Number(dto.daysCount) || 1);
    const ratePerDay = MoneyHelper.toAmount(dto.amountPerPersonPerDay);
    const totalAmountPerPerson = MoneyHelper.mul(ratePerDay, days);

    for (const assignmentId of dto.crewAssignmentIds) {
      const assignment = spj.crewAssignments?.find(
        (c) => c.id === assignmentId,
      );
      if (!assignment || !assignment.crewId) continue;

      const perpalPayment = this.paymentRepo.create({
        companyId: spj.companyId,
        spjId,
        crewAssignmentId: assignment.id,
        crewId: assignment.crewId,
        paymentCategory: CrewMealPaymentCategory.PERPAL_ALLOWANCE,
        amount: totalAmountPerPerson,
        payoutTiming: dto.payoutTiming || CrewPayoutTiming.AT_SETTLEMENT,
        status: CrewMealPaymentStatus.PENDING,
        notes: `Uang Perpal (${days} Hari di ${dto.terminalLocation || 'Terminal'})${dto.notes ? ' - ' + dto.notes : ''}`,
      });

      await this.paymentRepo.save(perpalPayment);
    }

    return this.findBySpjId(spjId);
  }

  /**
   * Menambahkan Hak Uang Hotel Kru (Akomodasi Khusus Layanan Wisata / Charter)
   */
  async addHotelPayment(
    spjId: string,
    dto: AddHotelPaymentDto,
    _userId: string,
  ): Promise<CrewMealPaymentEntity[]> {
    const spj = await this.spjRepo.findOne({
      where: { id: spjId },
      relations: ['crewAssignments'],
    });

    if (!spj) {
      throw new NotFoundException(`SPJ ID '${spjId}' tidak ditemukan.`);
    }

    if (spj.financialStatus === SpjFinancialStatus.SETTLED) {
      throw new BadRequestException(
        'Tidak dapat menambahkan uang hotel pada SPJ yang sudah selesai direkonsiliasi (SETTLED).',
      );
    }

    if (spj.serviceType !== TripServiceType.WISATA) {
      throw new BadRequestException(
        'Hak uang hotel kru hanya berlaku untuk layanan sewa bus Pariwisata / Charter. Untuk layanan AKAP, gunakan Uang Perpal Terminal.',
      );
    }

    const nights = Math.max(1, Number(dto.nightsCount) || 1);
    const ratePerNight = MoneyHelper.toAmount(dto.amountPerPersonPerNight);
    const totalAmountPerPerson = MoneyHelper.mul(ratePerNight, nights);

    for (const assignmentId of dto.crewAssignmentIds) {
      const assignment = spj.crewAssignments?.find(
        (c) => c.id === assignmentId,
      );
      if (!assignment || !assignment.crewId) continue;

      const hotelPayment = this.paymentRepo.create({
        companyId: spj.companyId,
        spjId,
        crewAssignmentId: assignment.id,
        crewId: assignment.crewId,
        paymentCategory: CrewMealPaymentCategory.HOTEL_ALLOWANCE,
        amount: totalAmountPerPerson,
        payoutTiming: dto.payoutTiming || CrewPayoutTiming.AT_SETTLEMENT,
        status: CrewMealPaymentStatus.PENDING,
        notes: `Uang Hotel (${nights} Malam di ${dto.hotelLocation || 'Hotel'})${dto.notes ? ' - ' + dto.notes : ''}`,
      });

      await this.paymentRepo.save(hotelPayment);
    }

    return this.findBySpjId(spjId);
  }

  /**
   * Klaim Bonus Full Seat Kru (Okupansi Penumpang 100%)
   */
  async claimFullSeatBonus(
    spjId: string,
    dto: ClaimFullSeatBonusDto,
    _userId: string,
  ): Promise<CrewMealPaymentEntity[]> {
    const spj = await this.spjRepo.findOne({
      where: { id: spjId },
      relations: [
        'crewAssignments',
        'vehicle',
        'legs',
        'revenueDeclarations',
        'parentSpj',
        'parentSpj.vehicle',
      ],
    });

    if (!spj) {
      throw new NotFoundException(`SPJ ID '${spjId}' tidak ditemukan.`);
    }

    if (spj.financialStatus === SpjFinancialStatus.SETTLED) {
      throw new BadRequestException(
        'Tidak dapat mengklaim bonus full seat pada SPJ yang sudah selesai direkonsiliasi (SETTLED).',
      );
    }

    if (spj.serviceType === TripServiceType.WISATA) {
      throw new BadRequestException(
        'Klaim bonus full seat hanya berlaku untuk layanan bus reguler AKAP, tidak berlaku untuk layanan wisata/charter.',
      );
    }

    const capacity =
      spj.parentSpj?.vehicle?.capacity || spj.vehicle?.capacity || 24;
    const maxLegPax =
      spj.legs?.reduce((max, l) => Math.max(max, l.passengerCount || 0), 0) ||
      0;
    const totalTickets =
      spj.revenueDeclarations?.reduce(
        (sum, r) => sum + (r.ticketCount || 0),
        0,
      ) || 0;
    const currentMaxPax = Math.max(maxLegPax, totalTickets);

    if (currentMaxPax < capacity) {
      throw new BadRequestException(
        `Klaim bonus full seat ditolak: Okupansi penumpang (${currentMaxPax} pax) belum memenuhi kapasitas penuh 100% armada bus (${capacity} kursi).`,
      );
    }

    const bonusAmount = MoneyHelper.toAmount(dto.bonusAmountPerPerson);

    for (const assignmentId of dto.crewAssignmentIds) {
      const assignment = spj.crewAssignments?.find(
        (c) => c.id === assignmentId,
      );
      if (!assignment || !assignment.crewId) continue;

      // Cek apakah sudah pernah ada bonus full seat untuk assignment ini
      const existing = await this.paymentRepo.findOne({
        where: {
          spjId,
          crewAssignmentId: assignment.id,
          paymentCategory: CrewMealPaymentCategory.FULL_SEAT_BONUS,
        },
      });

      if (existing) {
        existing.amount = bonusAmount;
        if (dto.notes)
          existing.notes = `Bonus Full Seat (100% Okupansi) - ${dto.notes}`;
        await this.paymentRepo.save(existing);
      } else {
        const bonusPay = this.paymentRepo.create({
          companyId: spj.companyId,
          spjId,
          crewAssignmentId: assignment.id,
          crewId: assignment.crewId,
          paymentCategory: CrewMealPaymentCategory.FULL_SEAT_BONUS,
          amount: bonusAmount,
          payoutTiming: CrewPayoutTiming.AT_SETTLEMENT,
          status: CrewMealPaymentStatus.PENDING,
          notes: `Bonus Full Seat (100% Okupansi)${dto.notes ? ' - ' + dto.notes : ''}`,
        });

        await this.paymentRepo.save(bonusPay);
      }
    }

    return this.findBySpjId(spjId);
  }

  /**
   * Menghapus baris hak kompensasi kru yang belum cair (PENDING)
   */
  async delete(paymentId: string, _userId?: string): Promise<boolean> {
    const payment = await this.paymentRepo.findOne({
      where: { id: paymentId },
      relations: ['spj'],
    });

    if (!payment) {
      throw new NotFoundException(
        `Baris hak kompensasi '${paymentId}' tidak ditemukan.`,
      );
    }

    if (payment.spj?.financialStatus === SpjFinancialStatus.SETTLED) {
      throw new BadRequestException(
        'Tidak dapat menghapus hak kompensasi kru pada SPJ yang sudah selesai direkonsiliasi (SETTLED).',
      );
    }

    if (payment.status === CrewMealPaymentStatus.PAID) {
      throw new BadRequestException(
        'Hak kompensasi yang sudah dicairkan atau terbayar tidak dapat dihapus.',
      );
    }

    await this.paymentRepo.remove(payment);
    return true;
  }
}
