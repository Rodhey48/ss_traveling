import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  UtensilsCrossed,
  CheckCircle2,
  Search,
  RefreshCw,
  Send,
  Copy,
  Check,
  FileText,
  Info,
  MapPin,
  Building2,
  RotateCcw,
  BookOpen,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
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
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { RestaurantSettlementService } from '@/services/restaurant-settlement.service';
import { CashBankService } from '@/services/cash-bank.service';
import type {
  SpjMealRecord,
  RestaurantSettlementBatch,
  Restaurant,
  CashAccount,
  BankAccount,
} from '@/types';

export default function RestaurantSettlementsPage() {
  const [searchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState<'pending' | 'batches' | 'restaurants'>(
    tabParam === 'batches' ? 'batches' : tabParam === 'restaurants' ? 'restaurants' : 'pending'
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (tabParam === 'batches' || tabParam === 'restaurants' || tabParam === 'pending') {
      setActiveTab(tabParam);
    }
  }, [tabParam]);

  // Data states
  const [pendingRecords, setPendingRecords] = useState<SpjMealRecord[]>([]);
  const [batches, setBatches] = useState<RestaurantSettlementBatch[]>([]);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [cashAccounts, setCashAccounts] = useState<CashAccount[]>([]);

  // Filter states
  const [restaurantFilter, setRestaurantFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortDirection, setSortDirection] = useState<'ASC' | 'DESC'>('DESC');

  // Selection states
  const [selectedRecordIds, setSelectedRecordIds] = useState<string[]>([]);

  // Modal Bulk Transfer states
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [batchPaymentDate, setBatchPaymentDate] = useState(
    new Date().toISOString().split('T')[0],
  );
  const [batchBankAccountId, setBatchBankAccountId] = useState('');
  const [batchRefNumber, setBatchRefNumber] = useState('');
  const [batchNotes, setBatchNotes] = useState('');
  const [batchSubmitting, setBatchSubmitting] = useState(false);

  // Modal Batch Detail & WA states
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedBatchDetail, setSelectedBatchDetail] = useState<RestaurantSettlementBatch | null>(null);
  const [copiedWA, setCopiedWA] = useState(false);

  const formatRupiah = (val: number | string | undefined | null) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(Number(val) || 0);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [pendingRes, batchRes, restsRes, banksRes, cashRes] = await Promise.all([
        RestaurantSettlementService.getPendingRecords({
          restaurantId: restaurantFilter === 'ALL' ? undefined : restaurantFilter,
          search: searchQuery || undefined,
          dateFrom: dateFrom || undefined,
          dateTo: dateTo || undefined,
          sortDirection,
        }),
        RestaurantSettlementService.getBatches({
          dateFrom: dateFrom || undefined,
          dateTo: dateTo || undefined,
          sortDirection,
        }),
        RestaurantSettlementService.getRestaurants(),
        CashBankService.findAllBankAccounts(),
        CashBankService.findAllCashAccounts({ includeInactive: false }),
      ]);

      setPendingRecords(pendingRes || []);
      setBatches(batchRes || []);
      setRestaurants(restsRes || []);
      
      const banks = (banksRes.data || []).filter((b: BankAccount) => b.isActive);
      const cash = (cashRes.data || []).filter((c: CashAccount) => c.isActive);
      setBankAccounts(banks);
      setCashAccounts(cash);

      // Default payment bank: prefer BCA Ops AKAP
      if (!batchBankAccountId && banks.length > 0) {
        const preferredBank =
          banks.find((b: BankAccount) => b.accountName?.includes('AKAP') || b.code?.includes('AKAP')) ||
          banks.find((b: BankAccount) => b.bankName === 'BCA') ||
          banks[0];
        if (preferredBank) {
          setBatchBankAccountId(preferredBank.id);
        }
      }
    } catch {
      toast.error('Gagal memuat data tagihan restoran mitra.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [restaurantFilter, searchQuery, dateFrom, dateTo, sortDirection]);

  const isFilterActive = restaurantFilter !== 'ALL' || searchQuery.trim() !== '' || dateFrom !== '' || dateTo !== '' || sortDirection !== 'DESC';

  const resetDateFilters = () => {
    setDateFrom('');
    setDateTo('');
    setSortDirection('DESC');
  };

  const toggleSelectRecord = (id: string) => {
    const record = pendingRecords.find((r) => r.id === id);
    if (!record) return;

    if (selectedRecordIds.includes(id)) {
      setSelectedRecordIds((prev) => prev.filter((item) => item !== id));
      return;
    }

    // Periksa apakah sudah ada record terpilih dari restoran lain
    if (selectedRecords.length > 0) {
      const activeRestId = selectedRecords[0].restaurantId;
      const activeRestName = selectedRecords[0].restaurant?.name || 'Restoran Terpilih';
      if (record.restaurantId !== activeRestId) {
        toast.warning(
          `Pembayaran gelondongan hanya dapat dilakukan ke satu restoran per batch. Anda sedang memilih tagihan ${activeRestName}. Kosongkan pilihan terlebih dahulu atau filter per restoran.`,
        );
        return;
      }
    }

    setSelectedRecordIds((prev) => [...prev, id]);
  };

  const selectAllPending = () => {
    if (selectedRecordIds.length === pendingRecords.length && pendingRecords.length > 0) {
      setSelectedRecordIds([]);
      return;
    }

    // Jika filter ALL dan terdapat beberapa restoran dalam pendingRecords
    const uniqueRestIds = Array.from(new Set(pendingRecords.map((r) => r.restaurantId)));
    if (restaurantFilter === 'ALL' && uniqueRestIds.length > 1) {
      const firstRestId = pendingRecords[0].restaurantId;
      const firstRestName = pendingRecords[0].restaurant?.name || 'Restoran';
      const firstRestIds = pendingRecords.filter((r) => r.restaurantId === firstRestId).map((r) => r.id);
      setSelectedRecordIds(firstRestIds);
      toast.info(
        `Memilih seluruh tagihan (${firstRestIds.length} SPJ) untuk ${firstRestName}. Untuk membayar restoran lain, silakan filter per restoran atau bayar terpisah.`,
      );
      return;
    }

    setSelectedRecordIds(pendingRecords.map((r) => r.id));
  };

  const selectedRecords = pendingRecords.filter((r) => selectedRecordIds.includes(r.id));
  const selectedTotalAmount = selectedRecords.reduce((acc, r) => acc + Number(r.totalAmount || 0), 0);
  const selectedTotalCoupons = selectedRecords.reduce((acc, r) => acc + (r.actualPax || 0), 0);

  // Target restaurant for the selected batch
  const targetRestaurant =
    selectedRecords[0]?.restaurant ||
    (restaurantFilter !== 'ALL'
      ? restaurants.find((rm) => rm.id === restaurantFilter)
      : undefined);

  const handleExecuteBulkPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedRecordIds.length === 0) {
      toast.error('Pilih minimal satu SPJ untuk dibayar gelondongan.');
      return;
    }

    const distinctRestaurants = Array.from(new Set(selectedRecords.map((r) => r.restaurantId)));
    if (distinctRestaurants.length > 1) {
      toast.error('Seluruh SPJ yang dipilih harus berasal dari restoran mitra yang sama.');
      return;
    }

    if (!batchBankAccountId) {
      toast.error('Pilih rekening bank kantor sumber pembayaran.');
      return;
    }

    setBatchSubmitting(true);
    try {
      const firstRecord = selectedRecords[0];
      const restaurantId = firstRecord ? firstRecord.restaurantId : '';

      const res = await RestaurantSettlementService.createBatch({
        restaurantId,
        spjMealRecordIds: selectedRecordIds,
        paymentDate: batchPaymentDate,
        bankAccountId: batchBankAccountId,
        referenceNumber: batchRefNumber,
        notes: batchNotes,
      });

      toast.success(
        `Pembayaran gelondongan ${res.batchNo} berhasil dieksekusi! Jurnal pelunasan utang 21101 otomatis terposting.`,
      );
      setBatchModalOpen(false);
      setSelectedRecordIds([]);
      setBatchRefNumber('');
      setBatchNotes('');
      loadData();
    } catch (err: any) {
      const msg = err.response?.data?.message || '';
      if (msg.includes('sudah pernah diposting')) {
        toast.info('Transaksi telah tercatat di pembukuan. Memperbarui status tagihan...');
        setBatchModalOpen(false);
        setSelectedRecordIds([]);
        loadData();
      } else {
        toast.error(msg || 'Gagal memproses pembayaran gelondongan restoran.');
      }
    } finally {
      setBatchSubmitting(false);
    }
  };

  const openBatchDetail = async (batchId: string) => {
    try {
      const detail = await RestaurantSettlementService.getBatchDetail(batchId);
      setSelectedBatchDetail(detail);
      setDetailModalOpen(true);
      setCopiedWA(false);
    } catch {
      toast.error('Gagal mengambil rincian batch restoran.');
    }
  };

  const copyToClipboard = (text?: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedWA(true);
    toast.success('Rincian format WhatsApp berhasil disalin ke clipboard!');
    setTimeout(() => setCopiedWA(false), 3000);
  };

  return (
    <div className="p-6 space-y-6 max-w-full">
      {/* Header Halaman */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
              <span className="p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                <UtensilsCrossed className="w-6 h-6" />
              </span>
              Tagihan Restoran Servis Makan Penumpang
            </h1>
            <Badge variant="outline" className="font-mono text-xs border-amber-500/50 text-amber-700 dark:text-amber-300 bg-amber-50/50">
              Mitra Rumah Makan Jalur AKAP
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Rekapitulasi snapshot kewajiban servis makan kupon penumpang atas SPJ bus (Beban 51102) dan eksekusi transfer bank gelondongan (Pelunasan Utang 21101).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={loadData}
            disabled={loading}
            className="h-8 text-xs font-medium border-slate-300 dark:border-zinc-700 gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh Data
          </Button>
        </div>
      </div>

      {/* Tabs Navigasi */}
      <Tabs value={activeTab} onValueChange={(val: any) => setActiveTab(val)} className="space-y-4">
        <TabsList className="bg-muted/60 p-1 border border-border/60">
          <TabsTrigger value="pending" className="text-xs font-semibold gap-1.5">
            <UtensilsCrossed className="w-3.5 h-3.5" />
            Tagihan Siap Bayar Gelondongan ({pendingRecords.length} SPJ)
          </TabsTrigger>
          <TabsTrigger value="batches" className="text-xs font-semibold gap-1.5">
            <FileText className="w-3.5 h-3.5" />
            Riwayat Pembayaran Gelondongan ({batches.length} Batch)
          </TabsTrigger>
          <TabsTrigger value="restaurants" className="text-xs font-semibold gap-1.5">
            <Building2 className="w-3.5 h-3.5" />
            Daftar Restoran Mitra Resmi ({restaurants.length} Restoran)
          </TabsTrigger>
        </TabsList>

        {/* ========================================================= */}
        {/* TAB 1: TAGIHAN SIAP BAYAR GELONDONGAN (OUTSTANDING SPJ)   */}
        {/* ========================================================= */}
        <TabsContent value="pending" className="space-y-4">
          {/* Dynamic Filter Bar */}
          <Card className="border border-slate-200/80 dark:border-white/10 shadow-2xs">
            <CardContent className="p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5 flex-1">
                {/* Filter Restoran */}
                <div className="flex items-center gap-1.5 min-w-56">
                  <UtensilsCrossed className="w-4 h-4 text-amber-500 shrink-0" />
                  <Select value={restaurantFilter} onValueChange={setRestaurantFilter}>
                    <SelectTrigger className="h-8.5 text-xs">
                      <SelectValue placeholder="Pilih Restoran Mitra" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL" className="text-xs font-semibold">
                        Semua Restoran Mitra
                      </SelectItem>
                      {restaurants.map((rm) => (
                        <SelectItem key={rm.id} value={rm.id} className="text-xs">
                          [{rm.code}] {rm.name} ({rm.city})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Search Bar */}
                <div className="relative w-full sm:w-60">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-muted-foreground" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari No. SPJ / Plat Bus / Restoran..."
                    className="pl-8 h-8.5 text-xs font-normal"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <span className="whitespace-nowrap">Terbit SPJ dari</span>
                    <Input type="date" aria-label="Tanggal terbit SPJ mulai" value={dateFrom} max={dateTo || undefined} onChange={(e) => setDateFrom(e.target.value)} className="h-8.5 w-36 text-xs" />
                  </label>
                  <label className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <span className="whitespace-nowrap">sampai</span>
                    <Input type="date" aria-label="Tanggal terbit SPJ sampai" value={dateTo} min={dateFrom || undefined} onChange={(e) => setDateTo(e.target.value)} className="h-8.5 w-36 text-xs" />
                  </label>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-muted-foreground whitespace-nowrap">Urutkan</span>
                  <Select value={sortDirection} onValueChange={(v: 'ASC' | 'DESC') => setSortDirection(v)}>
                    <SelectTrigger className="h-8.5 w-36 text-xs" aria-label="Urutan tanggal terbit SPJ"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="DESC" className="text-xs">Terbaru dahulu</SelectItem>
                      <SelectItem value="ASC" className="text-xs">Terlama dahulu</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {isFilterActive && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setRestaurantFilter('ALL');
                      setSearchQuery('');
                      resetDateFilters();
                    }}
                    className="h-8.5 px-2.5 text-xs text-muted-foreground hover:text-foreground gap-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Reset Filter
                  </Button>
                )}
              </div>

              <div className="text-xs text-muted-foreground font-medium self-end sm:self-center">
                Menampilkan <strong className="text-foreground">{pendingRecords.length}</strong> SPJ siap bayar
              </div>
            </CardContent>
          </Card>

          {/* Tabel Pending Records */}
          <Card className="border border-slate-200/80 dark:border-white/10 shadow-2xs overflow-hidden">
            <CardHeader className="p-4 pb-2 border-b border-border/50 bg-slate-50/50 dark:bg-zinc-900/30 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  Daftar Tagihan Kupon Makan SPJ Belum Ditransfer
                </CardTitle>
                <CardDescription className="text-xs text-muted-foreground">
                  Centang beberapa SPJ dari restoran yang sama untuk diproses ke dalam satu kali transfer bank gelondongan.
                </CardDescription>
              </div>

              {pendingRecords.length > 0 && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={selectAllPending}
                  className="h-7 text-[11px] font-medium border-slate-300 dark:border-zinc-700"
                >
                  {selectedRecordIds.length === pendingRecords.length ? 'Batal Pilih Semua' : 'Pilih Semua'}
                </Button>
              )}
            </CardHeader>

            <CardContent className="p-0">
              <Table>
                <TableHeader className="bg-slate-50 dark:bg-zinc-900/60">
                  <TableRow>
                    <TableHead className="w-10 text-center sticky left-0 z-20 bg-slate-50 dark:bg-zinc-900">Pilih</TableHead>
                    <TableHead className="text-xs font-semibold sticky left-10 z-20 bg-slate-50 dark:bg-zinc-900 min-w-44 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.08)]">No. SPJ &amp; Bus</TableHead>
                    <TableHead className="text-xs font-semibold min-w-32">Tanggal Terbit SPJ</TableHead>
                    <TableHead className="text-xs font-semibold">Rute Perjalanan</TableHead>
                    <TableHead className="text-xs font-semibold">Restoran Mitra Singgah</TableHead>
                    <TableHead className="text-xs font-semibold text-center">Manifes Pax</TableHead>
                    <TableHead className="text-xs font-semibold text-center">Kupon Riil</TableHead>
                    <TableHead className="text-xs font-semibold text-right">Tarif / Pax</TableHead>
                    <TableHead className="text-xs font-semibold text-right">Total Tagihan (21101)</TableHead>
                    <TableHead className="text-xs font-semibold">Catatan Selisih</TableHead>
                    <TableHead className="text-xs font-semibold text-center">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={11} className="text-center py-10 text-xs text-muted-foreground">
                        <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-primary" />
                        Memuat daftar tagihan restoran mitra...
                      </TableCell>
                    </TableRow>
                  ) : pendingRecords.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={11} className="text-center py-12 text-xs text-muted-foreground">
                        🎉 Tidak ada tagihan kupon makan yang tertunda. Seluruh kupon SPJ telah lunas ditransfer gelondongan.
                      </TableCell>
                    </TableRow>
                  ) : (
                    pendingRecords.map((record) => {
                      const isSelected = selectedRecordIds.includes(record.id);
                      return (
                        <TableRow
                          key={record.id}
                          onClick={() => toggleSelectRecord(record.id)}
                          className={`cursor-pointer transition-colors ${
                            isSelected
                              ? 'bg-amber-50/80 dark:bg-amber-950/30'
                              : 'hover:bg-muted/20'
                          }`}
                        >
                          <TableCell
                            className={`text-center sticky left-0 z-10 ${
                              isSelected
                                ? 'bg-amber-50/95 dark:bg-amber-950/95'
                                : 'bg-white dark:bg-zinc-950'
                            }`}
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              role="checkbox"
                              aria-checked={isSelected}
                              aria-label={`Pilih tagihan kupon makan SPJ ${record.spj?.spjNo || 'SPJ'}`}
                              onClick={() => toggleSelectRecord(record.id)}
                              onKeyDown={(e) => {
                                if (e.key === ' ' || e.key === 'Enter') {
                                  e.preventDefault();
                                  toggleSelectRecord(record.id);
                                }
                              }}
                              className={`w-4 h-4 rounded mx-auto flex items-center justify-center border cursor-pointer transition-colors focus:outline-hidden focus:ring-2 focus:ring-amber-500 focus:ring-offset-1 ${
                                isSelected
                                  ? 'bg-amber-600 border-amber-600 text-white'
                                  : 'border-slate-300 dark:border-zinc-700 bg-background hover:border-amber-400'
                              }`}
                            >
                              {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                            </button>
                          </TableCell>
                          <TableCell
                            className={`text-xs sticky left-10 z-10 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.08)] ${
                              isSelected
                                ? 'bg-amber-50/95 dark:bg-amber-950/95'
                                : 'bg-white dark:bg-zinc-950'
                            }`}
                          >
                            <span className="font-bold font-mono text-foreground block">
                              {record.spj?.spjNo || 'SPJ'}
                            </span>
                            <span className="text-[11px] text-muted-foreground font-mono block">
                              🚌 {record.spj?.vehicle?.plateNumber || 'Armada'} ({record.spj?.vehicle?.nickname || record.spj?.vehicle?.bodyModel || 'Bus'})
                            </span>
                            {record.journalId && (
                              <Badge
                                variant="outline"
                                className="font-mono text-[9px] mt-1 py-0 px-1 border-blue-300 text-blue-700 bg-blue-50/70 dark:bg-blue-950/40 dark:text-blue-300 flex items-center gap-1 w-fit"
                              >
                                <span>📖</span> Akrual GL
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                            {record.spj?.issuedAt
                              ? new Date(record.spj.issuedAt).toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta' })
                              : '-'}
                          </TableCell>
                          <TableCell className="text-xs font-medium">
                            {record.spjLeg ? (
                              <span>
                                {record.spjLeg.origin} ➔ {record.spjLeg.destination}
                              </span>
                            ) : (
                              <span className="text-muted-foreground">Rute SPJ</span>
                            )}
                          </TableCell>
                          <TableCell className="text-xs font-semibold text-foreground">
                            🍽️ {record.restaurant?.name || 'Restoran Mitra'} ({record.restaurant?.city || '-'})
                          </TableCell>
                          <TableCell className="text-xs text-center font-mono text-muted-foreground">
                            {record.manifestPax} Pax
                          </TableCell>
                          <TableCell className="text-xs text-center font-mono font-bold text-emerald-600 dark:text-emerald-400">
                            {record.actualPax} Kupon
                          </TableCell>
                          <TableCell className="text-xs font-mono text-right text-muted-foreground">
                            {formatRupiah(record.ratePerPax)}
                          </TableCell>
                          <TableCell className="text-xs font-mono font-bold text-right text-amber-700 dark:text-amber-300">
                            {formatRupiah(record.totalAmount)}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground max-w-[150px] truncate">
                            {record.discrepancyNotes || '-'}
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge variant="outline" className="text-[10px] border-amber-400 text-amber-700 dark:text-amber-300 bg-amber-50/50 font-medium">
                              Belum Ditransfer
                            </Badge>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Sticky Bottom Bar Pilihan Gelondongan */}
          {selectedRecordIds.length > 0 && (
            <div className="fixed bottom-6 left-1/2 -translate-x-1/2 w-[90%] max-w-4xl z-40 bg-background/95 backdrop-blur-md border border-amber-500/50 rounded-2xl shadow-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 animate-in fade-in slide-in-from-bottom-4">
              <div className="flex items-center gap-3">
                <span className="p-2 rounded-xl bg-amber-500/10 text-amber-600">
                  <UtensilsCrossed className="w-5 h-5" />
                </span>
                <div>
                  <div className="text-xs font-bold text-foreground flex items-center gap-2">
                    <span>Terpilih {selectedRecordIds.length} SPJ</span>
                    <span className="text-muted-foreground">({selectedTotalCoupons} Kupon Makan)</span>
                    {targetRestaurant && (
                      <Badge variant="outline" className="text-[10px] font-semibold border-amber-400 text-amber-700 dark:text-amber-300">
                        Mitra: {targetRestaurant.name}
                      </Badge>
                    )}
                  </div>
                  <div className="text-sm font-mono font-extrabold text-amber-600 dark:text-amber-400">
                    Total Transfer Gelondongan: {formatRupiah(selectedTotalAmount)}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setSelectedRecordIds([])}
                  className="h-8 text-xs font-medium border-slate-300 dark:border-zinc-700"
                >
                  Batal
                </Button>
                <Button
                  size="sm"
                  onClick={() => setBatchModalOpen(true)}
                  className="h-8 text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white shadow-xs gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" /> Bayar Tagihan Restoran Terpilih
                </Button>
              </div>
            </div>
          )}
        </TabsContent>

        {/* ========================================================= */}
        {/* TAB 2: RIWAYAT PEMBAYARAN GELONDONGAN (BATCHES)           */}
        {/* ========================================================= */}
        <TabsContent value="batches" className="space-y-4">
          <Card className="border border-slate-200/80 dark:border-white/10 shadow-2xs">
            <CardContent className="p-4 flex flex-col sm:flex-row sm:items-end gap-3">
              <div className="space-y-1">
                <Label htmlFor="restaurant-batch-date-from" className="text-[11px] text-muted-foreground">Tanggal transfer dari</Label>
                <Input id="restaurant-batch-date-from" type="date" value={dateFrom} max={dateTo || undefined} onChange={(e) => setDateFrom(e.target.value)} className="h-8.5 w-44 text-xs" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="restaurant-batch-date-to" className="text-[11px] text-muted-foreground">sampai</Label>
                <Input id="restaurant-batch-date-to" type="date" value={dateTo} min={dateFrom || undefined} onChange={(e) => setDateTo(e.target.value)} className="h-8.5 w-44 text-xs" />
              </div>
              <div className="space-y-1">
                <Label className="text-[11px] text-muted-foreground">Urutan tanggal transfer</Label>
                <Select value={sortDirection} onValueChange={(v: 'ASC' | 'DESC') => setSortDirection(v)}>
                  <SelectTrigger className="h-8.5 w-44 text-xs" aria-label="Urutan tanggal transfer"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="DESC" className="text-xs">Terbaru dahulu</SelectItem>
                    <SelectItem value="ASC" className="text-xs">Terlama dahulu</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {(dateFrom || dateTo || sortDirection !== 'DESC') && (
                <Button variant="ghost" size="sm" onClick={resetDateFilters} className="h-8.5 text-xs gap-1">
                  <RotateCcw className="w-3.5 h-3.5" /> Reset tanggal
                </Button>
              )}
              <div className="sm:ml-auto text-xs text-muted-foreground sm:pb-2">{batches.length} batch</div>
            </CardContent>
          </Card>
          <Card className="border border-slate-200/80 dark:border-white/10 shadow-2xs overflow-hidden">
            <CardHeader className="p-4 pb-2 border-b border-border/50 bg-slate-50/50 dark:bg-zinc-900/30">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                Riwayat Pembayaran Gelondongan Restoran yang Telah Ditransfer
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Setiap batch transfer bank terhubung ke buku besar (Pelunasan Utang 21101) dan dilengkapi format laporan remitan WhatsApp.
              </CardDescription>
            </CardHeader>

            <CardContent className="p-0">
              <Table>
                <TableHeader className="bg-slate-50 dark:bg-zinc-900/60">
                  <TableRow>
                    <TableHead className="text-xs font-semibold">Nomor Batch</TableHead>
                    <TableHead className="text-xs font-semibold">Tanggal Transfer</TableHead>
                    <TableHead className="text-xs font-semibold min-w-48">Restoran Mitra Penerima</TableHead>
                    <TableHead className="text-xs font-semibold">Rekening Asal Kantor</TableHead>
                    <TableHead className="text-xs font-semibold">Ref Transfer</TableHead>
                    <TableHead className="text-xs font-semibold text-center">Volume SPJ / Kupon</TableHead>
                    <TableHead className="text-xs font-semibold text-right">Total Transfer</TableHead>
                    <TableHead className="text-xs font-semibold text-center">Status</TableHead>
                    <TableHead className="text-xs font-semibold text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {batches.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={9} className="text-center py-10 text-xs text-muted-foreground">
                        Belum ada riwayat pembayaran transfer gelondongan restoran.
                      </TableCell>
                    </TableRow>
                  ) : (
                    batches.map((batch) => (
                      <TableRow key={batch.id} className="hover:bg-muted/20">
                        <TableCell className="text-xs font-bold font-mono text-foreground">
                          <div>{batch.batchNo}</div>
                          {batch.journal?.journalNo ? (
                            <div className="flex items-center gap-1 mt-0.5">
                              <Badge variant="outline" className="text-[10px] font-mono border-blue-300 text-blue-700 dark:text-blue-300 bg-blue-50/60 dark:bg-blue-950/30 px-1 py-0 h-4">
                                📖 {batch.journal.journalNo}
                              </Badge>
                            </div>
                          ) : batch.journalId ? (
                            <div className="text-[10px] text-muted-foreground font-mono mt-0.5">
                              JV: {batch.journalId.slice(0, 8)}...
                            </div>
                          ) : null}
                        </TableCell>
                        <TableCell className="text-xs font-mono text-muted-foreground">
                          {batch.paymentDate}
                        </TableCell>
                        <TableCell className="text-xs font-medium text-foreground">
                          🍽️ {batch.restaurantName || 'Restoran'}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          🏦 {batch.bankAccount?.name || 'Bank BCA'}
                        </TableCell>
                        <TableCell className="text-xs font-mono text-muted-foreground">
                          {batch.referenceNumber || '-'}
                        </TableCell>
                        <TableCell className="text-xs text-center font-mono font-semibold">
                          {batch.totalSpjs} SPJ ({batch.totalCoupons} Kupon)
                        </TableCell>
                        <TableCell className="text-xs font-mono font-bold text-right text-emerald-600 dark:text-emerald-400">
                          {formatRupiah(batch.totalAmount)}
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant="default" className="text-[10px] bg-emerald-600 font-semibold gap-1">
                            <CheckCircle2 className="w-3 h-3" /> Lunas Terposting
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openBatchDetail(batch.id)}
                            className="h-7 text-[11px] font-medium border-slate-300 dark:border-zinc-700 gap-1 hover:bg-slate-100 dark:hover:bg-zinc-800"
                          >
                            👁️ Rincian &amp; WA
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ========================================================= */}
        {/* TAB 3: DAFTAR RESTORAN MITRA RESMI                        */}
        {/* ========================================================= */}
        <TabsContent value="restaurants" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {restaurants.map((rm) => (
              <Card key={rm.id} className="border border-slate-200/80 dark:border-white/10 shadow-2xs">
                <CardHeader className="p-4 pb-2 border-b border-border/50 bg-slate-50/50 dark:bg-zinc-900/30">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-bold flex items-center gap-2">
                      <UtensilsCrossed className="w-4 h-4 text-amber-600" />
                      {rm.name}
                    </CardTitle>
                    <Badge variant="outline" className="text-[10px] font-mono">
                      {rm.code}
                    </Badge>
                  </div>
                  <CardDescription className="text-xs text-muted-foreground flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" /> {rm.city}
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-4 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Tarif per Kupon:</span>
                    <span className="font-mono font-bold text-sm text-foreground">
                      {formatRupiah(rm.ratePerPax)} / Pax
                    </span>
                  </div>

                  <div className="p-2.5 rounded-xl bg-amber-500/5 border border-amber-500/20 space-y-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300 block">
                      Rekening Penerima Transfer:
                    </span>
                    {rm.bankName ? (
                      <div className="font-mono font-semibold text-foreground">
                        🏦 {rm.bankName} - {rm.bankAccountNumber}
                        <div className="text-[11px] text-muted-foreground font-sans">
                          A.N. {rm.bankAccountName || rm.name}
                        </div>
                      </div>
                    ) : (
                      <span className="text-muted-foreground italic text-[11px]">
                        Belum diset rekening bank
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1 border-t border-border/40">
                    <span className="text-muted-foreground">Kontak PIC:</span>
                    <span className="font-semibold text-foreground">
                      {rm.contactPerson || '-'} {rm.phone ? `(${rm.phone})` : ''}
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      {/* ========================================================= */}
      {/* MODAL 1: EKSEKUSI PEMBAYARAN RESTORAN (BULK TRANSFER)     */}
      {/* ========================================================= */}
      <Dialog open={batchModalOpen} onOpenChange={setBatchModalOpen}>
        <DialogContent className="max-w-xl bg-background border border-border/70 rounded-2xl shadow-xl p-0 overflow-hidden max-h-[90vh] flex flex-col">
          <DialogHeader className="p-5 pb-3 border-b border-border/50 bg-amber-50/50 dark:bg-amber-950/20">
            <DialogTitle className="text-base font-bold flex items-center gap-2 text-foreground">
              <Send className="w-5 h-5 text-amber-600 dark:text-amber-400" />
              Pembayaran Gelondongan Servis Makan Restoran Mitra via Bank
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Pelunasan utang servis prasmanan penumpang ({selectedRecordIds.length} SPJ terpilih) melalui mutasi transfer bank kantor pusat.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleExecuteBulkPayment} className="p-5 space-y-4 overflow-y-auto flex-1">
            {/* Box Info Penerima Restoran */}
            {targetRestaurant && (
              <div className="p-3.5 bg-amber-500/10 border border-amber-500/20 rounded-xl space-y-2 text-xs">
                <div className="flex items-center justify-between font-bold">
                  <span className="text-amber-800 dark:text-amber-300">
                    Penerima Transfer: {targetRestaurant.name}
                  </span>
                  <Badge variant="outline" className="border-amber-400 font-mono text-[10px]">
                    {targetRestaurant.code}
                  </Badge>
                </div>
                {targetRestaurant.bankName && (
                  <div className="p-2.5 bg-white dark:bg-zinc-900 rounded-lg border border-amber-500/20 flex items-center justify-between">
                    <div>
                      <span className="text-[11px] text-muted-foreground block">Rekening Bank Tujuan:</span>
                      <span className="font-mono font-bold text-foreground">
                        {targetRestaurant.bankName} - {targetRestaurant.bankAccountNumber}
                      </span>{' '}
                      <span className="text-muted-foreground">
                        (A.N. {targetRestaurant.bankAccountName || targetRestaurant.name})
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Box Ringkasan Nilai Transfer */}
            <div className="p-3.5 bg-amber-500/10 border border-amber-200 dark:border-amber-800/40 rounded-xl space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground font-medium">Volume Kupon Terpilih:</span>
                <span className="font-mono font-bold text-foreground">
                  {selectedRecordIds.length} SPJ ({selectedTotalCoupons} Kupon Makan)
                </span>
              </div>
              <div className="flex items-center justify-between text-xs pt-1 border-t border-amber-200/50">
                <span className="text-foreground font-semibold">Total Nominal Ditransfer:</span>
                <span className="font-mono font-extrabold text-base text-amber-700 dark:text-amber-300">
                  {formatRupiah(selectedTotalAmount)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-foreground">
                  Tanggal Transfer Bank <span className="text-destructive">*</span>
                </Label>
                <Input
                  type="date"
                  value={batchPaymentDate}
                  onChange={(e) => setBatchPaymentDate(e.target.value)}
                  className="h-9 text-xs font-mono font-semibold"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-foreground">
                  No. Referensi Transfer Bank
                </Label>
                <Input
                  value={batchRefNumber}
                  onChange={(e) => setBatchRefNumber(e.target.value)}
                  placeholder="Contoh: TRF-RESTO-BCA-202611-01"
                  className="h-9 text-xs font-mono"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                Rekening Bank Kantor Pembayar <span className="text-destructive">*</span>
              </Label>
              <Select value={batchBankAccountId} onValueChange={setBatchBankAccountId} required>
                <SelectTrigger className="h-9 text-xs font-normal">
                  <SelectValue placeholder="Pilih Rekening Bank (BCA / Mandiri)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel className="text-[11px] font-bold text-muted-foreground bg-muted/40 py-1 px-2">
                      Rekening Bank Perusahaan
                    </SelectLabel>
                    {bankAccounts.map((b) => (
                      <SelectItem key={b.id} value={b.id} className="text-xs font-normal">
                        🏦 {b.bankName} - {b.accountName} ({b.accountNumberMasked})
                      </SelectItem>
                    ))}
                  </SelectGroup>
                  {cashAccounts.length > 0 && (
                    <SelectGroup>
                      <SelectLabel className="text-[11px] font-bold text-muted-foreground bg-muted/40 py-1 px-2">
                        Kas Operasional Pool / Kantor
                      </SelectLabel>
                      {cashAccounts.map((c) => (
                        <SelectItem key={c.id} value={c.id} className="text-xs font-normal">
                          💵 {c.name} ({c.code})
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">Catatan Tambahan Transfer</Label>
              <Textarea
                value={batchNotes}
                onChange={(e) => setBatchNotes(e.target.value)}
                placeholder="Contoh: Pelunasan kupon makan minggu ke-1 November 2026..."
                className="text-xs resize-none h-16 font-normal"
              />
            </div>

            {/* Info Akuntansi Otomatis */}
            <div className="p-3 bg-muted/20 border border-border/60 rounded-xl flex items-start gap-2.5 text-xs text-muted-foreground leading-relaxed">
              <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
              <div>
                <strong className="text-foreground">Dampak Jurnal Akuntansi:</strong> Transaksi ini akan mendebit akun <code className="font-mono text-foreground font-semibold">21101 — Utang Usaha Vendor Restoran Mitra</code> dan mengkredit rekening bank. Seluruh {selectedRecordIds.length} SPJ akan langsung berstatus <strong className="text-emerald-600">LUNAS</strong>.
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-border/50">
              <Button type="button" variant="outline" size="sm" onClick={() => setBatchModalOpen(false)}>
                Batal
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={batchSubmitting}
                className="font-semibold bg-amber-600 hover:bg-amber-700 text-white shadow-2xs gap-1.5"
              >
                {batchSubmitting ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Memproses...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" /> Eksekusi Transfer Gelondongan
                  </>
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ========================================================= */}
      {/* MODAL 2: RINCIAN BATCH & SALIN FORMAT WHATSAPP            */}
      {/* ========================================================= */}
      <Dialog open={detailModalOpen} onOpenChange={setDetailModalOpen}>
        <DialogContent className="max-w-2xl bg-background border border-border/70 rounded-2xl shadow-xl p-0 overflow-hidden max-h-[90vh] flex flex-col">
          <DialogHeader className="p-5 pb-3 border-b border-border/50 bg-slate-50/50 dark:bg-zinc-900/30">
            <div className="flex items-center justify-between">
              <div>
                <DialogTitle className="text-base font-bold flex items-center gap-2 text-foreground">
                  <FileText className="w-5 h-5 text-primary" />
                  Rincian Batch #{selectedBatchDetail?.batchNo}
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  Rincian kupon SPJ yang dilunasi dan format teks ringkasan untuk pemilik rumah makan mitra.
                </DialogDescription>
              </div>
              <Badge variant="default" className="text-[10px] bg-emerald-600 font-semibold gap-1">
                <CheckCircle2 className="w-3 h-3" /> Lunas Terposting
              </Badge>
            </div>
          </DialogHeader>

          <div className="p-5 overflow-y-auto space-y-4 flex-1">
            {/* Ringkasan Header Batch */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3.5 bg-muted/20 border border-border/60 rounded-xl text-xs">
              <div>
                <span className="text-muted-foreground block text-[11px]">Tanggal Transfer:</span>
                <span className="font-mono font-semibold text-foreground">{selectedBatchDetail?.paymentDate}</span>
              </div>
              <div>
                <span className="text-muted-foreground block text-[11px]">Restoran Mitra:</span>
                <span className="font-semibold text-foreground">{selectedBatchDetail?.restaurantName}</span>
              </div>
              <div>
                <span className="text-muted-foreground block text-[11px]">Rekening Asal Bank:</span>
                <span className="text-foreground">{selectedBatchDetail?.bankAccount?.name || 'Bank Kantor'}</span>
              </div>
              <div>
                <span className="text-muted-foreground block text-[11px]">Total Ditransfer:</span>
                <span className="font-mono font-bold text-amber-700 dark:text-amber-300">
                  {formatRupiah(selectedBatchDetail?.totalAmount)}
                </span>
              </div>
            </div>

            {/* Jurnal Pelunasan GL */}
            <div className="p-3 bg-blue-50/40 dark:bg-blue-950/20 border border-blue-200/60 dark:border-blue-900/40 rounded-xl text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                <span className="text-muted-foreground font-medium">Jurnal Pelunasan GL:</span>
                {selectedBatchDetail?.journal?.journalNo ? (
                  <Badge variant="outline" className="font-mono text-xs font-bold border-blue-400 text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60">
                    📖 {selectedBatchDetail.journal.journalNo} ({selectedBatchDetail.journal.status})
                  </Badge>
                ) : selectedBatchDetail?.journalId ? (
                  <span className="font-mono text-xs text-foreground font-medium">
                    ID: {selectedBatchDetail.journalId}
                  </span>
                ) : (
                  <span className="text-muted-foreground text-xs">-</span>
                )}
              </div>
              {selectedBatchDetail?.journal?.journalNo && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    navigator.clipboard.writeText(selectedBatchDetail.journal!.journalNo);
                    toast.success(`Nomor jurnal ${selectedBatchDetail.journal!.journalNo} disalin!`);
                  }}
                  className="h-6 text-[11px] gap-1 px-2 text-blue-700 dark:text-blue-300 hover:bg-blue-100/60 dark:hover:bg-blue-900/40 w-fit"
                >
                  <Copy className="w-3 h-3" /> Salin No. Jurnal
                </Button>
              )}
            </div>

            {/* Kotak Format Teks WhatsApp Siap Kirim */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <Send className="w-3.5 h-3.5 text-emerald-600" /> Format Pesan WhatsApp ke Restoran:
                </Label>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => copyToClipboard(selectedBatchDetail?.whatsappRemittanceText)}
                  className="h-7 text-[11px] font-medium border-emerald-500/60 text-emerald-700 dark:text-emerald-300 gap-1 bg-emerald-50/50 dark:bg-emerald-950/20 hover:bg-emerald-100"
                >
                  {copiedWA ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" /> Tersalin!
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> Salin Teks WA
                    </>
                  )}
                </Button>
              </div>
              <pre className="p-3.5 bg-slate-900 text-slate-100 text-xs font-mono rounded-xl overflow-x-auto whitespace-pre-wrap leading-relaxed max-h-48 border border-slate-800">
                {selectedBatchDetail?.whatsappRemittanceText || 'Memuat teks...'}
              </pre>
            </div>

            {/* Tabel Rincian SPJ dalam Batch */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                Rincian Kupon Makan SPJ dalam Batch Ini ({selectedBatchDetail?.items?.length || 0} SPJ):
              </Label>
              <div className="border border-border/60 rounded-xl overflow-hidden bg-background">
                <Table>
                  <TableHeader className="bg-slate-50 dark:bg-zinc-900/60">
                    <TableRow>
                      <TableHead className="text-[11px] font-semibold">No. SPJ &amp; Bus</TableHead>
                      <TableHead className="text-[11px] font-semibold">Rute</TableHead>
                      <TableHead className="text-[11px] font-semibold text-center">Manifes</TableHead>
                      <TableHead className="text-[11px] font-semibold text-center">Kupon Riil</TableHead>
                      <TableHead className="text-[11px] font-semibold text-right">Tarif</TableHead>
                      <TableHead className="text-[11px] font-semibold text-right">Total Tagihan</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {!selectedBatchDetail?.items || selectedBatchDetail.items.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-4 text-xs text-muted-foreground">
                          Tidak ada rincian item SPJ.
                        </TableCell>
                      </TableRow>
                    ) : (
                      selectedBatchDetail.items.map((item, idx) => (
                        <TableRow key={item.id} className="hover:bg-muted/20">
                          <TableCell className="text-xs font-mono font-semibold">
                            {idx + 1}. {item.spj?.spjNo || 'SPJ'} ({item.spj?.vehicle?.plateNumber || 'Bus'})
                          </TableCell>
                          <TableCell className="text-xs">
                            {item.spjLeg ? `${item.spjLeg.origin} ➔ ${item.spjLeg.destination}` : '-'}
                          </TableCell>
                          <TableCell className="text-xs text-center font-mono text-muted-foreground">
                            {item.manifestPax} Pax
                          </TableCell>
                          <TableCell className="text-xs text-center font-mono font-bold text-emerald-600">
                            {item.actualPax} Kupon
                          </TableCell>
                          <TableCell className="text-xs text-right font-mono text-muted-foreground">
                            {formatRupiah(item.ratePerPax)}
                          </TableCell>
                          <TableCell className="text-xs text-right font-mono font-bold text-foreground">
                            {formatRupiah(item.totalAmount)}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>
          </div>

          <div className="p-4 border-t border-border/50 flex justify-end">
            <Button size="sm" variant="outline" onClick={() => setDetailModalOpen(false)}>
              Tutup
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
