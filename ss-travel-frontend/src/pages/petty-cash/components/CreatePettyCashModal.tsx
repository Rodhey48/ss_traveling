import React, { useState, useEffect } from 'react';
import {
  X,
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
} from 'lucide-react';
import type {
  CashAccount,
  Account,
  Vehicle,
  Spj,
  PettyCashCategory,
  CreatePettyCashDisbursementFormData,
  TransactionTemplate,
} from '@/types';
import { PettyCashService } from '@/services/petty-cash.service';
import { SpjService } from '@/services/spj.service';
import { TransactionTemplateService } from '@/services/transaction-template.service';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/use-auth';

interface CreatePettyCashModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  cashAccounts: CashAccount[];
  expenseAccounts: Account[];
  vehicles: Vehicle[];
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
};

const getTemplateIcon = (name?: string) => {
  if (name && ICON_MAP[name]) return ICON_MAP[name];
  return Sliders;
};

export default function CreatePettyCashModal({
  isOpen,
  onClose,
  onSuccess,
  cashAccounts,
  expenseAccounts,
  vehicles,
  defaultCashAccountId,
}: CreatePettyCashModalProps) {
  const { company } = useAuth();
  const companyName = company?.name || 'PT SS Travelink Official';
  const [templates, setTemplates] = useState<TransactionTemplate[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');

  const [cashAccountId, setCashAccountId] = useState('');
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
  const [autoVerify, setAutoVerify] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const defaultId =
        defaultCashAccountId ||
        cashAccounts.find((c) => c.code === 'CASH-PETTY-GARASI')?.id ||
        cashAccounts[0]?.id ||
        '';
      setCashAccountId(defaultId);
      setTransactionDate(new Date().toISOString().slice(0, 10));
      setAmountInput('');
      setRecipient('');
      setCategory('STANDBY_CREW');
      setVehicleId('');
      setTripId('');
      setDescription('');
      setReceiptNo('');
      setAutoVerify(true);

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
    }
  }, [isOpen, defaultCashAccountId, cashAccounts]);

  const handleSelectTemplate = (tmpl: TransactionTemplate) => {
    setSelectedTemplateId(tmpl.id);
    if (tmpl.defaultAccountId) {
      setExpenseAccountId(tmpl.defaultAccountId);
    }
    if (tmpl.category) {
      setCategory(tmpl.category as PettyCashCategory);
    }
    if (tmpl.lineDescriptionPlaceholder) {
      setDescription(tmpl.lineDescriptionPlaceholder);
    }
  };

  const currentTemplate = templates.find((t) => t.id === selectedTemplateId);

  const handleExpenseAccountChange = (accId: string) => {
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
  };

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
      toast.error('Nominal pengeluaran kas kecil harus lebih besar dari 0.');
      return;
    }
    if (!cashAccountId) {
      toast.error('Rekening kas kecil wajib dipilih.');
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

    // 🛡️ Business Guardrail Validation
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
        cashAccountId,
        transactionDate,
        amount: numericAmount.toFixed(2),
        recipient: recipient.trim(),
        expenseAccountId,
        category,
        vehicleId: vehicleId || undefined,
        tripId: tripId || undefined,
        costCenterId: currentTemplate?.defaultCostCenterId || undefined,
        templateId: selectedTemplateId || undefined,
        description: description.trim(),
        receiptNo: receiptNo.trim() || undefined,
        autoVerify,
      };

      const res = await PettyCashService.createDisbursement(payload);
      toast.success(res.message || 'Pengeluaran kas kecil berhasil dicatat!');
      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(
        err.response?.data?.message ||
          'Gagal mencatat pengeluaran kas kecil. Silakan periksa kembali formulir.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-3xl rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-2xl transition-all">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600">
              <Receipt className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">
                Input Pengeluaran Kas Kecil Pool (BKK)
              </h3>
              <p className="text-xs text-slate-500">
                Pencatatan beban operasional non-SPJ garasi {companyName}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Preset Buttons dari Database */}
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              Pilih Template Kas Kecil Cepat (SOP Akuntansi Bus)
            </label>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {templates.map((tmpl) => {
                const Icon = getTemplateIcon(tmpl.iconName);
                const isSelected = selectedTemplateId === tmpl.id;

                return (
                  <button
                    key={tmpl.id}
                    type="button"
                    onClick={() => handleSelectTemplate(tmpl)}
                    className={`flex items-center gap-2 rounded-lg border p-2.5 text-left text-xs font-medium transition-all ${
                      isSelected
                        ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40 font-bold text-indigo-900 dark:text-indigo-200 ring-2 ring-indigo-500/20'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="h-4 w-4 text-indigo-600 shrink-0" />
                    <div className="min-w-0">
                      <div className="truncate font-semibold">{tmpl.name}</div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        {tmpl.defaultAccount?.code ? `Akun ${tmpl.defaultAccount.code}` : tmpl.code}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Baris 1: Rekening Kas Kecil & Tanggal */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Rekening Kas Kecil <span className="text-rose-500">*</span>
              </label>
              <select
                value={cashAccountId}
                onChange={(e) => setCashAccountId(e.target.value)}
                required
                className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-200 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
              >
                {cashAccounts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} - {c.name}
                  </option>
                ))}
              </select>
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
                Penerima Dana (Orang / Toko) <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                placeholder="Contoh: Driver Hendra / Toko Baut Makmur"
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                required
                className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-200 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
              />
            </div>
          </div>

          {/* Baris 3: Akun Beban COA, Armada Bus, dan SPJ Terkait */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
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
          </div>

          {/* Baris 4: Deskripsi & Nomor Nota */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Deskripsi / Keterangan Biaya <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                placeholder={currentTemplate?.lineDescriptionPlaceholder || 'Rincian biaya pengeluaran...'}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-200 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Nomor Nota / Kwitansi Fisik
              </label>
              <input
                type="text"
                placeholder="Contoh: BON-0912 / STRUK-99"
                value={receiptNo}
                onChange={(e) => setReceiptNo(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-200 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
              />
            </div>
          </div>

          {/* Checkbox Auto-Verify & Posting */}
          <div className="rounded-xl border border-amber-200 bg-amber-50/50 dark:bg-amber-950/20 dark:border-amber-900/40 p-4">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={autoVerify}
                onChange={(e) => setAutoVerify(e.target.checked)}
                className="h-4 w-4 rounded border-amber-300 text-amber-600 focus:ring-amber-500"
              />
              <div>
                <span className="text-xs font-bold text-amber-900 dark:text-amber-200">
                  Langsung Verifikasi & Posting Jurnal ke GL (Buku Besar)
                </span>
                <p className="text-[11px] text-amber-700 dark:text-amber-400">
                  Jika dicentang, transaksi BKK ini akan langsung berstatus VERIFIED dan mendebit akun beban serta mengkredit kas kecil saat disimpan.
                </p>
              </div>
            </label>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 border-t border-slate-100 dark:border-slate-800 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-xl border border-slate-200 dark:border-slate-700 px-5 py-2.5 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-2 rounded-xl bg-amber-600 px-6 py-2.5 text-sm font-bold text-white shadow-lg shadow-amber-500/25 hover:bg-amber-700 disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  <span>Menyimpan...</span>
                </>
              ) : (
                <span>Simpan Pengeluaran Kas</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
