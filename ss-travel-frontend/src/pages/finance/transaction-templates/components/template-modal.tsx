import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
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
import {
  Sliders,
  Shield,
  Bus,
  FileText,
  Building2,
  Users,
  Wrench,
  Zap,
  Package,
  Ticket,
  Store,
  Receipt,
  Truck,
  Coffee,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { preventEnterSubmit } from '@/lib/utils';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  templateToEdit: TransactionTemplate | null;
  accounts: Account[];
  costCenters: CostCenter[];
  onSuccess: () => void;
}

const AVAILABLE_ICONS = [
  { name: 'Sliders', label: 'Sliders / Pengaturan Umum', icon: Sliders },
  { name: 'Wrench', label: 'Wrench / Bengkel & Perawatan Mesin', icon: Wrench },
  { name: 'Users', label: 'Users / Hak Kru & Kompensasi', icon: Users },
  { name: 'Zap', label: 'Zap / Listrik, Air & Utilitas Pool', icon: Zap },
  { name: 'FileText', label: 'FileText / Pajak, KIR & Perizinan', icon: FileText },
  { name: 'Shield', label: 'Shield / Premi Asuransi Armada', icon: Shield },
  { name: 'Bus', label: 'Bus / Kontrak Sewa & Armada', icon: Bus },
  { name: 'Ticket', label: 'Ticket / Mitra Agen Tiket & Komisi', icon: Ticket },
  { name: 'Package', label: 'Package / Ekspedisi Kargo & Snack', icon: Package },
  { name: 'Store', label: 'Store / Sewa Lahan, Rest Area & Kios', icon: Store },
  { name: 'Receipt', label: 'Receipt / Kas Masuk Kasir (BKM)', icon: Receipt },
  { name: 'Truck', label: 'Truck / Derek Tol Darurat & Logistik', icon: Truck },
  { name: 'Coffee', label: 'Coffee / Uang Makan Standby Driver', icon: Coffee },
  { name: 'Sparkles', label: 'Sparkles / Cuci Bersih & Salon Bus', icon: Sparkles },
];

export interface CategoryOption {
  value: string;
  label: string;
  docTypes: TemplateDocumentType[];
  recommendedAccountCode?: string;
  recommendedCostCenterCode?: string;
  recommendedIcon?: string;
  requiresVehicle?: boolean;
  requiresTrip?: boolean;
  placeholder?: string;
  notes?: string;
}

export const CATEGORY_OPTIONS: CategoryOption[] = [
  // BKK - Pengeluaran Kas / Bank
  {
    value: 'FACILITY_SNACK',
    label: 'Fasilitas & Snack Kabin Onboard (COA 52104)',
    docTypes: ['BKK_DISBURSEMENT', 'AP_INVOICE'],
    recommendedAccountCode: '52104',
    recommendedCostCenterCode: 'CC-OPS-AKAP',
    recommendedIcon: 'Sparkles',
    placeholder: 'Pembelian snack, kopi sachet, teh, air mineral...',
    notes: 'Belanja ameniti kabin langsung dibebankan saat pembelian.',
  },
  {
    value: 'STANDBY_CREW',
    label: 'Uang Makan Standby Driver / Kru (COA 53105)',
    docTypes: ['BKK_DISBURSEMENT'],
    recommendedAccountCode: '53105',
    recommendedCostCenterCode: 'CC-OPS-POOL',
    recommendedIcon: 'Users',
    placeholder: 'Uang makan piket standby driver cadangan garasi...',
    notes: 'Kompensasi piket garasi, dilarang dimasukkan ke lembar SPJ.',
  },
  {
    value: 'DEADHEAD_INSENTIF',
    label: 'Insentif Langsir Armada / Karoseri / KIR (COA 53106)',
    docTypes: ['BKK_DISBURSEMENT'],
    recommendedAccountCode: '53106',
    recommendedCostCenterCode: 'CC-OPS-POOL',
    recommendedIcon: 'Truck',
    requiresVehicle: true,
    placeholder: 'Insentif antar unit kosongan ke bengkel rekanan / karoseri...',
    notes: 'Wajib mencantumkan armada bus yang dilangsir agar histori unit akurat.',
  },
  {
    value: 'WORKSHOP_EMERGENCY',
    label: 'Bengkel & Suku Cadang Darurat (COA 55102)',
    docTypes: ['BKK_DISBURSEMENT', 'AP_INVOICE'],
    recommendedAccountCode: '55102',
    recommendedCostCenterCode: 'CC-MNT-GARASI',
    recommendedIcon: 'Wrench',
    requiresVehicle: true,
    placeholder: 'Pembelian baut roda, klem selang radiator, oli darurat...',
    notes: 'Penggantian suku cadang mendesak di bengkel pool.',
  },
  {
    value: 'TOWING_EMERGENCY',
    label: 'Biaya Derek Tol / Evakuasi Storing (COA 55101)',
    docTypes: ['BKK_DISBURSEMENT'],
    recommendedAccountCode: '55101',
    recommendedCostCenterCode: 'CC-OPS-AKAP',
    recommendedIcon: 'Truck',
    requiresVehicle: true,
    placeholder: 'Biaya derek resmi tol dan penanganan storing armada...',
    notes: 'Lampirkan nota resmi derek tol atau kwitansi mobil storing.',
  },
  {
    value: 'POOL_SUPPLIES',
    label: 'Perlengkapan Cuci Bus & Kebersihan Pool (COA 57103)',
    docTypes: ['BKK_DISBURSEMENT', 'AP_INVOICE'],
    recommendedAccountCode: '57103',
    recommendedCostCenterCode: 'CC-OPS-POOL',
    recommendedIcon: 'Store',
    placeholder: 'Beli sabun cuci salju, silikon ban, sapu garasi, wiper pool...',
    notes: 'Pengeluaran perlengkapan kebersihan fasilitas pool.',
  },
  {
    value: 'OVERTIME_MEKANIK',
    label: 'Upah Lembur Karyawan & Mekanik (COA 57107)',
    docTypes: ['BKK_DISBURSEMENT'],
    recommendedAccountCode: '57107',
    recommendedCostCenterCode: 'CC-MNT-GARASI',
    recommendedIcon: 'Users',
    placeholder: 'Upah lembur perbaikan darurat armada malam hari...',
    notes: 'Wajib ada form lembur yang disetujui Kepala Bengkel.',
  },
  {
    value: 'OFFICE_CONSUMPTION',
    label: 'Konsumsi, Air Galon, & Kopi Piket Kantor (COA 57108)',
    docTypes: ['BKK_DISBURSEMENT'],
    recommendedAccountCode: '57108',
    recommendedCostCenterCode: 'CC-OPS-POOL',
    recommendedIcon: 'Coffee',
    placeholder: 'Air galon isi ulang, gula, kopi piket garasi, konsumsi lembur...',
    notes: 'Konsumsi harian staf kantor dan regu piket malam garasi.',
  },
  {
    value: 'OFFICE_TRAVEL',
    label: 'Perjalanan Dinas & Transport Staf Kantor (COA 57109)',
    docTypes: ['BKK_DISBURSEMENT'],
    recommendedAccountCode: '57109',
    recommendedCostCenterCode: 'CC-ADM-HQ',
    recommendedIcon: 'FileText',
    placeholder: 'Uang bensin & transport dinas luar pengurusan berkas...',
    notes: 'Transport dinas luar staf non-armada (Dishub, Bank, dll).',
  },
  {
    value: 'OFFICE_STATIONERY',
    label: 'ATK, Kertas Form SPJ, & Percetakan (COA 57110)',
    docTypes: ['BKK_DISBURSEMENT', 'AP_INVOICE'],
    recommendedAccountCode: '57110',
    recommendedCostCenterCode: 'CC-OPS-POOL',
    recommendedIcon: 'FileText',
    placeholder: 'Kertas HVS form SPJ, pulpen kasir, cetak tiket, tinta printer...',
    notes: 'Kebutuhan administrasi dokumen operasional kasir & pool.',
  },
  {
    value: 'LEGAL_TAX_KIR',
    label: 'Pajak STNK, Trayek, & Uji Berkala KIR (COA 57101)',
    docTypes: ['BKK_DISBURSEMENT', 'AP_INVOICE'],
    recommendedAccountCode: '57101',
    recommendedCostCenterCode: 'CC-ADM-HQ',
    recommendedIcon: 'Shield',
    requiresVehicle: true,
    placeholder: 'Retribusi uji berkala KIR armada, perpanjangan izin trayek...',
    notes: 'Biaya kepatuhan regulasi Dishub dan Samsat armada.',
  },
  {
    value: 'INSURANCE_FLEET',
    label: 'Asuransi Armada & Jasa Raharja (COA 57102)',
    docTypes: ['BKK_DISBURSEMENT', 'AP_INVOICE'],
    recommendedAccountCode: '57102',
    recommendedCostCenterCode: 'CC-ADM-HQ',
    recommendedIcon: 'Shield',
    requiresVehicle: true,
    placeholder: 'Premi iuran asuransi bus & santunan Jasa Raharja...',
    notes: 'Wajib mencantumkan armada terkait.',
  },

  // AP Vendor / Tagihan
  {
    value: 'VENDOR_MAINTENANCE',
    label: 'Tagihan Bengkel Rekanan / Karoseri',
    docTypes: ['AP_INVOICE'],
    recommendedAccountCode: '55101',
    recommendedCostCenterCode: 'CC-MNT-GARASI',
    recommendedIcon: 'Wrench',
    requiresVehicle: true,
    placeholder: 'Tagihan invoice perbaikan chasis / bodi karoseri armada...',
  },
  {
    value: 'VENDOR_SPAREPART',
    label: 'Tagihan Distributor Sparepart / Ban',
    docTypes: ['AP_INVOICE'],
    recommendedAccountCode: '55102',
    recommendedCostCenterCode: 'CC-MNT-GARASI',
    recommendedIcon: 'Package',
    placeholder: 'Invoice pasokan ban bus, filter oli, kampas rem...',
  },

  // AR Klien / Piutang
  {
    value: 'CHARTER_WISATA',
    label: 'Kontrak Sewa Bus Pariwisata',
    docTypes: ['AR_INVOICE', 'BKM_RECEIPT'],
    recommendedCostCenterCode: 'CC-OPS-WISATA',
    recommendedIcon: 'Bus',
    requiresVehicle: true,
    requiresTrip: true,
    placeholder: 'Pelunasan invoice sewa bus pariwisata rute charter...',
  },
  {
    value: 'REGULAR_AKAP',
    label: 'Pendapatan Tiket & Kargo AKAP',
    docTypes: ['AR_INVOICE', 'BKM_RECEIPT'],
    recommendedCostCenterCode: 'CC-OPS-AKAP',
    recommendedIcon: 'Ticket',
    placeholder: 'Setoran penjualan tiket penumpang dan paket kargo reguler...',
  },

  // Lainnya
  {
    value: 'OTHER',
    label: 'Operasional Lainnya / Umum',
    docTypes: ['BKK_DISBURSEMENT', 'BKM_RECEIPT', 'AP_INVOICE', 'AR_INVOICE'],
    recommendedIcon: 'Sliders',
    placeholder: 'Uraian transaksi operasional...',
  },
];

function generateCodeFromName(templateName: string, docType: TemplateDocumentType): string {
  let prefix = 'TRX_';
  if (docType === 'BKK_DISBURSEMENT') prefix = 'BKK_';
  else if (docType === 'BKM_RECEIPT') prefix = 'BKM_';
  else if (docType === 'AP_INVOICE') prefix = 'AP_';
  else if (docType === 'AR_INVOICE') prefix = 'AR_';

  const clean = templateName
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Z0-9\s]/g, '')
    .trim()
    .replace(/\s+/g, '_');

  if (!clean) return `${prefix}${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
  return `${prefix}${clean}`.slice(0, 45);
}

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
  const [documentType, setDocumentType] = useState<TemplateDocumentType>('BKK_DISBURSEMENT');
  const [category, setCategory] = useState('');
  const [isCodeManual, setIsCodeManual] = useState(false);
  const [isCustomCategory, setIsCustomCategory] = useState(false);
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
  const [sequence, setSequence] = useState<number | string>(1);
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    if (templateToEdit) {
      setCode(templateToEdit.code);
      setName(templateToEdit.name);
      setDocumentType(templateToEdit.documentType);
      setCategory(templateToEdit.category || '');
      setIsCodeManual(true);
      const isKnownCategory = CATEGORY_OPTIONS.some((c) => c.value === templateToEdit.category);
      setIsCustomCategory(!isKnownCategory && !!templateToEdit.category);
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
      setDocumentType('BKK_DISBURSEMENT');
      setCategory('');
      setIsCodeManual(false);
      setIsCustomCategory(false);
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

  const handleNameChange = (val: string) => {
    setName(val);
    if (!templateToEdit && !isCodeManual && val.trim().length > 0) {
      setCode(generateCodeFromName(val, documentType));
    }
  };

  const handleDocumentTypeChange = (newDocType: TemplateDocumentType) => {
    setDocumentType(newDocType);
    if (!templateToEdit && !isCodeManual && name.trim().length > 0) {
      setCode(generateCodeFromName(name, newDocType));
    }
  };

  const handleAutoGenerateCode = () => {
    const generated = generateCodeFromName(name || 'TEMPLATE', documentType);
    setCode(generated);
    setIsCodeManual(false);
    toast.info(`Kode '${generated}' otomatis dibuat dari nama template.`);
  };

  const handleCategorySelect = (selectedCatVal: string) => {
    setCategory(selectedCatVal);

    const matchedOption = CATEGORY_OPTIONS.find((c) => c.value === selectedCatVal);
    if (matchedOption) {
      if (matchedOption.recommendedIcon) {
        setIconName(matchedOption.recommendedIcon);
      }
      if (matchedOption.requiresVehicle !== undefined) {
        setRequiresVehicle(matchedOption.requiresVehicle);
      }
      if (matchedOption.requiresTrip !== undefined) {
        setRequiresTrip(matchedOption.requiresTrip);
      }
      if (matchedOption.placeholder && !lineDescriptionPlaceholder) {
        setLineDescriptionPlaceholder(matchedOption.placeholder);
      }
      if (matchedOption.notes && !notesPlaceholder) {
        setNotesPlaceholder(matchedOption.notes);
      }
      if (matchedOption.recommendedAccountCode && accounts && accounts.length > 0) {
        const matchedAcc = accounts.find((a) => a.code === matchedOption.recommendedAccountCode);
        if (matchedAcc) {
          setDefaultAccountId(matchedAcc.id);
        }
      }
      if (matchedOption.recommendedCostCenterCode && costCenters && costCenters.length > 0) {
        const matchedCC = costCenters.find((c) => c.code === matchedOption.recommendedCostCenterCode);
        if (matchedCC) {
          setDefaultCostCenterId(matchedCC.id);
        }
      }
    }
  };

  const primaryCategories = CATEGORY_OPTIONS.filter((c) => c.docTypes.includes(documentType));
  const otherCategories = CATEGORY_OPTIONS.filter((c) => !c.docTypes.includes(documentType));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!code.trim() || !name.trim()) {
      toast.error('Kode template dan nama template wajib diisi.');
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
        iconName: iconName || undefined,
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
        // Code and document type are immutable after creation and are not
        // accepted by UpdateTransactionTemplateDto (whitelist validation).
        const { code: _code, documentType: _documentType, ...updatePayload } = payload;
        await TransactionTemplateService.updateTemplate(templateToEdit.id, updatePayload);
        toast.success(`Template '${name}' berhasil diperbarui.`);
      } else {
        await TransactionTemplateService.createTemplate(payload);
        toast.success(`Template transaksi baru '${name}' berhasil ditambahkan.`);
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
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto p-6 sm:p-7">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 border border-indigo-100 dark:border-indigo-900">
              <Sliders className="h-6 w-6" />
            </div>
            <div>
              <DialogTitle className="text-xl font-bold">
                {templateToEdit ? 'Ubah Template Transaksi' : 'Tambah Template Transaksi Baru'}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                Konfigurasikan aturan pemetaan akun COA, cost center, dan dimensi akuntansi wajib untuk mempermudah dan mengamankan penginputan transaksi operasional.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} onKeyDown={preventEnterSubmit} className="space-y-6 pt-2">
          {/* SECTION 1: Identitas & Klasifikasi Dokumen */}
          <div className="rounded-xl p-4 sm:p-5 border border-slate-200/80 dark:border-white/10 bg-slate-50/50 dark:bg-zinc-900/40 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-white/10 pb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-2">
                <FileText className="h-4 w-4 text-indigo-600" />
                Identitas & Klasifikasi Dokumen
              </span>
              <span className="text-[11px] text-muted-foreground">Bagian 1 dari 4</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="text-xs font-semibold">Jenis Dokumen Finansial *</Label>
                <Select
                  value={documentType}
                  onValueChange={(val: any) => handleDocumentTypeChange(val)}
                  disabled={!!templateToEdit}
                >
                  <SelectTrigger className="mt-1 h-9.5 text-xs bg-white dark:bg-zinc-950">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="BKK_DISBURSEMENT">Pengeluaran Kas Kecil Pool (BKK)</SelectItem>
                    <SelectItem value="AP_INVOICE">Tagihan Vendor (AP Invoice)</SelectItem>
                    <SelectItem value="AR_INVOICE">Piutang & Tagihan Klien (AR Invoice)</SelectItem>
                    <SelectItem value="BKM_RECEIPT">Penerimaan Kasir Pool (BKM)</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-[11px] text-muted-foreground mt-1">
                  Menentukan modul operasional di mana template ini akan muncul.
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-semibold">Kode Unik (UPPERCASE) *</Label>
                  {!templateToEdit && (
                    <button
                      type="button"
                      onClick={handleAutoGenerateCode}
                      className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 flex items-center gap-1 transition-colors"
                      title="Generate kode unik otomatis dari nama template"
                    >
                      <Sparkles className="h-3 w-3" />
                      Auto Generate
                    </button>
                  )}
                </div>
                <Input
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value.toUpperCase());
                    setIsCodeManual(true);
                  }}
                  placeholder="Contoh: BKK_STANDBY_CREW"
                  disabled={!!templateToEdit}
                  required
                  className="font-mono uppercase mt-1 h-9.5 text-xs"
                />
                <p className="text-[11px] text-muted-foreground mt-1">
                  Identifier unik di database, otomatis dibuat dari nama template.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="text-xs font-semibold">Nama Template Transaksi *</Label>
                <Input
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="Contoh: Uang Makan Standby Driver"
                  required
                  className="mt-1 h-9.5 text-xs"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-semibold">Kategori Operasional</Label>
                  <button
                    type="button"
                    onClick={() => setIsCustomCategory(!isCustomCategory)}
                    className="text-[11px] text-indigo-600 hover:underline dark:text-indigo-400 transition-colors"
                  >
                    {isCustomCategory ? '← Pilih dari Daftar' : '+ Tulis Kustom'}
                  </button>
                </div>

                {isCustomCategory ? (
                  <Input
                    value={category}
                    onChange={(e) => setCategory(e.target.value.toUpperCase())}
                    placeholder="Contoh: WORKSHOP, PAYROLL..."
                    className="mt-1 h-9.5 text-xs font-mono uppercase"
                  />
                ) : (
                  <Select
                    value={category}
                    onValueChange={handleCategorySelect}
                  >
                    <SelectTrigger className="mt-1 h-9.5 text-xs bg-white dark:bg-zinc-950">
                      <SelectValue placeholder="Pilih Kategori Operasional" />
                    </SelectTrigger>
                    <SelectContent className="max-h-72">
                      <SelectGroup>
                        <SelectLabel className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                          Kategori Sesuai Dokumen
                        </SelectLabel>
                        {primaryCategories.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value} className="text-xs">
                            <span className="font-medium">{opt.label}</span>
                          </SelectItem>
                        ))}
                      </SelectGroup>
                      {otherCategories.length > 0 && (
                        <SelectGroup>
                          <SelectLabel className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mt-1">
                            Kategori Dokumen Lainnya
                          </SelectLabel>
                          {otherCategories.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value} className="text-xs">
                              <span className="font-medium">{opt.label}</span>
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      )}
                    </SelectContent>
                  </Select>
                )}
                <p className="text-[11px] text-muted-foreground mt-1">
                  Pengelompokan transaksi untuk filtering dan preset otomatis akun COA.
                </p>
              </div>
            </div>

            <div>
              <Label className="text-xs font-semibold">Deskripsi / Penjelasan Singkat</Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Jelaskan jenis transaksi, tujuan, dan skenario penggunaan template ini dalam operasional..."
                rows={2}
                className="mt-1 text-xs resize-none"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="text-xs font-semibold">Ikon Tampilan</Label>
                <Select value={iconName} onValueChange={setIconName}>
                  <SelectTrigger className="mt-1 h-9.5 text-xs bg-white dark:bg-zinc-950">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {AVAILABLE_ICONS.map((ic) => {
                      const IconComp = ic.icon;
                      return (
                        <SelectItem key={ic.name} value={ic.name}>
                          <div className="flex items-center gap-2">
                            <IconComp className="h-4 w-4 text-indigo-600" />
                            <span>{ic.label}</span>
                          </div>
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs font-semibold">Urutan Tampilan (Sequence)</Label>
                <Input
                  type="number"
                  min={1}
                  value={sequence}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === '') {
                      setSequence('');
                      return;
                    }
                    const num = parseInt(val, 10);
                    setSequence(isNaN(num) ? '' : num);
                  }}
                  onBlur={() => {
                    if (!sequence || Number(sequence) < 1) {
                      setSequence(1);
                    }
                  }}
                  className="mt-1 h-9.5 text-xs"
                />
              </div>
            </div>
          </div>

          {/* SECTION 2: Bagan Akun (COA) & Cost Center Default */}
          <div className="rounded-xl p-4 sm:p-5 border border-slate-200/80 dark:border-white/10 bg-slate-50/50 dark:bg-zinc-900/40 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-white/10 pb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-2">
                <Building2 className="h-4 w-4 text-blue-600" />
                Bagan Akun (COA) & Cost Center Bawaan
              </span>
              <span className="text-[11px] text-muted-foreground">Bagian 2 dari 4</span>
            </div>

            <p className="text-[11px] text-muted-foreground">
              Akun di bawah ini akan terisi otomatis saat pengguna memilih template pada modal pembuatan transaksi, mempercepat input dan mengeliminasi kesalahan akun pembukuan.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="text-xs font-semibold">
                  {documentType === 'AR_INVOICE' || documentType === 'BKM_RECEIPT'
                    ? 'Akun Pendapatan Default (COA Utama)'
                    : 'Akun Beban Default (COA Utama)'}
                </Label>
                <Select
                  value={defaultAccountId || 'NONE'}
                  onValueChange={(val) => setDefaultAccountId(val === 'NONE' ? '' : val)}
                >
                  <SelectTrigger className="mt-1 h-9.5 text-xs bg-white dark:bg-zinc-950 font-mono">
                    <SelectValue placeholder="Pilih akun COA utama..." />
                  </SelectTrigger>
                  <SelectContent className="max-h-56">
                    <SelectItem value="NONE">-- Tidak Ditentukan (Bebas) --</SelectItem>
                    {accounts.map((acc) => (
                      <SelectItem key={acc.id} value={acc.id} className="font-mono text-xs">
                        <span className="font-bold">{acc.code}</span> - {acc.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs font-semibold">
                  {documentType === 'AP_INVOICE'
                    ? 'Akun Utang Default (Offset / Kredit)'
                    : documentType === 'AR_INVOICE'
                    ? 'Akun Piutang Default (Offset / Debit)'
                    : 'Akun Lawan / Kas Default'}
                </Label>
                <Select
                  value={defaultOffsetAccountId || 'NONE'}
                  onValueChange={(val) => setDefaultOffsetAccountId(val === 'NONE' ? '' : val)}
                >
                  <SelectTrigger className="mt-1 h-9.5 text-xs bg-white dark:bg-zinc-950 font-mono">
                    <SelectValue placeholder="Pilih akun offset..." />
                  </SelectTrigger>
                  <SelectContent className="max-h-56">
                    <SelectItem value="NONE">-- Tidak Ditentukan (Bebas) --</SelectItem>
                    {accounts.map((acc) => (
                      <SelectItem key={acc.id} value={acc.id} className="font-mono text-xs">
                        <span className="font-bold">{acc.code}</span> - {acc.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label className="text-xs font-semibold">Pusat Biaya / Cost Center Default (Opsional)</Label>
              <Select
                value={defaultCostCenterId || 'NONE'}
                onValueChange={(val) => setDefaultCostCenterId(val === 'NONE' ? '' : val)}
              >
                <SelectTrigger className="mt-1 h-9.5 text-xs bg-white dark:bg-zinc-950">
                  <SelectValue placeholder="Pilih cost center default..." />
                </SelectTrigger>
                <SelectContent className="max-h-56">
                  <SelectItem value="NONE">-- Tidak Ditentukan --</SelectItem>
                  {costCenters.map((cc) => (
                    <SelectItem key={cc.id} value={cc.id} className="text-xs">
                      <span className="font-mono font-bold">{cc.code}</span> - {cc.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* SECTION 3: Guardrails & Validasi Dimensi Wajib */}
          <div className="rounded-xl p-4 sm:p-5 border border-indigo-200/80 dark:border-indigo-900/60 bg-indigo-50/40 dark:bg-indigo-950/20 space-y-4">
            <div className="flex items-center justify-between border-b border-indigo-200/80 dark:border-indigo-900/60 pb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-950 dark:text-indigo-200 flex items-center gap-2">
                <Shield className="h-4 w-4 text-indigo-600" />
                Guardrails & Penegakan Dimensi Akuntansi Wajib
              </span>
              <span className="text-[11px] text-indigo-600 dark:text-indigo-400 font-semibold">
                Bagian 3 dari 4
              </span>
            </div>

            <p className="text-[11px] text-slate-600 dark:text-slate-400">
              Jika sakelar (switch) di bawah diaktifkan, sistem backend dan formulir antarmuka pengguna akan <strong>menolak tegas</strong> penyimpanan transaksi apabila dimensi yang ditandai tidak diisi oleh operator kasir atau staf keuangan.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-1">
              <div className="flex items-center justify-between border border-slate-200/90 dark:border-white/10 rounded-xl p-3 bg-white dark:bg-zinc-950 shadow-2xs">
                <div className="space-y-0.5 pr-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
                    <Bus className="h-3.5 w-3.5 text-emerald-600" />
                    <span>Wajib Pilih Armada Bus</span>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Memvalidasi kolom armada (vehicleId), cocok untuk perbaikan bengkel, sparepart, dan BBM.
                  </p>
                </div>
                <ToggleSwitch checked={requiresVehicle} onChange={setRequiresVehicle} />
              </div>

              <div className="flex items-center justify-between border border-slate-200/90 dark:border-white/10 rounded-xl p-3 bg-white dark:bg-zinc-950 shadow-2xs">
                <div className="space-y-0.5 pr-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
                    <FileText className="h-3.5 w-3.5 text-purple-600" />
                    <span>Wajib Pilih SPJ Perjalanan</span>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Memvalidasi penautan dokumen SPJ (tripId), cocok untuk biaya kru di jalan dan derek tol.
                  </p>
                </div>
                <ToggleSwitch checked={requiresTrip} onChange={setRequiresTrip} />
              </div>

              <div className="flex items-center justify-between border border-slate-200/90 dark:border-white/10 rounded-xl p-3 bg-white dark:bg-zinc-950 shadow-2xs">
                <div className="space-y-0.5 pr-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
                    <Building2 className="h-3.5 w-3.5 text-blue-600" />
                    <span>Wajib Pilih Cost Center</span>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Memvalidasi pusat biaya (costCenterId) agar P&L unit bisnis dan garasi teralokasi presisi.
                  </p>
                </div>
                <ToggleSwitch checked={requiresCostCenter} onChange={setRequiresCostCenter} />
              </div>

              <div className="flex items-center justify-between border border-slate-200/90 dark:border-white/10 rounded-xl p-3 bg-white dark:bg-zinc-950 shadow-2xs">
                <div className="space-y-0.5 pr-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
                    <Users className="h-3.5 w-3.5 text-amber-600" />
                    <span>Wajib Rekanan / Penerima</span>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Memvalidasi vendor rekanan, pelanggan sewa, atau personil penerima kas kecil.
                  </p>
                </div>
                <ToggleSwitch
                  checked={requiresRecipientOrVendor}
                  onChange={setRequiresRecipientOrVendor}
                />
              </div>
            </div>
          </div>

          {/* SECTION 4: Bantuan Placeholder Input & Status */}
          <div className="rounded-xl p-4 sm:p-5 border border-slate-200/80 dark:border-white/10 bg-slate-50/50 dark:bg-zinc-900/40 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-white/10 pb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-500" />
                Placeholder Bantuan Input & Status Keaktifan
              </span>
              <span className="text-[11px] text-muted-foreground">Bagian 4 dari 4</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="text-xs font-semibold">Placeholder Deskripsi Baris Item</Label>
                <Input
                  value={lineDescriptionPlaceholder}
                  onChange={(e) => setLineDescriptionPlaceholder(e.target.value)}
                  placeholder="Contoh: Perbaikan radiator & penggantian selang mesin..."
                  className="mt-1 h-9.5 text-xs"
                />
                <p className="text-[11px] text-muted-foreground mt-1">
                  Petunjuk teks abu-abu yang tampil pada input deskripsi item.
                </p>
              </div>

              <div>
                <Label className="text-xs font-semibold">Placeholder Catatan Tambahan</Label>
                <Input
                  value={notesPlaceholder}
                  onChange={(e) => setNotesPlaceholder(e.target.value)}
                  placeholder="Contoh: No. Faktur fisik / SPK bengkel / garansi..."
                  className="mt-1 h-9.5 text-xs"
                />
                <p className="text-[11px] text-muted-foreground mt-1">
                  Petunjuk teks abu-abu yang tampil pada input catatan/referensi.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between border border-slate-200/80 dark:border-white/10 rounded-xl p-3.5 bg-white dark:bg-zinc-950 mt-2">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className={`h-4 w-4 ${isActive ? 'text-emerald-600' : 'text-slate-400'}`} />
                  <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    Status Keaktifan Template
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Hanya template yang berstatus AKTIF yang dapat dipilih oleh operator kasir atau staf keuangan pada form input transaksi.
                </p>
              </div>
              <ToggleSwitch checked={isActive} onChange={setIsActive} />
            </div>
          </div>

          <DialogFooter className="pt-2 gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
              className="text-xs h-9"
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={submitting}
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold h-9 px-5 shadow-xs"
            >
              {submitting ? 'Menyimpan...' : templateToEdit ? 'Simpan Perubahan' : 'Buat Template Baru'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
