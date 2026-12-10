import { useState, useEffect, useMemo } from 'react';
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
      return { label: 'Tagihan Vendor (AP)', color: 'bg-blue-100 text-blue-800 border-blue-200' };
    case 'AR_INVOICE':
      return { label: 'Piutang Usaha (AR)', color: 'bg-emerald-100 text-emerald-800 border-emerald-200' };
    case 'BKK_DISBURSEMENT':
      return { label: 'Kas Keluar Pool (BKK)', color: 'bg-purple-100 text-purple-800 border-purple-200' };
    case 'BKM_RECEIPT':
      return { label: 'Kas Masuk Kasir (BKM)', color: 'bg-amber-100 text-amber-800 border-amber-200' };
    default:
      return { label: type, color: 'bg-slate-100 text-slate-800 border-slate-200' };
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

  // Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [templateToEdit, setTemplateToEdit] = useState<TransactionTemplate | null>(null);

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

  const handleDelete = async (tmpl: TransactionTemplate) => {
    if (tmpl.isSystem) {
      toast.warning('Template bawaan SOP sistem tidak dapat dihapus, hanya dapat dinonaktifkan.');
      return;
    }

    if (!confirm(`Apakah Anda yakin ingin menghapus template '${tmpl.name}'?`)) return;

    try {
      await TransactionTemplateService.deleteTemplate(tmpl.id);
      setTemplates((prev) => prev.filter((t) => t.id !== tmpl.id));
      toast.success(`Template '${tmpl.name}' berhasil dihapus.`);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Gagal menghapus template');
    }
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

  // Statistics
  const apCount = templates.filter((t) => t.documentType === 'AP_INVOICE').length;
  const arCount = templates.filter((t) => t.documentType === 'AR_INVOICE').length;
  const bkkCount = templates.filter((t) => t.documentType === 'BKK_DISBURSEMENT').length;
  const bkmCount = templates.filter((t) => t.documentType === 'BKM_RECEIPT').length;

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <Heading
          title="Template Transaksi Keuangan"
          description="Konfigurasi cerdas akun COA, cost center, dan aturan dimensi akuntansi wajib untuk AP, AR, dan Kasir Pool."
        />
        {isCreate && (
          <Button
            onClick={() => {
              setTemplateToEdit(null);
              setIsModalOpen(true);
            }}
            className="bg-indigo-600 hover:bg-indigo-700 text-white shrink-0 gap-2 shadow-sm"
          >
            <Plus className="h-4 w-4" />
            Tambah Template Baru
          </Button>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="cursor-pointer hover:border-indigo-300 transition-colors" onClick={() => setDocTypeFilter('AP_INVOICE')}>
          <CardHeader className="p-4 pb-2">
            <CardDescription className="text-xs font-semibold text-blue-600 flex items-center justify-between">
              <span>Tagihan Vendor (AP)</span>
              <Wrench className="h-4 w-4 text-blue-500" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold mt-1">{apCount}</CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 text-[11px] text-slate-500">
            Bengkel, payroll, utilitas, KIR, derek SPJ
          </CardContent>
        </Card>

        <Card className="cursor-pointer hover:border-indigo-300 transition-colors" onClick={() => setDocTypeFilter('AR_INVOICE')}>
          <CardHeader className="p-4 pb-2">
            <CardDescription className="text-xs font-semibold text-emerald-600 flex items-center justify-between">
              <span>Piutang Usaha (AR)</span>
              <Bus className="h-4 w-4 text-emerald-500" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold mt-1">{arCount}</CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 text-[11px] text-slate-500">
            Sewa pariwisata, agen tiket, kargo paket
          </CardContent>
        </Card>

        <Card className="cursor-pointer hover:border-indigo-300 transition-colors" onClick={() => setDocTypeFilter('BKK_DISBURSEMENT')}>
          <CardHeader className="p-4 pb-2">
            <CardDescription className="text-xs font-semibold text-purple-600 flex items-center justify-between">
              <span>Kas Keluar Pool (BKK)</span>
              <Coffee className="h-4 w-4 text-purple-500" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold mt-1">{bkkCount}</CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 text-[11px] text-slate-500">
            Kru standby, snack kabin, insentif langsir
          </CardContent>
        </Card>

        <Card className="cursor-pointer hover:border-indigo-300 transition-colors" onClick={() => setDocTypeFilter('BKM_RECEIPT')}>
          <CardHeader className="p-4 pb-2">
            <CardDescription className="text-xs font-semibold text-amber-600 flex items-center justify-between">
              <span>Penerimaan Kasir (BKM)</span>
              <Receipt className="h-4 w-4 text-amber-500" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold mt-1">{bkmCount}</CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 text-[11px] text-slate-500">
            Kas fisik meja kasir, setoran lain-lain
          </CardContent>
        </Card>
      </div>

      {/* Filter Tabs & Search */}
      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                size="sm"
                variant={docTypeFilter === 'ALL' ? 'default' : 'outline'}
                onClick={() => setDocTypeFilter('ALL')}
                className="text-xs h-8"
              >
                Semua ({templates.length})
              </Button>
              <Button
                size="sm"
                variant={docTypeFilter === 'AP_INVOICE' ? 'default' : 'outline'}
                onClick={() => setDocTypeFilter('AP_INVOICE')}
                className="text-xs h-8"
              >
                AP Invoice ({apCount})
              </Button>
              <Button
                size="sm"
                variant={docTypeFilter === 'AR_INVOICE' ? 'default' : 'outline'}
                onClick={() => setDocTypeFilter('AR_INVOICE')}
                className="text-xs h-8"
              >
                AR Invoice ({arCount})
              </Button>
              <Button
                size="sm"
                variant={docTypeFilter === 'BKK_DISBURSEMENT' ? 'default' : 'outline'}
                onClick={() => setDocTypeFilter('BKK_DISBURSEMENT')}
                className="text-xs h-8"
              >
                Kas Keluar BKK ({bkkCount})
              </Button>
              <Button
                size="sm"
                variant={docTypeFilter === 'BKM_RECEIPT' ? 'default' : 'outline'}
                onClick={() => setDocTypeFilter('BKM_RECEIPT')}
                className="text-xs h-8"
              >
                Kas Masuk BKM ({bkmCount})
              </Button>
            </div>

            <div className="relative w-full md:w-64">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Cari kode, nama, deskripsi..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="pl-8 text-xs h-8"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Table List */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-slate-50 dark:bg-slate-900/50">
              <TableRow>
                <TableHead className="w-12 text-center font-bold">#</TableHead>
                <TableHead className="font-bold">Template & Kategori</TableHead>
                <TableHead className="font-bold">Tipe Dokumen</TableHead>
                <TableHead className="font-bold">Akun COA Default</TableHead>
                <TableHead className="font-bold">Cost Center</TableHead>
                <TableHead className="font-bold text-center">Guardrails Dimensi Wajib</TableHead>
                <TableHead className="font-bold text-center">Status</TableHead>
                <TableHead className="text-right font-bold pr-4">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableSkeletonRows
                  rows={6}
                  colWidths={['w-8', 'w-48', 'w-28', 'w-36', 'w-24', 'w-32', 'w-16', 'w-16']}
                />
              ) : filteredTemplates.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-12 text-slate-500">
                    <Sliders className="h-8 w-8 mx-auto text-slate-300 mb-2" />
                    Tidak ada template transaksi yang sesuai dengan filter.
                  </TableCell>
                </TableRow>
              ) : (
                filteredTemplates.map((tmpl, idx) => {
                  const Icon = getTemplateIcon(tmpl.iconName);
                  const badge = getDocumentTypeBadge(tmpl.documentType);

                  return (
                    <TableRow key={tmpl.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-900/40">
                      <TableCell className="text-center text-xs font-mono text-slate-400">
                        {idx + 1}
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
                                <Badge variant="outline" className="text-[10px] py-0 h-4 border-slate-300 bg-slate-50 text-slate-600">
                                  <Lock className="h-2.5 w-2.5 mr-0.5" /> SOP Sistem
                                </Badge>
                              )}
                            </div>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="text-[11px] font-mono text-indigo-700 dark:text-indigo-400 font-medium">
                                {tmpl.code}
                              </span>
                              {tmpl.category && (
                                <span className="text-[10px] text-slate-400">
                                  • {tmpl.category}
                                </span>
                              )}
                            </div>
                            {tmpl.description && (
                              <p className="text-[11px] text-slate-500 mt-1 line-clamp-1 max-w-sm">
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
                              <span className="text-slate-400 font-sans">Utama:</span> {tmpl.defaultAccount.code}
                              <span className="text-slate-500 font-sans truncate max-w-[120px]" title={tmpl.defaultAccount.name}>
                                - {tmpl.defaultAccount.name}
                              </span>
                            </div>
                          ) : (
                            <span className="text-slate-400 italic text-[11px]">-</span>
                          )}

                          {tmpl.defaultOffsetAccount && (
                            <div className="flex items-center gap-1 font-mono text-slate-600 dark:text-slate-400 text-[11px]">
                              <span className="text-slate-400 font-sans">Lawan:</span> {tmpl.defaultOffsetAccount.code}
                            </div>
                          )}
                        </div>
                      </TableCell>

                      <TableCell>
                        {tmpl.defaultCostCenter ? (
                          <div className="text-xs flex items-center gap-1 text-slate-700 dark:text-slate-300">
                            <Building2 className="h-3 w-3 text-slate-400 shrink-0" />
                            <span className="font-mono text-[11px]">{tmpl.defaultCostCenter.code}</span>
                          </div>
                        ) : (
                          <span className="text-slate-400 text-[11px]">-</span>
                        )}
                      </TableCell>

                      <TableCell>
                        <div className="flex flex-wrap items-center justify-center gap-1 max-w-xs mx-auto">
                          {tmpl.requiresVehicle && (
                            <Badge variant="outline" className="text-[10px] bg-emerald-50 text-emerald-700 border-emerald-200 py-0">
                              <Bus className="h-2.5 w-2.5 mr-1" /> Wajib Bus
                            </Badge>
                          )}
                          {tmpl.requiresTrip && (
                            <Badge variant="outline" className="text-[10px] bg-purple-50 text-purple-700 border-purple-200 py-0">
                              <FileText className="h-2.5 w-2.5 mr-1" /> Wajib SPJ
                            </Badge>
                          )}
                          {tmpl.requiresCostCenter && (
                            <Badge variant="outline" className="text-[10px] bg-blue-50 text-blue-700 border-blue-200 py-0">
                              <Building2 className="h-2.5 w-2.5 mr-1" /> Wajib CC
                            </Badge>
                          )}
                          {tmpl.requiresRecipientOrVendor && (
                            <Badge variant="outline" className="text-[10px] bg-amber-50 text-amber-700 border-amber-200 py-0">
                              <Users className="h-2.5 w-2.5 mr-1" /> Wajib Pihak
                            </Badge>
                          )}
                          {!tmpl.requiresVehicle && !tmpl.requiresTrip && !tmpl.requiresCostCenter && !tmpl.requiresRecipientOrVendor && (
                            <span className="text-slate-400 text-[11px]">Bebas</span>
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

                      <TableCell className="text-right pr-4">
                        <div className="flex items-center justify-end gap-1">
                          {isUpdate && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setTemplateToEdit(tmpl);
                                setIsModalOpen(true);
                              }}
                              className="h-8 w-8 p-0 text-slate-600 hover:text-indigo-600"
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
                              className="h-8 w-8 p-0 text-slate-400 hover:text-rose-600 disabled:opacity-30"
                              title={tmpl.isSystem ? 'Template SOP sistem tidak dapat dihapus' : 'Hapus Template'}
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
    </div>
  );
}
