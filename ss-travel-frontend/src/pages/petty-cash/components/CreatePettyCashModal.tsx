import React, { useState, useEffect, useCallback } from 'react';
import {
  Receipt,
  Truck,
  UserCheck,
  Package,
  Wrench,
  Coffee,
  Car,
  Sparkles,
  ShieldAlert,
  Sliders,
  Bus,
  FileText,
  Users,
  Building2,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import type {
  CashAccount,
  BankAccount,
  Account,
  Vehicle,
  Spj,
  CostCenter,
  PettyCashCategory,
  CreatePettyCashDisbursementFormData,
  TransactionTemplate,
} from '@/types';
import { PettyCashService } from '@/services/petty-cash.service';
import { SpjService } from '@/services/spj.service';
import { TransactionTemplateService } from '@/services/transaction-template.service';
import { OrganizationService } from '@/services/organization.service';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/use-auth';
import { preventEnterSubmit } from '@/lib/utils';

const PETTY_CASH_CATEGORIES: PettyCashCategory[] = [
  'FACILITY_SNACK',
  'STANDBY_CREW',
  'DEADHEAD_INSENTIF',
  'POOL_SUPPLIES',
  'OVERTIME_MEKANIK',
  'OFFICE_CONSUMPTION',
  'OFFICE_TRAVEL',
  'WORKSHOP_EMERGENCY',
  'OTHER',
];

const categoryForExpenseAccount = (code?: string): PettyCashCategory | undefined => {
  if (code === '55101' || code === '55102') return 'WORKSHOP_EMERGENCY';
  if (code === '52104') return 'FACILITY_SNACK';
  if (code === '53105') return 'STANDBY_CREW';
  if (code === '53106') return 'DEADHEAD_INSENTIF';
  if (code === '57102') return 'POOL_SUPPLIES';
  if (code === '57107') return 'OVERTIME_MEKANIK';
  if (code === '57108') return 'OFFICE_CONSUMPTION';
  if (code === '57109') return 'OFFICE_TRAVEL';
  return undefined;
};

interface CreatePettyCashModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  cashAccounts: CashAccount[];
  bankAccounts?: BankAccount[];
  expenseAccounts: Account[];
  vehicles: Vehicle[];
  costCenters?: CostCenter[];
  defaultCashAccountId?: string;
}

const ICON_MAP: Record<string, any> = {
  Truck,
  UserCheck,
  Package,
  Wrench,
  Coffee,
  Car,
  Sparkles,
  ShieldAlert,
  Sliders,
  Bus,
  Receipt,
  FileText,
  Users,
  Building2,
};

const getTemplateIcon = (name?: string) => {
  if (name && ICON_MAP[name]) return ICON_MAP[name];
  return Sliders;
};

const EMPTY_BANK_ACCOUNTS: BankAccount[] = [];
const EMPTY_COST_CENTERS: CostCenter[] = [];

export default function CreatePettyCashModal({
  isOpen,
  onClose,
  onSuccess,
  cashAccounts,
  bankAccounts = EMPTY_BANK_ACCOUNTS,
  expenseAccounts,
  vehicles,
  costCenters = EMPTY_COST_CENTERS,
  defaultCashAccountId: _defaultCashAccountId,
}: CreatePettyCashModalProps) {
  const { company } = useAuth();
  const companyName = company?.name || 'PT SS Travelink Official';
  const [templates, setTemplates] = useState<TransactionTemplate[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');

  // Payment Method: Default to BANK_TRANSFER (modern) with fallback to CASH
  const [paymentMethod, setPaymentMethod] = useState<'BANK_TRANSFER' | 'CASH'>('BANK_TRANSFER');
  const [bankAccountId, setBankAccountId] = useState('');
  const [cashAccountId, setCashAccountId] = useState('');
  const [costCenterId, setCostCenterId] = useState('');
  const [localCostCenters, setLocalCostCenters] = useState<CostCenter[]>(costCenters);

  const [transactionDate, setTransactionDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [amountInput, setAmountInput] = useState('');
  const [recipient, setRecipient] = useState('');
  const [category, setCategory] = useState<PettyCashCategory>('STANDBY_CREW');
  const [expenseAccountId, setExpenseAccountId] = useState('');
  const [vehicleId, setVehicleId] = useState('');
  const [tripId, setTripId] = useState('');
  const [spjs, setSpjs] = useState<Spj[]>([]);
  const [description, setDescription] = useState('');
  const [receiptNo, setReceiptNo] = useState('');
  const [autoVerify, setAutoVerify] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (costCenters && costCenters.length > 0) {
      setLocalCostCenters(costCenters);
    }
  }, [costCenters]);

  const handleExpenseAccountChange = useCallback(
    (accId: string) => {
      setExpenseAccountId(accId);
      const matched = expenseAccounts.find((a) => a.id === accId);
      if (matched?.code === '55101' || matched?.code === '55102') {
        setCategory('WORKSHOP_EMERGENCY');
      } else if (matched?.code === '53105') {
        setCategory('STANDBY_CREW');
      } else if (matched?.code === '53106') {
        setCategory('DEADHEAD_INSENTIF');
      } else if (matched?.code === '52104') {
        setCategory('FACILITY_SNACK');
      } else if (matched?.code === '57102') {
        setCategory('POOL_SUPPLIES');
      } else if (matched?.code === '57107') {
        setCategory('OVERTIME_MEKANIK');
      } else if (matched?.code === '57108') {
        setCategory('OFFICE_CONSUMPTION');
      } else if (matched?.code === '57109') {
        setCategory('OFFICE_TRAVEL');
      }
    },
    [expenseAccounts],
  );

  const handleSelectTemplate = useCallback(
    (tmpl: TransactionTemplate) => {
      setSelectedTemplateId(tmpl.id);
      let accountCategory: PettyCashCategory | undefined;
      if (tmpl.defaultAccountId) {
        handleExpenseAccountChange(tmpl.defaultAccountId);
        const defaultAccount = expenseAccounts.find((a) => a.id === tmpl.defaultAccountId);
        accountCategory = categoryForExpenseAccount(defaultAccount?.code);
      }
      const templateCategory = PETTY_CASH_CATEGORIES.includes(tmpl.category as PettyCashCategory)
        ? (tmpl.category as PettyCashCategory)
        : undefined;
      // The COA is the authoritative classification for BKK. Template categories
      // are free-form for other document types and may be stale or incompatible.
      setCategory(accountCategory || templateCategory || 'OTHER');
      if (tmpl.lineDescriptionPlaceholder) {
        setDescription(tmpl.lineDescriptionPlaceholder);
      }

      // Pre-fill Cost Center jika template memiliki default
      if (tmpl.defaultCostCenterId) {
        setCostCenterId(tmpl.defaultCostCenterId);
      } else {
        setCostCenterId('');
      }

      // Auto-resolve offset account for Bank vs Cash jika template secara spesifik mendefinisikannya
      if (tmpl.defaultOffsetAccountId) {
        const matchedBank = bankAccounts.find((b) => b.accountId === tmpl.defaultOffsetAccountId);
        if (matchedBank) {
          setPaymentMethod('BANK_TRANSFER');
          setBankAccountId(matchedBank.id);
        } else {
          const matchedCash = cashAccounts.find((c) => c.accountId === tmpl.defaultOffsetAccountId);
          if (matchedCash) {
            setPaymentMethod('CASH');
            setCashAccountId(matchedCash.id);
          }
        }
      }
    },
    [bankAccounts, cashAccounts, expenseAccounts, handleExpenseAccountChange],
  );

  useEffect(() => {
    if (isOpen) {
      setPaymentMethod('BANK_TRANSFER');

      // Rekening sengaja TIDAK dipilih otomatis agar operator menentukan rekening sumber yang benar
      setBankAccountId('');
      setCashAccountId('');
      setCostCenterId('');

      setTransactionDate(new Date().toISOString().slice(0, 10));
      setAmountInput('');
      setRecipient('');
      setCategory('STANDBY_CREW');
      setVehicleId('');
      setTripId('');
      setDescription('');
      setReceiptNo('');
      setAutoVerify(false);

      // Fetch dynamic templates for BKK
      TransactionTemplateService.getTemplates({
        documentType: 'BKK_DISBURSEMENT',
        isActive: true,
      })
        .then((res) => {
          const tmpls = res.data || [];
          setTemplates(tmpls);
          if (tmpls.length > 0) {
            const initialTmpl = tmpls.find((t) => t.code === 'BKK_STANDBY_CREW') || tmpls[0];
            handleSelectTemplate(initialTmpl);
          }
        })
        .catch(() => {});

      SpjService.getSpjs({ limit: 50 })
        .then((res: any) => {
          setSpjs(res?.data || []);
        })
        .catch(() => {});

      // Fallback loader untuk Cost Centers jika belum terisi dari parent
      OrganizationService.getCostCenters()
        .then((res: any) => {
          const list = Array.isArray(res?.data) ? res.data : res?.data?.data || [];
          if (list.length > 0) {
            setLocalCostCenters(list);
          }
        })
        .catch(() => {});
    }
  }, [isOpen]);

  const currentTemplate = templates.find((t) => t.id === selectedTemplateId);
  const activeCostCenters = localCostCenters.length > 0 ? localCostCenters : costCenters;

  const handleTripChange = (selectedTripId: string) => {
    setTripId(selectedTripId);
    if (selectedTripId) {
      const matchedTrip = spjs.find((s) => s.id === selectedTripId);
      if (matchedTrip?.vehicleId) {
        setVehicleId(matchedTrip.vehicleId);
      }
    }
  };

  const parseRawAmount = (val: string): number => {
    const clean = val.replace(/\./g, '').replace(/,/g, '.');
    return parseFloat(clean) || 0;
  };

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawVal = e.target.value.replace(/[^\d]/g, '');
    if (!rawVal) {
      setAmountInput('');
      return;
    }
    const num = parseInt(rawVal, 10);
    setAmountInput(num.toLocaleString('id-ID'));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = parseRawAmount(amountInput);

    if (numericAmount <= 0) {
      toast.error('Nominal pengeluaran harus lebih besar dari 0.');
      return;
    }

    if (paymentMethod === 'BANK_TRANSFER' && !bankAccountId) {
      toast.error('Rekening bank kantor sumber dana wajib dipilih.');
      return;
    }

    if (paymentMethod === 'CASH' && !cashAccountId) {
      toast.error('Laci kas fisik pool sumber dana wajib dipilih.');
      return;
    }

    if (!recipient.trim()) {
      toast.error('Nama penerima dana wajib diisi.');
      return;
    }
    if (!expenseAccountId) {
      toast.error('Akun beban COA wajib dipilih.');
      return;
    }
    if (!description.trim()) {
      toast.error('Keterangan pengeluaran wajib diisi.');
      return;
    }

    // 🛡️ Business Guardrail Validation dari Template
    if (currentTemplate?.requiresCostCenter && !costCenterId) {
      toast.error(
        `Template '${currentTemplate.name}' mewajibkan pemilihan Cost Center (Pusat Biaya).`,
      );
      return;
    }

    if (currentTemplate?.requiresVehicle && !vehicleId) {
      toast.error(
        `Template '${currentTemplate.name}' mewajibkan pemilihan Armada Bus terkait.`,
      );
      return;
    }

    if (currentTemplate?.requiresTrip && !tripId) {
      toast.error(
        `Template '${currentTemplate.name}' mewajibkan pemilihan SPJ Perjalanan terkait.`,
      );
      return;
    }

    if (currentTemplate?.requiresRecipientOrVendor && !recipient.trim()) {
      toast.error(
        `Template '${currentTemplate.name}' mewajibkan pengisian Penerima Dana.`,
      );
      return;
    }

    try {
      setIsSubmitting(true);
      const payload: CreatePettyCashDisbursementFormData = {
        paymentMethod,
        bankAccountId: paymentMethod === 'BANK_TRANSFER' ? bankAccountId : undefined,
        cashAccountId: paymentMethod === 'CASH' ? cashAccountId : undefined,
        transactionDate,
        amount: numericAmount.toFixed(2),
        recipient: recipient.trim(),
        expenseAccountId,
        // Do not send free-form template.category values to the enum-backed BKK API.
        category:
          categoryForExpenseAccount(
            expenseAccounts.find((account) => account.id === expenseAccountId)?.code,
          ) ||
          (PETTY_CASH_CATEGORIES.includes(category) ? category : 'OTHER'),
        vehicleId: vehicleId || undefined,
        tripId: tripId || undefined,
        costCenterId: costCenterId || undefined,
        templateId: selectedTemplateId || undefined,
        description: description.trim(),
        receiptNo: receiptNo.trim() || undefined,
        autoVerify,
      };

      const res = await PettyCashService.createDisbursement(payload);
      toast.success(res.message || 'Pengeluaran BKK berhasil dicatat!');
      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(
        err.response?.data?.message ||
          'Gagal mencatat pengeluaran. Silakan periksa kembali formulir.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(val) => !val && onClose()}>
      <DialogContent className="max-w-4xl lg:max-w-5xl max-h-[92vh] overflow-y-auto p-6 sm:p-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 shadow-2xl">
        {/* Header */}
        <DialogHeader className="border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 shrink-0">
              <Receipt className="h-6 w-6" />
            </div>
            <div className="text-left">
              <DialogTitle className="text-lg font-bold text-slate-800 dark:text-slate-100">
                Input Bukti Kas / Bank Keluar (BKK)
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500 mt-0.5">
                Pengeluaran langsung via Transfer Bank atau Kas Pool {companyName}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Form Body */}
        <form onSubmit={handleSubmit} onKeyDown={preventEnterSubmit} className="mt-2 space-y-4">
          {/* Dynamic Template Selection Pills */}
          {templates.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Sliders className="h-3.5 w-3.5 text-indigo-600" />
                  <span>Pilih Template Transaksi Otomatis:</span>
                </label>
                {currentTemplate && (
                  <span className="text-[11px] text-indigo-600 dark:text-indigo-400 font-semibold font-mono">
                    {currentTemplate.code}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40">
                {templates.map((tmpl) => {
                  const IconComp = getTemplateIcon(tmpl.iconName);
                  const isSelected = selectedTemplateId === tmpl.id;
                  return (
                    <button
                      key={tmpl.id}
                      type="button"
                      onClick={() => handleSelectTemplate(tmpl)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-all ${
                        isSelected
                          ? 'bg-indigo-600 border-indigo-600 text-white shadow-xs'
                          : 'bg-white dark:bg-zinc-900 border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-zinc-800'
                      }`}
                    >
                      <IconComp className={`h-3.5 w-3.5 ${isSelected ? 'text-white' : 'text-indigo-600'}`} />
                      <span>{tmpl.name}</span>
                    </button>
                  );
                })}
              </div>

              {/* Template Guardrails Badge Indicators */}
              {currentTemplate && (
                <div className="flex flex-wrap items-center gap-1.5 mt-2 px-1 text-[11px] text-muted-foreground">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Aturan Template:</span>
                  {currentTemplate.requiresCostCenter && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 font-medium">
                      <Building2 className="h-3 w-3" /> Wajib Cost Center
                    </span>
                  )}
                  {currentTemplate.requiresVehicle && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-medium">
                      <Bus className="h-3 w-3" /> Wajib Armada Bus
                    </span>
                  )}
                  {currentTemplate.requiresTrip && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800 font-medium">
                      <FileText className="h-3 w-3" /> Wajib SPJ Jalan
                    </span>
                  )}
                  {currentTemplate.requiresRecipientOrVendor && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 font-medium">
                      <Users className="h-3 w-3" /> Wajib Penerima
                    </span>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Metode Pembayaran: Transfer Bank (Modern) vs Kas Tunai Pool */}
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Metode Pengeluaran / Pembayaran Dana <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-1">
              <button
                type="button"
                onClick={() => {
                  setPaymentMethod('BANK_TRANSFER');
                  setBankAccountId('');
                }}
                className={`flex items-center gap-3 p-3.5 rounded-xl border text-xs font-semibold transition-all ${
                  paymentMethod === 'BANK_TRANSFER'
                    ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-500 text-blue-700 dark:text-blue-300 shadow-xs ring-1 ring-blue-500'
                    : 'bg-white dark:bg-zinc-900 border-slate-200 dark:border-white/10 text-muted-foreground hover:bg-slate-50'
                }`}
              >
                <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900/50 text-blue-700 shrink-0">
                  <Building2 className="h-4 w-4" />
                </div>
                <div className="text-left">
                  <div className="font-bold text-slate-900 dark:text-slate-100">
                    Transfer Bank (M-Banking / Kantor)
                  </div>
                  <div className="text-[10px] text-muted-foreground font-normal">
                    Langsung transfer via rekening bank kantor
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setPaymentMethod('CASH');
                  setCashAccountId('');
                }}
                className={`flex items-center gap-3 p-3.5 rounded-xl border text-xs font-semibold transition-all ${
                  paymentMethod === 'CASH'
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-700 dark:text-emerald-300 shadow-xs ring-1 ring-emerald-500'
                    : 'bg-white dark:bg-zinc-900 border-slate-200 dark:border-white/10 text-muted-foreground hover:bg-slate-50'
                }`}
              >
                <div className="p-2 rounded-lg bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 shrink-0">
                  <Receipt className="h-4 w-4" />
                </div>
                <div className="text-left">
                  <div className="font-bold text-slate-900 dark:text-slate-100">
                    Kas Tunai Pool (Laci Garasi)
                  </div>
                  <div className="text-[10px] text-muted-foreground font-normal">
                    Uang fisik kas kecil dari laci kasir pool
                  </div>
                </div>
              </button>
            </div>
          </div>

          {/* Baris 1: Akun Sumber Dana & Tanggal Pengeluaran */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {paymentMethod === 'BANK_TRANSFER' ? (
                  <>
                    Rekening Bank Kantor Sumber Dana <span className="text-rose-500">*</span>
                  </>
                ) : (
                  <>
                    Laci Kas Fisik Pool Sumber Dana <span className="text-rose-500">*</span>
                  </>
                )}
              </label>

              {paymentMethod === 'BANK_TRANSFER' ? (
                <select
                  value={bankAccountId}
                  onChange={(e) => setBankAccountId(e.target.value)}
                  required
                  className="mt-1 w-full rounded-xl border border-blue-300 dark:border-blue-900 bg-blue-50/30 dark:bg-blue-950/30 px-3.5 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-200 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                >
                  <option value="">- Pilih Rekening Bank Kantor -</option>
                  {bankAccounts.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.bankName} - {b.accountName} ({b.accountNumberMasked || b.accountNumber})
                    </option>
                  ))}
                </select>
              ) : (
                <select
                  value={cashAccountId}
                  onChange={(e) => setCashAccountId(e.target.value)}
                  required
                  className="mt-1 w-full rounded-xl border border-emerald-300 dark:border-emerald-900 bg-emerald-50/30 dark:bg-emerald-950/30 px-3.5 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-200 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                >
                  <option value="">- Pilih Laci Kas Fisik Pool -</option>
                  {cashAccounts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} - {c.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Tanggal Pengeluaran <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                value={transactionDate}
                onChange={(e) => setTransactionDate(e.target.value)}
                required
                className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-200 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
              />
            </div>
          </div>

          {/* Baris 2: Nominal & Penerima */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Nominal (Rp) <span className="text-rose-500">*</span>
              </label>
              <div className="relative mt-1">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-sm font-bold text-slate-400">
                  Rp
                </span>
                <input
                  type="text"
                  placeholder="0"
                  value={amountInput}
                  onChange={handleAmountChange}
                  required
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 pl-11 pr-3.5 py-2.5 text-base font-bold text-slate-900 dark:text-slate-100 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Penerima Dana (Orang / Rekanan) <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                placeholder="Contoh: Toko Grosir Snack Berkah / Driver Hendra"
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                required
                className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-200 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
              />
            </div>
          </div>

          {/* Baris 3: Akun Beban COA & Pusat Biaya (Cost Center) */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Akun Beban GL (COA) <span className="text-rose-500">*</span>
              </label>
              <select
                value={expenseAccountId}
                onChange={(e) => handleExpenseAccountChange(e.target.value)}
                required
                className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-200 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
              >
                <option value="">- Pilih Akun Beban -</option>
                <optgroup label="Beban Langsung Fasilitas (52)">
                  {expenseAccounts
                    .filter((a) => a.code.startsWith('52'))
                    .map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.code} - {a.name}
                      </option>
                    ))}
                </optgroup>
                <optgroup label="Beban Kru Garasi (53)">
                  {expenseAccounts
                    .filter((a) => a.code.startsWith('53'))
                    .map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.code} - {a.name}
                      </option>
                    ))}
                </optgroup>
                <optgroup label="Beban Derek & Bengkel Garasi (55)">
                  {expenseAccounts
                    .filter((a) => a.code.startsWith('55'))
                    .map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.code} - {a.name}
                      </option>
                    ))}
                </optgroup>
                <optgroup label="Beban Operasional Pool & Kantor (57)">
                  {expenseAccounts
                    .filter((a) => a.code.startsWith('57'))
                    .map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.code} - {a.name}
                      </option>
                    ))}
                </optgroup>
                <optgroup label="Beban Lainnya">
                  {expenseAccounts
                    .filter(
                      (a) =>
                        !a.code.startsWith('52') &&
                        !a.code.startsWith('53') &&
                        !a.code.startsWith('55') &&
                        !a.code.startsWith('57'),
                    )
                    .map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.code} - {a.name}
                      </option>
                    ))}
                </optgroup>
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Pusat Biaya (Cost Center){' '}
                  {currentTemplate?.requiresCostCenter ? (
                    <span className="text-red-500 font-bold">* (Wajib)</span>
                  ) : (
                    <span className="text-slate-400 font-normal">(Opsional)</span>
                  )}
                </label>
              </div>
              <select
                value={costCenterId}
                onChange={(e) => setCostCenterId(e.target.value)}
                required={currentTemplate?.requiresCostCenter}
                className={`mt-1 w-full rounded-xl border bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-200 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20 ${
                  currentTemplate?.requiresCostCenter && !costCenterId
                    ? 'border-red-300 ring-1 ring-red-200'
                    : 'border-slate-300 dark:border-slate-700'
                }`}
              >
                <option value="">- Pilih Pusat Biaya (Cost Center) -</option>
                {activeCostCenters.map((cc) => (
                  <option key={cc.id} value={cc.id}>
                    {cc.code} - {cc.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Baris 4: Armada Bus, SPJ Perjalanan Terkait, & Nomor Referensi/Nota */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Armada Bus{' '}
                  {currentTemplate?.requiresVehicle ? (
                    <span className="text-red-500 font-bold">* (Wajib)</span>
                  ) : (
                    <span className="text-slate-400 font-normal">(Opsional)</span>
                  )}
                </label>
              </div>
              <select
                value={vehicleId}
                onChange={(e) => setVehicleId(e.target.value)}
                required={currentTemplate?.requiresVehicle}
                className={`mt-1 w-full rounded-xl border bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-200 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20 ${
                  currentTemplate?.requiresVehicle && !vehicleId
                    ? 'border-red-300 ring-1 ring-red-200'
                    : 'border-slate-300 dark:border-slate-700'
                }`}
              >
                <option value="">- Tidak Terkait Bus Tertentu -</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.plateNumber} ({v.code} - {v.nickname || 'Bus'})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  SPJ Perjalanan Terkait{' '}
                  {currentTemplate?.requiresTrip ? (
                    <span className="text-red-500 font-bold">* (Wajib)</span>
                  ) : (
                    <span className="text-slate-400 font-normal">(Opsional)</span>
                  )}
                </label>
              </div>
              <select
                value={tripId}
                onChange={(e) => handleTripChange(e.target.value)}
                required={currentTemplate?.requiresTrip}
                className={`mt-1 w-full rounded-xl border bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-200 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20 ${
                  currentTemplate?.requiresTrip && !tripId
                    ? 'border-red-300 ring-1 ring-red-200'
                    : 'border-slate-300 dark:border-slate-700'
                }`}
              >
                <option value="">- Pengeluaran Non-SPJ (Pool/Garasi) -</option>
                {spjs.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.spjNo} ({s.vehicle?.code || 'Bus'})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {paymentMethod === 'BANK_TRANSFER' ? 'No. Referensi Transfer' : 'Nomor Nota / Bon Fisik'}
              </label>
              <input
                type="text"
                placeholder={
                  paymentMethod === 'BANK_TRANSFER'
                    ? 'Ref M-Banking / TRF-xxx'
                    : 'Bon #1234 / Nota Toko'
                }
                value={receiptNo}
                onChange={(e) => setReceiptNo(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-200 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
              />
            </div>
          </div>

          {/* Baris 5: Deskripsi / Keterangan Biaya (Full Width Textarea) */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Deskripsi / Keterangan Biaya <span className="text-rose-500">*</span>
              </label>
              <span className="text-[11px] text-muted-foreground font-normal">
                Dapat menuliskan rincian beberapa baris belanja
              </span>
            </div>
            <textarea
              rows={3}
              placeholder={currentTemplate?.lineDescriptionPlaceholder || 'Rincian biaya pengeluaran...'}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-200 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20 resize-y leading-relaxed"
            />
            {currentTemplate?.notesPlaceholder && (
              <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-1 flex items-center gap-1.5 font-medium">
                <span>💡</span>
                <span>Panduan: {currentTemplate.notesPlaceholder}</span>
              </p>
            )}
          </div>

          {/* Verifikasi Otomatis Checkbox & Penjelasan Interaktif */}
          <div className="space-y-2">
            <div
              className={`rounded-xl border p-3.5 transition-all ${
                autoVerify
                  ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/30 ring-1 ring-emerald-400'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 hover:bg-slate-100/50'
              }`}
            >
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  id="autoVerify"
                  checked={autoVerify}
                  onChange={(e) => setAutoVerify(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                />
                <div className="flex-1">
                  <label
                    htmlFor="autoVerify"
                    className="text-xs font-bold text-slate-800 dark:text-slate-200 cursor-pointer flex flex-wrap items-center gap-2"
                  >
                    <span>Langsung Posting Jurnal ke Buku Besar GL</span>
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold ${
                        autoVerify
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300'
                          : 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300'
                      }`}
                    >
                      Status: {autoVerify ? 'VERIFIED (Otomatis)' : 'SUBMITTED (Menunggu Approval)'}
                    </span>
                  </label>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                    {autoVerify
                      ? 'Voucher BKK langsung diposting ke Buku Besar detik ini juga tanpa antrean verifikasi akuntan.'
                      : 'Direkomendasikan (Dual-Control): Transaksi disimpan sebagai draft bon sampai diperiksa dan disetujui akuntan.'}
                  </p>
                </div>
              </div>

              {/* Detail Info Card saat Centang Aktif */}
              {autoVerify && (
                <div className="mt-3 pt-3 border-t border-emerald-200/80 dark:border-emerald-800/80 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                  <div className="flex items-start gap-2 bg-white/80 dark:bg-slate-950/60 p-2.5 rounded-lg border border-emerald-200/60 dark:border-emerald-900">
                    <Scale className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-semibold text-emerald-950 dark:text-emerald-200">
                        Otomasi Jurnal Akuntansi (GL)
                      </div>
                      <div className="text-slate-600 dark:text-slate-400 mt-0.5">
                        Sistem langsung menerbitkan nomor jurnal resmi. Saldo rekening kas/bank langsung berkurang di Laporan Keuangan.
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start gap-2 bg-white/80 dark:bg-slate-950/60 p-2.5 rounded-lg border border-emerald-200/60 dark:border-emerald-900">
                    <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-semibold text-emerald-950 dark:text-emerald-200">
                        Bypass Antrean Review Kasir
                      </div>
                      <div className="text-slate-600 dark:text-slate-400 mt-0.5">
                        Gunakan opsi ini jika Anda adalah Bagian Finance/Akuntan atau bukti transfer/nota fisik sudah dipastikan sah.
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-3 border-t border-slate-100 dark:border-slate-800 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-xl bg-amber-500 px-5 py-2 text-sm font-bold text-white shadow-lg shadow-amber-500/20 hover:bg-amber-600 disabled:opacity-50"
            >
              {isSubmitting ? 'Menyimpan...' : 'Simpan & Terbitkan BKK'}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
