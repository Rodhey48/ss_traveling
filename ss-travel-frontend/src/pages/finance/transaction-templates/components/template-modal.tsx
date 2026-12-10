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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';
import { TransactionTemplateService } from '@/services/transaction-template.service';
import type {
  TransactionTemplate,
  TransactionTemplateFormData,
  TemplateDocumentType,
  Account,
  CostCenter,
} from '@/types';
import { Sliders, Shield } from 'lucide-react';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  templateToEdit: TransactionTemplate | null;
  accounts: Account[];
  costCenters: CostCenter[];
  onSuccess: () => void;
}

const AVAILABLE_ICONS = [
  { name: 'Sliders', label: 'Sliders / Pengaturan' },
  { name: 'Wrench', label: 'Wrench / Bengkel & Mesin' },
  { name: 'Users', label: 'Users / Karyawan & Gaji' },
  { name: 'Zap', label: 'Zap / Listrik & Utilitas' },
  { name: 'FileText', label: 'FileText / Pajak & Dokumen' },
  { name: 'Shield', label: 'Shield / Asuransi' },
  { name: 'Bus', label: 'Bus / Sewa & Armada' },
  { name: 'Ticket', label: 'Ticket / Agen & Tiket' },
  { name: 'Package', label: 'Package / Kargo & Snack' },
  { name: 'Store', label: 'Store / Sewa Kios & Lahan' },
  { name: 'Receipt', label: 'Receipt / Kas Masuk Kasir' },
  { name: 'Truck', label: 'Truck / Derek & Operasional' },
  { name: 'Coffee', label: 'Coffee / Uang Makan Standby' },
  { name: 'Sparkles', label: 'Sparkles / Cuci Bus & Pool' },
];

function ToggleSwitch({
  checked,
  onChange,
  disabled,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => !disabled && onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:ring-offset-2 ${
        checked ? 'bg-indigo-600' : 'bg-slate-200 dark:bg-slate-700'
      } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
    >
      <span
        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

export default function TemplateModal({
  open,
  onOpenChange,
  templateToEdit,
  accounts,
  costCenters,
  onSuccess,
}: Props) {
  const [submitting, setSubmitting] = useState(false);

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [documentType, setDocumentType] = useState<TemplateDocumentType>('AP_INVOICE');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [iconName, setIconName] = useState('Sliders');
  const [defaultAccountId, setDefaultAccountId] = useState('');
  const [defaultOffsetAccountId, setDefaultOffsetAccountId] = useState('');
  const [defaultCostCenterId, setDefaultCostCenterId] = useState('');
  const [requiresVehicle, setRequiresVehicle] = useState(false);
  const [requiresTrip, setRequiresTrip] = useState(false);
  const [requiresCostCenter, setRequiresCostCenter] = useState(false);
  const [requiresRecipientOrVendor, setRequiresRecipientOrVendor] = useState(false);
  const [lineDescriptionPlaceholder, setLineDescriptionPlaceholder] = useState('');
  const [notesPlaceholder, setNotesPlaceholder] = useState('');
  const [sequence, setSequence] = useState<number>(1);
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    if (templateToEdit) {
      setCode(templateToEdit.code);
      setName(templateToEdit.name);
      setDocumentType(templateToEdit.documentType);
      setCategory(templateToEdit.category || '');
      setDescription(templateToEdit.description || '');
      setIconName(templateToEdit.iconName || 'Sliders');
      setDefaultAccountId(templateToEdit.defaultAccountId || '');
      setDefaultOffsetAccountId(templateToEdit.defaultOffsetAccountId || '');
      setDefaultCostCenterId(templateToEdit.defaultCostCenterId || '');
      setRequiresVehicle(templateToEdit.requiresVehicle);
      setRequiresTrip(templateToEdit.requiresTrip);
      setRequiresCostCenter(templateToEdit.requiresCostCenter);
      setRequiresRecipientOrVendor(templateToEdit.requiresRecipientOrVendor);
      setLineDescriptionPlaceholder(templateToEdit.lineDescriptionPlaceholder || '');
      setNotesPlaceholder(templateToEdit.notesPlaceholder || '');
      setSequence(templateToEdit.sequence || 1);
      setIsActive(templateToEdit.isActive);
    } else {
      setCode('');
      setName('');
      setDocumentType('AP_INVOICE');
      setCategory('');
      setDescription('');
      setIconName('Sliders');
      setDefaultAccountId('');
      setDefaultOffsetAccountId('');
      setDefaultCostCenterId('');
      setRequiresVehicle(false);
      setRequiresTrip(false);
      setRequiresCostCenter(true);
      setRequiresRecipientOrVendor(true);
      setLineDescriptionPlaceholder('');
      setNotesPlaceholder('');
      setSequence(1);
      setIsActive(true);
    }
  }, [templateToEdit, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.error('Nama template wajib diisi');
      return;
    }

    if (!templateToEdit && !code.trim()) {
      toast.error('Kode template unik wajib diisi');
      return;
    }

    setSubmitting(true);
    try {
      const payload: TransactionTemplateFormData = {
        code: code.trim().toUpperCase(),
        name: name.trim(),
        documentType,
        category: category.trim() || undefined,
        description: description.trim() || undefined,
        iconName,
        defaultAccountId: defaultAccountId || undefined,
        defaultOffsetAccountId: defaultOffsetAccountId || undefined,
        defaultCostCenterId: defaultCostCenterId || undefined,
        requiresVehicle,
        requiresTrip,
        requiresCostCenter,
        requiresRecipientOrVendor,
        lineDescriptionPlaceholder: lineDescriptionPlaceholder.trim() || undefined,
        notesPlaceholder: notesPlaceholder.trim() || undefined,
        sequence: Number(sequence) || 1,
        isActive,
      };

      if (templateToEdit) {
        await TransactionTemplateService.updateTemplate(templateToEdit.id, payload);
        toast.success(`Template '${payload.name}' berhasil diperbarui.`);
      } else {
        await TransactionTemplateService.createTemplate(payload);
        toast.success(`Template baru '${payload.name}' berhasil dibuat.`);
      }

      onSuccess();
      onOpenChange(false);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Gagal menyimpan template transaksi');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sliders className="h-5 w-5 text-indigo-600" />
            {templateToEdit ? 'Ubah Template Transaksi' : 'Tambah Template Transaksi Baru'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label className="text-xs font-semibold">Kode Unik (UPPERCASE) *</Label>
              <Input
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="Contoh: AP_BENGKEL_REKANAN"
                disabled={!!templateToEdit}
                required
                className="font-mono uppercase mt-1"
              />
            </div>
            <div>
              <Label className="text-xs font-semibold">Jenis Dokumen Finansial *</Label>
              <Select
                value={documentType}
                onValueChange={(val: any) => setDocumentType(val)}
                disabled={!!templateToEdit}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="AP_INVOICE">Tagihan Vendor (AP Invoice)</SelectItem>
                  <SelectItem value="AR_INVOICE">Piutang & Tagihan Klien (AR Invoice)</SelectItem>
                  <SelectItem value="BKK_DISBURSEMENT">Pengeluaran Kas Kecil Pool (BKK)</SelectItem>
                  <SelectItem value="BKM_RECEIPT">Penerimaan Kasir Pool (BKM)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label className="text-xs font-semibold">Nama Template *</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Perawatan Bengkel & Sparepart"
                required
                className="mt-1"
              />
            </div>
            <div>
              <Label className="text-xs font-semibold">Kategori Operasional</Label>
              <Input
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Contoh: WORKSHOP, PAYROLL, CHARTER, CREW_SPJ"
                className="mt-1"
              />
            </div>
          </div>

          <div>
            <Label className="text-xs font-semibold">Deskripsi / Penjelasan Singkat</Label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Jelaskan jenis transaksi dan tujuan penggunaan template ini..."
              rows={2}
              className="mt-1"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label className="text-xs font-semibold">Ikon Tampilan</Label>
              <Select value={iconName} onValueChange={setIconName}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {AVAILABLE_ICONS.map((ic) => (
                    <SelectItem key={ic.name} value={ic.name}>
                      {ic.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs font-semibold">Urutan Tampilan (Sequence)</Label>
              <Input
                type="number"
                min={1}
                value={sequence}
                onChange={(e) => setSequence(parseInt(e.target.value) || 1)}
                className="mt-1"
              />
            </div>
          </div>

          {/* Konfigurasi Akun COA Default */}
          <div className="border border-slate-200 dark:border-slate-800 rounded-lg p-3 bg-slate-50/60 dark:bg-slate-900/60 space-y-3">
            <div className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
              Bagan Akun (COA) & Cost Center Default
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">
                  {documentType === 'AR_INVOICE' || documentType === 'BKM_RECEIPT'
                    ? 'Akun Pendapatan Default'
                    : 'Akun Beban Default'}
                </Label>
                <Select
                  value={defaultAccountId || 'NONE'}
                  onValueChange={(val) => setDefaultAccountId(val === 'NONE' ? '' : val)}
                >
                  <SelectTrigger className="mt-1 bg-white dark:bg-slate-950">
                    <SelectValue placeholder="Pilih akun beban/pendapatan..." />
                  </SelectTrigger>
                  <SelectContent className="max-h-56">
                    <SelectItem value="NONE">-- Tidak Ditentukan --</SelectItem>
                    {accounts.map((acc) => (
                      <SelectItem key={acc.id} value={acc.id}>
                        {acc.code} - {acc.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs">
                  {documentType === 'AP_INVOICE'
                    ? 'Akun Utang Default (Offset)'
                    : documentType === 'AR_INVOICE'
                    ? 'Akun Piutang Default (Offset)'
                    : 'Akun Lawan / Kas Default'}
                </Label>
                <Select
                  value={defaultOffsetAccountId || 'NONE'}
                  onValueChange={(val) => setDefaultOffsetAccountId(val === 'NONE' ? '' : val)}
                >
                  <SelectTrigger className="mt-1 bg-white dark:bg-slate-950">
                    <SelectValue placeholder="Pilih akun utang/piutang..." />
                  </SelectTrigger>
                  <SelectContent className="max-h-56">
                    <SelectItem value="NONE">-- Tidak Ditentukan --</SelectItem>
                    {accounts.map((acc) => (
                      <SelectItem key={acc.id} value={acc.id}>
                        {acc.code} - {acc.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label className="text-xs">Cost Center Default (Opsional)</Label>
              <Select
                value={defaultCostCenterId || 'NONE'}
                onValueChange={(val) => setDefaultCostCenterId(val === 'NONE' ? '' : val)}
              >
                <SelectTrigger className="mt-1 bg-white dark:bg-slate-950">
                  <SelectValue placeholder="Pilih cost center default..." />
                </SelectTrigger>
                <SelectContent className="max-h-56">
                  <SelectItem value="NONE">-- Tidak Ditentukan --</SelectItem>
                  {costCenters.map((cc) => (
                    <SelectItem key={cc.id} value={cc.id}>
                      {cc.code} - {cc.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Aturan Validasi Dimensi Wajib */}
          <div className="border border-indigo-200 dark:border-indigo-900 rounded-lg p-3 bg-indigo-50/50 dark:bg-indigo-950/20 space-y-3">
            <div className="text-xs font-bold text-indigo-950 dark:text-indigo-300 uppercase tracking-wider flex items-center gap-1.5">
              <Shield className="h-4 w-4 text-indigo-600" />
              Guardrails & Aturan Validasi Dimensi Akuntansi Wajib
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">
              Sistem akan memblokir penyimpanan transaksi apabila pengguna tidak mengisi dimensi yang ditandai wajib di bawah ini.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              <div className="flex items-center justify-between border border-slate-200 dark:border-slate-800 rounded p-2.5 bg-white dark:bg-slate-950">
                <div className="space-y-0.5">
                  <Label className="text-xs font-semibold cursor-pointer">Wajib Pilih Armada Bus</Label>
                  <p className="text-[10px] text-slate-500">Misal untuk servis bengkel & insentif bus</p>
                </div>
                <ToggleSwitch checked={requiresVehicle} onChange={setRequiresVehicle} />
              </div>

              <div className="flex items-center justify-between border border-slate-200 dark:border-slate-800 rounded p-2.5 bg-white dark:bg-slate-950">
                <div className="space-y-0.5">
                  <Label className="text-xs font-semibold cursor-pointer">Wajib Pilih SPJ Perjalanan</Label>
                  <p className="text-[10px] text-slate-500">Misal untuk biaya kru di jalan & derek</p>
                </div>
                <ToggleSwitch checked={requiresTrip} onChange={setRequiresTrip} />
              </div>

              <div className="flex items-center justify-between border border-slate-200 dark:border-slate-800 rounded p-2.5 bg-white dark:bg-slate-950">
                <div className="space-y-0.5">
                  <Label className="text-xs font-semibold cursor-pointer">Wajib Pilih Cost Center</Label>
                  <p className="text-[10px] text-slate-500">Untuk alokasi P&L unit operasional/pool</p>
                </div>
                <ToggleSwitch checked={requiresCostCenter} onChange={setRequiresCostCenter} />
              </div>

              <div className="flex items-center justify-between border border-slate-200 dark:border-slate-800 rounded p-2.5 bg-white dark:bg-slate-950">
                <div className="space-y-0.5">
                  <Label className="text-xs font-semibold cursor-pointer">Wajib Vendor / Penerima</Label>
                  <p className="text-[10px] text-slate-500">Nama vendor, klien, atau penerima dana</p>
                </div>
                <ToggleSwitch
                  checked={requiresRecipientOrVendor}
                  onChange={setRequiresRecipientOrVendor}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label className="text-xs font-semibold">Placeholder Deskripsi Baris</Label>
              <Input
                value={lineDescriptionPlaceholder}
                onChange={(e) => setLineDescriptionPlaceholder(e.target.value)}
                placeholder="Contoh: Servis mesin radiator & oli drum..."
                className="mt-1"
              />
            </div>
            <div>
              <Label className="text-xs font-semibold">Placeholder Catatan</Label>
              <Input
                value={notesPlaceholder}
                onChange={(e) => setNotesPlaceholder(e.target.value)}
                placeholder="Contoh: No. Surat Perintah Kerja (SPK)..."
                className="mt-1"
              />
            </div>
          </div>

          <div className="flex items-center justify-between border border-slate-200 dark:border-slate-800 rounded-lg p-3">
            <div>
              <Label className="text-xs font-semibold">Status Template Aktif</Label>
              <p className="text-[11px] text-slate-500">Template yang aktif dapat dipilih saat input transaksi</p>
            </div>
            <ToggleSwitch checked={isActive} onChange={setIsActive} />
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              Batal
            </Button>
            <Button type="submit" disabled={submitting} className="bg-indigo-600 hover:bg-indigo-700 text-white">
              {submitting ? 'Menyimpan...' : templateToEdit ? 'Simpan Perubahan' : 'Buat Template'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
