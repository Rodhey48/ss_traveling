import { useState, useEffect, useMemo } from 'react';
import ConfirmDialog from '@/components/shared/confirm-dialog';
import Heading from '@/components/shared/heading';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { usePermission } from '@/hooks/use-permission';
import { TransactionTemplateService } from '@/services/transaction-template.service';
import { AccountService } from '@/services/account.service';
import { OrganizationService } from '@/services/organization.service';
import { TableSkeletonRows } from '@/components/shared/skeleton-loaders';
import type {
  TransactionTemplate,
  TemplateDocumentType,
  Account,
  CostCenter,
} from '@/types';
import {
  Sliders,
  Plus,
  Search,
  Wrench,
  Users,
  Zap,
  FileText,
  Shield,
  Package,
  Ticket,
  Bus,
  Store,
  Receipt,
  Truck,
  Coffee,
  Car,
  Sparkles,
  Edit,
  Trash2,
  Lock,
  Building2,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  X,
  SlidersHorizontal,
} from 'lucide-react';
import { toast } from 'sonner';
import TemplateModal from './components/template-modal';

const ICON_MAP: Record<string, any> = {
  Sliders,
  Wrench,
  Users,
  Zap,
  FileText,
  Shield,
  Package,
  Ticket,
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

const getDocumentTypeBadge = (type: TemplateDocumentType) => {
  switch (type) {
    case 'AP_INVOICE':
      return {
        label: 'Tagihan Vendor (AP)',
        color: 'bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/20',
      };
    case 'AR_INVOICE':
      return {
        label: 'Piutang Usaha (AR)',
        color: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
      };
    case 'BKK_DISBURSEMENT':
      return {
        label: 'Kas Keluar Pool (BKK)',
        color: 'bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/20',
      };
    case 'BKM_RECEIPT':
      return {
        label: 'Kas Masuk Kasir (BKM)',
        color: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20',
      };
    default:
      return {
        label: type,
        color: 'bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-500/20',
      };
  }
};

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

export default function TransactionTemplatesPage() {
  const { isCreate, isUpdate, isDelete } = usePermission();
  const [templates, setTemplates] = useState<TransactionTemplate[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [costCenters, setCostCenters] = useState<CostCenter[]>([]);
  const [loading, setLoading] = useState(false);

  // Filters
  const [docTypeFilter, setDocTypeFilter] = useState<'ALL' | TemplateDocumentType>('ALL');
  const [searchInput, setSearchInput] = useState('');

  // Pagination State
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [templateToEdit, setTemplateToEdit] = useState<TransactionTemplate | null>(null);

  // Confirm Dialog State
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    title: string;
    description: string;
    variant: 'danger' | 'warning' | 'info' | 'primary';
    confirmText: string;
    onConfirm: () => Promise<void>;
  }>({
    open: false,
    title: '',
    description: '',
    variant: 'primary',
    confirmText: 'Konfirmasi',
    onConfirm: async () => {},
  });
  const [isConfirmLoading, setIsConfirmLoading] = useState(false);

  const fetchTemplates = async () => {
    setLoading(true);
    try {
      const res = await TransactionTemplateService.getTemplates();
      setTemplates(res.data || []);
    } catch (err: any) {
      toast.error('Gagal memuat template transaksi');
    } finally {
      setLoading(false);
    }
  };

  const fetchMasterData = async () => {
    try {
      const [accRes, ccRes] = await Promise.all([
        AccountService.findAll({ isPostable: true, tree: false }),
        OrganizationService.getCostCenters(),
      ]);
      setAccounts(accRes.data || []);
      setCostCenters(ccRes.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchTemplates();
    fetchMasterData();
  }, []);

  // Reset pagination when filters change
  useEffect(() => {
    setPage(1);
  }, [docTypeFilter, searchInput]);

  const handleToggleStatus = async (tmpl: TransactionTemplate) => {
    try {
      const res = await TransactionTemplateService.toggleStatus(tmpl.id);
      setTemplates((prev) =>
        prev.map((t) => (t.id === tmpl.id ? { ...t, isActive: res.data.isActive } : t)),
      );
      toast.success(
        `Template '${tmpl.name}' diubah menjadi ${res.data.isActive ? 'AKTIF' : 'NON-AKTIF'}.`,
      );
    } catch (err: any) {
      toast.error('Gagal mengubah status template');
    }
  };

  const handleDelete = (tmpl: TransactionTemplate) => {
    if (tmpl.isSystem) {
      toast.warning('Template bawaan SOP sistem tidak dapat dihapus, hanya dapat dinonaktifkan.');
      return;
    }

    setConfirmDialog({
      open: true,
      title: 'Hapus Template Transaksi',
      description: `Apakah Anda yakin ingin menghapus template '${tmpl.name}' (${tmpl.code})? Tindakan ini tidak dapat dibatalkan.`,
      variant: 'danger',
      confirmText: 'Hapus Template',
      onConfirm: async () => {
        setIsConfirmLoading(true);
        try {
          await TransactionTemplateService.deleteTemplate(tmpl.id);
          setTemplates((prev) => prev.filter((t) => t.id !== tmpl.id));
          toast.success(`Template '${tmpl.name}' berhasil dihapus.`);
          setConfirmDialog((prev) => ({ ...prev, open: false }));
        } catch (err: any) {
          toast.error(err?.response?.data?.message || 'Gagal menghapus template');
        } finally {
          setIsConfirmLoading(false);
        }
      },
    });
  };

  const filteredTemplates = useMemo(() => {
    return templates.filter((t) => {
      const matchType = docTypeFilter === 'ALL' || t.documentType === docTypeFilter;
      const matchSearch =
        !searchInput ||
        t.name.toLowerCase().includes(searchInput.toLowerCase()) ||
        t.code.toLowerCase().includes(searchInput.toLowerCase()) ||
        (t.category && t.category.toLowerCase().includes(searchInput.toLowerCase())) ||
        (t.description && t.description.toLowerCase().includes(searchInput.toLowerCase()));

      return matchType && matchSearch;
    });
  }, [templates, docTypeFilter, searchInput]);

  // Client-side pagination
  const total = filteredTemplates.length;
  const totalPages = Math.ceil(total / limit) || 1;
  const paginatedTemplates = useMemo(() => {
    const start = (page - 1) * limit;
    return filteredTemplates.slice(start, start + limit);
  }, [filteredTemplates, page, limit]);

  const startItem = total === 0 ? 0 : (page - 1) * limit + 1;
  const endItem = Math.min(page * limit, total);

  // Statistics
  const apCount = templates.filter((t) => t.documentType === 'AP_INVOICE').length;
  const arCount = templates.filter((t) => t.documentType === 'AR_INVOICE').length;
  const bkkCount = templates.filter((t) => t.documentType === 'BKK_DISBURSEMENT').length;
  const bkmCount = templates.filter((t) => t.documentType === 'BKM_RECEIPT').length;

  const hasActiveFilters = docTypeFilter !== 'ALL' || searchInput !== '';

  return (
    <div className="space-y-6 p-6">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <Heading
          title="Template Transaksi Keuangan"
          description="Konfigurasi cerdas akun COA, cost center, dan aturan dimensi akuntansi wajib untuk AP, AR, dan Kasir Pool."
        />
        <div className="flex flex-wrap items-center gap-2">
          {isCreate && (
            <Button
              size="sm"
              onClick={() => {
                setTemplateToEdit(null);
                setIsModalOpen(true);
              }}
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold h-8.5 gap-1.5 shadow-xs"
            >
              <Plus className="h-4 w-4" />
              Tambah Template Baru
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={fetchTemplates}
            disabled={loading}
            className="text-xs h-8.5 gap-1.5"
            title="Muat ulang data"
          >
            <RotateCcw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* 4 Summary Cards (Glassmorphism & Thematic Left Border) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: AP Invoices */}
        <Card
          className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs border-l-4 border-l-blue-600 cursor-pointer hover:border-blue-400 transition-colors"
          onClick={() => setDocTypeFilter('AP_INVOICE')}
        >
          <CardHeader className="p-4 pb-2">
            <CardDescription className="text-xs font-semibold text-blue-600 flex items-center justify-between">
              <span>Tagihan Vendor (AP)</span>
              <Wrench className="h-4 w-4 text-blue-500" />
            </CardDescription>
            <CardTitle className="text-2xl font-black text-blue-700 dark:text-blue-400 flex items-center justify-between font-mono mt-1">
              <span>{apCount}</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-3 text-[11px] text-muted-foreground">
            Bengkel, solar vendor, premi asuransi, KIR
          </CardContent>
        </Card>

        {/* Card 2: AR Invoices */}
        <Card
          className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs border-l-4 border-l-emerald-600 cursor-pointer hover:border-emerald-400 transition-colors"
          onClick={() => setDocTypeFilter('AR_INVOICE')}
        >
          <CardHeader className="p-4 pb-2">
            <CardDescription className="text-xs font-semibold text-emerald-600 flex items-center justify-between">
              <span>Piutang Usaha (AR)</span>
              <Bus className="h-4 w-4 text-emerald-500" />
            </CardDescription>
            <CardTitle className="text-2xl font-black text-emerald-700 dark:text-emerald-400 flex items-center justify-between font-mono mt-1">
              <span>{arCount}</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-3 text-[11px] text-muted-foreground">
            Sewa pariwisata, mitra agen tiket, kargo paket
          </CardContent>
        </Card>

        {/* Card 3: BKK Disbursement */}
        <Card
          className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs border-l-4 border-l-purple-600 cursor-pointer hover:border-purple-400 transition-colors"
          onClick={() => setDocTypeFilter('BKK_DISBURSEMENT')}
        >
          <CardHeader className="p-4 pb-2">
            <CardDescription className="text-xs font-semibold text-purple-600 flex items-center justify-between">
              <span>Kas Keluar Pool (BKK)</span>
              <Coffee className="h-4 w-4 text-purple-500" />
            </CardDescription>
            <CardTitle className="text-2xl font-black text-purple-700 dark:text-purple-400 flex items-center justify-between font-mono mt-1">
              <span>{bkkCount}</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-3 text-[11px] text-muted-foreground">
            Kru standby, salon bus, parkir, ATK garasi
          </CardContent>
        </Card>

        {/* Card 4: BKM Receipt */}
        <Card
          className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs border-l-4 border-l-amber-600 cursor-pointer hover:border-amber-400 transition-colors"
          onClick={() => setDocTypeFilter('BKM_RECEIPT')}
        >
          <CardHeader className="p-4 pb-2">
            <CardDescription className="text-xs font-semibold text-amber-600 flex items-center justify-between">
              <span>Penerimaan Kasir (BKM)</span>
              <Receipt className="h-4 w-4 text-amber-500" />
            </CardDescription>
            <CardTitle className="text-2xl font-black text-amber-700 dark:text-amber-400 flex items-center justify-between font-mono mt-1">
              <span>{bkmCount}</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-3 text-[11px] text-muted-foreground">
            Limbah oli afkir, deposit jaminan agen, refund
          </CardContent>
        </Card>
      </div>

      {/* Filter Tabs & Search Bar */}
      <Card className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs">
        <CardContent className="p-4 space-y-3">
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            {/* Filter Tabs */}
            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                size="sm"
                variant={docTypeFilter === 'ALL' ? 'default' : 'outline'}
                onClick={() => setDocTypeFilter('ALL')}
                className={`text-xs h-8 ${docTypeFilter === 'ALL' ? 'bg-indigo-600 hover:bg-indigo-700 text-white' : ''}`}
              >
                Semua ({templates.length})
              </Button>
              <Button
                size="sm"
                variant={docTypeFilter === 'AP_INVOICE' ? 'default' : 'outline'}
                onClick={() => setDocTypeFilter('AP_INVOICE')}
                className={`text-xs h-8 ${docTypeFilter === 'AP_INVOICE' ? 'bg-blue-600 hover:bg-blue-700 text-white' : ''}`}
              >
                AP Invoice ({apCount})
              </Button>
              <Button
                size="sm"
                variant={docTypeFilter === 'AR_INVOICE' ? 'default' : 'outline'}
                onClick={() => setDocTypeFilter('AR_INVOICE')}
                className={`text-xs h-8 ${docTypeFilter === 'AR_INVOICE' ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : ''}`}
              >
                AR Invoice ({arCount})
              </Button>
              <Button
                size="sm"
                variant={docTypeFilter === 'BKK_DISBURSEMENT' ? 'default' : 'outline'}
                onClick={() => setDocTypeFilter('BKK_DISBURSEMENT')}
                className={`text-xs h-8 ${docTypeFilter === 'BKK_DISBURSEMENT' ? 'bg-purple-600 hover:bg-purple-700 text-white' : ''}`}
              >
                Kas Keluar BKK ({bkkCount})
              </Button>
              <Button
                size="sm"
                variant={docTypeFilter === 'BKM_RECEIPT' ? 'default' : 'outline'}
                onClick={() => setDocTypeFilter('BKM_RECEIPT')}
                className={`text-xs h-8 ${docTypeFilter === 'BKM_RECEIPT' ? 'bg-amber-600 hover:bg-amber-700 text-white' : ''}`}
              >
                Kas Masuk BKM ({bkmCount})
              </Button>
            </div>

            {/* Search Input & Reset Filter */}
            <div className="flex items-center gap-2">
              <div className="relative w-full md:w-72">
                <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  placeholder="Cari kode, nama, deskripsi..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  className="pl-8 text-xs h-8 bg-white dark:bg-zinc-950"
                />
                {searchInput && (
                  <button
                    onClick={() => setSearchInput('')}
                    className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>

              {hasActiveFilters && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setDocTypeFilter('ALL');
                    setSearchInput('');
                  }}
                  className="text-xs h-8 text-muted-foreground hover:text-foreground gap-1"
                  title="Reset Filter"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Table List Card */}
      <Card className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs overflow-hidden">
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-slate-50/80 dark:bg-zinc-900/80 border-b border-slate-200/80 dark:border-white/10">
              <TableRow>
                <TableHead className="w-12 text-center font-bold text-xs">#</TableHead>
                <TableHead className="font-bold text-xs">Template & Kategori</TableHead>
                <TableHead className="font-bold text-xs">Tipe Dokumen</TableHead>
                <TableHead className="font-bold text-xs">Akun COA Default</TableHead>
                <TableHead className="font-bold text-xs">Cost Center</TableHead>
                <TableHead className="font-bold text-xs text-center">Guardrails Dimensi Wajib</TableHead>
                <TableHead className="font-bold text-xs text-center">Status</TableHead>
                <TableHead className="text-right font-bold text-xs pr-5">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableSkeletonRows
                  rows={limit}
                  colWidths={['w-8', 'w-48', 'w-28', 'w-36', 'w-24', 'w-32', 'w-16', 'w-16']}
                />
              ) : paginatedTemplates.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-16 text-slate-500">
                    <SlidersHorizontal className="h-9 w-9 mx-auto text-slate-300 dark:text-zinc-600 mb-2" />
                    <p className="font-medium text-sm text-foreground">Tidak ada template transaksi yang sesuai</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Coba ubah kata kunci pencarian atau bersihkan filter tipe dokumen.
                    </p>
                    {hasActiveFilters && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setDocTypeFilter('ALL');
                          setSearchInput('');
                        }}
                        className="mt-3 text-xs h-8 gap-1.5"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Tampilkan Semua Template
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ) : (
                paginatedTemplates.map((tmpl, idx) => {
                  const Icon = getTemplateIcon(tmpl.iconName);
                  const badge = getDocumentTypeBadge(tmpl.documentType);
                  const rowNumber = (page - 1) * limit + idx + 1;

                  return (
                    <TableRow
                      key={tmpl.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-zinc-800/40 border-b border-slate-200/60 dark:border-white/5 transition-colors"
                    >
                      <TableCell className="text-center text-xs font-mono text-muted-foreground">
                        {rowNumber}
                      </TableCell>

                      <TableCell>
                        <div className="flex items-start gap-3">
                          <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 border border-indigo-100 dark:border-indigo-900 shrink-0 mt-0.5">
                            <Icon className="h-4 w-4" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                                {tmpl.name}
                              </span>
                              {tmpl.isSystem && (
                                <Badge
                                  variant="outline"
                                  className="text-[10px] py-0 h-4 border-slate-300 bg-slate-50 dark:bg-zinc-800 text-slate-600 dark:text-slate-300"
                                >
                                  <Lock className="h-2.5 w-2.5 mr-0.5" /> SOP Sistem
                                </Badge>
                              )}
                            </div>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="text-[11px] font-mono text-indigo-700 dark:text-indigo-400 font-medium">
                                {tmpl.code}
                              </span>
                              {tmpl.category && (
                                <span className="text-[10px] text-muted-foreground">
                                  • {tmpl.category}
                                </span>
                              )}
                            </div>
                            {tmpl.description && (
                              <p className="text-[11px] text-muted-foreground mt-1 line-clamp-1 max-w-sm">
                                {tmpl.description}
                              </p>
                            )}
                          </div>
                        </div>
                      </TableCell>

                      <TableCell>
                        <Badge variant="outline" className={`text-xs ${badge.color}`}>
                          {badge.label}
                        </Badge>
                      </TableCell>

                      <TableCell>
                        <div className="text-xs space-y-1">
                          {tmpl.defaultAccount ? (
                            <div className="flex items-center gap-1 font-mono text-slate-800 dark:text-slate-200">
                              <span className="text-muted-foreground font-sans">Utama:</span> {tmpl.defaultAccount.code}
                              <span
                                className="text-muted-foreground font-sans truncate max-w-[120px]"
                                title={tmpl.defaultAccount.name}
                              >
                                - {tmpl.defaultAccount.name}
                              </span>
                            </div>
                          ) : (
                            <span className="text-muted-foreground italic text-[11px]">-</span>
                          )}

                          {tmpl.defaultOffsetAccount && (
                            <div className="flex items-center gap-1 font-mono text-muted-foreground text-[11px]">
                              <span className="text-muted-foreground font-sans">Lawan:</span> {tmpl.defaultOffsetAccount.code}
                            </div>
                          )}
                        </div>
                      </TableCell>

                      <TableCell>
                        {tmpl.defaultCostCenter ? (
                          <div className="text-xs flex items-center gap-1 text-slate-700 dark:text-slate-300">
                            <Building2 className="h-3 w-3 text-muted-foreground shrink-0" />
                            <span className="font-mono text-[11px]">{tmpl.defaultCostCenter.code}</span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground text-[11px]">-</span>
                        )}
                      </TableCell>

                      <TableCell>
                        <div className="flex flex-wrap items-center justify-center gap-1 max-w-xs mx-auto">
                          {tmpl.requiresVehicle && (
                            <Badge
                              variant="outline"
                              className="text-[10px] bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20 py-0"
                            >
                              <Bus className="h-2.5 w-2.5 mr-1" /> Wajib Bus
                            </Badge>
                          )}
                          {tmpl.requiresTrip && (
                            <Badge
                              variant="outline"
                              className="text-[10px] bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/20 py-0"
                            >
                              <FileText className="h-2.5 w-2.5 mr-1" /> Wajib SPJ
                            </Badge>
                          )}
                          {tmpl.requiresCostCenter && (
                            <Badge
                              variant="outline"
                              className="text-[10px] bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/20 py-0"
                            >
                              <Building2 className="h-2.5 w-2.5 mr-1" /> Wajib CC
                            </Badge>
                          )}
                          {tmpl.requiresRecipientOrVendor && (
                            <Badge
                              variant="outline"
                              className="text-[10px] bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20 py-0"
                            >
                              <Users className="h-2.5 w-2.5 mr-1" /> Wajib Pihak
                            </Badge>
                          )}
                          {!tmpl.requiresVehicle &&
                            !tmpl.requiresTrip &&
                            !tmpl.requiresCostCenter &&
                            !tmpl.requiresRecipientOrVendor && (
                              <span className="text-muted-foreground text-[11px]">Bebas</span>
                            )}
                        </div>
                      </TableCell>

                      <TableCell className="text-center">
                        <div className="flex items-center justify-center gap-2">
                          <ToggleSwitch
                            checked={tmpl.isActive}
                            onChange={() => handleToggleStatus(tmpl)}
                            disabled={!isUpdate}
                          />
                        </div>
                      </TableCell>

                      <TableCell className="text-right pr-5">
                        <div className="flex items-center justify-end gap-1">
                          {isUpdate && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setTemplateToEdit(tmpl);
                                setIsModalOpen(true);
                              }}
                              className="h-8 w-8 p-0 text-slate-600 dark:text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
                              title="Ubah Konfigurasi Template"
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                          )}

                          {isDelete && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleDelete(tmpl)}
                              disabled={tmpl.isSystem}
                              className="h-8 w-8 p-0 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-30"
                              title={
                                tmpl.isSystem
                                  ? 'Template SOP sistem tidak dapat dihapus'
                                  : 'Hapus Template'
                              }
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>

          {/* Standard Pagination Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3.5 border-t border-slate-200/80 dark:border-white/10 text-xs">
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground">Baris per halaman:</span>
              <Select
                value={String(limit)}
                onValueChange={(val) => {
                  setLimit(Number(val));
                  setPage(1);
                }}
              >
                <SelectTrigger className="w-18 h-7.5 text-xs bg-white dark:bg-zinc-950">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="10" className="text-xs">10</SelectItem>
                  <SelectItem value="20" className="text-xs">20</SelectItem>
                  <SelectItem value="50" className="text-xs">50</SelectItem>
                  <SelectItem value="100" className="text-xs">100</SelectItem>
                </SelectContent>
              </Select>
              <span className="text-muted-foreground ml-2 hidden sm:inline">
                Menampilkan {startItem} - {endItem} dari {total} template
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-muted-foreground">
                Halaman {page} dari {totalPages}
              </span>
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="icon"
                  disabled={page <= 1 || loading}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="h-7.5 w-7.5"
                  title="Halaman Sebelumnya"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  disabled={page >= totalPages || loading}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="h-7.5 w-7.5"
                  title="Halaman Berikutnya"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Modal Form Tambah / Ubah */}
      <TemplateModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        templateToEdit={templateToEdit}
        accounts={accounts}
        costCenters={costCenters}
        onSuccess={fetchTemplates}
      />

      {/* Reusable Confirm Dialog */}
      <ConfirmDialog
        open={confirmDialog.open}
        onOpenChange={(open) => setConfirmDialog((prev) => ({ ...prev, open }))}
        title={confirmDialog.title}
        description={confirmDialog.description}
        variant={confirmDialog.variant}
        confirmText={confirmDialog.confirmText}
        onConfirm={confirmDialog.onConfirm}
        isLoading={isConfirmLoading}
      />
    </div>
  );
}
