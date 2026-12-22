import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Optional,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository, EntityManager } from 'typeorm';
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
  CrewMealPaymentStatus,
  CrewPayoutTiming,
  CrewAssignmentRole,
} from '../../@models/trips';
import {
  CreateSpjRevenueDeclarationDto,
  UpdateSpjRevenueDeclarationDto,
  VerifySpjRevenueDeclarationDto,
} from '../../@dto/trips/spj-revenue.dto';
import { MoneyHelper } from '../../@common/helpers/money.helper';
import { AccountingPostingService } from '../../finance/services/accounting-posting.service';
import { JournalReversalService } from '../../finance/services/journal-reversal.service';
import { DocumentSequenceService } from '../../finance/services/document-sequence.service';
import { CoordinationFeesService } from '../../finance/services/coordination-fees.service';
import { AccountEntity } from '../../@models/finance/account.entity';
import {
  AgentEntity,
  AgentType,
  AgentSettlementType,
} from '../../@models/master-rules/agent.entity';
import { BankAccountEntity } from '../../@models/finance/bank-account.entity';
import { JournalSourceType } from '../../@models/finance/journal-entry.entity';
import { ArInvoiceEntity } from '../../@models/finance/ar-invoice.entity';
import { ArInvoiceLineEntity } from '../../@models/finance/ar-invoice-line.entity';
import { ApInvoiceEntity } from '../../@models/finance/ap-invoice.entity';
import { ApInvoiceLineEntity } from '../../@models/finance/ap-invoice-line.entity';
import {
  ArInvoiceStatus,
  ArSourceType,
  ApInvoiceStatus,
  ApSourceType,
  ApVendorType,
} from '../../@models/finance/finance.enums';

@Injectable()
export class SpjRevenueService {
  constructor(
    @InjectRepository(SpjEntity)
    private readonly spjRepo: Repository<SpjEntity>,
    @InjectRepository(SpjLegEntity)
    private readonly legRepo: Repository<SpjLegEntity>,
    @InjectRepository(SpjRevenueDeclarationEntity)
    private readonly revRepo: Repository<SpjRevenueDeclarationEntity>,
    @InjectRepository(CrewMealPaymentEntity)
    private readonly mealPaymentRepo: Repository<CrewMealPaymentEntity>,
    @InjectRepository(SpjCrewAssignmentEntity)
    private readonly crewRepo: Repository<SpjCrewAssignmentEntity>,
    @InjectRepository(AccountEntity)
    private readonly accountRepo: Repository<AccountEntity>,
    @InjectRepository(AgentEntity)
    private readonly agentRepo: Repository<AgentEntity>,
    @InjectRepository(BankAccountEntity)
    private readonly bankAccountRepo: Repository<BankAccountEntity>,
    @InjectRepository(ArInvoiceEntity)
    private readonly arInvoiceRepo: Repository<ArInvoiceEntity>,
    @InjectRepository(ArInvoiceLineEntity)
    private readonly arLineRepo: Repository<ArInvoiceLineEntity>,
    @InjectRepository(ApInvoiceEntity)
    private readonly apInvoiceRepo: Repository<ApInvoiceEntity>,
    @InjectRepository(ApInvoiceLineEntity)
    private readonly apLineRepo: Repository<ApInvoiceLineEntity>,
    private readonly documentSequenceService: DocumentSequenceService,
    private readonly accountingPostingService: AccountingPostingService,
    private readonly journalReversalService: JournalReversalService,
    @Optional()
    private readonly coordinationFeesService?: CoordinationFeesService,
  ) {}

  private async updateLegPassengerCount(legId?: string): Promise<void> {
    if (!legId) return;
    const leg = await this.legRepo.findOne({ where: { id: legId } });
    if (!leg) return;
    const declarations = await this.revRepo.find({
      where: { spjLegId: legId },
    });
    const totalPax = declarations.reduce(
      (acc, d) => acc + (d.ticketCount || 0),
      0,
    );
    leg.passengerCount = totalPax;
    await this.legRepo.save(leg);
  }

  /**
   * Menampilkan seluruh deklarasi penerimaan tiket/kargo pada SPJ terkait
   * Lengkap dengan relasi dokumen sub-ledger AR Invoice & AP Bill jika ada
   */
  async findBySpjId(spjId: string): Promise<SpjRevenueDeclarationEntity[]> {
    const declarations = await this.revRepo.find({
      where: { spjId },
      relations: [
        'declarer',
        'verifier',
        'spjLeg',
        'agent',
        'seatClass',
        'bankAccount',
        'journal',
      ],
      order: {
        declaredAt: 'ASC',
        createdAt: 'ASC',
      },
    });

    if (declarations.length === 0) return [];

    const declIds = declarations.map((d) => d.id);
    const [arInvoices, apInvoices] = await Promise.all([
      this.arInvoiceRepo.find({ where: { sourceId: In(declIds) } }),
      this.apInvoiceRepo.find({ where: { sourceId: In(declIds) } }),
    ]);

    for (const d of declarations) {
      (d as any).arInvoice =
        arInvoices.find((ar) => ar.sourceId === d.id) || null;
      (d as any).apInvoice =
        apInvoices.find((ap) => ap.sourceId === d.id) || null;
    }

    return declarations;
  }

  /**
   * Kru/Dispatcher mendeklarasikan penerimaan kas atau penjualan tiket agen
   */
  async create(
    spjId: string,
    dto: CreateSpjRevenueDeclarationDto,
    userId: string,
  ): Promise<SpjRevenueDeclarationEntity> {
    const spj = await this.spjRepo.findOne({
      where: { id: spjId },
      relations: ['crewAssignments'],
    });

    if (!spj) {
      throw new NotFoundException(`SPJ dengan ID '${spjId}' tidak ditemukan.`);
    }

    if (spj.financialStatus === SpjFinancialStatus.SETTLED) {
      throw new BadRequestException(
        'Tidak dapat menambahkan deklarasi penerimaan pada SPJ yang sudah selesai direkonsiliasi (SETTLED).',
      );
    }

    const amount = MoneyHelper.toAmount(dto.amount);
    if (MoneyHelper.toDecimal(amount).lte(0)) {
      throw new BadRequestException(
        'Nominal penerimaan harus lebih besar dari 0.',
      );
    }

    let commissionPercentage = '0.00';
    let commissionAmount = '0.00';

    // Logika Kargo Motor / Kardus & Komisi Kru Dinamis (Addendum v1.9 & Skenario 1)
    const isCargo =
      dto.declarationType === SpjRevenueDeclarationType.CARGO_MOTORCYCLE ||
      dto.declarationType === SpjRevenueDeclarationType.CARGO_BOX;

    if (isCargo) {
      if (
        dto.crewCommissionAmount !== undefined &&
        Number(dto.crewCommissionAmount) >= 0
      ) {
        commissionAmount = MoneyHelper.toAmount(dto.crewCommissionAmount);
        const grossNum = Number(amount);
        const commNum = Number(commissionAmount);
        commissionPercentage =
          grossNum > 0
            ? MoneyHelper.toAmount((commNum / grossNum) * 100)
            : '0.00';
      } else {
        commissionPercentage = dto.crewCommissionPercentage
          ? MoneyHelper.toAmount(dto.crewCommissionPercentage)
          : '20.00'; // Default 20% komisi kru kargo

        // Hitung nominal hak komisi kru = amount * (percentage / 100)
        const pctDecimal = MoneyHelper.div(commissionPercentage, 100, 4);
        commissionAmount = MoneyHelper.mul(amount, pctDecimal);
      }
    }

    const isAgentTicket =
      dto.declarationType === SpjRevenueDeclarationType.TICKET_AGENT ||
      dto.declarationType === SpjRevenueDeclarationType.AGENT_DEPOSIT ||
      !!dto.agentId;

    let agentEntity: AgentEntity | null = null;
    if (dto.agentId) {
      agentEntity = await this.agentRepo.findOne({
        where: { id: dto.agentId },
      });
    }

    const agentCommission = dto.agentCommissionAmount
      ? MoneyHelper.toAmount(dto.agentCommissionAmount)
      : '0.00';

    const settlementType =
      dto.settlementType ||
      agentEntity?.settlementType ||
      AgentSettlementType.CASH_TO_CREW;

    // Seluruh deklarasi penerimaan berstatus awal DECLARED (menunggu verifikasi kasir/finance)
    const initialStatus = SpjRevenueDeclarationStatus.DECLARED;

    const declaration = this.revRepo.create({
      companyId: spj.companyId,
      spjId,
      spjLegId: dto.spjLegId,
      declarationType: dto.declarationType,
      amount,
      declaredBy: userId,
      sourceReference: dto.sourceReference,
      crewCommissionPercentage: commissionPercentage,
      crewCommissionAmount: commissionAmount,
      cargoSenderName: dto.cargoSenderName,
      cargoSenderPhone: dto.cargoSenderPhone,
      cargoReceiverName: dto.cargoReceiverName,
      cargoReceiverPhone: dto.cargoReceiverPhone,
      cargoItemDescription: dto.cargoItemDescription,
      agentId: dto.agentId,
      seatClassId: dto.seatClassId,
      ticketCount: dto.ticketCount,
      ticketPrice: dto.ticketPrice
        ? MoneyHelper.toAmount(dto.ticketPrice)
        : undefined,
      agentCommissionAmount: agentCommission,
      settlementType,
      bankAccountId: dto.bankAccountId,
      status: initialStatus,
      notes: dto.notes,
    });

    const savedDeclaration = await this.revRepo.save(declaration);

    // Jika ada komisi kargo kru, otomatis daftarkan hak kompensasi kru di crew_meal_payments
    if (isCargo && MoneyHelper.toDecimal(commissionAmount).gt(0)) {
      let recipientCrew = dto.recipientCrewAssignmentId
        ? spj.crewAssignments?.find(
            (c) => c.id === dto.recipientCrewAssignmentId,
          )
        : undefined;

      if (!recipientCrew) {
        recipientCrew =
          spj.crewAssignments?.find(
            (c) => c.role === CrewAssignmentRole.DRIVER,
          ) || spj.crewAssignments?.[0];
      }

      if (recipientCrew?.crewId) {
        const cargoTypeName =
          dto.declarationType === SpjRevenueDeclarationType.CARGO_MOTORCYCLE
            ? 'Paket Sepeda Motor'
            : dto.declarationType === SpjRevenueDeclarationType.CARGO_BOX
              ? 'Paket Kardus'
              : dto.declarationType;
        const resiText =
          dto.sourceReference && dto.sourceReference !== '-'
            ? ` • No. Resi: ${dto.sourceReference}`
            : '';
        const pctFormatted = `${Number(commissionPercentage)}%`;

        const mealPayment = this.mealPaymentRepo.create({
          companyId: spj.companyId,
          spjId,
          crewAssignmentId: recipientCrew.id,
          crewId: recipientCrew.crewId,
          paymentCategory: CrewMealPaymentCategory.CARGO_COMMISSION,
          amount: commissionAmount,
          payoutTiming: CrewPayoutTiming.AT_SETTLEMENT,
          status: CrewMealPaymentStatus.PENDING,
          notes: `Komisi Kargo: ${cargoTypeName} (${pctFormatted})${resiText} [DeclID: ${savedDeclaration.id}]`,
        });
        await this.mealPaymentRepo.save(mealPayment);
      }
    }

    if (savedDeclaration.spjLegId) {
      await this.updateLegPassengerCount(savedDeclaration.spjLegId);
    }

    if (this.coordinationFeesService) {
      try {
        await this.coordinationFeesService.syncSpjCoordinationFees(
          savedDeclaration.spjId,
          userId,
        );
      } catch (syncErr) {
        console.error(
          'Error auto-syncing coordination fees on revenue create:',
          syncErr,
        );
      }
    }

    return savedDeclaration;
  }

  /**
   * Perbarui / koreksi draf deklarasi penerimaan tiket / kargo
   */
  async update(
    declarationId: string,
    dto: UpdateSpjRevenueDeclarationDto,
    userId: string,
  ): Promise<SpjRevenueDeclarationEntity> {
    const declaration = await this.revRepo.findOne({
      where: { id: declarationId },
      relations: ['spj', 'spj.crewAssignments'],
    });

    if (!declaration) {
      throw new NotFoundException(
        `Deklarasi penerimaan ID '${declarationId}' tidak ditemukan.`,
      );
    }

    if (declaration.spj?.financialStatus === SpjFinancialStatus.SETTLED) {
      throw new BadRequestException(
        'Tidak dapat mengubah penerimaan pada SPJ yang sudah selesai direkonsiliasi (SETTLED).',
      );
    }

    if (declaration.status === SpjRevenueDeclarationStatus.VERIFIED) {
      throw new BadRequestException(
        'Tidak dapat mengubah penerimaan yang sudah diverifikasi oleh Kasir Pool.',
      );
    }

    // 1. Sinkronisasi kuota penumpang pada Leg jika spjLegId atau ticketCount berubah
    const oldLegId = declaration.spjLegId;
    const oldTicketCount = Number(declaration.ticketCount || 0);
    const newLegId = dto.spjLegId !== undefined ? dto.spjLegId : oldLegId;
    const newTicketCount =
      dto.ticketCount !== undefined ? Number(dto.ticketCount) : oldTicketCount;

    // 2. Jika deklarasi kargo, update hak komisi kru terkait jika ada
    const newAmount = dto.amount !== undefined ? dto.amount : declaration.amount;
    const isCargo =
      declaration.declarationType ===
        SpjRevenueDeclarationType.CARGO_MOTORCYCLE ||
      declaration.declarationType === SpjRevenueDeclarationType.CARGO_BOX;

    if (isCargo) {
      const newPct =
        dto.crewCommissionPercentage !== undefined
          ? dto.crewCommissionPercentage
          : declaration.crewCommissionPercentage;
      let newCommAmount =
        dto.crewCommissionAmount !== undefined
          ? dto.crewCommissionAmount
          : declaration.crewCommissionAmount;

      if (!newCommAmount && newPct && MoneyHelper.isGreaterThan(newAmount, 0)) {
        newCommAmount = MoneyHelper.mul(
          newAmount,
          MoneyHelper.div(newPct, 100),
        );
      }

      declaration.crewCommissionPercentage = newPct;
      declaration.crewCommissionAmount = newCommAmount;

      try {
        const linkedMeal = await this.mealPaymentRepo.findOne({
          where: {
            spjId: declaration.spjId,
            paymentCategory: CrewMealPaymentCategory.CARGO_COMMISSION,
            status: CrewMealPaymentStatus.PENDING,
          },
        });
        if (linkedMeal && newCommAmount) {
          linkedMeal.amount = MoneyHelper.toAmount(newCommAmount);
          if (dto.recipientCrewAssignmentId) {
            linkedMeal.crewAssignmentId = dto.recipientCrewAssignmentId;
            const crewAssign = declaration.spj?.crewAssignments?.find(
              (c) => c.id === dto.recipientCrewAssignmentId,
            );
            if (crewAssign?.crewId) linkedMeal.crewId = crewAssign.crewId;
          }
          await this.mealPaymentRepo.save(linkedMeal);
        }
      } catch (cargoErr) {
        console.error('Error updating linked cargo commission:', cargoErr);
      }
    }

    // 3. Update field-field pada declaration
    if (dto.spjLegId !== undefined) declaration.spjLegId = dto.spjLegId;
    if (dto.amount !== undefined) declaration.amount = dto.amount;
    if (dto.sourceReference !== undefined)
      declaration.sourceReference = dto.sourceReference;
    if (dto.cargoSenderName !== undefined)
      declaration.cargoSenderName = dto.cargoSenderName;
    if (dto.cargoSenderPhone !== undefined)
      declaration.cargoSenderPhone = dto.cargoSenderPhone;
    if (dto.cargoReceiverName !== undefined)
      declaration.cargoReceiverName = dto.cargoReceiverName;
    if (dto.cargoReceiverPhone !== undefined)
      declaration.cargoReceiverPhone = dto.cargoReceiverPhone;
    if (dto.cargoItemDescription !== undefined)
      declaration.cargoItemDescription = dto.cargoItemDescription;
    if (dto.agentId !== undefined) declaration.agentId = dto.agentId;
    if (dto.seatClassId !== undefined)
      declaration.seatClassId = dto.seatClassId;
    if (dto.ticketCount !== undefined)
      declaration.ticketCount = dto.ticketCount;
    if (dto.ticketPrice !== undefined)
      declaration.ticketPrice = dto.ticketPrice;
    if (dto.agentCommissionAmount !== undefined)
      declaration.agentCommissionAmount = dto.agentCommissionAmount;
    if (dto.settlementType !== undefined)
      declaration.settlementType = dto.settlementType;
    if (dto.bankAccountId !== undefined)
      declaration.bankAccountId = dto.bankAccountId;
    if (dto.notes !== undefined) declaration.notes = dto.notes;

    const saved = await this.revRepo.save(declaration);

    if (oldLegId) {
      await this.updateLegPassengerCount(oldLegId);
    }
    if (newLegId && newLegId !== oldLegId) {
      await this.updateLegPassengerCount(newLegId);
    }

    if (this.coordinationFeesService) {
      try {
        await this.coordinationFeesService.syncSpjCoordinationFees(
          declaration.spjId,
          userId,
        );
      } catch (syncErr) {
        console.error(
          'Error auto-syncing coordination fees on revenue update:',
          syncErr,
        );
      }
    }

    return saved;
  }

  /**
   * Finalisasi pembukuan tiket agen saat kasir pool menyelesaikan SPJ (SETTLED)
   * Memposting Jurnal Akrual Resmi ke GL dan Menerbitkan AR Invoice & AP Invoice
   */
  async finalizeAgentTicket(
    declaration: SpjRevenueDeclarationEntity,
    cashierId: string,
    manager?: EntityManager,
    explicitJournalDate?: string,
  ): Promise<{ journalId?: string; arInvoiceId?: string; apInvoiceId?: string }> {
    if (declaration.journalId) {
      return { journalId: declaration.journalId };
    }

    const isAgentTicket =
      declaration.declarationType === SpjRevenueDeclarationType.TICKET_AGENT ||
      declaration.declarationType === SpjRevenueDeclarationType.AGENT_DEPOSIT ||
      !!declaration.agentId;
    if (!isAgentTicket || !declaration.agentId) {
      return {};
    }

    const spj =
      declaration.spj ||
      (await this.spjRepo.findOne({ where: { id: declaration.spjId } }));
    if (!spj) return {};

    const agentEntity = await this.agentRepo.findOne({
      where: { id: declaration.agentId },
    });

    const isOnlineOta = agentEntity?.agentType === AgentType.ONLINE_OTA;
    const piutangCode = isOnlineOta ? '12102' : '12103';

    const accounts = await this.accountRepo.find({
      where: {
        code: In([piutangCode, '41101', '54101', '22101', '11121']),
      },
    });

    const accMap = new Map<string, AccountEntity>();
    for (const a of accounts) {
      accMap.set(a.code, a);
    }

    const piutangAcc = accMap.get(piutangCode);
    const revenueAcc = accMap.get('41101');
    const commExpenseAcc = accMap.get('54101');
    const commPayableAcc = accMap.get('22101');

    if (!piutangAcc || !revenueAcc) return {};

    const amount = Number(declaration.amount);
    const agentCommission = Number(declaration.agentCommissionAmount || 0);

    const lines: any[] = [
      {
        accountId: piutangAcc.id,
        debit: amount,
        credit: 0,
        description: `Piutang Penjualan Tiket Agen: ${agentEntity?.name || 'Mitra Agen'} (${declaration.ticketCount || 1} Pax) SPJ ${spj.spjNo}`,
        tripId: spj.id,
        vehicleId: spj.vehicleId,
        costCenterId: spj.costCenterId,
        businessUnitId: spj.businessUnitId,
        profitCenterId: spj.profitCenterId,
      },
      {
        accountId: revenueAcc.id,
        debit: 0,
        credit: amount,
        description: `Pendapatan Tiket AKAP Bruto: ${agentEntity?.name || 'Mitra Agen'} (${declaration.ticketCount || 1} Pax) SPJ ${spj.spjNo}`,
        tripId: spj.id,
        vehicleId: spj.vehicleId,
        costCenterId: spj.costCenterId,
        businessUnitId: spj.businessUnitId,
        profitCenterId: spj.profitCenterId,
      },
    ];

    if (
      commExpenseAcc &&
      commPayableAcc &&
      MoneyHelper.toDecimal(agentCommission).gt(0)
    ) {
      lines.push(
        {
          accountId: commExpenseAcc.id,
          debit: agentCommission,
          credit: 0,
          description: `Beban Komisi Tiket Agen: ${agentEntity?.name || 'Mitra Agen'} SPJ ${spj.spjNo}`,
          tripId: spj.id,
          vehicleId: spj.vehicleId,
          costCenterId: spj.costCenterId,
          businessUnitId: spj.businessUnitId,
          profitCenterId: spj.profitCenterId,
        },
        {
          accountId: commPayableAcc.id,
          debit: 0,
          credit: agentCommission,
          description: `Utang Komisi Tiket Agen: ${agentEntity?.name || 'Mitra Agen'} SPJ ${spj.spjNo}`,
          tripId: spj.id,
          vehicleId: spj.vehicleId,
          costCenterId: spj.costCenterId,
          businessUnitId: spj.businessUnitId,
          profitCenterId: spj.profitCenterId,
        },
      );
    }

    const effectiveJournalDate =
      explicitJournalDate ||
      (spj.operationallyCompletedAt
        ? new Date(spj.operationallyCompletedAt).toISOString().split('T')[0]
        : spj.issuedAt
          ? new Date(spj.issuedAt).toISOString().split('T')[0]
          : new Date().toISOString().split('T')[0]);

    const jv = await this.accountingPostingService.postJournal(
      {
        journalDate: effectiveJournalDate,
        sourceType: JournalSourceType.SPJ,
        sourceId: declaration.id,
        description: `Penjualan Tiket Agen: ${agentEntity?.name || 'Mitra Agen'} SPJ ${spj.spjNo}`,
        lines,
        idempotencyKey: `SPJ-AGENT-REV-${declaration.id}`,
      },
      cashierId,
      manager,
    );

    declaration.journalId = jv.id;
    if (manager) {
      await manager.save(declaration);
    } else {
      await this.revRepo.save(declaration);
    }

    // AR Invoice
    const yearMonth = `${String(new Date().getFullYear()).slice(-2)}${String(
      new Date().getMonth() + 1,
    ).padStart(2, '0')}`;

    let savedAr: any = null;
    let savedAp: any = null;

    try {
      const invoiceNo =
        await this.documentSequenceService.getNextDocumentNumber(
          'AR_INVOICE',
          yearMonth,
          `INV/AR/${yearMonth}`,
          4,
          spj.companyId,
          manager,
        );

      const isCashToCrew =
        declaration.settlementType === AgentSettlementType.CASH_TO_CREW;
      const isBankTransfer =
        declaration.settlementType === AgentSettlementType.BANK_TRANSFER;

      const arInvoice = this.arInvoiceRepo.create({
        companyId: spj.companyId,
        invoiceNo,
        customerName: agentEntity?.name || 'Mitra Agen',
        invoiceDate: new Date(),
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        status:
          isCashToCrew || isBankTransfer
            ? ArInvoiceStatus.PAID
            : ArInvoiceStatus.APPROVED,
        currency: 'IDR',
        subtotal: amount,
        taxAmount: 0,
        totalAmount: amount,
        paidAmount: isCashToCrew || isBankTransfer ? amount : 0,
        sourceType: isOnlineOta
          ? ArSourceType.OTA_SETTLEMENT
          : ArSourceType.OTHER,
        sourceId: declaration.id,
        settlementType: declaration.settlementType,
        tripId: spj.id,
        arAccountId: piutangAcc.id,
        isDownPayment: false,
        notes: `Tiket Agen: ${agentEntity?.name || 'Mitra Agen'} (${declaration.ticketCount || 1} Pax) SPJ ${spj.spjNo} [${declaration.settlementType}]`,
        journalEntryId: jv.id,
      });

      savedAr = manager
        ? await manager.save(arInvoice)
        : await this.arInvoiceRepo.save(arInvoice);

      const arLine = this.arLineRepo.create({
        invoiceId: savedAr.id,
        lineNo: 1,
        description: `Penjualan ${declaration.ticketCount || 1} Tiket AKAP - ${agentEntity?.name || 'Mitra Agen'} (${spj.spjNo})`,
        accountId: revenueAcc.id,
        qty: declaration.ticketCount || 1,
        unitPrice:
          Number(declaration.ticketPrice || 0) ||
          amount / (declaration.ticketCount || 1),
        amount: amount,
        tripId: spj.id,
        vehicleId: spj.vehicleId,
      });
      if (manager) {
        await manager.save(arLine);
      } else {
        await this.arLineRepo.save(arLine);
      }
    } catch (arErr) {
      console.error('Error generating AR Invoice during settlement:', arErr);
    }

    // AP Invoice
    if (
      MoneyHelper.toDecimal(agentCommission).gt(0) &&
      commPayableAcc &&
      commExpenseAcc
    ) {
      try {
        const billNo =
          await this.documentSequenceService.getNextDocumentNumber(
            'AP_INVOICE',
            yearMonth,
            `BILL/${yearMonth}`,
            4,
            spj.companyId,
            manager,
          );

        const apInvoice = this.apInvoiceRepo.create({
          companyId: spj.companyId,
          billNo,
          vendorInvoiceNo: declaration.sourceReference || undefined,
          vendorType: ApVendorType.AGENT,
          vendorId: agentEntity?.id,
          vendorName: agentEntity?.name || 'Mitra Agen',
          invoiceDate: new Date(),
          dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
          status: ApInvoiceStatus.APPROVED,
          currency: 'IDR',
          subtotal: agentCommission,
          taxAmount: 0,
          totalAmount: agentCommission,
          paidAmount: 0,
          sourceType: ApSourceType.AGENT_COMMISSION,
          sourceId: declaration.id,
          apAccountId: commPayableAcc.id,
          notes: `Hak Komisi Agen: ${agentEntity?.name || 'Mitra Agen'} (${declaration.ticketCount || 1} Pax) SPJ ${spj.spjNo}`,
          journalEntryId: jv.id,
        });

        savedAp = manager
          ? await manager.save(apInvoice)
          : await this.apInvoiceRepo.save(apInvoice);

        const apLine = this.apLineRepo.create({
          invoiceId: savedAp.id,
          lineNo: 1,
          description: `Hak Komisi ${declaration.ticketCount || 1} Tiket AKAP - ${agentEntity?.name || 'Mitra Agen'} (${spj.spjNo})`,
          accountId: commExpenseAcc.id,
          qty: declaration.ticketCount || 1,
          unitPrice: agentCommission / (declaration.ticketCount || 1),
          amount: agentCommission,
          tripId: spj.id,
          vehicleId: spj.vehicleId,
        });
        if (manager) {
          await manager.save(apLine);
        } else {
          await this.apLineRepo.save(apLine);
        }
      } catch (apErr) {
        console.error('Error generating AP Invoice during settlement:', apErr);
      }
    }

    return {
      journalId: jv.id,
      arInvoiceId: savedAr?.id,
      apInvoiceId: savedAp?.id,
    };
  }

  /**
   * Verifikasi kesesuaian deklarasi penerimaan oleh Tim Finance / Kasir Pool
   * Memastikan mutasi fisik kas / transfer bank benar-benar masuk sebelum jurnal pelunasan dibukukan (Anti-Double-Entry)
   */
  async verify(
    declarationId: string,
    dto: VerifySpjRevenueDeclarationDto,
    userId: string,
  ): Promise<SpjRevenueDeclarationEntity> {
    const declaration = await this.revRepo.findOne({
      where: { id: declarationId },
      relations: ['spj', 'agent', 'bankAccount'],
    });

    if (!declaration) {
      throw new NotFoundException(
        `Deklarasi penerimaan ID '${declarationId}' tidak ditemukan.`,
      );
    }

    if (declaration.status === SpjRevenueDeclarationStatus.VERIFIED) {
      throw new BadRequestException(
        'Deklarasi penerimaan ini sudah diverifikasi sebelumnya.',
      );
    }

    // PENTING (Anti-Double-Counting): Untuk CASH_TO_CREW, uang tunai dibawa oleh kru dan ditagih
    // secara eksklusif oleh Kasir Pool pada saat proses Settlement SPJ.
    if (
      dto.status === SpjRevenueDeclarationStatus.VERIFIED &&
      declaration.settlementType === AgentSettlementType.CASH_TO_CREW
    ) {
      throw new BadRequestException(
        'Setoran tunai kru (CASH_TO_CREW) ditagihkan dan diverifikasi oleh Kasir Pool pada saat supir menyelesaikan SPJ di meja kasir.',
      );
    }

    declaration.status = dto.status;
    declaration.verifiedBy = userId;
    declaration.verifiedAt = new Date();
    if (dto.bankAccountId) {
      declaration.bankAccountId = dto.bankAccountId;
    }
    if (dto.notes) {
      declaration.notes = declaration.notes
        ? `${declaration.notes} | ${dto.notes}`
        : dto.notes;
    }

    // --- OTOMASI JURNAL PELUNASAN KETIKA DIVERIFIKASI FINANCE (Dual-Stage Anti-Netting) ---
    if (dto.status === SpjRevenueDeclarationStatus.VERIFIED) {
      const isOnlineOta = declaration.agent?.agentType === AgentType.ONLINE_OTA;
      const piutangCode = isOnlineOta ? '12102' : '12103';

      // 1. Jika verifikasi pelunasan via TRANSFER BANK
      if (
        declaration.settlementType === AgentSettlementType.BANK_TRANSFER ||
        dto.bankAccountId
      ) {
        const targetBankAccountId =
          dto.bankAccountId || declaration.bankAccountId;
        if (!targetBankAccountId) {
          throw new BadRequestException(
            'Rekening bank tujuan penerimaan harus dipilih untuk verifikasi transfer bank.',
          );
        }

        const bankAcc = await this.bankAccountRepo.findOne({
          where: { id: targetBankAccountId },
        });
        if (!bankAcc) {
          throw new NotFoundException('Rekening bank tujuan tidak ditemukan.');
        }

        const accounts = await this.accountRepo.find({
          where: {
            code: In([piutangCode, '11121']),
          },
        });
        const accMap = new Map<string, AccountEntity>();
        for (const a of accounts) {
          accMap.set(a.code, a);
        }

        const bankGlId = bankAcc.accountId || accMap.get('11121')?.id;
        const piutangAcc = accMap.get(piutangCode);

        if (bankGlId && piutangAcc) {
          await this.accountingPostingService.postJournal(
            {
              journalDate: new Date().toISOString().split('T')[0],
              sourceType: JournalSourceType.BANK_TRANSACTION,
              sourceId: declaration.id,
              description: `Pelunasan Transfer Bank Tiket Agen: ${declaration.agent?.name || 'Mitra Agen'} SPJ ${declaration.spj?.spjNo || '-'}`,
              lines: [
                {
                  accountId: bankGlId,
                  debit: Number(declaration.amount),
                  credit: 0,
                  description: `Penerimaan Rekening Bank dari Agen: ${declaration.agent?.name || 'Mitra Agen'} (Verifikasi Finance)`,
                  tripId: declaration.spjId,
                  vehicleId: declaration.spj?.vehicleId,
                  costCenterId: declaration.spj?.costCenterId,
                  businessUnitId: declaration.spj?.businessUnitId,
                  profitCenterId: declaration.spj?.profitCenterId,
                },
                {
                  accountId: piutangAcc.id,
                  debit: 0,
                  credit: Number(declaration.amount),
                  description: `Pelunasan Piutang Tiket Agen via Bank: ${declaration.agent?.name || 'Mitra Agen'}`,
                  tripId: declaration.spjId,
                  vehicleId: declaration.spj?.vehicleId,
                  costCenterId: declaration.spj?.costCenterId,
                  businessUnitId: declaration.spj?.businessUnitId,
                  profitCenterId: declaration.spj?.profitCenterId,
                },
              ],
              idempotencyKey: `SPJ-AGENT-BANK-SETTLE-${declaration.id}`,
            },
            userId,
          );
        }
      }

      // 2. Jika verifikasi pelunasan tunai langsung ke KASIR KANTOR (CASH_TO_OFFICE)
      if (declaration.settlementType === AgentSettlementType.CASH_TO_OFFICE) {
        const accounts = await this.accountRepo.find({
          where: {
            code: In([piutangCode, '11101']),
          },
        });
        const accMap = new Map<string, AccountEntity>();
        for (const a of accounts) {
          accMap.set(a.code, a);
        }

        const kasGlId = accMap.get('11101')?.id;
        const piutangAcc = accMap.get(piutangCode);

        if (kasGlId && piutangAcc) {
          await this.accountingPostingService.postJournal(
            {
              journalDate: new Date().toISOString().split('T')[0],
              sourceType: JournalSourceType.CASH_TRANSACTION,
              sourceId: declaration.id,
              description: `Pelunasan Kas Kantor Tiket Agen: ${declaration.agent?.name || 'Mitra Agen'} SPJ ${declaration.spj?.spjNo || '-'}`,
              lines: [
                {
                  accountId: kasGlId,
                  debit: Number(declaration.amount),
                  credit: 0,
                  description: `Penerimaan Kas Kantor dari Agen: ${declaration.agent?.name || 'Mitra Agen'} (Verifikasi Kasir/Finance)`,
                  tripId: declaration.spjId,
                  vehicleId: declaration.spj?.vehicleId,
                  costCenterId: declaration.spj?.costCenterId,
                  businessUnitId: declaration.spj?.businessUnitId,
                  profitCenterId: declaration.spj?.profitCenterId,
                },
                {
                  accountId: piutangAcc.id,
                  debit: 0,
                  credit: Number(declaration.amount),
                  description: `Pelunasan Piutang Tiket Agen via Kas Kantor: ${declaration.agent?.name || 'Mitra Agen'}`,
                  tripId: declaration.spjId,
                  vehicleId: declaration.spj?.vehicleId,
                  costCenterId: declaration.spj?.costCenterId,
                  businessUnitId: declaration.spj?.businessUnitId,
                  profitCenterId: declaration.spj?.profitCenterId,
                },
              ],
              idempotencyKey: `SPJ-AGENT-CASH-SETTLE-${declaration.id}`,
            },
            userId,
          );
        }
      }

      // 3. Sinkronisasi status pelunasan ke dokumen AR Invoice (Sub-Ledger Finance)
      try {
        const linkedAr = await this.arInvoiceRepo.findOne({
          where: { sourceId: declaration.id },
        });
        if (linkedAr) {
          linkedAr.paidAmount = linkedAr.totalAmount;
          linkedAr.status = ArInvoiceStatus.PAID;
          await this.arInvoiceRepo.save(linkedAr);
        }
      } catch (syncErr) {
        console.error(
          'Error syncing AR Invoice on revenue verification:',
          syncErr,
        );
      }
    }

    return this.revRepo.save(declaration);
  }

  /**
   * Membatalkan deklarasi penerimaan
   */
  async delete(
    declarationId: string,
    userId: string,
  ): Promise<{ success: boolean }> {
    const declaration = await this.revRepo.findOne({
      where: { id: declarationId },
      relations: ['spj'],
    });

    if (!declaration) {
      throw new NotFoundException(
        `Deklarasi penerimaan ID '${declarationId}' tidak ditemukan.`,
      );
    }

    if (declaration.spj?.financialStatus === SpjFinancialStatus.SETTLED) {
      throw new BadRequestException(
        'Tidak dapat menghapus penerimaan pada SPJ yang sudah selesai direkonsiliasi (SETTLED).',
      );
    }

    if (declaration.status === SpjRevenueDeclarationStatus.VERIFIED) {
      throw new BadRequestException(
        'Tidak dapat menghapus penerimaan yang sudah diverifikasi oleh Finance / Kasir Pool.',
      );
    }

    const [linkedAr, linkedAp] = await Promise.all([
      this.arInvoiceRepo.findOne({ where: { sourceId: declaration.id } }),
      this.apInvoiceRepo.findOne({ where: { sourceId: declaration.id } }),
    ]);

    if (linkedAr && MoneyHelper.isGreaterThan(linkedAr.paidAmount, 0)) {
      throw new BadRequestException(
        'Tidak dapat menghapus tiket agen yang invoice AR-nya sudah memiliki pelunasan pembayaran.',
      );
    }
    if (linkedAp && MoneyHelper.isGreaterThan(linkedAp.paidAmount, 0)) {
      throw new BadRequestException(
        'Tidak dapat menghapus tiket agen yang komisi AP-nya sudah dibayarkan.',
      );
    }

    if (linkedAr) {
      await this.arLineRepo.delete({ invoiceId: linkedAr.id });
      await this.arInvoiceRepo.delete({ id: linkedAr.id });
    }
    if (linkedAp) {
      await this.apLineRepo.delete({ invoiceId: linkedAp.id });
      await this.apInvoiceRepo.delete({ id: linkedAp.id });
    }

    // Pembalikan Jurnal Akrual Penjualan Tiket Agen (jika ada) agar Buku Besar GL seimbang
    if (declaration.journalId) {
      try {
        await this.journalReversalService.reverseJournal(
          declaration.journalId,
          {
            reason: `Penghapusan Deklarasi Tiket Agen SPJ ${declaration.spj?.spjNo || '-'}`,
          },
          userId,
          undefined,
          true,
        );
      } catch (err) {
        console.error('Error reversing agent ticket journal on delete:', err);
      }
    }

    // Jika deklarasi kargo, bersihkan hak komisi kargo kru di crew_meal_payments (Anti-Phantom Payout)
    if (
      declaration.declarationType ===
        SpjRevenueDeclarationType.CARGO_MOTORCYCLE ||
      declaration.declarationType === SpjRevenueDeclarationType.CARGO_BOX
    ) {
      const cargoPayments = await this.mealPaymentRepo.find({
        where: {
          spjId: declaration.spjId,
          paymentCategory: CrewMealPaymentCategory.CARGO_COMMISSION,
        },
      });

      for (const cp of cargoPayments) {
        const matchesRef =
          cp.notes?.includes(`[DeclID: ${declaration.id}]`) ||
          (declaration.sourceReference &&
            declaration.sourceReference !== '-' &&
            cp.notes?.includes(declaration.sourceReference)) ||
          (cargoPayments.length === 1 &&
            Number(cp.amount) === Number(declaration.crewCommissionAmount));

        if (matchesRef) {
          if (cp.status === CrewMealPaymentStatus.PAID) {
            throw new BadRequestException(
              'Tidak dapat membatalkan kargo karena komisi kru terkait sudah dicairkan atau terbayar di kasir pool.',
            );
          }
          await this.mealPaymentRepo.remove(cp);
          break; // Hanya batalkan komisi yang terkait dengan deklarasi ini
        }
      }
    }

    const legId = declaration.spjLegId;
    const spjId = declaration.spjId;
    await this.revRepo.remove(declaration);
    if (legId) {
      await this.updateLegPassengerCount(legId);
    }

    if (this.coordinationFeesService) {
      try {
        await this.coordinationFeesService.syncSpjCoordinationFees(
          spjId,
          userId,
        );
      } catch (syncErr) {
        console.error(
          'Error auto-syncing coordination fees on revenue delete:',
          syncErr,
        );
      }
    }
    return { success: true };
  }
}
