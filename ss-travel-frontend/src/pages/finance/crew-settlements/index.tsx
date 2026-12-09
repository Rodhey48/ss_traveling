import { useState, useEffect, useMemo, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Users,
  User,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  Send,
  Copy,
  ChevronRight,
  ChevronLeft,
  UserCheck,
  CreditCard,
  Receipt,
  FileCheck2,
  RotateCcw,
  Info,
  X,
  BookOpen,
  AlertCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import { CrewSettlementService } from '@/services/crew-settlement.service';
import { CashBankService } from '@/services/cash-bank.service';
import { MetricCardGridSkeleton, TableSkeletonRows } from '@/components/shared/skeleton-loaders';
import type {
  PendingCrewSettlementsResponse,
  CrewSettlementBatch,
  CrewSettlementBatchDetail,
  BankAccount,
  CashAccount,
} from '@/types';

export default function CrewSettlementsPage() {
  const [searchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const spjIdParam = searchParams.get('spjId');
  const [activeTab, setActiveTab] = useState<'pending' | 'grouped' | 'batches'>(
    tabParam === 'batches' ? 'batches' : tabParam === 'grouped' ? 'grouped' : 'pending'
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (tabParam === 'batches' || tabParam === 'grouped' || tabParam === 'pending') {
      setActiveTab(tabParam);
    }
  }, [tabParam]);

  // Data states
  const [pendingData, setPendingData] = useState<PendingCrewSettlementsResponse | null>(null);
  const [batches, setBatches] = useState<CrewSettlementBatch[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [cashAccounts, setCashAccounts] = useState<CashAccount[]>([]);

  // Search & Filter states
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [crewFilter, setCrewFilter] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortDirection, setSortDirection] = useState<'ASC' | 'DESC'>('DESC');

  // Pagination states for Tab 1 (Pending)
  const [pendingPage, setPendingPage] = useState(1);
  const [pendingLimit, setPendingLimit] = useState(10);

  // Pagination states for Tab 3 (Batches)
  const [batchPage, setBatchPage] = useState(1);
  const [batchLimit, setBatchLimit] = useState(10);

  // Selection states
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Batch Payment Modal states
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedBankId, setSelectedBankId] = useState('');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [paymentNotes, setPaymentNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Batch Detail Modal states
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedBatchDetail, setSelectedBatchDetail] = useState<CrewSettlementBatchDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [copiedWAIndex, setCopiedWAIndex] = useState<number | null>(null);

  const formatRupiah = (val: number | string | undefined | null) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(Number(val) || 0);
  };

  // Debounced live search (300ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPendingPage(1);
      setBatchPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [pendingRes, batchesRes, banksRes, cashRes] = await Promise.all([
        CrewSettlementService.getPendingPayments({
          search: debouncedSearch || undefined,
          paymentCategory: categoryFilter !== 'ALL' ? (categoryFilter as any) : undefined,
          crewId: crewFilter !== 'ALL' ? crewFilter : undefined,
          spjId: spjIdParam || undefined,
          dateFrom: dateFrom || undefined,
          dateTo: dateTo || undefined,
          sortDirection,
        }),
        CrewSettlementService.getBatches({
          dateFrom: dateFrom || undefined,
          dateTo: dateTo || undefined,
          sortDirection,
        }).catch(() => []),
        CashBankService.findAllBankAccounts({ includeInactive: false }).catch(() => ({ data: [] })),
        CashBankService.findAllCashAccounts({ includeInactive: false }).catch(() => ({ data: [] })),
      ]);

      setPendingData(pendingRes);
      setBatches(batchesRes);
      setBankAccounts(banksRes.data || []);
      setCashAccounts(cashRes.data || []);
    } catch (err) {
      console.error(err);
      toast.error('Gagal memuat data kompensasi kru.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, categoryFilter, crewFilter, spjIdParam, dateFrom, dateTo, sortDirection]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleResetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setCategoryFilter('ALL');
    setCrewFilter('ALL');
    setDateFrom('');
    setDateTo('');
    setSortDirection('DESC');
    setPendingPage(1);
    setBatchPage(1);
  };

  const resetDateFilters = () => {
    setDateFrom('');
    setDateTo('');
    setSortDirection('DESC');
    setPendingPage(1);
    setBatchPage(1);
  };

  const isFilterActive = useMemo(() => {
    return debouncedSearch !== '' || categoryFilter !== 'ALL' || crewFilter !== 'ALL' || dateFrom !== '' || dateTo !== '' || sortDirection !== 'DESC';
  }, [debouncedSearch, categoryFilter, crewFilter, dateFrom, dateTo, sortDirection]);

  // Items and selection
  const pendingItems = pendingData?.items || [];
  const allSelected = pendingItems.length > 0 && selectedIds.length === pendingItems.length;

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(pendingItems.map((p) => p.id));
    }
  };

  const toggleSelectItem = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const selectAllForCrew = (crewId: string) => {
    const crewItemIds = pendingItems.filter((p) => p.crewId === crewId).map((p) => p.id);
    setSelectedIds((prev) => Array.from(new Set([...prev, ...crewItemIds])));
    setActiveTab('pending');
    toast.info(`Semua hak kru tersebut (${crewItemIds.length} pos) telah dipilih.`);
  };

  // Selected summary
  const selectedPayments = pendingItems.filter((p) => selectedIds.includes(p.id));
  const selectedTotalAmount = selectedPayments.reduce((acc, p) => acc + Number(p.amount || 0), 0);
  const selectedCrewCount = new Set(selectedPayments.map((p) => p.crewId)).size;

  const selectedCrewBreakdown = useMemo(() => {
    const map = new Map<string, { crewId: string; crewName: string; totalAmount: number; itemCount: number; categories: string[] }>();
    for (const p of selectedPayments) {
      const cId = p.crewId;
      const cName = p.crew?.name || 'Kru';
      let catLabel = 'Kompensasi';
      if (p.paymentCategory === 'TRIP_INCENTIVE') catLabel = 'Premi Ritase';
      else if (p.paymentCategory === 'PERPAL_ALLOWANCE') catLabel = 'Uang Perpal';
      else if (p.paymentCategory === 'CARGO_COMMISSION') catLabel = 'Komisi Kargo';
      else if (p.paymentCategory === 'MEAL_ALLOWANCE') catLabel = 'Uang Makan';
      else if (p.paymentCategory === 'FULL_SEAT_BONUS') catLabel = 'Bonus Full Seat';

      const existing = map.get(cId) || {
        crewId: cId,
        crewName: cName,
        totalAmount: 0,
        itemCount: 0,
        categories: [],
      };
      existing.totalAmount += Number(p.amount || 0);
      existing.itemCount += 1;
      if (!existing.categories.includes(catLabel)) {
        existing.categories.push(catLabel);
      }
      map.set(cId, existing);
    }
    return Array.from(map.values()).sort((a, b) => b.totalAmount - a.totalAmount);
  }, [selectedPayments]);

  // Pagination metrics for Tab 1 (Pending)
  const totalPendingCount = pendingItems.length;
  const totalPendingPages = Math.ceil(totalPendingCount / pendingLimit) || 1;
  const startPendingItem = totalPendingCount === 0 ? 0 : (pendingPage - 1) * pendingLimit + 1;
  const endPendingItem = Math.min(pendingPage * pendingLimit, totalPendingCount);
  const paginatedPendingItems = useMemo(() => {
    return pendingItems.slice((pendingPage - 1) * pendingLimit, pendingPage * pendingLimit);
  }, [pendingItems, pendingPage, pendingLimit]);

  // Filtered batches and pagination for Tab 3 (Batches)
  const filteredBatches = useMemo(() => {
    if (!debouncedSearch) return batches;
    const q = debouncedSearch.toLowerCase();
    return batches.filter(
      (b) =>
        b.batchNo.toLowerCase().includes(q) ||
        b.bankName.toLowerCase().includes(q) ||
        b.accountNumber.toLowerCase().includes(q)
    );
  }, [batches, debouncedSearch]);

  const totalBatchCount = filteredBatches.length;
  const totalBatchPages = Math.ceil(totalBatchCount / batchLimit) || 1;
  const startBatchItem = totalBatchCount === 0 ? 0 : (batchPage - 1) * batchLimit + 1;
  const endBatchItem = Math.min(batchPage * batchLimit, totalBatchCount);
  const paginatedBatches = useMemo(() => {
    return filteredBatches.slice((batchPage - 1) * batchLimit, batchPage * batchLimit);
  }, [filteredBatches, batchPage, batchLimit]);

  const openPaymentModal = () => {
    if (selectedIds.length === 0) {
      toast.warning('Pilih minimal satu pos hak kru untuk dibayarkan.');
      return;
    }
    // Placeholder mode: jangan auto-select rekening agar pengguna memilih sendiri sesuai divisi/unit usaha
    setSelectedBankId('');
    setPaymentModalOpen(true);
  };

  const handleExecutePayment = async () => {
    if (!selectedBankId) {
      toast.warning('Silakan pilih rekening bank/kas sumber dana transfer.');
      return;
    }
    setSubmitting(true);
    try {
      const result = await CrewSettlementService.createBatch({
        crewPaymentIds: selectedIds,
        bankAccountId: selectedBankId,
        paymentDate,
        referenceNumber: referenceNumber || undefined,
        notes: paymentNotes || undefined,
      });

      toast.success(
        `Pembayaran batch ${result.batchNo} berhasil diproses! Jurnal GL #${result.journalNo || ''} telah terbit.`
      );
      setPaymentModalOpen(false);
      setSelectedIds([]);
      setReferenceNumber('');
      setPaymentNotes('');

      // Buka modal rincian & template WhatsApp
      handleOpenBatchDetail(result.batchNo);
      loadData();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gagal mengeksekusi transfer kompensasi kru.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenBatchDetail = async (batchNo: string) => {
    setLoadingDetail(true);
    setDetailModalOpen(true);
    try {
      const detail = await CrewSettlementService.getBatchDetail(batchNo);
      setSelectedBatchDetail(detail);
    } catch (err) {
      console.error(err);
      toast.error('Gagal mengambil rincian batch pembayaran.');
      setDetailModalOpen(false);
    } finally {
      setLoadingDetail(false);
    }
  };

  const copyWhatsAppText = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopiedWAIndex(idx);
    toast.success('Format konfirmasi bukti transfer WhatsApp berhasil disalin ke clipboard!');
    setTimeout(() => setCopiedWAIndex(null), 3000);
  };

  const renderCategoryBadge = (category: string) => {
    if (category === 'TRIP_INCENTIVE') {
      return (
        <Badge
          variant="outline"
          className="text-[10px] font-mono border-purple-400 text-purple-700 dark:text-purple-300 bg-purple-50/60 dark:bg-purple-950/20 font-semibold"
        >
          ⚡ Premi Ritase (53102)
        </Badge>
      );
    }
    if (category === 'PERPAL_ALLOWANCE') {
      return (
        <Badge
          variant="outline"
          className="text-[10px] font-mono border-indigo-400 text-indigo-700 dark:text-indigo-300 bg-indigo-50/60 dark:bg-indigo-950/20 font-semibold"
        >
          🏨 Uang Perpal (53101)
        </Badge>
      );
    }
    if (category === 'CARGO_COMMISSION') {
      return (
        <Badge
          variant="outline"
          className="text-[10px] font-mono border-amber-400 text-amber-700 dark:text-amber-300 bg-amber-50/60 dark:bg-amber-950/20 font-semibold"
        >
          📦 Komisi Kargo (53104)
        </Badge>
      );
    }
    if (category === 'FULL_SEAT_BONUS') {
      return (
        <Badge
          variant="outline"
          className="text-[10px] font-mono border-emerald-400 text-emerald-700 dark:text-emerald-300 bg-emerald-50/60 dark:bg-emerald-950/20 font-bold"
        >
          🎯 Bonus Full Seat (53103)
        </Badge>
      );
    }
    return (
      <Badge variant="outline" className="text-[10px] font-mono">
        🍽️ Uang Makan (53101)
      </Badge>
    );
  };

  return (
    <div className="p-6 space-y-6 max-w-full">
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
              <span className="p-2 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400">
                <CreditCard className="w-6 h-6" />
              </span>
              Pembayaran Kompensasi &amp; Hak Kru Operasional
            </h1>
            <Badge
              variant="outline"
              className="font-mono text-xs border-purple-500/50 text-purple-700 dark:text-purple-300 bg-purple-50/50"
            >
              Payroll Kru &amp; Premi Ritase
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Rekapitulasi snapshot hak kompensasi kru per SPJ (Beban 53101-53104) dan eksekusi pembayaran transfer bank korporat sesuai unit usaha (Bank BCA Wisata 11122 / BCA AKAP 11121).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            onClick={openPaymentModal}
            disabled={selectedIds.length === 0}
            size="sm"
            className="gap-1.5 font-semibold text-xs h-8.5 shadow-2xs bg-purple-600 hover:bg-purple-700 text-white disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            Bayarkan Hak Kru via Bank ({selectedIds.length})
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={loadData}
            disabled={loading}
            className="text-xs h-8.5 gap-1.5"
            title="Muat ulang seluruh data"
          >
            <RotateCcw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh Data
          </Button>
        </div>
      </div>

      {/* METRIC CARDS HEADER (GLASSMORPHIC & ACCENT BORDERS) */}
      {loading && !pendingData ? (
        <MetricCardGridSkeleton count={4} />
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs border-l-4 border-l-rose-600">
            <CardHeader className="p-4 pb-2">
              <CardDescription className="text-xs">Total Hak Kru Menggantung (Pending)</CardDescription>
              <CardTitle className="text-xl font-bold font-mono text-rose-600 dark:text-rose-400 flex items-center justify-between">
                <span>{formatRupiah(pendingData?.totalPendingAmount || 0)}</span>
                <Clock className="h-5 w-5 opacity-40 text-rose-600" />
              </CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-3">
              <p className="text-[11px] text-muted-foreground">
                {pendingData?.totalPendingCount || 0} pos kompensasi menunggu pencairan transfer
              </p>
            </CardContent>
          </Card>

          <Card className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs border-l-4 border-l-amber-600">
            <CardHeader className="p-4 pb-2">
              <CardDescription className="text-xs">Personil Kru Menunggu Bayar</CardDescription>
              <CardTitle className="text-xl font-bold font-mono text-amber-600 dark:text-amber-400 flex items-center justify-between">
                <span>{pendingData?.totalCrewCount || 0} Personil</span>
                <Users className="h-5 w-5 opacity-40 text-amber-600" />
              </CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-3">
              <p className="text-[11px] text-muted-foreground">
                Driver 1, Driver 2, dan Kondektur yang haknya belum dicairkan
              </p>
            </CardContent>
          </Card>

          <Card className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs border-l-4 border-l-indigo-600">
            <CardHeader className="p-4 pb-2">
              <CardDescription className="text-xs">Total Pos Hak Kompensasi</CardDescription>
              <CardTitle className="text-xl font-bold font-mono text-indigo-600 dark:text-indigo-400 flex items-center justify-between">
                <span>{pendingData?.totalPendingCount || 0} Pos</span>
                <Receipt className="h-5 w-5 opacity-40 text-indigo-600" />
              </CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-3">
              <p className="text-[11px] text-muted-foreground">
                Premi ritase, perpal, kargo, &amp; bonus full seat
              </p>
            </CardContent>
          </Card>

          <Card className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs border-l-4 border-l-emerald-600">
            <CardHeader className="p-4 pb-2">
              <CardDescription className="text-xs">Total Batch Pernah Diproses</CardDescription>
              <CardTitle className="text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400 flex items-center justify-between">
                <span>{batches.length} Batch</span>
                <FileCheck2 className="h-5 w-5 opacity-40 text-emerald-600" />
              </CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-3">
              <p className="text-[11px] text-muted-foreground">
                Tersimpan di GL &amp; terbit bukti transfer WA
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* BANNER SOP KOMPENSASI KRU (BLUEPRINT AKUNTANSI BUS) */}
      <details className="group rounded-xl border border-purple-200/70 bg-purple-50/50 text-xs text-purple-950 shadow-2xs dark:border-purple-900/40 dark:bg-purple-950/20 dark:text-purple-200">
        <summary className="flex cursor-pointer list-none items-center gap-3 p-3.5 [&::-webkit-details-marker]:hidden">
          <span className="rounded-md bg-purple-500/10 p-1 text-purple-600 dark:text-purple-400"><Info className="h-4 w-4" /></span>
          <span className="flex-1 font-bold text-sm">Tata Kelola Kompensasi &amp; Hak Kru (Payroll Operasional)</span>
          <span className="text-[11px] text-purple-700 dark:text-purple-300">Lihat panduan</span>
          <ChevronRight className="h-4 w-4 shrink-0 transition-transform group-open:rotate-90" />
        </summary>
        <div className="space-y-1 border-t border-purple-200/70 px-4 pb-4 pt-3 leading-relaxed dark:border-purple-900/40">
          <p className="leading-relaxed">
            Kompensasi kru supir dan kondektur (Premi Ritase `53102`, Uang Perpal `53101`, Komisi Kargo `53104`, dan Bonus Full Seat `53103`) dikelola secara transparan dan <strong>tidak boleh dipotongkan sepihak dari setoran kas penumpang</strong> (Prinsip Anti-Netting). Pencairan dapat dieksekusi via transfer bank korporat secara batch sesuai unit usaha armada (BCA Wisata `11122` / BCA AKAP `11121`) yang otomatis membukukan pengeluaran di Buku Besar GL serta menerbitkan bukti transfer resmi WhatsApp.
          </p>
        </div>
      </details>

      {/* STICKY SELECTION BANNER (JIKA ADA ITEM DIPILIH) */}
      {selectedIds.length > 0 && (
        <div className="p-3.5 bg-purple-600 text-white rounded-xl shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center gap-2 text-xs">
            <CheckCircle2 className="w-4 h-4 text-purple-200 shrink-0" />
            <span>
              <strong>{selectedIds.length} pos hak kru</strong> dipilih dari <strong>{selectedCrewCount} personil kru</strong>. Total Transfer:{' '}
              <span className="font-mono font-bold text-sm underline ml-1">{formatRupiah(selectedTotalAmount)}</span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setSelectedIds([])}
              className="h-7 text-xs bg-purple-700 hover:bg-purple-800 text-white border-0"
            >
              Batal Pilih
            </Button>
            <Button
              size="sm"
              onClick={openPaymentModal}
              className="h-7 text-xs font-bold bg-white text-purple-900 hover:bg-purple-50 shadow-xs"
            >
              Lanjutkan Transfer via Bank ➔
            </Button>
          </div>
        </div>
      )}

      {/* TABS CONTAINER & FILTER BAR */}
      <div className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md p-4 rounded-xl border border-slate-200/80 dark:border-white/10 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-200/80 dark:border-white/10 pb-4">
          <div className="tabs-container-pill">
            <Button
              variant={activeTab === 'pending' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setActiveTab('pending')}
              className="gap-2 text-xs font-semibold"
            >
              <Clock className="h-4 w-4" />
              Tagihan Hak Kru Siap Bayar
              <Badge className="bg-primary/20 text-primary-foreground border-none text-[10px] ml-1">
                {pendingItems.length}
              </Badge>
            </Button>

            <Button
              variant={activeTab === 'grouped' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setActiveTab('grouped')}
              className="gap-2 text-xs font-semibold"
            >
              <Users className="h-4 w-4" />
              Ringkasan per Personil Kru
              <Badge className="bg-primary/20 text-primary-foreground border-none text-[10px] ml-1">
                {pendingData?.byCrew?.length || 0}
              </Badge>
            </Button>

            <Button
              variant={activeTab === 'batches' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setActiveTab('batches')}
              className="gap-2 text-xs font-semibold"
            >
              <Receipt className="h-4 w-4" />
              Riwayat Batch Transfer Bank
              <Badge className="bg-primary/20 text-primary-foreground border-none text-[10px] ml-1">
                {batches.length}
              </Badge>
            </Button>
          </div>

          {/* SEARCH INPUT */}
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                placeholder="Cari nama kru, no. SPJ, armada..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="pl-9 pr-8 h-8.5 text-xs uppercase"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => setSearchInput('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* DROPDOWN FILTERS BAR (AKTIF PADA TAB PENDING & GROUPED) */}
        {activeTab !== 'batches' && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground mr-1">
                <Filter className="h-3.5 w-3.5" />
                <span>Filter:</span>
              </div>

              <Select
                value={categoryFilter}
                onValueChange={(val) => {
                  setCategoryFilter(val);
                  setPendingPage(1);
                }}
              >
                <SelectTrigger className="w-52 h-8 text-xs">
                  <SelectValue placeholder="Semua Kategori Hak" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL" className="text-xs">Semua Kategori Hak</SelectItem>
                  <SelectItem value="TRIP_INCENTIVE" className="text-xs">⚡ Premi Ritase (53102)</SelectItem>
                  <SelectItem value="PERPAL_ALLOWANCE" className="text-xs">🏨 Uang Perpal (53101)</SelectItem>
                  <SelectItem value="CARGO_COMMISSION" className="text-xs">📦 Komisi Kargo (53104)</SelectItem>
                  <SelectItem value="MEAL_ALLOWANCE" className="text-xs">🍽️ Uang Makan (53101)</SelectItem>
                  <SelectItem value="FULL_SEAT_BONUS" className="text-xs">🎯 Bonus Full Seat (53103)</SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={crewFilter}
                onValueChange={(val) => {
                  setCrewFilter(val);
                  setPendingPage(1);
                }}
              >
                <SelectTrigger className="w-52 h-8 text-xs">
                  <SelectValue placeholder="Semua Personil Kru" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL" className="text-xs">Semua Personil Kru</SelectItem>
                  {pendingData?.byCrew?.map((c) => (
                    <SelectItem key={c.crewId} value={c.crewId} className="text-xs">
                      👤 {c.crewName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {isFilterActive && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleResetFilters}
                  className="h-8 text-xs text-muted-foreground hover:text-foreground gap-1"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset Filter
                </Button>
              )}

              <div className="flex flex-wrap items-end gap-2">
                <div className="space-y-1">
                  <Label htmlFor="crew-date-from" className="text-[11px] text-muted-foreground">Tanggal SPJ dari</Label>
                  <Input id="crew-date-from" type="date" value={dateFrom} max={dateTo || undefined} onChange={(e) => { setDateFrom(e.target.value); setPendingPage(1); setBatchPage(1); }} className="h-8 w-40 text-xs" />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="crew-date-to" className="text-[11px] text-muted-foreground">sampai</Label>
                  <Input id="crew-date-to" type="date" value={dateTo} min={dateFrom || undefined} onChange={(e) => { setDateTo(e.target.value); setPendingPage(1); setBatchPage(1); }} className="h-8 w-40 text-xs" />
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px] text-muted-foreground">Urutan tanggal SPJ</Label>
                  <Select value={sortDirection} onValueChange={(v: 'ASC' | 'DESC') => { setSortDirection(v); setPendingPage(1); setBatchPage(1); }}>
                    <SelectTrigger className="h-8 w-40 text-xs" aria-label="Urutan tanggal SPJ"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="DESC" className="text-xs">Terbaru dahulu</SelectItem>
                      <SelectItem value="ASC" className="text-xs">Terlama dahulu</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            <div className="text-xs text-muted-foreground">
              Total <strong>{totalPendingCount}</strong> pos hak kru menunggu pencairan
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 1: DAFTAR HAK KRU SIAP BAYAR (DETAILED TABLE)         */}
        {/* ========================================================= */}
        {activeTab === 'pending' && (
          <div className="border border-slate-200/80 dark:border-white/10 rounded-xl overflow-hidden bg-background">
            <Table>
              <TableHeader className="bg-slate-50 dark:bg-zinc-900/60">
                <TableRow>
                  <TableHead className="w-12 text-center">
                    <Checkbox
                      checked={allSelected}
                      onCheckedChange={toggleSelectAll}
                      aria-label="Pilih Semua"
                    />
                  </TableHead>
                  <TableHead className="text-xs font-semibold">Personil Kru</TableHead>
                  <TableHead className="text-xs font-semibold">Kategori Hak &amp; Akun COA</TableHead>
                  <TableHead className="text-xs font-semibold">Referensi SPJ &amp; Armada</TableHead>
                  <TableHead className="text-xs font-semibold">Tanggal Terbit SPJ</TableHead>
                  <TableHead className="text-xs font-semibold">Jadwal Pencairan</TableHead>
                  <TableHead className="text-xs font-semibold text-right">Nominal Hak</TableHead>
                  <TableHead className="text-xs font-semibold text-center">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableSkeletonRows rows={pendingLimit} colWidths={['w-8', 'w-36', 'w-28', 'w-28', 'w-24', 'w-24', 'w-24', 'w-20']} />
                ) : paginatedPendingItems.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-12 text-xs text-muted-foreground">
                      <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2 opacity-80" />
                      <p className="font-semibold text-foreground">
                        {isFilterActive
                          ? 'Tidak ada data hak kru yang sesuai dengan filter pencarian.'
                          : 'Seluruh hak kru telah lunas dicairkan!'}
                      </p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        {isFilterActive
                          ? 'Coba atur ulang kata kunci atau filter kategori hak kru Anda.'
                          : 'Tidak ada tagihan kompensasi kru yang menggantung.'}
                      </p>
                      {isFilterActive && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleResetFilters}
                          className="mt-3 text-xs h-7.5"
                        >
                          Reset Pencarian
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedPendingItems.map((pay) => {
                    const isSelected = selectedIds.includes(pay.id);
                    return (
                      <TableRow
                        key={pay.id}
                        className={`hover:bg-muted/30 cursor-pointer transition-colors ${
                          isSelected ? 'bg-purple-50/40 dark:bg-purple-950/20' : ''
                        }`}
                        onClick={() => toggleSelectItem(pay.id)}
                      >
                        <TableCell className="text-center" onClick={(e) => e.stopPropagation()}>
                          <Checkbox
                            checked={isSelected}
                            onCheckedChange={() => toggleSelectItem(pay.id)}
                            aria-label={`Pilih ${pay.id}`}
                          />
                        </TableCell>
                        <TableCell className="text-xs">
                          <div className="font-bold text-foreground flex items-center gap-1.5">
                            <UserCheck className="w-3.5 h-3.5 text-purple-600" />
                            <span>{pay.crew?.name || 'Kru SPJ'}</span>
                          </div>
                          {pay.crew?.phone && (
                            <span className="text-[10px] text-muted-foreground font-mono block">
                              WA: {pay.crew.phone}
                            </span>
                          )}
                        </TableCell>
                        <TableCell>{renderCategoryBadge(pay.paymentCategory)}</TableCell>
                        <TableCell className="text-xs">
                          <div className="font-mono font-semibold text-foreground">
                            {pay.spj?.spjNo || '-'}
                          </div>
                          <div className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
                            <Badge variant="outline" className="text-[9px] px-1 py-0 font-mono">
                              {pay.spj?.vehicle?.code || 'ARMADA'}
                            </Badge>
                            <span>• {pay.spj?.serviceType || 'AKAP'}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                          {pay.spj?.issuedAt
                            ? new Date(pay.spj.issuedAt).toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta' })
                            : '-'}
                        </TableCell>
                        <TableCell className="text-xs">
                          {pay.payoutTiming === 'EARLY_DISBURSEMENT' ? (
                            <Badge variant="secondary" className="text-[10px]">
                              Di Jalan (Early Payout)
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-[10px] text-muted-foreground">
                              Pasca Settlement Pool
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-xs font-mono font-bold text-right text-foreground">
                          {formatRupiah(pay.amount)}
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge
                            variant="outline"
                            className="text-[10px] font-mono border-amber-400 text-amber-700 bg-amber-50/60 dark:bg-amber-950/30"
                          >
                            ⏳ Menunggu Bayar
                          </Badge>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>

            {/* PAGINASI TAB 1 (PENDING) */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3.5 border-t border-slate-200/80 dark:border-white/10 text-xs">
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground">Baris per halaman:</span>
                <Select
                  value={String(pendingLimit)}
                  onValueChange={(val) => {
                    setPendingLimit(Number(val));
                    setPendingPage(1);
                  }}
                >
                  <SelectTrigger className="w-18 h-7.5 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="10" className="text-xs">10</SelectItem>
                    <SelectItem value="20" className="text-xs">20</SelectItem>
                    <SelectItem value="50" className="text-xs">50</SelectItem>
                    <SelectItem value="100" className="text-xs">100</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="text-muted-foreground text-center">
                Menampilkan {startPendingItem} - {endPendingItem} dari {totalPendingCount} pos hak kru
              </div>

              <div className="flex items-center gap-2">
                <span className="text-muted-foreground">
                  Halaman {pendingPage} dari {totalPendingPages}
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="icon"
                    disabled={pendingPage <= 1 || loading}
                    onClick={() => setPendingPage((p) => Math.max(1, p - 1))}
                    className="h-7.5 w-7.5"
                    title="Halaman Sebelumnya"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    disabled={pendingPage >= totalPendingPages || loading}
                    onClick={() => setPendingPage((p) => Math.min(totalPendingPages, p + 1))}
                    className="h-7.5 w-7.5"
                    title="Halaman Berikutnya"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 2: RINGKASAN PER PERSONIL KRU (GROUPED CARDS)        */}
        {/* ========================================================= */}
        {activeTab === 'grouped' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
            {!pendingData?.byCrew || pendingData.byCrew.length === 0 ? (
              <div className="col-span-3 text-center py-12 text-xs text-muted-foreground border rounded-2xl bg-white dark:bg-zinc-900">
                Tidak ada kompensasi kru yang menggantung.
              </div>
            ) : (
              pendingData.byCrew.map((c) => (
                <div
                  key={c.crewId}
                  className="p-4 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-2xs flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        <div className="p-2 rounded-xl bg-purple-50 text-purple-600 border border-purple-200 dark:bg-purple-950/40 dark:border-purple-800">
                          <Users className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-foreground">{c.crewName}</h4>
                          <span className="text-[11px] text-muted-foreground font-mono">
                            {c.phone || 'Nomor WA belum terdaftar'}
                          </span>
                        </div>
                      </div>
                      <Badge variant="secondary" className="text-xs font-mono font-bold">
                        {c.itemCount} Pos
                      </Badge>
                    </div>

                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800/60 space-y-1.5 text-xs">
                      {c.items.map((item, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between text-[11px] pb-1 border-b border-slate-200/60 dark:border-zinc-700/60 last:border-0 last:pb-0"
                        >
                          <span className="text-muted-foreground truncate max-w-[180px]">
                            {item.categoryLabel} ({item.spjNo})
                          </span>
                          <span className="font-mono font-semibold text-foreground">
                            {formatRupiah(item.amount)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-2 border-t flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-muted-foreground block">Total Hak Belum Cair:</span>
                      <span className="text-base font-bold font-mono text-purple-700 dark:text-purple-300">
                        {formatRupiah(c.totalAmount)}
                      </span>
                    </div>
                    <Button
                      size="sm"
                      onClick={() => selectAllForCrew(c.crewId)}
                      className="text-xs h-8 bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800"
                    >
                      Pilih Semua Hak Ini ➔
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 3: RIWAYAT BATCH TRANSFER BANK                        */}
        {/* ========================================================= */}
        {activeTab === 'batches' && (
          <>
          <div className="flex flex-wrap items-end gap-3 p-3 rounded-lg border border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-zinc-900/40">
            <div className="space-y-1">
              <Label htmlFor="crew-batch-date-from" className="text-[11px] text-muted-foreground">Tanggal transfer dari</Label>
              <Input id="crew-batch-date-from" type="date" value={dateFrom} max={dateTo || undefined} onChange={(e) => { setDateFrom(e.target.value); setPendingPage(1); setBatchPage(1); }} className="h-8 w-40 text-xs" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="crew-batch-date-to" className="text-[11px] text-muted-foreground">sampai</Label>
              <Input id="crew-batch-date-to" type="date" value={dateTo} min={dateFrom || undefined} onChange={(e) => { setDateTo(e.target.value); setPendingPage(1); setBatchPage(1); }} className="h-8 w-40 text-xs" />
            </div>
            <div className="space-y-1">
              <Label className="text-[11px] text-muted-foreground">Urutan tanggal transfer</Label>
              <Select value={sortDirection} onValueChange={(v: 'ASC' | 'DESC') => { setSortDirection(v); setPendingPage(1); setBatchPage(1); }}>
                <SelectTrigger className="h-8 w-40 text-xs" aria-label="Urutan tanggal transfer kru"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="DESC" className="text-xs">Terbaru dahulu</SelectItem>
                  <SelectItem value="ASC" className="text-xs">Terlama dahulu</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {(dateFrom || dateTo || sortDirection !== 'DESC') && (
              <Button variant="ghost" size="sm" onClick={resetDateFilters} className="h-8 text-xs gap-1">
                <RotateCcw className="h-3 w-3" /> Reset tanggal
              </Button>
            )}
            <div className="ml-auto text-xs text-muted-foreground pb-2">{filteredBatches.length} batch</div>
          </div>
          <div className="border border-slate-200/80 dark:border-white/10 rounded-xl overflow-hidden bg-background">
            <Table>
              <TableHeader className="bg-slate-50 dark:bg-zinc-900/60">
                <TableRow>
                  <TableHead className="text-xs font-semibold">No. Batch Transfer</TableHead>
                  <TableHead className="text-xs font-semibold">Tanggal Transfer</TableHead>
                  <TableHead className="text-xs font-semibold">Rekening Bank Pengirim</TableHead>
                  <TableHead className="text-xs font-semibold text-center">Jumlah Kru</TableHead>
                  <TableHead className="text-xs font-semibold text-center">Jumlah Pos Item</TableHead>
                  <TableHead className="text-xs font-semibold text-right">Total Nominal Ditransfer</TableHead>
                  <TableHead className="text-xs font-semibold text-center">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableSkeletonRows rows={batchLimit} colWidths={['w-28', 'w-24', 'w-36', 'w-20', 'w-20', 'w-28', 'w-20']} />
                ) : paginatedBatches.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-12 text-xs text-muted-foreground">
                      <Receipt className="w-8 h-8 text-muted-foreground/50 mx-auto mb-2" />
                      <p className="font-semibold text-foreground">
                        {debouncedSearch
                          ? 'Tidak ada batch transfer yang sesuai dengan pencarian.'
                          : 'Belum ada riwayat batch transfer bank yang diproses.'}
                      </p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        Setiap transaksi pembayaran batch akan terarsip di sini lengkap dengan voucher GL dan teks konfirmasi WA.
                      </p>
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedBatches.map((b) => (
                    <TableRow key={b.batchNo} className="hover:bg-muted/20">
                      <TableCell className="font-mono font-bold text-xs text-foreground">
                        <div>{b.batchNo}</div>
                        {b.journalNo ? (
                          <div className="flex items-center gap-1 mt-0.5">
                            <Badge variant="outline" className="text-[10px] font-mono border-blue-300 text-blue-700 dark:text-blue-300 bg-blue-50/60 dark:bg-blue-950/30 px-1 py-0 h-4">
                              📖 {b.journalNo}
                            </Badge>
                          </div>
                        ) : null}
                      </TableCell>
                      <TableCell className="text-xs font-mono text-muted-foreground">
                        {b.paidAt ? new Date(b.paidAt).toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta' }) : '-'}
                      </TableCell>
                      <TableCell className="text-xs">
                        <span className="font-semibold text-foreground block">{b.bankName}</span>
                        <span className="font-mono text-[10px] text-muted-foreground">{b.accountNumber}</span>
                      </TableCell>
                      <TableCell className="text-center text-xs font-semibold">
                        <Badge variant="outline" className="text-[10px] font-mono">
                          {b.totalCrew} Personil
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center text-xs font-semibold">
                        <Badge variant="secondary" className="text-[10px] font-mono">
                          {b.totalItems} Pos
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs font-mono font-bold text-right text-emerald-600 dark:text-emerald-400">
                        {formatRupiah(b.totalAmount)}
                      </TableCell>
                      <TableCell className="text-center">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleOpenBatchDetail(b.batchNo)}
                          className="h-7 text-xs gap-1 text-purple-600 hover:text-purple-700 hover:bg-purple-50 dark:hover:bg-purple-950/30 font-semibold"
                        >
                          <span>Rincian &amp; WA</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>

            {/* PAGINASI TAB 3 (BATCHES) */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3.5 border-t border-slate-200/80 dark:border-white/10 text-xs">
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground">Baris per halaman:</span>
                <Select
                  value={String(batchLimit)}
                  onValueChange={(val) => {
                    setBatchLimit(Number(val));
                    setBatchPage(1);
                  }}
                >
                  <SelectTrigger className="w-18 h-7.5 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="10" className="text-xs">10</SelectItem>
                    <SelectItem value="20" className="text-xs">20</SelectItem>
                    <SelectItem value="50" className="text-xs">50</SelectItem>
                    <SelectItem value="100" className="text-xs">100</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="text-muted-foreground text-center">
                Menampilkan {startBatchItem} - {endBatchItem} dari {totalBatchCount} batch transfer
              </div>

              <div className="flex items-center gap-2">
                <span className="text-muted-foreground">
                  Halaman {batchPage} dari {totalBatchPages}
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="icon"
                    disabled={batchPage <= 1 || loading}
                    onClick={() => setBatchPage((p) => Math.max(1, p - 1))}
                    className="h-7.5 w-7.5"
                    title="Halaman Sebelumnya"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    disabled={batchPage >= totalBatchPages || loading}
                    onClick={() => setBatchPage((p) => Math.min(totalBatchPages, p + 1))}
                    className="h-7.5 w-7.5"
                    title="Halaman Berikutnya"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
          </>
        )}
      </div>

      {/* ========================================================= */}
      {/* MODAL 1: EKSEKUSI TRANSFER BANK BATCH                     */}
      {/* ========================================================= */}
      <Dialog open={paymentModalOpen} onOpenChange={setPaymentModalOpen}>
        <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto p-6">
          <DialogHeader className="border-b pb-3">
            <DialogTitle className="text-lg font-bold flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-purple-600" />
              <span>Eksekusi Transfer Bank Kompensasi Kru</span>
            </DialogTitle>
            <p className="text-xs text-muted-foreground">
              Membayarkan hak kru terpilih via Transfer Bank Operasional dan memposting Jurnal GL secara otomatis.
            </p>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* RINGKASAN POS YANG AKAN DIBAYAR */}
            <div className="p-3.5 rounded-xl bg-purple-50/70 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-purple-900 dark:text-purple-200">
                <span>Ringkasan Item Terpilih:</span>
                <span className="font-mono">{selectedIds.length} Pos dari {selectedCrewCount} Personil Kru</span>
              </div>
              <div className="flex items-center justify-between border-t border-purple-200/60 dark:border-purple-800/60 pt-2">
                <span className="text-xs font-bold text-purple-950 dark:text-purple-100">
                  Total Dana Yang Ditransfer:
                </span>
                <span className="text-lg font-black font-mono text-purple-700 dark:text-purple-300">
                  {formatRupiah(selectedTotalAmount)}
                </span>
              </div>
            </div>

            {/* RINCIAN NOMINAL PER PERSONIL KRU */}
            {selectedCrewBreakdown.length > 0 && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-semibold text-muted-foreground uppercase tracking-wider px-1">
                  <span>Rincian Nominal per Kru ({selectedCrewBreakdown.length} Personil)</span>
                  <span>Nominal Transfer</span>
                </div>
                <div className="rounded-xl border border-purple-200/80 dark:border-purple-800/60 overflow-hidden bg-white dark:bg-zinc-950 shadow-2xs max-h-48 overflow-y-auto divide-y divide-purple-100 dark:divide-purple-900/30">
                  {selectedCrewBreakdown.map((crew) => (
                    <div
                      key={crew.crewId}
                      className="p-2.5 flex items-center justify-between hover:bg-purple-50/40 dark:hover:bg-purple-950/30 transition-colors"
                    >
                      <div className="space-y-0.5">
                        <div className="font-bold text-xs text-foreground flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                          <span>{crew.crewName}</span>
                        </div>
                        <div className="text-[11px] text-muted-foreground flex items-center gap-1">
                          <span className="font-semibold text-purple-700 dark:text-purple-300 bg-purple-100/60 dark:bg-purple-900/50 px-1.5 py-0.5 rounded font-mono text-[10px]">
                            {crew.itemCount} pos
                          </span>
                          <span>•</span>
                          <span className="truncate max-w-[260px]">{crew.categories.join(', ')}</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="font-mono font-bold text-xs text-purple-700 dark:text-purple-300">
                          {formatRupiah(crew.totalAmount)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* FORM INPUT DANA & BANK */}
            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-foreground block mb-1">
                  Rekening Bank / Kas Sumber Pembayaran <span className="text-red-500">*</span>
                </label>
                <Select value={selectedBankId} onValueChange={setSelectedBankId}>
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue placeholder="-- Pilih Rekening Sumber Dana (Wajib Dipilih) --" />
                  </SelectTrigger>
                  <SelectContent>
                    {bankAccounts.map((b) => (
                      <SelectItem key={b.id} value={b.id}>
                        🏦 Bank {b.bankName} - {b.accountName} ({b.accountNumberMasked || b.accountNumber}) {b.account?.code ? `[COA ${b.account.code}]` : ''}
                      </SelectItem>
                    ))}
                    {cashAccounts.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        💵 Kas {c.name} ({c.code}) {c.account?.code ? `[COA ${c.account.code}]` : ''}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {selectedBankId ? (
                  <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground mt-1.5 bg-purple-50/50 dark:bg-purple-950/30 p-2 rounded-lg border border-purple-200/60 dark:border-purple-800/60">
                    <Info className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                    <span>
                      Jurnal GL otomatis mengkredit Rekening Pengirim:{' '}
                      <strong className="text-foreground">
                        {bankAccounts.find((b) => b.id === selectedBankId)
                          ? `${bankAccounts.find((b) => b.id === selectedBankId)?.bankName} (COA ${bankAccounts.find((b) => b.id === selectedBankId)?.account?.code || '-'})`
                          : cashAccounts.find((c) => c.id === selectedBankId)
                          ? `${cashAccounts.find((c) => c.id === selectedBankId)?.name} (Kas ${cashAccounts.find((c) => c.id === selectedBankId)?.account?.code || '-'})`
                          : 'Bank/Kas Operasional'}
                      </strong>
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 text-[11px] text-amber-700 dark:text-amber-400 mt-1.5 bg-amber-50 dark:bg-amber-950/30 p-2 rounded-lg border border-amber-200 dark:border-amber-800">
                    <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span>Silakan pilih rekening bank/kas sumber dana pembayaran (misal BCA Wisata 11122 untuk charter wisata, BCA AKAP 11121 untuk AKAP).</span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-foreground block mb-1">
                    Tanggal Pembayaran / Transfer <span className="text-red-500">*</span>
                  </label>
                  <Input
                    type="date"
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    className="h-9 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="font-semibold text-foreground block mb-1">
                    No. Referensi Mutasi Bank (Opsional)
                  </label>
                  <Input
                    placeholder="Contoh: TRF-BCA-98721"
                    value={referenceNumber}
                    onChange={(e) => setReferenceNumber(e.target.value)}
                    className="h-9 text-xs font-mono uppercase"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-foreground block mb-1">
                  Catatan Transfer (Opsional)
                </label>
                <Input
                  placeholder="Contoh: Pelunasan hak ritase dan perpal kru..."
                  value={paymentNotes}
                  onChange={(e) => setPaymentNotes(e.target.value)}
                  className="h-9 text-xs"
                />
              </div>
            </div>
          </div>

          <DialogFooter className="border-t pt-3 flex items-center justify-between">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPaymentModalOpen(false)}
              disabled={submitting}
              className="text-xs"
            >
              Batal
            </Button>
            <Button
              size="sm"
              onClick={handleExecutePayment}
              disabled={submitting || !selectedBankId}
              className="text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? 'Memproses Transfer...' : 'Konfirmasi & Eksekusi Pembayaran'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ========================================================= */}
      {/* MODAL 2: DETAIL BATCH & SALIN TEMPLATE WHATSAPP           */}
      {/* ========================================================= */}
      <Dialog open={detailModalOpen} onOpenChange={setDetailModalOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto p-6">
          <DialogHeader className="border-b pb-3">
            <div className="flex items-center justify-between">
              <div>
                <DialogTitle className="text-lg font-bold flex items-center gap-2">
                  <FileCheck2 className="w-5 h-5 text-emerald-600" />
                  <span>Rincian Batch Pembayaran Kru</span>
                </DialogTitle>
                <span className="font-mono text-xs text-muted-foreground">
                  Ref: {selectedBatchDetail?.batchNo || '-'}
                </span>
              </div>
              <Badge variant="outline" className="border-emerald-300 text-emerald-700 bg-emerald-50 text-xs font-mono">
                LUNAS TERBAYAR
              </Badge>
            </div>
          </DialogHeader>

          {loadingDetail ? (
            <div className="py-12 text-center text-xs text-muted-foreground">
              Memuat rincian batch pembayaran...
            </div>
          ) : !selectedBatchDetail ? (
            <div className="py-12 text-center text-xs text-muted-foreground">
              Data batch tidak ditemukan.
            </div>
          ) : (
            <div className="space-y-4 py-2">
              {/* INFO STRIP */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 bg-slate-50 dark:bg-zinc-800/60 rounded-xl text-xs">
                <div>
                  <span className="text-[11px] text-muted-foreground block">Tanggal Transfer</span>
                  <span className="font-mono font-semibold text-foreground">
                    {selectedBatchDetail.paidAt ? new Date(selectedBatchDetail.paidAt).toLocaleDateString('id-ID') : '-'}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-muted-foreground block">Sumber Dana Bank</span>
                  <span className="font-semibold text-foreground block truncate">
                    {selectedBatchDetail.bankName}
                  </span>
                  <span className="text-[10px] text-muted-foreground font-mono truncate block">
                    {selectedBatchDetail.accountNumber}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-muted-foreground block">Total Penerima</span>
                  <span className="font-bold text-foreground block">
                    {selectedBatchDetail.totalCrew} Kru ({selectedBatchDetail.totalItems} Pos)
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-muted-foreground block">Total Ditransfer</span>
                  <span className="font-bold font-mono text-emerald-600 dark:text-emerald-400 block text-sm">
                    {formatRupiah(selectedBatchDetail.totalAmount)}
                  </span>
                </div>
              </div>

              {/* JURNAL PELUNASAN GL */}
              <div className="p-3 bg-blue-50/40 dark:bg-blue-950/20 border border-blue-200/60 dark:border-blue-900/40 rounded-xl text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  <span className="text-muted-foreground font-medium">Jurnal Pelunasan GL:</span>
                  {selectedBatchDetail.journalNo ? (
                    <Badge variant="outline" className="font-mono text-xs font-bold border-blue-400 text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60">
                      📖 {selectedBatchDetail.journalNo} ({selectedBatchDetail.journalStatus || 'POSTED'})
                    </Badge>
                  ) : selectedBatchDetail.journalId ? (
                    <span className="font-mono text-xs text-foreground font-medium">
                      ID: {selectedBatchDetail.journalId}
                    </span>
                  ) : (
                    <span className="text-muted-foreground text-xs">-</span>
                  )}
                </div>
                {selectedBatchDetail.journalNo && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      navigator.clipboard.writeText(selectedBatchDetail.journalNo!);
                      toast.success(`Nomor jurnal ${selectedBatchDetail.journalNo!} disalin!`);
                    }}
                    className="h-6 text-[11px] gap-1 px-2 text-blue-700 dark:text-blue-300 hover:bg-blue-100/60 dark:hover:bg-blue-900/40 w-fit"
                  >
                    <Copy className="w-3 h-3" /> Salin No. Jurnal
                  </Button>
                )}
              </div>

              {/* RINCIAN PER PERSONIL & TEMPLATE WHATSAPP */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                  <Send className="w-3.5 h-3.5 text-purple-600" />
                  Format Pesan Konfirmasi WhatsApp ke Masing-Masing Kru:
                </h4>

                <div className="space-y-3">
                  {selectedBatchDetail.whatsappTemplates?.map((wa, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between border-b pb-2">
                        <div className="flex items-center gap-2">
                          <UserCheck className="w-4 h-4 text-purple-600" />
                          <span className="font-bold text-foreground text-sm">{wa.crewName}</span>
                          {wa.phone && (
                            <span className="text-[11px] font-mono text-muted-foreground">
                              ({wa.phone})
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-emerald-600">
                            Rp {Number(wa.total).toLocaleString('id-ID')}
                          </span>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => copyWhatsAppText(wa.text, idx)}
                            className="h-7 text-[11px] gap-1"
                          >
                            <Copy className="w-3 h-3" />
                            {copiedWAIndex === idx ? 'Tersalin!' : 'Salin Pesan WA'}
                          </Button>
                        </div>
                      </div>

                      <pre className="p-2.5 rounded-lg bg-slate-50 dark:bg-zinc-800/60 font-mono text-[10px] text-muted-foreground whitespace-pre-wrap leading-relaxed">
                        {wa.text}
                      </pre>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="border-t pt-3">
            <Button size="sm" variant="outline" onClick={() => setDetailModalOpen(false)}>
              Tutup
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
