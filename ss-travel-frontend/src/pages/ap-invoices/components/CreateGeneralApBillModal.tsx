import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Wrench,
  Plus,
  Trash2,
  Users,
  Zap,
  FileText,
  Shield,
  Package,
  Ticket,
  Sliders,
  CheckCircle2,
  Sparkles,
  Info,
  Bus,
  Store,
  Receipt,
  Truck,
  Coffee,
  Car,
} from 'lucide-react';
import { ApService } from '@/services/ap.service';
import { AccountService } from '@/services/account.service';
import { VehicleService } from '@/services/vehicle.service';
import { SpjService } from '@/services/spj.service';
import { OrganizationService } from '@/services/organization.service';
import { TransactionTemplateService } from '@/services/transaction-template.service';
import type {
  Account,
  Vehicle,
  Spj,
  CostCenter,
  ApVendorType,
  CreateApInvoiceFormData,
  CreateApInvoiceLineFormData,
  TransactionTemplate,
} from '@/types';
import { toast } from 'sonner';
import { preventEnterSubmit } from '@/lib/utils';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

const ICON_MAP: Record<string, any> = {
  Wrench,
  Users,
  Zap,
  FileText,
  Shield,
  Package,
  Ticket,
  Sliders,
  Bus,
  Store,
  Receipt,
  Truck,
  Coffee,
  Car,
  Sparkles,
};

const getTemplateIcon = (name?: string) => {
  if (name && ICON_MAP[name]) return ICON_MAP[name];
  return Sliders;
};

interface GroupedAccounts {
  groupName: string;
  accounts: Account[];
}

export function CreateGeneralApBillModal({ open, onOpenChange, onSuccess }: Props) {
  const [templates, setTemplates] = useState<TransactionTemplate[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');

  const [vendorType, setVendorType] = useState<ApVendorType>('WORKSHOP');
  const [vendorName, setVendorName] = useState<string>('');
  const [vendorInvoiceNo, setVendorInvoiceNo] = useState<string>('');
  const [invoiceDate, setInvoiceDate] = useState<string>(
    new Date().toISOString().split('T')[0],
  );
  const [dueDate, setDueDate] = useState<string>(
    new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
  );
  const [apAccountId, setApAccountId] = useState<string>('');
  const [notes, setNotes] = useState<string>('');

  // Dropdown data
  const [liabilityAccounts, setLiabilityAccounts] = useState<Account[]>([]);
  const [expenseAccounts, setExpenseAccounts] = useState<Account[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [spjs, setSpjs] = useState<Spj[]>([]);
  const [costCenters, setCostCenters] = useState<CostCenter[]>([]);

  // Lines
  const [lines, setLines] = useState<CreateApInvoiceLineFormData[]>([
    {
      description: '',
      accountId: '',
      qty: 1,
      unitPrice: 0,
      vehicleId: '',
      tripId: '',
      costCenterId: '',
    },
  ]);

  const [saving, setSaving] = useState(false);

  // Grouping Akun COA Beban secara terstruktur agar mudah dibaca pengguna
  const groupExpenseAccounts = (accounts: Account[]): GroupedAccounts[] => {
    const groups: Record<string, { groupName: string; accounts: Account[] }> = {
      '51': { groupName: '51 — Beban Langsung Armada & Operasional Tiket', accounts: [] },
      '52': { groupName: '52 — Beban Tol, Parkir, & Penyeberangan', accounts: [] },
      '53': { groupName: '53 — Beban Hak Kru & Personalia Operasional', accounts: [] },
      '54': { groupName: '54 — Beban Keagenan & Komisi Tiket', accounts: [] },
      '55': { groupName: '55 — Beban Perawatan, Bengkel & Sparepart Armada', accounts: [] },
      '57': { groupName: '57 — Beban Umum, Administrasi, Fasilitas & Pool', accounts: [] },
      '59': { groupName: '59 — Beban Bunga & Administrasi Bank', accounts: [] },
      other: { groupName: 'Beban Operasional Lainnya', accounts: [] },
    };

    accounts.forEach((acc) => {
      const prefix = acc.code.slice(0, 2);
      if (groups[prefix]) {
        groups[prefix].accounts.push(acc);
      } else {
        groups['other'].accounts.push(acc);
      }
    });

    return Object.values(groups).filter((g) => g.accounts.length > 0);
  };

  // Grouping Akun COA Utang secara terstruktur
  const groupLiabilityAccounts = (accounts: Account[]): GroupedAccounts[] => {
    const groups: Record<string, { groupName: string; accounts: Account[] }> = {
      '211': { groupName: '211 — Utang Usaha Vendor (Bengkel, Restoran, Sparepart, ATK)', accounts: [] },
      '212': { groupName: '212 — Utang Beban Akrual & Gaji Karyawan (Gaji, Listrik, Internet)', accounts: [] },
      '221': { groupName: '221 — Utang Komisi Agen Penjualan Tiket', accounts: [] },
      other: { groupName: 'Kewajiban & Utang Usaha Lainnya', accounts: [] },
    };

    accounts.forEach((acc) => {
      const prefix = acc.code.slice(0, 3);
      if (groups[prefix]) {
        groups[prefix].accounts.push(acc);
      } else {
        groups['other'].accounts.push(acc);
      }
    });

    return Object.values(groups).filter((g) => g.accounts.length > 0);
  };

  const applyTemplate = (
    template: TransactionTemplate,
    liabAccs: Account[],
    expAccs: Account[],
    availableCostCenters?: CostCenter[],
  ) => {
    setSelectedTemplateId(template.id);

    const ccSource = (availableCostCenters && availableCostCenters.length > 0)
      ? availableCostCenters
      : costCenters;

    // Otomatis pilih vendorType berdasarkan kategori atau akun COA
    const cat = (template.category || '').toUpperCase();
    const defaultAccCode =
      template.defaultAccount?.code ||
      expAccs.find((a) => a.id === template.defaultAccountId)?.code ||
      '';

    if (
      cat === 'WORKSHOP' ||
      cat === 'WORKSHOP_EMERGENCY' ||
      cat === 'VENDOR_MAINTENANCE' ||
      cat === 'VENDOR_SPAREPART' ||
      cat.includes('WORKSHOP') ||
      cat.includes('SPAREPART') ||
      cat.includes('BENGKEL') ||
      cat.includes('MAINTENANCE') ||
      defaultAccCode.startsWith('55')
    ) {
      setVendorType('WORKSHOP');
    } else if (cat === 'AGENT' || cat.includes('AGENT') || cat.includes('TIKET')) {
      setVendorType('AGENT');
    } else if (cat === 'RESTAURANT' || cat.includes('RESTAURANT') || cat.includes('RESTO')) {
      setVendorType('RESTAURANT');
    } else {
      setVendorType('OTHER');
    }

    // Set Akun Utang (Offset) Default
    if (template.defaultOffsetAccountId) {
      setApAccountId(template.defaultOffsetAccountId);
    } else {
      const fallbackLiab = liabAccs.find((a) => a.code === '21101') || liabAccs[0];
      if (fallbackLiab) setApAccountId(fallbackLiab.id);
    }

    // Set Akun Beban Utama
    const expenseAccountId =
      template.defaultAccountId ||
      expAccs[0]?.id ||
      '';

    // Prioritas Cost Center:
    // 1. template.defaultCostCenterId
    // 2. Jika kategori bengkel/sparepart, cari CC-MNT-GARASI
    // 3. Jika template requiresCostCenter, fallback ke CC pertama
    let defaultCcId = template.defaultCostCenterId || '';
    if (!defaultCcId && ccSource.length > 0) {
      if (
        cat.includes('WORKSHOP') ||
        cat.includes('SPAREPART') ||
        cat.includes('BENGKEL') ||
        defaultAccCode.startsWith('55')
      ) {
        const garasiCc = ccSource.find((c) => c.code === 'CC-MNT-GARASI');
        if (garasiCc) defaultCcId = garasiCc.id;
      }
    }
    if (!defaultCcId && template.requiresCostCenter && ccSource.length > 0) {
      const garasiCc = ccSource.find((c) => c.code === 'CC-MNT-GARASI') || ccSource[0];
      if (garasiCc) defaultCcId = garasiCc.id;
    }

    setLines([
      {
        description: template.lineDescriptionPlaceholder || '',
        accountId: expenseAccountId,
        qty: 1,
        unitPrice: 0,
        vehicleId: '',
        tripId: '',
        costCenterId: defaultCcId,
      },
    ]);
  };

  useEffect(() => {
    if (open) {
      setVendorName('');
      setVendorInvoiceNo('');
      setNotes('');
      setInvoiceDate(new Date().toISOString().split('T')[0]);
      setDueDate(new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]);

      Promise.all([
        AccountService.findAll({ isPostable: true, tree: false }),
        VehicleService.findAll({ limit: 100 }),
        SpjService.getSpjs({ limit: 50 }),
        OrganizationService.getCostCenters().catch(() => null),
        TransactionTemplateService.getTemplates({ documentType: 'AP_INVOICE', isActive: true }),
      ]).then(([resAcc, resVeh, resSpj, resCc, resTmpl]) => {
        const accs = (resAcc.data || []) as Account[];
        const postable = accs.filter((a) => a.isPostable && a.isActive);
        const liabilities = postable.filter((a) => a.type === 'LIABILITY');
        const expenses = postable.filter((a) => a.type === 'EXPENSE');

        setLiabilityAccounts(liabilities);
        setExpenseAccounts(expenses);

        const vList = resVeh.data?.data || [];
        setVehicles(vList);

        const sList = (resSpj as any)?.data || [];
        setSpjs(sList);

        const ccList = (resCc?.data && Array.isArray(resCc.data))
          ? resCc.data
          : (resCc?.data as any)?.data || [];
        setCostCenters(ccList);

        const tmpls = resTmpl.data || [];
        setTemplates(tmpls);

        if (tmpls.length > 0) {
          const defaultTmpl = tmpls.find((t) => t.code === 'AP_WORKSHOP') || tmpls[0];
          applyTemplate(defaultTmpl, liabilities, expenses, ccList);
        }
      });
    }
  }, [open]);

  const currentTemplate = templates.find((t) => t.id === selectedTemplateId) || templates[0];

  // Auto-sync lines with costCenters whenever costCenters loads or template changes
  useEffect(() => {
    if (costCenters.length > 0) {
      setLines((prev) =>
        prev.map((line) => {
          if (!line.costCenterId) {
            const resolvedCc =
              currentTemplate?.defaultCostCenterId ||
              costCenters.find((c) => c.code === 'CC-MNT-GARASI')?.id ||
              costCenters[0]?.id ||
              '';
            return { ...line, costCenterId: resolvedCc };
          }
          return line;
        }),
      );
    }
  }, [costCenters, currentTemplate]);

  const handleSelectTemplate = (template: TransactionTemplate) => {
    applyTemplate(template, liabilityAccounts, expenseAccounts, costCenters);
  };

  const addLine = () => {
    const expenseAccountId = currentTemplate?.defaultAccountId || expenseAccounts[0]?.id || '';
    const defaultCcId =
      currentTemplate?.defaultCostCenterId ||
      lines[0]?.costCenterId ||
      costCenters.find((c) => c.code === 'CC-MNT-GARASI')?.id ||
      costCenters[0]?.id ||
      '';

    setLines((prev) => [
      ...prev,
      {
        description: currentTemplate?.lineDescriptionPlaceholder || '',
        accountId: expenseAccountId,
        qty: 1,
        unitPrice: 0,
        vehicleId: '',
        tripId: '',
        costCenterId: defaultCcId,
      },
    ]);
  };

  const removeLine = (index: number) => {
    if (lines.length <= 1) return;
    setLines((prev) => prev.filter((_, i) => i !== index));
  };

  const updateLine = (index: number, field: keyof CreateApInvoiceLineFormData, val: any) => {
    setLines((prev) =>
      prev.map((line, i) => (i === index ? { ...line, [field]: val } : line)),
    );
  };

  const handleLineTripChange = (index: number, selectedTripId: string) => {
    const matchedTrip = spjs.find((s) => s.id === selectedTripId);
    setLines((prev) =>
      prev.map((line, i) => {
        if (i !== index) return line;
        return {
          ...line,
          tripId: selectedTripId || undefined,
          vehicleId: matchedTrip?.vehicleId || line.vehicleId,
        };
      }),
    );
  };

  const totalAmount = lines.reduce((acc, curr) => acc + (curr.qty * curr.unitPrice || 0), 0);
  const activeLiabilityAccount = liabilityAccounts.find((a) => a.id === apAccountId);

  const groupedExpenseAccounts = groupExpenseAccounts(expenseAccounts);
  const groupedLiabilityAccounts = groupLiabilityAccounts(liabilityAccounts);

  // Validasi Real-Time untuk tombol submit
  const isCostCenterMissing =
    !!currentTemplate?.requiresCostCenter &&
    lines.some((l) => !l.costCenterId || l.costCenterId.trim() === '');

  const isVehicleMissing =
    !!currentTemplate?.requiresVehicle &&
    lines.some((l) => !l.vehicleId || l.vehicleId.trim() === '');

  const isTripMissing =
    !!currentTemplate?.requiresTrip &&
    lines.some((l) => !l.tripId || l.tripId.trim() === '');

  const isVendorMissing = !vendorName.trim();
  const isApAccountMissing = !apAccountId;
  const isLineInvalid = lines.some((l) => !l.description.trim() || !l.accountId || l.unitPrice <= 0);

  const isSubmitDisabled =
    saving ||
    totalAmount <= 0 ||
    isCostCenterMissing ||
    isVehicleMissing ||
    isTripMissing ||
    isVendorMissing ||
    isApAccountMissing ||
    isLineInvalid;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vendorName.trim()) {
      toast.error('Nama vendor atau subjek tagihan wajib diisi.');
      return;
    }
    if (!apAccountId) {
      toast.error('Pilih akun utang usaha.');
      return;
    }
    if (lines.some((l) => !l.description.trim() || !l.accountId || l.unitPrice <= 0)) {
      toast.error('Pastikan semua baris rincian memiliki deskripsi, akun beban, dan nominal harga lebih dari 0.');
      return;
    }

    // 🛡️ Business Guardrail Validation
    if (currentTemplate?.requiresCostCenter && lines.some((l) => !l.costCenterId)) {
      toast.error(
        `Template '${currentTemplate.name}' mewajibkan pemilihan Pusat Biaya (Cost Center) untuk setiap baris rincian.`,
      );
      return;
    }

    if (currentTemplate?.requiresVehicle && lines.some((l) => !l.vehicleId)) {
      toast.error(
        `Template '${currentTemplate.name}' mewajibkan pemilihan Armada Bus untuk setiap baris rincian.`,
      );
      return;
    }

    if (currentTemplate?.requiresTrip && lines.some((l) => !l.tripId)) {
      toast.error(
        `Template '${currentTemplate.name}' mewajibkan pemilihan SPJ Perjalanan untuk setiap baris rincian.`,
      );
      return;
    }

    if (currentTemplate?.requiresRecipientOrVendor && !vendorName.trim()) {
      toast.error(
        `Template '${currentTemplate.name}' mewajibkan pengisian nama Vendor / Rekanan.`,
      );
      return;
    }

    try {
      setSaving(true);
      const payload: CreateApInvoiceFormData = {
        vendorType,
        vendorName,
        vendorInvoiceNo: vendorInvoiceNo || undefined,
        invoiceDate,
        dueDate,
        apAccountId,
        notes: notes || undefined,
        sourceType: vendorType === 'WORKSHOP' ? 'WORKSHOP_REPAIR' : 'MANUAL',
        templateId: selectedTemplateId || undefined,
        lines: lines.map((l) => ({
          description: l.description,
          accountId: l.accountId,
          qty: l.qty,
          unitPrice: l.unitPrice,
          vehicleId: l.vehicleId || undefined,
          tripId: l.tripId || undefined,
          costCenterId: l.costCenterId || currentTemplate?.defaultCostCenterId || undefined,
        })),
      };

      await ApService.createInvoice(payload);
      toast.success('Tagihan vendor AP berhasil disimpan sebagai DRAFT.');
      onSuccess();
      onOpenChange(false);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gagal menyimpan tagihan vendor');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl sm:max-w-5xl w-full max-h-[92vh] overflow-y-auto p-6 sm:p-7">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2.5 text-xl font-bold text-slate-900 dark:text-slate-100">
            <Sparkles className="h-6 w-6 text-indigo-600" />
            Pencatatan Tagihan Vendor & Beban Operasional (AP)
          </DialogTitle>
          <p className="text-sm text-slate-500">
            Pintu masuk resmi seluruh tagihan Non-SPJ (gaji, listrik, internet, servis bengkel, sparepart, pajak STNK/KIR, perlengkapan pool).
            Pilih template cerdas di bawah untuk kemudahan pengisian akun dan aturan akuntansi.
          </p>
        </DialogHeader>

        {/* SECTION 1: TEMPLATE CARDS PRESET DARI DATABASE */}
        <div className="space-y-2.5 pt-1">
          <div className="flex items-center justify-between">
            <Label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-indigo-600" />
              Pilih Rekomendasi Template Tagihan:
            </Label>
            <span className="text-xs text-slate-500">
              Pilihan template mengunci akun COA & aturan dimensi akuntansi wajib
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {templates.map((tmpl) => {
              const IconComp = getTemplateIcon(tmpl.iconName);
              const isSelected = selectedTemplateId === tmpl.id;
              return (
                <button
                  key={tmpl.id}
                  type="button"
                  onClick={() => handleSelectTemplate(tmpl)}
                  className={`p-3 rounded-xl border text-left flex flex-col justify-between transition-all relative ${
                    isSelected
                      ? 'border-indigo-600 bg-indigo-50/90 dark:bg-indigo-950/40 ring-2 ring-indigo-500/25 shadow-sm'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start justify-between w-full">
                    <div className={`p-2 rounded-lg border ${tmpl.badgeColor || 'bg-blue-50 text-blue-700 border-blue-200'}`}>
                      <IconComp className="h-4 w-4" />
                    </div>
                    {isSelected && (
                      <CheckCircle2 className="h-4 w-4 text-indigo-600" />
                    )}
                  </div>
                  <div className="mt-2.5">
                    <div className="text-xs font-bold text-slate-800 dark:text-slate-100 leading-tight">
                      {tmpl.name}
                    </div>
                    <div className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                      {tmpl.description || tmpl.code}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Banner Informasi Rekomendasi Aktif */}
          {currentTemplate && (
            <div className="p-3 bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900 rounded-xl flex items-center justify-between gap-3 text-xs text-indigo-950 dark:text-indigo-200">
              <div className="flex items-center gap-2.5">
                <Info className="h-4 w-4 text-indigo-600 shrink-0" />
                <span>
                  Template <strong>{currentTemplate.name}</strong> aktif:{' '}
                  Akun Beban (<strong>{currentTemplate.defaultAccount?.code || '-'}</strong>) & Utang (<strong>{currentTemplate.defaultOffsetAccount?.code || '-'}</strong>).
                  {currentTemplate.requiresCostCenter && ' • Wajib pilih Cost Center.'}
                  {currentTemplate.requiresVehicle && ' • Wajib pilih Bus.'}
                  {currentTemplate.requiresTrip && ' • Wajib pilih SPJ.'}
                </span>
              </div>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} onKeyDown={preventEnterSubmit} className="space-y-5 pt-1">
          {/* Header Tagihan */}
          <div className="p-4 bg-slate-50/80 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Jenis Vendor</Label>
              <select
                className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
                value={vendorType}
                onChange={(e) => setVendorType(e.target.value as ApVendorType)}
              >
                <option value="WORKSHOP">Bengkel Rekanan / Suku Cadang</option>
                <option value="AGENT">Agen Penjualan Tiket</option>
                <option value="RESTAURANT">Restoran Mitra</option>
                <option value="OTHER">Lainnya / Umum (PLN, WiFi, Gaji, Samsat, ATK)</option>
              </select>
            </div>

            <div>
              <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Nama Vendor / Instansi / Subjek <span className="text-red-500">*</span>
              </Label>
              <Input
                placeholder="Nama vendor, toko onderdil, atau personalia..."
                value={vendorName}
                onChange={(e) => setVendorName(e.target.value)}
                className="mt-1 h-10 bg-white dark:bg-slate-950 text-xs"
                required
              />
            </div>

            <div>
              <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">No. Faktur / Nota / Bukti</Label>
              <Input
                placeholder="Contoh: NOTA-1029 / BUKTI-PLN-01"
                value={vendorInvoiceNo}
                onChange={(e) => setVendorInvoiceNo(e.target.value)}
                className="mt-1 h-10 bg-white dark:bg-slate-950 text-xs"
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Akun Utang (Kredit) <span className="text-red-500">*</span>
                </Label>
                {activeLiabilityAccount && (
                  <span className="text-[10px] text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded font-bold border border-indigo-200">
                    {activeLiabilityAccount.id === currentTemplate?.defaultOffsetAccountId ? '★ Sesuai Template' : 'Kustom'}
                  </span>
                )}
              </div>
              <select
                className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium text-slate-800 dark:text-slate-200"
                value={apAccountId}
                onChange={(e) => setApAccountId(e.target.value)}
                required
              >
                {groupedLiabilityAccounts.map((grp) => (
                  <optgroup key={grp.groupName} label={grp.groupName}>
                    {grp.accounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.code} — {a.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>

            <div>
              <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Tanggal Tagihan</Label>
              <Input
                type="date"
                value={invoiceDate}
                onChange={(e) => setInvoiceDate(e.target.value)}
                className="mt-1 h-10 bg-white dark:bg-slate-950 text-xs"
                required
              />
            </div>

            <div>
              <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Jatuh Tempo Pembayaran</Label>
              <Input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="mt-1 h-10 bg-white dark:bg-slate-950 text-xs"
                required
              />
            </div>

            <div className="md:col-span-3">
              <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Catatan / Keterangan Tagihan</Label>
              <Textarea
                placeholder={currentTemplate?.notesPlaceholder || 'Catatan tambahan faktur...'}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="mt-1 bg-white dark:bg-slate-950 h-14 text-xs"
              />
            </div>
          </div>

          {/* Rincian Baris Tagihan (Lega dengan Kartu Terstruktur) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm">
                  Rincian Biaya & Beban Tagihan ({lines.length} Baris)
                </h3>
                <p className="text-xs text-slate-500">
                  Akun beban dikelompokkan berdasarkan kategori COA resmi agar mudah dipilih.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addLine}
                className="h-8 gap-1.5 text-xs text-indigo-700 border-indigo-200 hover:bg-indigo-50 font-semibold"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah Rincian Baris
              </Button>
            </div>

            <div className="space-y-3">
              {lines.map((line, idx) => {
                const lineAccount = expenseAccounts.find((a) => a.id === line.accountId);
                return (
                  <div
                    key={idx}
                    className="p-4 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3 shadow-xs hover:border-slate-300 transition-colors"
                  >
                    {/* Baris Atas: Deskripsi Barang/Jasa, Cost Center, Armada, dan SPJ Terkait */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
                      <div className="md:col-span-4">
                        <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                          Deskripsi Barang / Jasa <span className="text-red-500">*</span>
                        </Label>
                        <Input
                          placeholder={currentTemplate?.lineDescriptionPlaceholder || 'Deskripsi pengeluaran...'}
                          value={line.description}
                          onChange={(e) => updateLine(idx, 'description', e.target.value)}
                          className="mt-1 h-9 text-xs bg-white dark:bg-slate-950"
                          required
                        />
                      </div>

                      <div className="md:col-span-3">
                        <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                          Cost Center{' '}
                          {currentTemplate?.requiresCostCenter ? (
                            <span className="text-red-500 font-bold">* (Wajib)</span>
                          ) : (
                            <span className="text-slate-400 font-normal">(Opsional)</span>
                          )}
                        </Label>
                        <select
                          className={`mt-1 w-full h-9 px-2.5 rounded-lg border text-xs bg-white dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                            currentTemplate?.requiresCostCenter && !line.costCenterId
                              ? 'border-red-300 ring-1 ring-red-200'
                              : 'border-slate-300 dark:border-slate-700'
                          }`}
                          value={line.costCenterId || ''}
                          onChange={(e) => updateLine(idx, 'costCenterId', e.target.value)}
                          required={currentTemplate?.requiresCostCenter}
                        >
                          <option value="">- Pilih Cost Center -</option>
                          {costCenters.map((cc) => (
                            <option key={cc.id} value={cc.id}>
                              {cc.code} — {cc.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="md:col-span-3">
                        <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                          Armada Bus{' '}
                          {currentTemplate?.requiresVehicle ? (
                            <span className="text-red-500 font-bold">* (Wajib)</span>
                          ) : (
                            <span className="text-slate-400 font-normal">(Opsional)</span>
                          )}
                        </Label>
                        <select
                          className={`mt-1 w-full h-9 px-2.5 rounded-lg border text-xs bg-white dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                            currentTemplate?.requiresVehicle && !line.vehicleId
                              ? 'border-red-300 ring-1 ring-red-200'
                              : 'border-slate-300 dark:border-slate-700'
                          }`}
                          value={line.vehicleId || ''}
                          onChange={(e) => updateLine(idx, 'vehicleId', e.target.value)}
                          required={currentTemplate?.requiresVehicle}
                        >
                          <option value="">- Tanpa Bus (Beban Umum) -</option>
                          {vehicles.map((v) => (
                            <option key={v.id} value={v.id}>
                              {v.plateNumber} ({v.code})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="md:col-span-2">
                        <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                          SPJ Terkait{' '}
                          {currentTemplate?.requiresTrip ? (
                            <span className="text-red-500 font-bold">* (Wajib)</span>
                          ) : (
                            <span className="text-slate-400 font-normal">(Opsional)</span>
                          )}
                        </Label>
                        <select
                          className={`mt-1 w-full h-9 px-2.5 rounded-lg border text-xs bg-white dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                            currentTemplate?.requiresTrip && !line.tripId
                              ? 'border-red-300 ring-1 ring-red-200'
                              : 'border-slate-300 dark:border-slate-700'
                          }`}
                          value={line.tripId || ''}
                          onChange={(e) => handleLineTripChange(idx, e.target.value)}
                          required={currentTemplate?.requiresTrip}
                        >
                          <option value="">- Non-SPJ (Operasional Rutin) -</option>
                          {spjs.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.spjNo} ({s.vehicle?.code || 'Bus'})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Baris Bawah: Akun Beban (Lega), Qty, Harga Satuan, Hapus */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end pt-2 border-t border-slate-100 dark:border-slate-800">
                      <div className="md:col-span-6">
                        <div className="flex justify-between items-center mb-1">
                          <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                            Akun Beban COA (Debit) <span className="text-red-500">*</span>
                          </Label>
                          {lineAccount?.id === currentTemplate?.defaultAccountId && (
                            <span className="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded font-bold border border-emerald-200">
                              ★ Rekomendasi Template
                            </span>
                          )}
                        </div>
                        <select
                          className="w-full h-9 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs bg-white dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium text-slate-800 dark:text-slate-200"
                          value={line.accountId}
                          onChange={(e) => updateLine(idx, 'accountId', e.target.value)}
                          required
                        >
                          {groupedExpenseAccounts.map((grp) => (
                            <optgroup key={grp.groupName} label={grp.groupName}>
                              {grp.accounts.map((a) => (
                                <option key={a.id} value={a.id}>
                                  {a.code} — {a.name}
                                </option>
                              ))}
                            </optgroup>
                          ))}
                        </select>
                      </div>

                      <div className="md:col-span-2">
                        <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 block">Qty</Label>
                        <Input
                          type="number"
                          min={0.01}
                          step={0.01}
                          value={line.qty}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val === '') {
                              updateLine(idx, 'qty', '');
                              return;
                            }
                            const num = parseFloat(val);
                            updateLine(idx, 'qty', isNaN(num) ? '' : num);
                          }}
                          onBlur={() => {
                            if (!line.qty || Number(line.qty) <= 0) {
                              updateLine(idx, 'qty', 1);
                            }
                          }}
                          className="h-9 text-xs text-center font-bold"
                          required
                        />
                      </div>

                      <div className="md:col-span-3">
                        <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 block">
                          Harga Satuan (Rp) <span className="text-red-500">*</span>
                        </Label>
                        <Input
                          type="number"
                          min={0}
                          value={line.unitPrice}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val === '') {
                              updateLine(idx, 'unitPrice', '');
                              return;
                            }
                            const num = parseFloat(val);
                            updateLine(idx, 'unitPrice', isNaN(num) ? '' : num);
                          }}
                          onBlur={() => {
                            if (!line.unitPrice || Number(line.unitPrice) < 0) {
                              updateLine(idx, 'unitPrice', 0);
                            }
                          }}
                          className="h-9 text-xs font-mono font-semibold"
                          required
                        />
                      </div>

                      <div className="md:col-span-1 flex justify-end">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeLine(idx)}
                          disabled={lines.length <= 1}
                          className="h-9 w-9 p-0 text-slate-400 hover:text-red-600 disabled:opacity-30"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Ringkasan Subtotal & Total */}
          <div className="p-4 bg-slate-50/80 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="text-xs text-slate-500">
              Posting otomatis GL buku besar terjadi setelah tagihan ini diverifikasi / disetujui (Status APPROVED).
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Total Tagihan:</span>
              <span className="text-lg font-bold font-mono text-indigo-700 dark:text-indigo-400">
                Rp {totalAmount.toLocaleString('id-ID')}
              </span>
            </div>
          </div>

          <DialogFooter className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
            <div className="text-xs text-amber-600 dark:text-amber-400 font-medium">
              {isCostCenterMissing && (
                <span className="flex items-center gap-1.5">
                  <Info className="h-4 w-4 shrink-0" />
                  Wajib memilih Cost Center pada setiap baris rincian sebelum menyimpan.
                </span>
              )}
              {!isCostCenterMissing && isVehicleMissing && (
                <span className="flex items-center gap-1.5">
                  <Info className="h-4 w-4 shrink-0" />
                  Wajib memilih Armada Bus untuk template ini.
                </span>
              )}
              {!isCostCenterMissing && !isVehicleMissing && isTripMissing && (
                <span className="flex items-center gap-1.5">
                  <Info className="h-4 w-4 shrink-0" />
                  Wajib memilih SPJ Perjalanan untuk template ini.
                </span>
              )}
              {!isCostCenterMissing && !isVehicleMissing && !isTripMissing && isVendorMissing && (
                <span className="flex items-center gap-1.5">
                  <Info className="h-4 w-4 shrink-0" />
                  Wajib mengisi Nama Vendor / Rekanan.
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 self-end sm:self-auto">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={saving}
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={isSubmitDisabled}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? 'Menyimpan Tagihan...' : 'Simpan Tagihan AP (DRAFT)'}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
