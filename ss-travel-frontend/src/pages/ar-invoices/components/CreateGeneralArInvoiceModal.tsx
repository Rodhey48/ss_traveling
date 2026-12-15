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
import {
  Plus,
  Trash2,
  Bus,
  Ticket,
  Package,
  Store,
  Sliders,
  CheckCircle2,
  Sparkles,
  Info,
  Wrench,
  Users,
  Zap,
  FileText,
  Shield,
  Receipt,
  Truck,
  Coffee,
  Car,
} from 'lucide-react';
import { ArService } from '@/services/ar.service';
import { AccountService } from '@/services/account.service';
import { CustomerService } from '@/services/customer.service';
import { VehicleService } from '@/services/vehicle.service';
import { SpjService } from '@/services/spj.service';
import { TransactionTemplateService } from '@/services/transaction-template.service';
import type {
  Account,
  Customer,
  Vehicle,
  Spj,
  CreateArInvoiceFormData,
  CreateArInvoiceLineFormData,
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
  Sliders,
  Bus,
  Ticket,
  Package,
  Store,
  Wrench,
  Users,
  Zap,
  FileText,
  Shield,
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

export function CreateGeneralArInvoiceModal({ open, onOpenChange, onSuccess }: Props) {
  const [templates, setTemplates] = useState<TransactionTemplate[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [customerName, setCustomerName] = useState<string>('');
  const [invoiceDate, setInvoiceDate] = useState<string>(
    new Date().toISOString().split('T')[0],
  );
  const [dueDate, setDueDate] = useState<string>(
    new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
  );
  const [arAccountId, setArAccountId] = useState<string>('');
  const [notes, setNotes] = useState<string>('');

  // Dropdown data
  const [receivableAccounts, setReceivableAccounts] = useState<Account[]>([]);
  const [revenueAccounts, setRevenueAccounts] = useState<Account[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [spjs, setSpjs] = useState<Spj[]>([]);

  // Lines
  const [lines, setLines] = useState<CreateArInvoiceLineFormData[]>([
    {
      description: '',
      accountId: '',
      qty: 1,
      unitPrice: 0,
      vehicleId: '',
      tripId: '',
    },
  ]);

  const [saving, setSaving] = useState(false);

  // Grouping Akun Pendapatan secara terstruktur
  const groupRevenueAccounts = (accounts: Account[]): GroupedAccounts[] => {
    const groups: Record<string, { groupName: string; accounts: Account[] }> = {
      '41': { groupName: '41 — Pendapatan Tiket Bus AKAP', accounts: [] },
      '42': { groupName: '42 — Pendapatan Sewa Bus Wisata (Charter)', accounts: [] },
      '43': { groupName: '43 — Pendapatan Paket & Kargo Bus', accounts: [] },
      '81': { groupName: '81 — Pendapatan Non-Operasional (Sewa Lahan & Iklan)', accounts: [] },
      other: { groupName: 'Pendapatan Lainnya', accounts: [] },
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

  // Grouping Akun Piutang secara terstruktur
  const groupReceivableAccounts = (accounts: Account[]): GroupedAccounts[] => {
    const groups: Record<string, { groupName: string; accounts: Account[] }> = {
      '121': { groupName: '121 — Piutang Usaha Sewa Bus Wisata & Charter', accounts: [] },
      '122': { groupName: '122 — Piutang Setoran Tiket Agen Bus AKAP', accounts: [] },
      '123': { groupName: '123 — Piutang Ekspedisi Kargo & Paket', accounts: [] },
      other: { groupName: 'Aset Lancar & Piutang Lainnya', accounts: [] },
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
    recAccs: Account[],
    revAccs: Account[],
  ) => {
    setSelectedTemplateId(template.id);

    // Cari akun piutang rekomendasi
    if (template.defaultOffsetAccountId) {
      setArAccountId(template.defaultOffsetAccountId);
    } else {
      const recMatch =
        recAccs.find((a) => a.code === '12101') ||
        recAccs[0];
      if (recMatch) setArAccountId(recMatch.id);
    }

    // Cari akun pendapatan rekomendasi
    const revMatch =
      template.defaultAccountId ||
      revAccs[0]?.id ||
      '';

    // Reset lines dengan akun pendapatan rekomendasi
    setLines([
      {
        description: template.lineDescriptionPlaceholder || '',
        accountId: revMatch,
        qty: 1,
        unitPrice: 0,
        vehicleId: '',
        tripId: '',
      },
    ]);
  };

  useEffect(() => {
    if (open) {
      setSelectedCustomerId('');
      setCustomerName('');
      setNotes('');
      setInvoiceDate(new Date().toISOString().split('T')[0]);
      setDueDate(new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]);

      Promise.all([
        AccountService.findAll({ isPostable: true, tree: false }),
        CustomerService.findAll({ limit: 100 }),
        VehicleService.findAll({ limit: 100 }),
        SpjService.getSpjs({ limit: 50 }),
        TransactionTemplateService.getTemplates({ documentType: 'AR_INVOICE', isActive: true }),
      ]).then(([resAcc, resCust, resVeh, resSpj, resTmpl]) => {
        const accs = (resAcc.data || []) as Account[];
        const postable = accs.filter((a) => a.isPostable && a.isActive);
        const assets = postable.filter((a) => a.type === 'ASSET');
        const revenues = postable.filter((a) => a.type === 'REVENUE');

        setReceivableAccounts(assets);
        setRevenueAccounts(revenues);

        setCustomers(resCust.data?.data || []);
        setVehicles(resVeh.data?.data || []);
        setSpjs((resSpj as any)?.data || []);

        const tmpls = resTmpl.data || [];
        setTemplates(tmpls);

        if (tmpls.length > 0) {
          const defaultTmpl = tmpls.find((t) => t.code === 'AR_CHARTER') || tmpls[0];
          applyTemplate(defaultTmpl, assets, revenues);
        }
      });
    }
  }, [open]);

  const handleSelectTemplate = (template: TransactionTemplate) => {
    applyTemplate(template, receivableAccounts, revenueAccounts);
  };

  const handleCustomerChange = (id: string) => {
    setSelectedCustomerId(id);
    const c = customers.find((item) => item.id === id);
    if (c) {
      setCustomerName(c.institutionName || c.picName);
    } else {
      setCustomerName('');
    }
  };

  const currentTemplate = templates.find((t) => t.id === selectedTemplateId) || templates[0];

  const addLine = () => {
    const revMatch =
      currentTemplate?.defaultAccountId ||
      revenueAccounts[0]?.id ||
      '';

    setLines((prev) => [
      ...prev,
      {
        description: currentTemplate?.lineDescriptionPlaceholder || '',
        accountId: revMatch,
        qty: 1,
        unitPrice: 0,
        vehicleId: '',
        tripId: '',
      },
    ]);
  };

  const removeLine = (index: number) => {
    if (lines.length <= 1) return;
    setLines((prev) => prev.filter((_, i) => i !== index));
  };

  const updateLine = (index: number, field: keyof CreateArInvoiceLineFormData, val: any) => {
    setLines((prev) =>
      prev.map((line, i) => (i === index ? { ...line, [field]: val } : line)),
    );
  };

  const totalAmount = lines.reduce((acc, curr) => acc + (curr.qty * curr.unitPrice || 0), 0);
  const activeArAccount = receivableAccounts.find((a) => a.id === arAccountId);

  const groupedRevenueAccounts = groupRevenueAccounts(revenueAccounts);
  const groupedReceivableAccounts = groupReceivableAccounts(receivableAccounts);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) {
      toast.error('Nama pelanggan atau pembayar wajib diisi.');
      return;
    }
    if (!arAccountId) {
      toast.error('Pilih akun piutang usaha.');
      return;
    }
    if (lines.some((l) => !l.description.trim() || !l.accountId || l.unitPrice <= 0)) {
      toast.error('Pastikan semua rincian baris memiliki deskripsi, akun pendapatan, dan nominal harga lebih dari 0.');
      return;
    }

    // 🛡️ Business Guardrail Validation
    if (currentTemplate?.requiresVehicle && lines.some((l) => !l.vehicleId)) {
      toast.error(
        `Template '${currentTemplate.name}' mewajibkan pemilihan Armada Bus untuk setiap baris rincian.`,
      );
      return;
    }

    if (currentTemplate?.requiresTrip && lines.some((l) => !l.tripId)) {
      toast.error(
        `Template '${currentTemplate.name}' mewajibkan pemilihan SPJ Perjalanan terkait.`,
      );
      return;
    }

    if (currentTemplate?.requiresRecipientOrVendor && !customerName.trim()) {
      toast.error(
        `Template '${currentTemplate.name}' mewajibkan pengisian nama Pelanggan / Klien.`,
      );
      return;
    }

    try {
      setSaving(true);
      const payload: CreateArInvoiceFormData = {
        customerId: selectedCustomerId || undefined,
        customerName,
        invoiceDate,
        dueDate,
        arAccountId,
        templateId: selectedTemplateId || undefined,
        notes: notes || undefined,
        lines: lines.map((l) => ({
          description: l.description,
          accountId: l.accountId,
          qty: l.qty,
          unitPrice: l.unitPrice,
          vehicleId: l.vehicleId || undefined,
          tripId: l.tripId || undefined,
        })),
      };

      await ArService.createInvoice(payload);
      toast.success('Invoice penagihan AR berhasil diterbitkan sebagai DRAFT.');
      onSuccess();
      onOpenChange(false);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gagal menerbitkan invoice AR');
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
            Penerbitan Invoice Piutang Usaha Umum (AR)
          </DialogTitle>
          <p className="text-sm text-slate-500">
            Menerbitkan tagihan piutang resmi ke pelanggan atau mitra pihak ketiga (Sewa bus non-SPJ, piutang tiket agen, kargo, sewa lahan pool).
            Pilih template di bawah untuk otomatisasi rekomendasi akun akuntansi dan dimensi wajib.
          </p>
        </DialogHeader>

        {/* SECTION 1: TEMPLATE CARDS PRESET */}
        <div className="space-y-2.5 pt-1">
          <div className="flex items-center justify-between">
            <Label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-indigo-600" />
              Pilih Rekomendasi Template Piutang & Pendapatan:
            </Label>
            <span className="text-xs text-slate-500">
              Otomatis mengisi rekomendasi akun COA & mengunci aturan dimensi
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
                    <div className={`p-2 rounded-lg border ${tmpl.badgeColor || 'bg-indigo-50 text-indigo-700 border-indigo-200'}`}>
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
                  Akun Piutang (<strong>{currentTemplate.defaultOffsetAccount?.code || '-'}</strong>) & Pendapatan (<strong>{currentTemplate.defaultAccount?.code || '-'}</strong>).
                  {currentTemplate.requiresVehicle && ' • Wajib pilih Bus.'}
                  {currentTemplate.requiresTrip && ' • Wajib pilih SPJ.'}
                </span>
              </div>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} onKeyDown={preventEnterSubmit} className="space-y-5 pt-1">
          {/* Header Invoice */}
          <div className="p-4 bg-slate-50/80 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Pilih dari Master Klien / Pelanggan</Label>
              <select
                className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
                value={selectedCustomerId}
                onChange={(e) => handleCustomerChange(e.target.value)}
              >
                <option value="">- Klien Baru / Non-Master -</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.institutionName ? `${c.institutionName} (${c.picName})` : c.picName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Nama Pelanggan / Ditagihkan Kepada <span className="text-red-500">*</span>
              </Label>
              <Input
                placeholder="Nama instansi atau pihak pemesan..."
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="mt-1 h-10 bg-white dark:bg-slate-950 text-xs"
                required
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Akun Piutang Usaha (Debit) <span className="text-red-500">*</span>
                </Label>
                {activeArAccount && (
                  <span className="text-[10px] text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded font-bold border border-indigo-200">
                    {activeArAccount.id === currentTemplate?.defaultOffsetAccountId ? '★ Sesuai Template' : 'Kustom'}
                  </span>
                )}
              </div>
              <select
                className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium text-slate-800 dark:text-slate-200"
                value={arAccountId}
                onChange={(e) => setArAccountId(e.target.value)}
                required
              >
                {groupedReceivableAccounts.map((grp) => (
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
              <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Tanggal Invoice</Label>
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

            <div className="md:col-span-1">
              <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Catatan / Keterangan Tagihan</Label>
              <Input
                placeholder={currentTemplate?.notesPlaceholder || 'Keterangan kontrak...'}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="mt-1 h-10 bg-white dark:bg-slate-950 text-xs"
              />
            </div>
          </div>

          {/* Rincian Baris Invoice */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm">
                  Rincian Piutang & Pendapatan ({lines.length} Baris)
                </h3>
                <p className="text-xs text-slate-500">
                  Akun pendapatan dikelompokkan berdasarkan kategori COA resmi agar tertib akuntansi.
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
                const lineAccount = revenueAccounts.find((a) => a.id === line.accountId);
                return (
                  <div
                    key={idx}
                    className="p-4 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3 shadow-xs hover:border-slate-300 transition-colors"
                  >
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
                      <div className="md:col-span-6">
                        <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                          Deskripsi Tagihan / Layanan <span className="text-red-500">*</span>
                        </Label>
                        <Input
                          placeholder={currentTemplate?.lineDescriptionPlaceholder || 'Deskripsi penagihan...'}
                          value={line.description}
                          onChange={(e) => updateLine(idx, 'description', e.target.value)}
                          className="mt-1 h-9 text-xs bg-white dark:bg-slate-950"
                          required
                        />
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
                          <option value="">- Tanpa Armada Tertentu -</option>
                          {vehicles.map((v) => (
                            <option key={v.id} value={v.id}>
                              {v.plateNumber} ({v.code})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="md:col-span-3">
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
                          onChange={(e) => updateLine(idx, 'tripId', e.target.value)}
                          required={currentTemplate?.requiresTrip}
                        >
                          <option value="">- Non-SPJ (Piutang Bebas) -</option>
                          {spjs.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.spjNo} ({s.vehicle?.code || 'Bus'})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end pt-2 border-t border-slate-100 dark:border-slate-800">
                      <div className="md:col-span-6">
                        <div className="flex justify-between items-center mb-1">
                          <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                            Akun Pendapatan COA (Kredit) <span className="text-red-500">*</span>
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
                          {groupedRevenueAccounts.map((grp) => (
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

          {/* Ringkasan Total Tagihan */}
          <div className="p-4 bg-slate-50/80 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="text-xs text-slate-500">
              Invoice ini akan diterbitkan dalam status DRAFT untuk ditinjau sebelum disetujui dan ditagihkan ke klien.
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Total Piutang:</span>
              <span className="text-lg font-bold font-mono text-indigo-700 dark:text-indigo-400">
                Rp {totalAmount.toLocaleString('id-ID')}
              </span>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0 pt-2">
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
              disabled={saving || totalAmount <= 0}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold shadow-sm"
            >
              {saving ? 'Menerbitkan Invoice...' : 'Terbitkan Invoice AR (DRAFT)'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
