import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import {
  ArInvoiceEntity,
  ArInvoiceLineEntity,
  ArReceiptEntity,
  ArAllocationEntity,
  ArInvoiceStatus,
  ArReceiptStatus,
  ArSourceType,
  FinancePaymentMethod,
  AccountEntity,
  BankAccountEntity,
  CashAccountEntity,
  CustomerEntity,
  SpjEntity,
  JournalSourceType,
  TransactionTemplateEntity,
} from '../../@models';
import {
  CreateArInvoiceDto,
  CreateCharterPelunasanInvoiceDto,
  CreateCharterCashbackDto,
  SettleCharterContractDto,
  ArInvoiceQueryDto,
} from '../../@dto/finance/ar-invoice.dto';
import {
  CreateArReceiptDto,
  CreateDownPaymentReceiptDto,
  ArReceiptQueryDto,
} from '../../@dto/finance/ar-receipt.dto';
import { DocumentSequenceService } from './document-sequence.service';
import { AccountingPostingService } from './accounting-posting.service';
import { JournalReversalService } from './journal-reversal.service';
import { MoneyHelper } from '../../@common/helpers/money.helper';

const dateAfterInclusiveEnd = (date: string): string => {
  const end = new Date(`${date}T00:00:00.000Z`);
  end.setUTCDate(end.getUTCDate() + 1);
  return `${end.toISOString().slice(0, 10)}T00:00:00+07:00`;
};

const dateAtJakartaStart = (date: string): string => `${date}T00:00:00+07:00`;

@Injectable()
export class ArService {
  constructor(
    @InjectRepository(ArInvoiceEntity)
    private readonly invoiceRepo: Repository<ArInvoiceEntity>,
    @InjectRepository(ArInvoiceLineEntity)
    private readonly lineRepo: Repository<ArInvoiceLineEntity>,
    @InjectRepository(ArReceiptEntity)
    private readonly receiptRepo: Repository<ArReceiptEntity>,
    @InjectRepository(ArAllocationEntity)
    private readonly allocationRepo: Repository<ArAllocationEntity>,
    @InjectRepository(AccountEntity)
    private readonly accountRepo: Repository<AccountEntity>,
    @InjectRepository(BankAccountEntity)
    private readonly bankAccountRepo: Repository<BankAccountEntity>,
    @InjectRepository(CashAccountEntity)
    private readonly cashAccountRepo: Repository<CashAccountEntity>,
    @InjectRepository(CustomerEntity)
    private readonly customerRepo: Repository<CustomerEntity>,
    @InjectRepository(SpjEntity)
    private readonly spjRepo: Repository<SpjEntity>,
    private readonly documentSequenceService: DocumentSequenceService,
    private readonly accountingPostingService: AccountingPostingService,
    private readonly journalReversalService: JournalReversalService,
    private readonly dataSource: DataSource,
  ) {}

  /**
   * Penerimaan Uang Muka (DP) Sewa Wisata 30% (Skenario 2)
   * Debit: Bank BCA (11104) atau Kas Pool (11101)
   * Kredit: Pendapatan Diterima di Muka (24101)
   */
  async createDownPaymentReceipt(
    dto: CreateDownPaymentReceiptDto,
    actorId?: string,
  ): Promise<ArReceiptEntity> {
    // 1. Akun Liabilitas DP 24101
    const dpAccount = await this.accountRepo.findOne({
      where: { code: '24101' },
    });
    if (!dpAccount) {
      throw new NotFoundException(
        'Akun 24101 Pendapatan Diterima di Muka (DP Sewa Wisata) tidak ditemukan.',
      );
    }

    // 2. Akun Debit (Bank atau Kas)
    let debitAccountId: string;
    let paymentDesc = '';

    if (dto.paymentMethod === FinancePaymentMethod.BANK_TRANSFER) {
      if (!dto.bankAccountId) {
        throw new BadRequestException(
          'ID Rekening Bank wajib diisi untuk transfer bank.',
        );
      }
      const bank = await this.bankAccountRepo.findOne({
        where: { id: dto.bankAccountId },
      });
      if (!bank) throw new NotFoundException('Rekening bank tidak ditemukan.');
      debitAccountId = bank.accountId;
      paymentDesc = `Bank ${bank.bankName} (${bank.accountNumberMasked})`;
    } else {
      if (!dto.cashAccountId) {
        throw new BadRequestException(
          'ID Kas Operasional wajib diisi untuk pembayaran tunai.',
        );
      }
      const cash = await this.cashAccountRepo.findOne({
        where: { id: dto.cashAccountId },
      });
      if (!cash)
        throw new NotFoundException('Kas operasional tidak ditemukan.');
      debitAccountId = cash.accountId;
      paymentDesc = `Kas ${cash.name}`;
    }

    const receiptDate = new Date(dto.receiptDate);
    const yearMonth = `${String(receiptDate.getFullYear()).slice(-2)}${String(
      receiptDate.getMonth() + 1,
    ).padStart(2, '0')}`;

    return await this.dataSource.transaction(async (manager) => {
      let receiptNo = await this.documentSequenceService.getNextDocumentNumber(
        'AR_RECEIPT',
        yearMonth,
        `RCT/AR/${yearMonth}`,
        4,
        undefined,
        manager,
      );

      let attempts = 0;
      while (attempts < 20) {
        const existing = await manager.findOne(ArReceiptEntity, {
          where: { receiptNo },
        });
        if (!existing) break;
        receiptNo = await this.documentSequenceService.getNextDocumentNumber(
          'AR_RECEIPT',
          yearMonth,
          `RCT/AR/${yearMonth}`,
          4,
          undefined,
          manager,
        );
        attempts++;
      }

      const receipt = manager.create(ArReceiptEntity, {
        receiptNo,
        customerId: dto.customerId,
        customerName: dto.customerName,
        receiptDate,
        paymentMethod: dto.paymentMethod,
        bankAccountId: dto.bankAccountId,
        cashAccountId: dto.cashAccountId,
        amount: dto.amount,
        status: ArReceiptStatus.CONFIRMED,
        reference: dto.reference,
        isDownPayment: true,
        downPaymentTripId: dto.downPaymentTripId,
        notes: dto.notes,
      });

      const savedReceipt = await manager.save(ArReceiptEntity, receipt);

      // Ambil dimensi BU & CC dari SPJ jika ditautkan
      let spjBuId: string | undefined = undefined;
      let spjCcId: string | undefined = undefined;
      if (dto.downPaymentTripId) {
        const spj = await manager.findOne(SpjEntity, {
          where: { id: dto.downPaymentTripId },
        });
        if (spj) {
          spjBuId = spj.businessUnitId || undefined;
          spjCcId = spj.costCenterId || undefined;
        }
      }

      // Posting Jurnal Penerimaan DP (Skenario 2 Jurnal #1)
      const journalLines = [
        {
          lineNo: 1,
          accountId: debitAccountId,
          debit: dto.amount,
          credit: 0,
          description: `Penerimaan DP Sewa Wisata ${dto.customerName} via ${paymentDesc}`,
          tripId: dto.downPaymentTripId,
          businessUnitId: spjBuId,
          costCenterId: spjCcId,
        },
        {
          lineNo: 2,
          accountId: dpAccount.id,
          debit: 0,
          credit: dto.amount,
          description: `Titipan DP Sewa Wisata (${savedReceipt.receiptNo}) - ${dto.customerName}`,
          tripId: dto.downPaymentTripId,
          businessUnitId: spjBuId,
          costCenterId: spjCcId,
        },
      ];

      const journal = await this.accountingPostingService.postJournal(
        {
          journalDate: dto.receiptDate,
          sourceType: JournalSourceType.BANK_TRANSACTION,
          sourceId: savedReceipt.id,
          description: `Penerimaan DP Sewa Wisata: ${dto.customerName} (${savedReceipt.receiptNo})`,
          lines: journalLines,
          idempotencyKey: `AR-DP-${savedReceipt.id}`,
        },
        actorId,
        manager,
      );

      savedReceipt.journalEntryId = journal.id;
      return await manager.save(ArReceiptEntity, savedReceipt);
    });
  }

  /**
   * Penerbitan Invoice Pelunasan Sewa Wisata 70% (Skenario 2)
   */
  async createCharterPelunasanInvoice(
    dto: CreateCharterPelunasanInvoiceDto,
    actorId?: string,
  ): Promise<ArInvoiceEntity> {
    const spj = await this.spjRepo.findOne({
      where: { id: dto.tripId },
      relations: ['vehicle'],
    });

    if (!spj) {
      throw new NotFoundException(
        `SPJ Wisata '${dto.tripId}' tidak ditemukan.`,
      );
    }

    // Akun Piutang Sewa Wisata 12101
    const arAccount = await this.accountRepo.findOne({
      where: { code: '12101' },
    });
    if (!arAccount) {
      throw new NotFoundException(
        'Akun 12101 Piutang Sewa Charter Bus Wisata tidak ditemukan.',
      );
    }

    const invoiceDate = new Date(dto.invoiceDate);
    const yearMonth = `${String(invoiceDate.getFullYear()).slice(-2)}${String(
      invoiceDate.getMonth() + 1,
    ).padStart(2, '0')}`;

    return await this.dataSource.transaction(async (manager) => {
      let invoiceNo = await this.documentSequenceService.getNextDocumentNumber(
        'AR_INVOICE_CHARTER',
        yearMonth,
        `INV/WIS/${yearMonth}`,
        4,
        spj.companyId,
        manager,
      );

      let attempts = 0;
      while (attempts < 20) {
        const existing = await manager.findOne(ArInvoiceEntity, {
          where: { invoiceNo },
        });
        if (!existing) break;
        invoiceNo = await this.documentSequenceService.getNextDocumentNumber(
          'AR_INVOICE_CHARTER',
          yearMonth,
          `INV/WIS/${yearMonth}`,
          4,
          spj.companyId,
          manager,
        );
        attempts++;
      }

      const revenueAccount =
        (await this.accountRepo.findOne({
          where: { code: '42101' },
        })) || arAccount;

      const dpAccount =
        (await this.accountRepo.findOne({
          where: { code: '24101' },
        })) || arAccount;

      const dpReceipts =
        manager && typeof manager.find === 'function'
          ? await manager.find(ArReceiptEntity, {
              where: {
                downPaymentTripId: spj.id,
                isDownPayment: true,
                status: ArReceiptStatus.CONFIRMED,
              },
            })
          : [];

      const dpTotal = dpReceipts.reduce<number>(
        (acc: number, curr: any) =>
          parseFloat(MoneyHelper.add(acc, curr.amount)),
        0,
      );

      const totalRevenue = parseFloat(
        MoneyHelper.add(dto.remainingAmount, dpTotal),
      );

      const line = manager.create(ArInvoiceLineEntity, {
        lineNo: 1,
        description: `Pelunasan 70% Kontrak Sewa Wisata (${spj.spjNo})`,
        accountId: revenueAccount.id,
        qty: 1,
        unitPrice: dto.remainingAmount,
        amount: dto.remainingAmount,
        tripId: spj.id,
        vehicleId: spj.vehicleId,
      });

      const invoice = manager.create(ArInvoiceEntity, {
        companyId: spj.companyId,
        invoiceNo,
        customerId: dto.customerId,
        customerName: dto.customerName,
        invoiceDate,
        dueDate: new Date(dto.dueDate),
        status: ArInvoiceStatus.APPROVED, // Langsung disetujui untuk penagihan pelunasan
        currency: 'IDR',
        subtotal: dto.remainingAmount,
        taxAmount: 0,
        totalAmount: dto.remainingAmount,
        paidAmount: 0,
        sourceType: ArSourceType.CHARTER_CONTRACT,
        sourceId: spj.id,
        tripId: spj.id,
        arAccountId: arAccount.id,
        isDownPayment: false,
        notes: dto.notes,
        lines: [line],
      });

      const savedInvoice = await manager.save(ArInvoiceEntity, invoice);

      // Posting Jurnal Pengakuan Pendapatan Sewa Wisata 100% (Skenario 2)
      if (
        this.accountingPostingService &&
        typeof this.accountingPostingService.postJournal === 'function'
      ) {
        const journalLines: any[] = [];
        let lineNo = 1;

        // Debit: Piutang Sewa Wisata 12101 (nominal tagihan pelunasan 70%)
        journalLines.push({
          lineNo: lineNo++,
          accountId: arAccount.id,
          debit: dto.remainingAmount,
          credit: 0,
          description: `Piutang Pelunasan Sewa Wisata: ${dto.customerName} (${savedInvoice.invoiceNo})`,
          tripId: spj.id,
          vehicleId: spj.vehicleId,
          costCenterId: spj.costCenterId,
          businessUnitId: spj.businessUnitId,
        });

        // Debit: Pembebasan DP Sewa Wisata 24101 (jika ada DP terkonfirmasi)
        if (dpTotal > 0 && dpAccount) {
          journalLines.push({
            lineNo: lineNo++,
            accountId: dpAccount.id,
            debit: dpTotal,
            credit: 0,
            description: `Pembebasan Uang Muka (DP) Sewa Wisata ${dto.customerName} (${spj.spjNo})`,
            tripId: spj.id,
            vehicleId: spj.vehicleId,
            costCenterId: spj.costCenterId,
            businessUnitId: spj.businessUnitId,
          });
        }

        // Kredit: Pendapatan Sewa Bus Pariwisata / Charter 42101 (100% Nilai Kontrak)
        journalLines.push({
          lineNo: lineNo++,
          accountId: revenueAccount.id,
          debit: 0,
          credit: totalRevenue,
          description: `Pendapatan Sewa Bus Pariwisata / Charter: ${dto.customerName} (${spj.spjNo})`,
          tripId: spj.id,
          vehicleId: spj.vehicleId,
          costCenterId: spj.costCenterId,
          businessUnitId: spj.businessUnitId,
        });

        const journal = await this.accountingPostingService.postJournal(
          {
            journalDate: dto.invoiceDate,
            sourceType: JournalSourceType.AR_INVOICE,
            sourceId: savedInvoice.id,
            description: `Pengakuan Pendapatan Sewa Wisata & Invoice: ${dto.customerName} (${savedInvoice.invoiceNo})`,
            lines: journalLines,
            idempotencyKey: `AR-INV-CHARTER-${savedInvoice.id}`,
          },
          actorId,
          manager,
        );

        savedInvoice.journalEntryId = journal.id;
        return await manager.save(ArInvoiceEntity, savedInvoice);
      }

      return savedInvoice;
    });
  }

  /**
   * Pembuatan Invoice AR Umum
   */
  async createArInvoice(
    dto: CreateArInvoiceDto,
    _actorId?: string,
  ): Promise<ArInvoiceEntity> {
    const arAccountId =
      dto.arAccountId ||
      (await this.accountRepo.findOne({ where: { code: '12101' } }))?.id;

    if (!arAccountId) {
      throw new NotFoundException('Akun Piutang 12101 tidak ditemukan.');
    }

    if (!dto.lines || dto.lines.length === 0) {
      throw new BadRequestException(
        'Invoice AR harus memiliki minimal 1 baris rincian.',
      );
    }

    const invoiceDate = new Date(dto.invoiceDate);
    const yearMonth = `${String(invoiceDate.getFullYear()).slice(-2)}${String(
      invoiceDate.getMonth() + 1,
    ).padStart(2, '0')}`;

    return await this.dataSource.transaction(async (manager) => {
      // Validasi guardrails jika menggunakan template transaksi
      let template: TransactionTemplateEntity | null = null;
      if (dto.templateId) {
        template = await manager.findOne(TransactionTemplateEntity, {
          where: { id: dto.templateId },
        });
        if (!template) {
          throw new NotFoundException(
            `Template transaksi '${dto.templateId}' tidak ditemukan.`,
          );
        }

        if (template.requiresVehicle) {
          const hasMissingVehicle = dto.lines.some((l) => !l.vehicleId);
          if (hasMissingVehicle) {
            throw new BadRequestException(
              `Invoice dengan template '${template.name}' wajib mencantumkan Armada Bus terkait pada setiap baris rincian.`,
            );
          }
        }

        if (template.requiresTrip) {
          const hasMissingTrip =
            !dto.tripId && dto.lines.some((l) => !l.tripId);
          if (hasMissingTrip) {
            throw new BadRequestException(
              `Invoice dengan template '${template.name}' wajib mencantumkan SPJ Perjalanan terkait.`,
            );
          }
        }

        if (template.requiresRecipientOrVendor) {
          if (!dto.customerName || dto.customerName.trim() === '') {
            throw new BadRequestException(
              `Invoice dengan template '${template.name}' wajib mengisi nama Pelanggan / Klien.`,
            );
          }
        }
      }

      const isCharter = dto.sourceType === ArSourceType.CHARTER_CONTRACT;
      const prefix = isCharter ? 'INV/WIS' : 'INV/AR';
      const docType = isCharter ? 'AR_INVOICE_CHARTER' : 'AR_INVOICE';
      let invoiceNo = await this.documentSequenceService.getNextDocumentNumber(
        docType,
        yearMonth,
        `${prefix}/${yearMonth}`,
        4,
        undefined,
        manager,
      );

      let attempts = 0;
      while (attempts < 20) {
        const existing = await manager.findOne(ArInvoiceEntity, {
          where: { invoiceNo },
        });
        if (!existing) break;
        invoiceNo = await this.documentSequenceService.getNextDocumentNumber(
          docType,
          yearMonth,
          `${prefix}/${yearMonth}`,
          4,
          undefined,
          manager,
        );
        attempts++;
      }

      let subtotal = 0;
      const lines: ArInvoiceLineEntity[] = [];

      for (let i = 0; i < dto.lines.length; i++) {
        const item = dto.lines[i];
        const lineAmount = parseFloat(
          MoneyHelper.mul(item.qty, item.unitPrice),
        );
        subtotal = parseFloat(MoneyHelper.add(subtotal, lineAmount));

        const line = manager.create(ArInvoiceLineEntity, {
          lineNo: i + 1,
          description: item.description,
          accountId: item.accountId,
          qty: item.qty,
          unitPrice: item.unitPrice,
          amount: lineAmount,
          tripId: item.tripId || dto.tripId,
          vehicleId: item.vehicleId,
          businessUnitId: item.businessUnitId,
          profitCenterId: item.profitCenterId,
        });

        lines.push(line);
      }

      const invoice = manager.create(ArInvoiceEntity, {
        invoiceNo,
        customerId: dto.customerId,
        customerName: dto.customerName,
        invoiceDate,
        dueDate: new Date(dto.dueDate),
        status: ArInvoiceStatus.DRAFT,
        currency: 'IDR',
        subtotal,
        taxAmount: 0,
        totalAmount: subtotal,
        paidAmount: 0,
        sourceType: dto.sourceType || ArSourceType.MANUAL,
        sourceId: dto.sourceId,
        templateId: dto.templateId,
        tripId: dto.tripId,
        arAccountId,
        isDownPayment: dto.isDownPayment || false,
        notes: dto.notes,
        lines,
      });

      return await manager.save(ArInvoiceEntity, invoice);
    });
  }

  /**
   * Persetujuan Invoice AR
   */
  async approveArInvoice(
    id: string,
    _actorId?: string,
  ): Promise<ArInvoiceEntity> {
    const invoice = await this.invoiceRepo.findOne({ where: { id } });
    if (!invoice)
      throw new NotFoundException(`Invoice AR '${id}' tidak ditemukan.`);

    if (invoice.status !== ArInvoiceStatus.DRAFT) {
      throw new BadRequestException(
        'Hanya invoice berstatus DRAFT yang dapat disetujui.',
      );
    }

    invoice.status = ArInvoiceStatus.APPROVED;
    return await this.invoiceRepo.save(invoice);
  }

  /**
   * Penerimaan Pembayaran Piutang AR (Pelunasan via Bank / Kas)
   * Debit: Bank BCA (11104) atau Kas Pool (11101)
   * Kredit: Piutang Sewa Charter Bus Wisata (12101)
   */
  async createReceipt(
    dto: CreateArReceiptDto,
    actorId?: string,
  ): Promise<ArReceiptEntity> {
    let debitAccountId: string;
    let paymentAccountDesc = '';

    if (dto.paymentMethod === FinancePaymentMethod.BANK_TRANSFER) {
      if (!dto.bankAccountId) {
        throw new BadRequestException(
          'ID Rekening Bank wajib diisi untuk transfer bank.',
        );
      }
      const bank = await this.bankAccountRepo.findOne({
        where: { id: dto.bankAccountId },
      });
      if (!bank) throw new NotFoundException('Rekening bank tidak ditemukan.');
      debitAccountId = bank.accountId;
      paymentAccountDesc = `Bank ${bank.bankName} (${bank.accountNumberMasked})`;
    } else {
      if (!dto.cashAccountId) {
        throw new BadRequestException(
          'ID Kas Operasional wajib diisi untuk pembayaran tunai.',
        );
      }
      const cash = await this.cashAccountRepo.findOne({
        where: { id: dto.cashAccountId },
      });
      if (!cash)
        throw new NotFoundException('Kas operasional tidak ditemukan.');
      debitAccountId = cash.accountId;
      paymentAccountDesc = `Kas ${cash.name}`;
    }

    const receiptDate = new Date(dto.receiptDate);
    const yearMonth = `${String(receiptDate.getFullYear()).slice(-2)}${String(
      receiptDate.getMonth() + 1,
    ).padStart(2, '0')}`;

    return await this.dataSource.transaction(async (manager) => {
      let receiptNo = await this.documentSequenceService.getNextDocumentNumber(
        'AR_RECEIPT',
        yearMonth,
        `RCT/AR/${yearMonth}`,
        4,
        undefined,
        manager,
      );

      let attempts = 0;
      while (attempts < 20) {
        const existing = await manager.findOne(ArReceiptEntity, {
          where: { receiptNo },
        });
        if (!existing) break;
        receiptNo = await this.documentSequenceService.getNextDocumentNumber(
          'AR_RECEIPT',
          yearMonth,
          `RCT/AR/${yearMonth}`,
          4,
          undefined,
          manager,
        );
        attempts++;
      }

      const receipt = manager.create(ArReceiptEntity, {
        receiptNo,
        customerId: dto.customerId,
        customerName: dto.customerName,
        receiptDate,
        paymentMethod: dto.paymentMethod,
        bankAccountId: dto.bankAccountId,
        cashAccountId: dto.cashAccountId,
        amount: dto.amount,
        status: ArReceiptStatus.CONFIRMED,
        reference: dto.reference,
        isDownPayment: false,
        downPaymentTripId: dto.downPaymentTripId,
        notes: dto.notes,
      });

      const savedReceipt = await manager.save(ArReceiptEntity, receipt);
      const journalLines: any[] = [];
      let lineNo = 1;

      // Baris Debit: Kas/Bank
      journalLines.push({
        lineNo: lineNo++,
        accountId: debitAccountId,
        debit: dto.amount,
        credit: 0,
        description: `Penerimaan Pelunasan Piutang ${dto.customerName} via ${paymentAccountDesc}`,
      });

      // Proses Alokasi ke Invoice (jika ada)
      let commonBuId: string | undefined;
      let commonCcId: string | undefined;
      let commonPcId: string | undefined;
      let commonVId: string | undefined;
      let commonTripId: string | undefined;
      let allSameTrip = true;

      if (dto.allocations && dto.allocations.length > 0) {
        for (let i = 0; i < dto.allocations.length; i++) {
          const alloc = dto.allocations[i];
          const invoice = await manager.findOne(ArInvoiceEntity, {
            where: { id: alloc.invoiceId },
          });

          if (!invoice) {
            throw new NotFoundException(
              `Invoice AR '${alloc.invoiceId}' tidak ditemukan.`,
            );
          }

          const remaining = parseFloat(
            MoneyHelper.sub(invoice.totalAmount, invoice.paidAmount),
          );
          if (MoneyHelper.isGreaterThan(alloc.amount, remaining)) {
            throw new BadRequestException(
              `Alokasi penerimaan Rp ${alloc.amount} melebihi sisa piutang Rp ${remaining} pada invoice '${invoice.invoiceNo}'.`,
            );
          }

          const allocation = manager.create(ArAllocationEntity, {
            receiptId: savedReceipt.id,
            invoiceId: invoice.id,
            amount: alloc.amount,
          });
          await manager.save(ArAllocationEntity, allocation);

          invoice.paidAmount = parseFloat(
            MoneyHelper.add(invoice.paidAmount, alloc.amount),
          );
          if (MoneyHelper.isEqual(invoice.paidAmount, invoice.totalAmount)) {
            invoice.status = ArInvoiceStatus.PAID;
          } else {
            invoice.status = ArInvoiceStatus.PARTIALLY_PAID;
          }
          await manager.save(ArInvoiceEntity, invoice);

          let buId: string | undefined;
          let ccId: string | undefined;
          let pcId: string | undefined;
          let vId: string | undefined;

          if (invoice.tripId) {
            const spj = await manager.findOne(SpjEntity, {
              where: { id: invoice.tripId },
            });
            if (spj) {
              buId = spj.businessUnitId;
              ccId = spj.costCenterId;
              pcId = spj.profitCenterId;
              vId = spj.vehicleId;
            }
          }

          if (i === 0) {
            commonBuId = buId;
            commonCcId = ccId;
            commonPcId = pcId;
            commonVId = vId;
            commonTripId = invoice.tripId;
          } else {
            if (commonTripId !== invoice.tripId) allSameTrip = false;
            if (commonBuId !== buId) commonBuId = undefined;
            if (commonCcId !== ccId) commonCcId = undefined;
            if (commonPcId !== pcId) commonPcId = undefined;
            if (commonVId !== vId) commonVId = undefined;
          }

          // Baris Kredit: Menutup Piutang Usaha
          journalLines.push({
            lineNo: lineNo++,
            accountId: invoice.arAccountId,
            debit: 0,
            credit: alloc.amount,
            description: `Pelunasan Piutang Invoice ${invoice.invoiceNo} - ${invoice.customerName}`,
            tripId: invoice.tripId,
            vehicleId: vId,
            businessUnitId: buId,
            costCenterId: ccId,
            profitCenterId: pcId,
          });
        }

        // Sematkan dimensi pada baris Debit Bank jika seragam
        if (journalLines[0]) {
          if (allSameTrip && commonTripId)
            journalLines[0].tripId = commonTripId;
          if (commonVId) journalLines[0].vehicleId = commonVId;
          if (commonBuId) journalLines[0].businessUnitId = commonBuId;
          if (commonCcId) journalLines[0].costCenterId = commonCcId;
          if (commonPcId) journalLines[0].profitCenterId = commonPcId;
        }
      } else {
        // Jika tidak dialokasikan ke invoice tertentu, kreditkan ke 12101 umum
        const defaultAr = await this.accountRepo.findOne({
          where: { code: '12101' },
        });
        if (defaultAr) {
          journalLines.push({
            lineNo: lineNo++,
            accountId: defaultAr.id,
            debit: 0,
            credit: dto.amount,
            description: `Penerimaan Kas/Bank Piutang ${dto.customerName}`,
          });
        }
      }

      // Posting Jurnal Pelunasan Piutang (Skenario 2 Jurnal #5)
      const journal = await this.accountingPostingService.postJournal(
        {
          journalDate: dto.receiptDate,
          sourceType: JournalSourceType.BANK_TRANSACTION,
          sourceId: savedReceipt.id,
          description: `Penerimaan Pembayaran Piutang AR: ${dto.customerName} (${receiptNo})`,
          lines: journalLines,
          idempotencyKey: `AR-RCT-${savedReceipt.id}`,
        },
        actorId,
        manager,
      );

      savedReceipt.journalEntryId = journal.id;
      return await manager.save(ArReceiptEntity, savedReceipt);
    });
  }

  /**
   * Kueri Daftar Invoice AR
   */
  async findAllInvoices(query: ArInvoiceQueryDto): Promise<{
    data: ArInvoiceEntity[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    const qb = this.invoiceRepo
      .createQueryBuilder('inv')
      .leftJoinAndSelect('inv.lines', 'lines')
      .leftJoinAndSelect('inv.customer', 'customer')
      .leftJoinAndSelect('inv.trip', 'trip')
      .leftJoinAndSelect('inv.arAccount', 'arAccount')
      .orderBy('inv.invoiceDate', query.sortDirection || 'DESC')
      .addOrderBy('inv.createdAt', query.sortDirection || 'DESC');

    if (query.customerId) {
      qb.andWhere('inv.customerId = :customerId', {
        customerId: query.customerId,
      });
    }

    if (query.status) {
      qb.andWhere('inv.status = :status', { status: query.status });
    }

    if (query.settlementType) {
      qb.andWhere('inv.settlementType = :settlementType', {
        settlementType: query.settlementType,
      });
    }

    if (query.isDownPayment !== undefined) {
      qb.andWhere('inv.isDownPayment = :isDownPayment', {
        isDownPayment: query.isDownPayment,
      });
    }

    if (query.search) {
      qb.andWhere(
        '(inv.invoiceNo ILIKE :search OR inv.customerName ILIKE :search OR inv.notes ILIKE :search OR inv.settlementType ILIKE :search)',
        { search: `%${query.search}%` },
      );
    }

    if (query.startDate) {
      qb.andWhere('inv.invoiceDate >= :startDate', {
        startDate: dateAtJakartaStart(query.startDate),
      });
    }
    if (query.endDate) {
      qb.andWhere('inv.invoiceDate < :endDateExclusive', {
        endDateExclusive: dateAfterInclusiveEnd(query.endDate),
      });
    }

    const [data, total] = await qb.skip(skip).take(limit).getManyAndCount();

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Detail Invoice AR
   */
  async findInvoiceById(id: string): Promise<ArInvoiceEntity> {
    const invoice = await this.invoiceRepo.findOne({
      where: { id },
      relations: [
        'lines',
        'lines.account',
        'customer',
        'trip',
        'arAccount',
        'allocations',
        'allocations.receipt',
        'journalEntry',
        'journalEntry.lines',
      ],
    });

    if (!invoice) {
      throw new NotFoundException(
        `Invoice AR dengan ID '${id}' tidak ditemukan.`,
      );
    }

    return invoice;
  }

  /**
   * Kueri Riwayat Penerimaan / DP AR
   */
  async findAllReceipts(query: ArReceiptQueryDto): Promise<{
    data: ArReceiptEntity[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    const qb = this.receiptRepo
      .createQueryBuilder('rct')
      .leftJoinAndSelect('rct.customer', 'customer')
      .leftJoinAndSelect('rct.downPaymentTrip', 'downPaymentTrip')
      .leftJoinAndSelect('rct.bankAccount', 'bankAccount')
      .leftJoinAndSelect('rct.cashAccount', 'cashAccount')
      .leftJoinAndSelect('rct.allocations', 'allocations')
      .leftJoinAndSelect('allocations.invoice', 'invoice')
      .orderBy('rct.receiptDate', query.sortDirection || 'DESC')
      .addOrderBy('rct.createdAt', query.sortDirection || 'DESC');

    if (query.customerId) {
      qb.andWhere('rct.customerId = :customerId', {
        customerId: query.customerId,
      });
    }

    if (query.isDownPayment !== undefined) {
      qb.andWhere('rct.isDownPayment = :isDownPayment', {
        isDownPayment: query.isDownPayment,
      });
    }

    if (query.startDate) {
      qb.andWhere('rct.receiptDate >= :startDate', {
        startDate: dateAtJakartaStart(query.startDate),
      });
    }
    if (query.endDate) {
      qb.andWhere('rct.receiptDate < :endDateExclusive', {
        endDateExclusive: dateAfterInclusiveEnd(query.endDate),
      });
    }

    const [data, total] = await qb.skip(skip).take(limit).getManyAndCount();

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Pembayaran Komisi / Cashback Rekanan Sewa Wisata B2B (Transfer Bank)
   * Debit: Beban Komisi / Cashback Agen Rekanan Wisata (54103)
   * Kredit: Bank BCA Operasional Wisata (11122) atau Rekening Sumber Terpilih
   */
  async createCharterCashback(
    dto: CreateCharterCashbackDto,
    actorId?: string,
  ): Promise<{
    journalId: string;
    journalNo: string;
    amount: number;
    recipientName: string;
  }> {
    const spj = await this.spjRepo.findOne({
      where: { id: dto.tripId },
      relations: ['tripSchedule', 'vehicle', 'costCenter'],
    });

    if (!spj) {
      throw new NotFoundException(
        `Data SPJ dengan ID '${dto.tripId}' tidak ditemukan.`,
      );
    }

    if (spj.serviceType !== 'WISATA') {
      throw new BadRequestException(
        'Cashback B2B sewa hanya berlaku untuk perjalanan pariwisata (WISATA).',
      );
    }

    if (dto.amount <= 0) {
      throw new BadRequestException(
        'Nominal cashback harus lebih besar dari 0.',
      );
    }

    // Akun Beban Cashback 54103
    const expenseAccount = await this.accountRepo.findOne({
      where: { code: '54103' },
    });
    if (!expenseAccount) {
      throw new NotFoundException(
        'Akun 54103 (Beban Komisi / Cashback Agen Rekanan Wisata) tidak ditemukan.',
      );
    }

    // Rekening Bank Sumber
    const bankAccount = await this.bankAccountRepo.findOne({
      where: { id: dto.bankAccountId },
      relations: ['account'],
    });
    if (!bankAccount) {
      throw new NotFoundException(
        `Rekening Bank '${dto.bankAccountId}' tidak ditemukan.`,
      );
    }

    const creditAccountId = bankAccount.accountId;
    if (!creditAccountId) {
      throw new BadRequestException(
        'Rekening bank belum terhubung ke akun GL Buku Besar.',
      );
    }

    const adminFee = dto.adminFee ? Number(dto.adminFee) : 0;
    const adminFeeAcc =
      adminFee > 0
        ? await this.accountRepo.findOne({
            where: [{ code: '59103' }, { code: '59102' }],
          })
        : null;

    return await this.dataSource.transaction(async (manager) => {
      const journalLines: any[] = [
        {
          lineNo: 1,
          accountId: expenseAccount.id,
          debit: dto.amount,
          credit: 0,
          description: `Beban Komisi / Cashback Rekanan: ${dto.recipientName}${dto.referenceNo ? ` (${dto.referenceNo})` : ''}`,
          tripId: spj.id,
          vehicleId: spj.vehicleId,
          businessUnitId: spj.businessUnitId,
          costCenterId: spj.costCenterId,
        },
      ];

      if (adminFee > 0 && adminFeeAcc) {
        journalLines.push({
          lineNo: 2,
          accountId: adminFeeAcc.id,
          debit: adminFee,
          credit: 0,
          description: `Biaya Admin Transfer Bank Cashback (${dto.recipientName})`,
          tripId: spj.id,
          vehicleId: spj.vehicleId,
          businessUnitId: spj.businessUnitId,
          costCenterId: spj.costCenterId,
        });
      }

      const totalCreditBank = Number(MoneyHelper.add(dto.amount, adminFee));

      journalLines.push({
        lineNo: journalLines.length + 1,
        accountId: creditAccountId,
        debit: 0,
        credit: totalCreditBank,
        description: `Transfer Bank Cashback ${dto.recipientName} (${bankAccount.accountName || bankAccount.bankName})${adminFee > 0 ? ` (+ Admin Rp ${adminFee.toLocaleString('id-ID')})` : ''}`,
        tripId: spj.id,
        vehicleId: spj.vehicleId,
        businessUnitId: spj.businessUnitId,
        costCenterId: spj.costCenterId,
      });

      const targetBankText =
        dto.recipientBankName && dto.recipientAccountNumber
          ? ` [${dto.recipientBankName} - ${dto.recipientAccountNumber}]`
          : '';

      const journal = await this.accountingPostingService.postJournal(
        {
          journalDate: dto.paymentDate,
          sourceType: JournalSourceType.BANK_TRANSACTION,
          sourceId: spj.id,
          description: `Pembayaran Komisi/Cashback Rekanan: ${dto.recipientName}${targetBankText} (${dto.referenceNo || 'TRF'}) - SPJ ${spj.spjNo}`,
          lines: journalLines,
          idempotencyKey: `CHARTER-CASHBACK-${spj.id}-${Date.now()}`,
        },
        actorId,
        manager,
      );

      return {
        journalId: journal.id,
        journalNo: journal.journalNo,
        amount: dto.amount,
        recipientName: dto.recipientName,
      };
    });
  }

  /**
   * Pelunasan 1-Klik Kontrak Sewa Wisata (Direct In-Place Settlement)
   * Menggabungkan pengakuan pendapatan 100% dan pencatatan kas/bank masuk secara atomik.
   */
  async settleCharterContract(
    dto: SettleCharterContractDto,
    actorId?: string,
  ): Promise<{
    invoice: ArInvoiceEntity;
    receipt: ArReceiptEntity | null;
    message: string;
  }> {
    const spj = await this.spjRepo.findOne({
      where: { id: dto.tripId },
      relations: ['vehicle', 'tripSchedule', 'tripSchedule.customer'],
    });

    if (!spj) {
      throw new NotFoundException(`SPJ '${dto.tripId}' tidak ditemukan.`);
    }

    if (spj.serviceType !== 'WISATA') {
      throw new BadRequestException(
        'Pelunasan kontrak carter hanya berlaku untuk perjalanan wisata.',
      );
    }

    const arAccount = await this.accountRepo.findOne({
      where: { code: '12101' },
    });
    const dpAccount = await this.accountRepo.findOne({
      where: { code: '24101' },
    });
    const revAccount =
      (await this.accountRepo.findOne({ where: { code: '42101' } })) ||
      arAccount;

    if (!arAccount || !dpAccount || !revAccount) {
      throw new NotFoundException(
        'Akun akuntansi sewa wisata (12101/24101/42101) tidak lengkap.',
      );
    }

    let debitAccountId = '';
    let paymentDesc = '';

    if (dto.amount > 0) {
      if (dto.paymentMethod === FinancePaymentMethod.BANK_TRANSFER) {
        if (!dto.bankAccountId) {
          throw new BadRequestException(
            'ID Rekening Bank wajib diisi untuk transfer bank.',
          );
        }
        const bank = await this.bankAccountRepo.findOne({
          where: { id: dto.bankAccountId },
        });
        if (!bank)
          throw new NotFoundException('Rekening bank tidak ditemukan.');
        debitAccountId = bank.accountId;
        paymentDesc = `Bank ${bank.bankName} (${bank.accountNumberMasked})`;
      } else {
        if (!dto.cashAccountId) {
          throw new BadRequestException(
            'ID Kas Operasional wajib diisi untuk pembayaran tunai.',
          );
        }
        const cash = await this.cashAccountRepo.findOne({
          where: { id: dto.cashAccountId },
        });
        if (!cash)
          throw new NotFoundException('Kas operasional tidak ditemukan.');
        debitAccountId = cash.accountId;
        paymentDesc = `Kas ${cash.name}`;
      }
    }

    const paymentDate = new Date(dto.paymentDate);
    const yearMonth = `${String(paymentDate.getFullYear()).slice(-2)}${String(
      paymentDate.getMonth() + 1,
    ).padStart(2, '0')}`;

    return await this.dataSource.transaction(async (manager) => {
      // 1. Ambil DP receipts yang telah terkonfirmasi
      const dpReceipts =
        manager && typeof manager.find === 'function'
          ? await manager.find(ArReceiptEntity, {
              where: {
                downPaymentTripId: spj.id,
                isDownPayment: true,
                status: ArReceiptStatus.CONFIRMED,
              },
            })
          : [];
      const dpTotal = dpReceipts.reduce<number>(
        (acc, curr) => parseFloat(MoneyHelper.add(acc, curr.amount)),
        0,
      );

      // 2. Cek apakah sudah ada invoice pelunasan sewa untuk trip ini
      let invoice = await manager.findOne(ArInvoiceEntity, {
        where: { tripId: spj.id },
        relations: ['lines'],
      });

      // Jika belum ada invoice, terbitkan invoice pelunasan dan akui pendapatan
      if (!invoice) {
        let invoiceNo =
          await this.documentSequenceService.getNextDocumentNumber(
            'AR_INVOICE_CHARTER',
            yearMonth,
            `INV/WIS/${yearMonth}`,
            4,
            spj.companyId,
            manager,
          );

        let attempts = 0;
        while (attempts < 20) {
          const existing = await manager.findOne(ArInvoiceEntity, {
            where: { invoiceNo },
          });
          if (!existing) break;
          invoiceNo = await this.documentSequenceService.getNextDocumentNumber(
            'AR_INVOICE_CHARTER',
            yearMonth,
            `INV/WIS/${yearMonth}`,
            4,
            spj.companyId,
            manager,
          );
          attempts++;
        }

        const totalContractRevenue = parseFloat(
          MoneyHelper.add(dto.amount, dpTotal),
        );

        const line = manager.create(ArInvoiceLineEntity, {
          lineNo: 1,
          description: `Pelunasan Kontrak Sewa Wisata (${spj.spjNo})`,
          accountId: revAccount.id,
          qty: 1,
          unitPrice: dto.amount,
          amount: dto.amount,
          tripId: spj.id,
          vehicleId: spj.vehicleId,
        });

        invoice = manager.create(ArInvoiceEntity, {
          companyId: spj.companyId,
          invoiceNo,
          customerId: dto.customerId || spj.tripSchedule?.customerId,
          customerName: dto.customerName,
          invoiceDate: paymentDate,
          dueDate: paymentDate,
          status: ArInvoiceStatus.APPROVED,
          currency: 'IDR',
          subtotal: dto.amount,
          taxAmount: 0,
          totalAmount: dto.amount,
          paidAmount: 0,
          sourceType: ArSourceType.CHARTER_CONTRACT,
          sourceId: spj.id,
          tripId: spj.id,
          arAccountId: arAccount.id,
          isDownPayment: false,
          notes: dto.notes,
          lines: [line],
        });

        invoice = await manager.save(ArInvoiceEntity, invoice);

        // Posting Jurnal Pengakuan Pendapatan 100%
        if (
          this.accountingPostingService &&
          typeof this.accountingPostingService.postJournal === 'function'
        ) {
          const journalLines: any[] = [];
          let lineNo = 1;

          if (dto.amount > 0) {
            journalLines.push({
              lineNo: lineNo++,
              accountId: arAccount.id,
              debit: dto.amount,
              credit: 0,
              description: `Piutang Pelunasan Sewa Wisata: ${dto.customerName} (${invoice.invoiceNo})`,
              tripId: spj.id,
              vehicleId: spj.vehicleId,
              costCenterId: spj.costCenterId,
              businessUnitId: spj.businessUnitId,
            });
          }

          if (dpTotal > 0) {
            journalLines.push({
              lineNo: lineNo++,
              accountId: dpAccount.id,
              debit: dpTotal,
              credit: 0,
              description: `Pembebasan Uang Muka (DP) Sewa Wisata ${dto.customerName} (${spj.spjNo})`,
              tripId: spj.id,
              vehicleId: spj.vehicleId,
              costCenterId: spj.costCenterId,
              businessUnitId: spj.businessUnitId,
            });
          }

          journalLines.push({
            lineNo: lineNo++,
            accountId: revAccount.id,
            debit: 0,
            credit: totalContractRevenue,
            description: `Pendapatan Sewa Bus Pariwisata / Charter: ${dto.customerName} (${spj.spjNo})`,
            tripId: spj.id,
            vehicleId: spj.vehicleId,
            costCenterId: spj.costCenterId,
            businessUnitId: spj.businessUnitId,
          });

          const invJournal = await this.accountingPostingService.postJournal(
            {
              journalDate: dto.paymentDate,
              sourceType: JournalSourceType.AR_INVOICE,
              sourceId: invoice.id,
              description: `Pengakuan Pendapatan Sewa Wisata: ${dto.customerName} (${invoice.invoiceNo})`,
              lines: journalLines,
              idempotencyKey: `AR-INV-CHARTER-${invoice.id}`,
            },
            actorId,
            manager,
          );
          invoice.journalEntryId = invJournal.id;
          invoice = await manager.save(ArInvoiceEntity, invoice);
        }
      }

      // 3. Proses Penerimaan Pembayaran jika dto.amount > 0
      let savedReceipt: ArReceiptEntity | null = null;
      if (dto.amount > 0) {
        const remainingBefore = parseFloat(
          MoneyHelper.sub(invoice.totalAmount, invoice.paidAmount),
        );
        if (MoneyHelper.isGreaterThan(dto.amount, remainingBefore)) {
          throw new BadRequestException(
            `Nominal pelunasan Rp ${dto.amount} melebihi sisa piutang Rp ${remainingBefore}.`,
          );
        }

        let receiptNo =
          await this.documentSequenceService.getNextDocumentNumber(
            'AR_RECEIPT',
            yearMonth,
            `RCT/AR/${yearMonth}`,
            4,
            undefined,
            manager,
          );

        let attempts = 0;
        while (attempts < 20) {
          const existing = await manager.findOne(ArReceiptEntity, {
            where: { receiptNo },
          });
          if (!existing) break;
          receiptNo = await this.documentSequenceService.getNextDocumentNumber(
            'AR_RECEIPT',
            yearMonth,
            `RCT/AR/${yearMonth}`,
            4,
            undefined,
            manager,
          );
          attempts++;
        }

        const receipt = manager.create(ArReceiptEntity, {
          receiptNo,
          customerId: dto.customerId || invoice.customerId,
          customerName: dto.customerName,
          receiptDate: paymentDate,
          paymentMethod: dto.paymentMethod,
          bankAccountId: dto.bankAccountId,
          cashAccountId: dto.cashAccountId,
          amount: dto.amount,
          status: ArReceiptStatus.CONFIRMED,
          reference: dto.reference,
          isDownPayment: false,
          notes:
            dto.notes || `Pelunasan langsung Sewa Wisata ${invoice.invoiceNo}`,
        });
        savedReceipt = await manager.save(ArReceiptEntity, receipt);

        const allocation = manager.create(ArAllocationEntity, {
          receiptId: savedReceipt.id,
          invoiceId: invoice.id,
          amount: dto.amount,
        });
        await manager.save(ArAllocationEntity, allocation);

        const newPaidAmount = parseFloat(
          MoneyHelper.add(invoice.paidAmount, dto.amount),
        );
        invoice.paidAmount = newPaidAmount;
        if (
          MoneyHelper.isEqual(newPaidAmount, invoice.totalAmount) ||
          MoneyHelper.isGreaterOrEqual(newPaidAmount, invoice.totalAmount)
        ) {
          invoice.status = ArInvoiceStatus.PAID;
        } else {
          invoice.status = ArInvoiceStatus.PARTIALLY_PAID;
        }
        invoice = await manager.save(ArInvoiceEntity, invoice);

        if (
          this.accountingPostingService &&
          typeof this.accountingPostingService.postJournal === 'function'
        ) {
          const receiptJournalLines = [
            {
              lineNo: 1,
              accountId: debitAccountId,
              debit: dto.amount,
              credit: 0,
              description: `Penerimaan Pelunasan Sewa Wisata ${dto.customerName} via ${paymentDesc}`,
              tripId: spj.id,
              vehicleId: spj.vehicleId,
              businessUnitId: spj.businessUnitId,
              costCenterId: spj.costCenterId,
            },
            {
              lineNo: 2,
              accountId: arAccount.id,
              debit: 0,
              credit: dto.amount,
              description: `Pelunasan Piutang Sewa Wisata (${invoice.invoiceNo}) via ${savedReceipt.receiptNo}`,
              tripId: spj.id,
              vehicleId: spj.vehicleId,
              businessUnitId: spj.businessUnitId,
              costCenterId: spj.costCenterId,
            },
          ];

          const rctJournal = await this.accountingPostingService.postJournal(
            {
              journalDate: dto.paymentDate,
              sourceType: JournalSourceType.BANK_TRANSACTION,
              sourceId: savedReceipt.id,
              description: `Penerimaan Pelunasan Sewa: ${dto.customerName} (${savedReceipt.receiptNo})`,
              lines: receiptJournalLines,
              idempotencyKey: `AR-RECEIPT-SETTLE-${savedReceipt.id}`,
            },
            actorId,
            manager,
          );
          savedReceipt.journalEntryId = rctJournal.id;
          savedReceipt = await manager.save(ArReceiptEntity, savedReceipt);
        }
      } else {
        // dto.amount === 0 (100% upfront was paid as DP)
        invoice.status = ArInvoiceStatus.PAID;
        invoice.paidAmount = invoice.totalAmount;
        invoice = await manager.save(ArInvoiceEntity, invoice);
      }

      return {
        invoice,
        receipt: savedReceipt,
        message:
          'Pelunasan sisa kontrak berhasil dicatat dan diposting ke GL secara atomik.',
      };
    });
  }

  /**
   * Status Finansial Kontrak Sewa Wisata per SPJ (Termin 1 DP, Termin 2 Pelunasan, Termin 3 Cashback)
   */
  async getCharterContractStatus(tripId: string): Promise<{
    downPaymentReceived: number;
    totalInvoiced: number;
    totalPaid: number;
    remainingBalance: number;
    isFullyPaid: boolean;
    cashback: {
      totalAmount: number;
      isPaid: boolean;
      items: Array<{
        id: string;
        source: 'DIRECT_PAYMENT' | 'AP_INVOICE' | 'JOURNAL';
        amount: number;
        recipientName?: string;
        paymentDate?: string;
        referenceNo?: string;
        bankName?: string;
        journalNo?: string;
        billNo?: string;
        status?: string;
      }>;
    };
  }> {
    const dpReceipts = await this.receiptRepo.find({
      where: { downPaymentTripId: tripId, status: ArReceiptStatus.CONFIRMED },
    });
    const dpTotal = dpReceipts.reduce<number>(
      (acc, curr) => parseFloat(MoneyHelper.add(acc, curr.amount)),
      0,
    );

    const invoices = await this.invoiceRepo.find({
      where: { tripId },
    });
    const totalInvoiced = invoices.reduce<number>(
      (acc, curr) => parseFloat(MoneyHelper.add(acc, curr.totalAmount)),
      0,
    );
    const totalPaid = invoices.reduce<number>(
      (acc, curr) => parseFloat(MoneyHelper.add(acc, curr.paidAmount)),
      0,
    );
    const remainingBalance = parseFloat(
      MoneyHelper.sub(totalInvoiced, totalPaid),
    );

    // Query Cashback / Komisi Rekanan Wisata (Akun 54103 via Jurnal langsung atau pembayaran AP)
    const cashbackJournalRows: Array<{
      id: string;
      amount: string;
      description: string;
      journal_no?: string;
      journal_date?: string;
      bank_name?: string;
    }> =
      this.dataSource && typeof this.dataSource.query === 'function'
        ? await this.dataSource.query(
            `
      SELECT 
        jl.id,
        jl.debit as amount,
        jl.description,
        j.journal_no,
        j.journal_date::text,
        COALESCE(ba.account_name, ba.bank_name, 'Bank') as bank_name
      FROM journal_lines jl
      JOIN journal_entries j ON j.id = jl.journal_entry_id
      JOIN accounts a ON a.id = jl.account_id
      LEFT JOIN bank_accounts ba ON ba.account_id = (
        SELECT jl2.account_id 
        FROM journal_lines jl2 
        WHERE jl2.journal_entry_id = j.id AND jl2.id != jl.id AND jl2.credit > 0 
        LIMIT 1
      )
      WHERE jl.trip_id = $1 
        AND a.code = '54103' 
        AND j.status = 'POSTED'
        AND jl.debit > 0
      ORDER BY j.journal_date ASC
      `,
            [tripId],
          )
        : [];

    // Juga cek apakah ada tagihan AP belum terbayar (Pending / Draft / Approved) untuk 54103 pada trip ini
    const pendingApRows: Array<{
      id: string;
      bill_no: string;
      vendor_name: string;
      amount: string;
      status: string;
      due_date?: string;
    }> =
      this.dataSource && typeof this.dataSource.query === 'function'
        ? await this.dataSource.query(
            `
      SELECT 
        inv.id, 
        inv.bill_no, 
        inv.vendor_name, 
        l.amount::text, 
        inv.status::text,
        inv.due_date::text
      FROM ap_invoice_lines l
      JOIN ap_invoices inv ON inv.id = l.invoice_id
      JOIN accounts a ON a.id = l.account_id
      WHERE l.trip_id = $1 
        AND a.code = '54103' 
        AND inv.status NOT IN ('PAID', 'CANCELLED')
      ORDER BY inv.invoice_date ASC
      `,
            [tripId],
          )
        : [];

    const cashbackItems: Array<{
      id: string;
      source: 'DIRECT_PAYMENT' | 'AP_INVOICE' | 'JOURNAL';
      amount: number;
      recipientName?: string;
      paymentDate?: string;
      referenceNo?: string;
      bankName?: string;
      journalNo?: string;
      billNo?: string;
      status?: string;
    }> = [];

    let totalCashback = 0;

    for (const c of cashbackJournalRows) {
      const amt = parseFloat(c.amount || '0');
      totalCashback += amt;
      cashbackItems.push({
        id: c.id,
        source: 'DIRECT_PAYMENT',
        amount: amt,
        recipientName: c.description,
        paymentDate: c.journal_date?.split('T')[0] || c.journal_date,
        journalNo: c.journal_no,
        bankName: c.bank_name,
        status: 'PAID',
      });
    }

    for (const p of pendingApRows) {
      const amt = parseFloat(p.amount || '0');
      cashbackItems.push({
        id: p.id,
        source: 'AP_INVOICE',
        amount: amt,
        recipientName: p.vendor_name,
        paymentDate: p.due_date?.split('T')[0],
        billNo: p.bill_no,
        status: p.status,
      });
    }

    return {
      downPaymentReceived: dpTotal,
      totalInvoiced,
      totalPaid,
      remainingBalance,
      isFullyPaid:
        MoneyHelper.isEqual(remainingBalance, 0) && totalInvoiced > 0,
      cashback: {
        totalAmount: totalCashback,
        isPaid: cashbackJournalRows.length > 0,
        items: cashbackItems,
      },
    };
  }
}
