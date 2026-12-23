import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Optional,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  SpjEntity,
  SpjUjEntity,
  SpjUjDisbursementEntity,
  SpjUjExpenseEntity,
  SpjUjReturnEntity,
  SpjUjAdditionalRequestEntity,
  SpjCrewAssignmentEntity,
  SpjUjStatus,
  SpjDisbursementType,
  SpjPaymentMethod,
  SpjAdditionalRequestStatus,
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
  CreateSpjUjDisbursementDto,
  CreateSpjUjReturnDto,
  CreateSpjUjAdditionalRequestDto,
  ProcessAdditionalRequestDto,
  UjRolloverDto,
} from '../../@dto/trips/spj-uj.dto';
import { MoneyHelper } from '../../@common/helpers/money.helper';

@Injectable()
export class SpjUjService {
  constructor(
    @InjectRepository(SpjEntity)
    private readonly spjRepo: Repository<SpjEntity>,
    @InjectRepository(SpjUjEntity)
    private readonly ujRepo: Repository<SpjUjEntity>,
    @InjectRepository(SpjUjDisbursementEntity)
    private readonly disbRepo: Repository<SpjUjDisbursementEntity>,
    @InjectRepository(SpjUjExpenseEntity)
    private readonly ujExpenseRepo: Repository<SpjUjExpenseEntity>,
    @InjectRepository(SpjUjReturnEntity)
    private readonly returnRepo: Repository<SpjUjReturnEntity>,
    @InjectRepository(SpjUjAdditionalRequestEntity)
    private readonly additionalReqRepo: Repository<SpjUjAdditionalRequestEntity>,
    @InjectRepository(SpjCrewAssignmentEntity)
    private readonly crewRepo: Repository<SpjCrewAssignmentEntity>,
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
   * Mengambil atau membuat amplop UJ (SpjUjEntity) untuk SPJ terkait
   */
  async getOrCreateUj(spjId: string): Promise<SpjUjEntity> {
    const spj = await this.spjRepo.findOne({
      where: { id: spjId },
      relations: ['crewAssignments', 'crewAssignments.crew'],
    });

    if (!spj) {
      throw new NotFoundException(`SPJ dengan ID '${spjId}' tidak ditemukan.`);
    }

    let uj = await this.ujRepo.findOne({
      where: { spjId },
      relations: [
        'crew',
        'disbursements',
        'disbursements.cashAccount',
        'disbursements.bankAccount',
        'disbursements.disburser',
        'disbursements.crewAssignment',
        'expenses',
        'expenses.expense',
        'expenses.crewAssignment',
        'returns',
        'returns.cashAccount',
        'returns.bankAccount',
        'returns.receiver',
        'returns.crewAssignment',
        'additionalRequests',
        'additionalRequests.requester',
        'additionalRequests.processor',
        'rolloverFromSpj',
        'rolloverToSpj',
      ],
      order: {
        createdAt: 'ASC',
      },
    });

    if (!uj) {
      // Tentukan kru pemegang UJ: prioritaskan DRIVER 1, lalu CO_DRIVER, atau kru pertama
      const driver1 =
        spj.crewAssignments?.find(
          (c) => c.role === CrewAssignmentRole.DRIVER,
        ) || spj.crewAssignments?.[0];

      if (!driver1 || !driver1.crewId) {
        throw new BadRequestException(
          'SPJ belum memiliki kru driver yang ditugaskan untuk memegang amplop UJ.',
        );
      }

      uj = this.ujRepo.create({
        spjId,
        companyId: spj.companyId,
        crewId: driver1.crewId,
        status: SpjUjStatus.DRAFT,
        totalDisbursed: '0.00',
        totalSpent: '0.00',
        totalReturned: '0.00',
        balance: '0.00',
      });

      await this.ujRepo.save(uj);
      return this.getOrCreateUj(spjId);
    }

    return uj;
  }

  /**
   * Pencairan UJ (Awal di Pool maupun Tambahan di Jalan)
   */
  async disburse(
    spjId: string,
    dto: CreateSpjUjDisbursementDto,
    userId: string,
  ): Promise<SpjUjEntity> {
    const uj = await this.getOrCreateUj(spjId);

    const spj = await this.spjRepo.findOne({
      where: { id: spjId },
      relations: ['crewAssignments', 'crewAssignments.crew'],
    });

    if (spj && spj.financialStatus === SpjFinancialStatus.SETTLED) {
      throw new BadRequestException(
        'Tidak dapat mencairkan UJ pada SPJ yang sudah selesai direkonsiliasi (SETTLED).',
      );
    }

    const amount = MoneyHelper.toAmount(dto.amount);
    if (MoneyHelper.toDecimal(amount).lte(0)) {
      throw new BadRequestException(
        'Nominal pencairan UJ harus lebih besar dari 0.',
      );
    }

    const disbursement = this.disbRepo.create({
      spjUjId: uj.id,
      crewAssignmentId: dto.crewAssignmentId,
      disbursementType: dto.disbursementType || SpjDisbursementType.INITIAL,
      amount,
      paymentMethod: dto.paymentMethod,
      cashAccountId: dto.cashAccountId,
      bankAccountId: dto.bankAccountId,
      disbursedBy: userId,
      receiptRef: dto.receiptRef,
      notes: dto.notes,
    });

    const savedDisbursement = await this.disbRepo.save(disbursement);

    // Posting Jurnal Pengeluaran Modal UJ ke GL (Blueprint Skenario 1 Jurnal #1 / Skenario 2 Jurnal #2)
    // (Debit) 13101 - Uang Jalan (UJ) Kru Perjalanan Bus
    // (Kredit) Kas Tunai Pool / Rekening Bank Operasional Terkait
    if (
      this.accountingPostingService &&
      typeof this.accountingPostingService.postJournal === 'function' &&
      dto.paymentMethod !== SpjPaymentMethod.ROLLOVER
    ) {
      try {
        let creditAccountId: string | undefined;
        let paymentSourceLabel = 'Kas/Bank';

        if (dto.paymentMethod === SpjPaymentMethod.BANK_TRANSFER) {
          let bank = dto.bankAccountId
            ? await this.bankAccountRepo.findOne({
                where: { id: dto.bankAccountId },
              })
            : null;

          if (!bank) {
            const spjForBank = await this.spjRepo.findOne({
              where: { id: spjId },
            });
            const targetCode =
              spjForBank?.serviceType === TripServiceType.WISATA
                ? 'BANK-BCA-OPS-WIS'
                : 'BANK-BCA-OPS-AKAP';
            bank = await this.bankAccountRepo.findOne({
              where: { code: targetCode, isActive: true },
            });
            if (!bank) {
              bank = await this.bankAccountRepo.findOne({
                where: { isActive: true },
              });
            }
          }

          if (bank) {
            savedDisbursement.bankAccountId = bank.id;
            await this.disbRepo.save(savedDisbursement);
            creditAccountId = bank.accountId;
            paymentSourceLabel = bank.bankName
              ? `Bank ${bank.bankName}`
              : 'Bank Transfer';
          }
        } else if (
          dto.paymentMethod === SpjPaymentMethod.CASH &&
          dto.cashAccountId
        ) {
          const cash = await this.cashAccountRepo.findOne({
            where: { id: dto.cashAccountId },
          });
          if (cash) {
            creditAccountId = cash.accountId;
            paymentSourceLabel = cash.name || 'Kas Tunai Pool';
          }
        }

        const ujExpenseAcc = await this.accountRepo.findOne({
          where: { code: '13101' },
        });

        if (ujExpenseAcc && creditAccountId) {
          const numAmount = parseFloat(amount);
          if (numAmount > 0) {
            const spj = await this.spjRepo.findOne({
              where: { id: spjId },
              relations: ['crewAssignments', 'crewAssignments.crew'],
            });

            const crewName =
              disbursement.crewAssignment?.crew?.name ||
              spj?.crewAssignments?.find(
                (c) => c.role === CrewAssignmentRole.DRIVER,
              )?.crew?.name ||
              'Kru';

            const adminFee = dto.adminFee ? Number(dto.adminFee) : 0;
            const isBankTransfer =
              dto.paymentMethod === SpjPaymentMethod.BANK_TRANSFER;
            if (adminFee > 0 && isBankTransfer) {
              savedDisbursement.adminFee = adminFee.toString();
              await this.disbRepo.save(savedDisbursement);
            }

            const adminFeeAcc =
              adminFee > 0 && isBankTransfer
                ? await this.accountRepo.findOne({
                    where: [{ code: '59103' }, { code: '59102' }],
                  })
                : null;

            const lines: any[] = [
              {
                accountId: ujExpenseAcc.id,
                debit: numAmount,
                credit: 0,
                description: `Uang Muka Operasional UJ SPJ ${spj?.spjNo || spjId}: ${crewName}`,
                tripId: spj?.id,
                vehicleId: spj?.vehicleId,
                businessUnitId: spj?.businessUnitId,
                profitCenterId: spj?.profitCenterId,
                costCenterId: spj?.costCenterId,
              },
            ];

            if (adminFee > 0 && isBankTransfer && adminFeeAcc) {
              lines.push({
                accountId: adminFeeAcc.id,
                debit: adminFee,
                credit: 0,
                description: `Biaya Admin Transfer Bank Pencairan UJ SPJ ${spj?.spjNo || spjId}`,
                tripId: spj?.id,
                vehicleId: spj?.vehicleId,
                businessUnitId: spj?.businessUnitId,
                profitCenterId: spj?.profitCenterId,
                costCenterId: spj?.costCenterId,
              });
            }

            const totalCreditBank = Number(
              MoneyHelper.add(
                numAmount,
                adminFee > 0 && isBankTransfer ? adminFee : 0,
              ),
            );

            lines.push({
              accountId: creditAccountId,
              debit: 0,
              credit: totalCreditBank,
              description: `Pengeluaran ${paymentSourceLabel} Modal UJ SPJ ${spj?.spjNo || spjId}${adminFee > 0 && isBankTransfer ? ` (+ Admin Rp ${adminFee.toLocaleString('id-ID')})` : ''}`,
              tripId: spj?.id,
              vehicleId: spj?.vehicleId,
              businessUnitId: spj?.businessUnitId,
              profitCenterId: spj?.profitCenterId,
              costCenterId: spj?.costCenterId,
            });

            await this.accountingPostingService.postJournal(
              {
                journalDate: new Date().toISOString().split('T')[0],
                sourceType:
                  dto.paymentMethod === SpjPaymentMethod.BANK_TRANSFER
                    ? JournalSourceType.BANK_TRANSACTION
                    : JournalSourceType.CASH_TRANSACTION,
                sourceId: savedDisbursement.id,
                description: `Pencairan UJ (${dto.disbursementType || 'INITIAL'}) SPJ ${spj?.spjNo || spjId} - ${crewName} via ${paymentSourceLabel}`,
                lines,
                idempotencyKey: `UJ-DISBURSE-${savedDisbursement.id}`,
              },
              userId,
            );
          }
        }
      } catch (err) {
        console.error('Gagal memposting jurnal pencairan UJ:', err);
      }
    }

    // Update akumulasi UJ
    uj.totalDisbursed = MoneyHelper.add(uj.totalDisbursed, amount);
    uj.balance = MoneyHelper.sub(
      MoneyHelper.sub(uj.totalDisbursed, uj.totalSpent),
      uj.totalReturned,
    );

    if (uj.status === SpjUjStatus.DRAFT) {
      uj.status = SpjUjStatus.DISBURSED;
    }

    await this.ujRepo.update(uj.id, {
      totalDisbursed: uj.totalDisbursed,
      balance: uj.balance,
      status: uj.status,
    });

    return this.getOrCreateUj(spjId);
  }

  /**
   * Pengembalian Sisa UJ oleh Kru (Tunai / Transfer Bank ke Kasir)
   */
  async recordReturn(
    spjId: string,
    dto: CreateSpjUjReturnDto,
    userId: string,
  ): Promise<SpjUjEntity> {
    const uj = await this.getOrCreateUj(spjId);

    const spj = await this.spjRepo.findOne({ where: { id: spjId } });
    if (spj && spj.financialStatus === SpjFinancialStatus.SETTLED) {
      throw new BadRequestException(
        'Tidak dapat memproses pengembalian UJ pada SPJ yang sudah selesai direkonsiliasi (SETTLED).',
      );
    }

    const amount = MoneyHelper.toAmount(dto.amount);
    if (MoneyHelper.toDecimal(amount).lte(0)) {
      throw new BadRequestException(
        'Nominal pengembalian UJ harus lebih besar dari 0.',
      );
    }

    const returnRecord = this.returnRepo.create({
      spjUjId: uj.id,
      crewAssignmentId: dto.crewAssignmentId,
      amount,
      paymentMethod: dto.paymentMethod,
      cashAccountId: dto.cashAccountId,
      bankAccountId: dto.bankAccountId,
      receivedBy: userId,
      receiptRef: dto.receiptRef,
      notes: dto.notes,
    });

    await this.returnRepo.save(returnRecord);

    uj.totalReturned = MoneyHelper.add(uj.totalReturned, amount);
    uj.balance = MoneyHelper.sub(
      MoneyHelper.sub(uj.totalDisbursed, uj.totalSpent),
      uj.totalReturned,
    );

    if (MoneyHelper.isZero(uj.balance)) {
      uj.status = SpjUjStatus.BALANCED;
    }

    await this.ujRepo.update(uj.id, {
      totalReturned: uj.totalReturned,
      balance: uj.balance,
      status: uj.status,
    });

    return this.getOrCreateUj(spjId);
  }

  /**
   * Pengajuan Tambahan UJ oleh Kru di Tengah Perjalanan
   */
  async requestAdditionalUj(
    spjId: string,
    dto: CreateSpjUjAdditionalRequestDto,
    userId: string,
  ): Promise<SpjUjAdditionalRequestEntity> {
    const uj = await this.getOrCreateUj(spjId);

    const spj = await this.spjRepo.findOne({ where: { id: spjId } });
    if (spj && spj.financialStatus === SpjFinancialStatus.SETTLED) {
      throw new BadRequestException(
        'Tidak dapat mengajukan tambahan UJ pada SPJ yang sudah selesai direkonsiliasi (SETTLED).',
      );
    }

    const amount = MoneyHelper.toAmount(dto.amount);
    if (MoneyHelper.toDecimal(amount).lte(0)) {
      throw new BadRequestException(
        'Nominal pengajuan tambahan UJ harus lebih dari 0.',
      );
    }

    const req = this.additionalReqRepo.create({
      spjId,
      spjUjId: uj.id,
      crewAssignmentId: dto.crewAssignmentId,
      requestedBy: userId,
      amount,
      reason: dto.reason,
      status: SpjAdditionalRequestStatus.PENDING,
    });

    return this.additionalReqRepo.save(req);
  }

  /**
   * Proses Persetujuan / Penolakan Tambahan UJ oleh Finance / Dispatcher
   */
  async processAdditionalRequest(
    requestId: string,
    dto: ProcessAdditionalRequestDto,
    userId: string,
  ): Promise<SpjUjAdditionalRequestEntity> {
    const req = await this.additionalReqRepo.findOne({
      where: { id: requestId },
      relations: ['spjUj'],
    });

    if (!req) {
      throw new NotFoundException(
        `Pengajuan tambahan UJ ID '${requestId}' tidak ditemukan.`,
      );
    }

    if (req.status !== SpjAdditionalRequestStatus.PENDING) {
      throw new BadRequestException('Pengajuan ini telah diproses sebelumnya.');
    }

    req.status = dto.status;
    req.processedBy = userId;
    req.processedAt = new Date();
    req.rejectionReason = dto.rejectionReason;

    await this.additionalReqRepo.save(req);

    // Jika disetujui, otomatis cairkan UJ tipe ADDITIONAL
    if (dto.status === SpjAdditionalRequestStatus.APPROVED) {
      await this.disburse(
        req.spjId,
        {
          crewAssignmentId: req.crewAssignmentId,
          disbursementType: SpjDisbursementType.ADDITIONAL,
          amount: req.amount,
          paymentMethod: dto.paymentMethod || SpjPaymentMethod.BANK_TRANSFER,
          bankAccountId: dto.bankAccountId,
          cashAccountId: dto.cashAccountId,
          receiptRef: dto.receiptRef,
          notes: `Pencairan persetujuan tambahan UJ: ${req.reason}`,
        },
        userId,
      );
    }

    return req;
  }

  /**
   * Skenario 3: UJ Rollover (Estafet Sisa UJ saat Breakdown di Tol Cipali)
   */
  async rolloverUj(
    sourceSpjId: string,
    dto: UjRolloverDto,
    userId: string,
  ): Promise<{ sourceUj: SpjUjEntity; targetUj: SpjUjEntity }> {
    const sourceSpj = await this.spjRepo.findOne({
      where: { id: sourceSpjId },
    });
    if (!sourceSpj) {
      throw new NotFoundException(
        `SPJ Sumber (Breakdown) ID '${sourceSpjId}' tidak ditemukan.`,
      );
    }

    if (sourceSpj.financialStatus === SpjFinancialStatus.SETTLED) {
      throw new BadRequestException(
        'Tidak dapat melakukan rollover UJ dari SPJ yang sudah selesai direkonsiliasi (SETTLED).',
      );
    }

    const targetSpj = await this.spjRepo.findOne({
      where: { id: dto.targetSpjId },
    });
    if (!targetSpj) {
      throw new NotFoundException(
        `SPJ Tujuan (Pengganti) ID '${dto.targetSpjId}' tidak ditemukan.`,
      );
    }

    const sourceUj = await this.getOrCreateUj(sourceSpjId);
    const targetUj = await this.getOrCreateUj(dto.targetSpjId);

    const amount = MoneyHelper.toAmount(dto.amount);
    if (MoneyHelper.toDecimal(amount).lte(0)) {
      throw new BadRequestException(
        'Nominal estafet rollover UJ harus lebih besar dari 0.',
      );
    }

    // 1. Catat pengeluaran estafet dari source UJ (return dengan tipe ROLLOVER)
    const returnRecord = this.returnRepo.create({
      spjUjId: sourceUj.id,
      amount,
      paymentMethod: SpjPaymentMethod.ROLLOVER,
      receivedBy: userId,
      receiptRef: `ROLLOVER-TO-${targetSpj.spjNo}`,
      notes:
        dto.notes ||
        `Estafet sisa UJ fisik ke SPJ pengganti ${targetSpj.spjNo}`,
    });
    await this.returnRepo.save(returnRecord);

    sourceUj.rolloverToSpjId = targetSpj.id;
    sourceUj.totalReturned = MoneyHelper.add(sourceUj.totalReturned, amount);
    sourceUj.balance = MoneyHelper.sub(
      MoneyHelper.sub(sourceUj.totalDisbursed, sourceUj.totalSpent),
      sourceUj.totalReturned,
    );
    if (MoneyHelper.isZero(sourceUj.balance)) {
      sourceUj.status = SpjUjStatus.BALANCED;
    }

    await this.ujRepo.update(sourceUj.id, {
      rolloverToSpjId: targetSpj.id,
      totalReturned: sourceUj.totalReturned,
      balance: sourceUj.balance,
      status: sourceUj.status,
    });

    // 2. Catat penerimaan estafet pada target UJ (disbursement ROLLOVER_IN)
    const disbursement = this.disbRepo.create({
      spjUjId: targetUj.id,
      disbursementType: SpjDisbursementType.ROLLOVER_IN,
      amount,
      paymentMethod: SpjPaymentMethod.ROLLOVER,
      disbursedBy: userId,
      receiptRef: `ROLLOVER-FROM-${sourceSpj.spjNo}`,
      notes:
        dto.notes ||
        `Penerimaan sisa UJ estafet dari SPJ rusak ${sourceSpj.spjNo}`,
    });
    await this.disbRepo.save(disbursement);

    targetUj.rolloverFromSpjId = sourceSpj.id;
    targetUj.totalDisbursed = MoneyHelper.add(targetUj.totalDisbursed, amount);
    targetUj.balance = MoneyHelper.sub(
      MoneyHelper.sub(targetUj.totalDisbursed, targetUj.totalSpent),
      targetUj.totalReturned,
    );
    targetUj.status = SpjUjStatus.DISBURSED;

    await this.ujRepo.update(targetUj.id, {
      rolloverFromSpjId: sourceSpj.id,
      totalDisbursed: targetUj.totalDisbursed,
      balance: targetUj.balance,
      status: SpjUjStatus.DISBURSED,
    });

    // 3. Jurnal Akuntansi #2 (Handover Sisa UJ Antar-SPJ - Blueprint Skenario 3):
    // (D) 13101 Uang Jalan Kru (SPJ Pengganti) vs (K) 13101 Uang Jalan Kru (SPJ Asal)
    try {
      const ujAccount = await this.accountRepo.findOne({
        where: { code: '13101' },
      });

      if (ujAccount && this.accountingPostingService) {
        const numAmount = parseFloat(amount);
        if (numAmount > 0) {
          await this.accountingPostingService.postJournal({
            journalDate: new Date().toISOString().split('T')[0],
            sourceType: JournalSourceType.SPJ,
            sourceId: returnRecord.id,
            description: `Handover Sisa UJ Antar-SPJ: ${sourceSpj.spjNo} (${sourceSpj.vehicle?.code || 'Bus Mogok'}) ➔ ${targetSpj.spjNo} (${targetSpj.vehicle?.code || 'Bus Pengganti'})`,
            lines: [
              {
                accountId: ujAccount.id,
                debit: numAmount,
                credit: 0,
                description: `Penerimaan Estafet UJ dari ${sourceSpj.spjNo}`,
                tripId: targetSpj.id,
                vehicleId: targetSpj.vehicleId,
                costCenterId: targetSpj.costCenterId,
              },
              {
                accountId: ujAccount.id,
                debit: 0,
                credit: numAmount,
                description: `Penyerahan Estafet UJ ke ${targetSpj.spjNo}`,
                tripId: sourceSpj.id,
                vehicleId: sourceSpj.vehicleId,
                costCenterId: sourceSpj.costCenterId,
              },
            ],
          });
        }
      }
    } catch (jErr) {
      console.error('Error posting handover UJ rollover journal:', jErr);
    }

    return {
      sourceUj: await this.getOrCreateUj(sourceSpjId),
      targetUj: await this.getOrCreateUj(dto.targetSpjId),
    };
  }
}
