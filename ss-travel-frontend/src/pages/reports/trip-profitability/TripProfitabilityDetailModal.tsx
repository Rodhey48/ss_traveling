import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  TrendingUp,
  TrendingDown,
  Bus,
  Receipt,
  FileText,
  AlertCircle,
  Loader2,
  DollarSign,
  ArrowRight,
  Building2,
  UtensilsCrossed,
  Coins,
  Fuel,
  Users,
  CheckCircle2,
  Wrench,
  Percent,
  Scale,
  Layers,
  BookOpen,
  ArrowUpRight,
  ArrowDownLeft,
  Printer,
  ChevronDown,
  ChevronUp,
  Clock,
  Wallet,
  RefreshCw,
} from 'lucide-react';
import { ReportService } from '@/services/report.service';
import type { TripProfitabilityViewMode } from '@/types';

interface TripProfitabilityDetailModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  spjId: string | null;
  viewMode: TripProfitabilityViewMode;
}

export function TripProfitabilityDetailModal({
  open,
  onOpenChange,
  spjId,
  viewMode,
}: TripProfitabilityDetailModalProps) {
  const [expandedJournals, setExpandedJournals] = useState<Record<string, boolean>>({});

  const toggleJournal = (id: string) => {
    setExpandedJournals((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ['trip-profitability-detail', spjId, viewMode],
    queryFn: () => ReportService.getTripProfitabilityDetail(spjId!, viewMode),
    enabled: open && Boolean(spjId),
    staleTime: 0,
    refetchOnMount: 'always',
  });

  const detail = data?.data;
  const isPositive = detail?.info
    ? Number(detail.info.contributionMargin) >= 0
    : true;

  const defaultCostCenterCode =
    detail?.info.costCenterCode ||
    (detail?.info.serviceType === 'WISATA' ? 'CC-OPS-WISATA' : 'CC-OPS-AKAP');
  const defaultCostCenterName =
    detail?.info.costCenterName ||
    (detail?.info.serviceType === 'WISATA'
      ? 'Operasional Divisi Pariwisata'
      : 'Operasional Divisi AKAP');

  const gross = Number(detail?.info.grossRevenue) || 0;
  const totalCost = Number(detail?.info.totalDirectCost) || 0;
  const margin = Number(detail?.info.contributionMargin) || 0;
  const ratio = Number(detail?.info.contributionMarginRatio) || 0;

  // Format persentase dengan 1 angka desimal untuk kepresisian matematis
  const getPctOfGross = (cost: number): string => {
    if (gross <= 0) return '0.0';
    return ((cost / gross) * 100).toFixed(1);
  };

  const formatDepartureDate = (dateStr?: string) => {
    if (!dateStr || dateStr === '-') return '-';
    try {
      const parts = dateStr.split('-');
      if (parts.length === 3) {
        const y = Number(parts[0]);
        const m = Number(parts[1]) - 1;
        const d = Number(parts[2]);
        const dt = new Date(y, m, d);
        return dt.toLocaleDateString('id-ID', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        });
      }
      return dateStr;
    } catch {
      return dateStr;
    }
  };

  const totalJurnalDebit = (detail?.journalEntries || []).reduce(
    (acc, curr) => acc + Number(curr.totalDebit || 0),
    0
  );
  const totalJurnalCredit = (detail?.journalEntries || []).reduce(
    (acc, curr) => acc + Number(curr.totalCredit || 0),
    0
  );
  const isJournalBalanced =
    detail && detail.journalEntries.length > 0
      ? Math.abs(totalJurnalDebit - totalJurnalCredit) < 1
      : true;

  const marginStatus =
    ratio >= 30
      ? {
          label: 'Margin Prima (≥ 30%)',
          color: 'text-emerald-700 bg-emerald-50 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400',
        }
      : ratio >= 0
      ? {
          label: 'Margin Wajar (0 - 29%)',
          color: 'text-blue-700 bg-blue-50 border-blue-200 dark:bg-blue-950/30 dark:text-blue-400',
        }
      : {
          label: 'Defisit / Rugi (< 0%)',
          color: 'text-rose-700 bg-rose-50 border-rose-200 dark:bg-rose-950/30 dark:text-rose-400',
        };

  const handlePrint = () => {
    window.print();
  };

  const bookkeeping = detail?.bookkeeping;

  // Cek apakah pendapatan (Akun 4xxxx, misal 42101) sudah diakui dan terposting resmi di jurnal GL
  const hasRecognizedRevenueInGl = Boolean(
    detail?.journalEntries?.some(
      (j) =>
        j.status === 'POSTED' &&
        j.lines?.some(
          (l) => l.accountCode?.startsWith('4') && Number(l.credit || 0) > 0,
        ),
    ),
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[96vw] max-w-7xl max-h-[92vh] overflow-y-auto p-6 sm:p-8">
        <DialogHeader className="border-b pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200 dark:bg-emerald-950/40 dark:border-emerald-800">
                <Bus className="h-6 w-6" />
              </div>
              <div>
                <DialogTitle className="text-xl font-bold text-gray-900 dark:text-zinc-100 flex flex-wrap items-center gap-2">
                  <span>{detail?.info?.spjNo || 'Audit Profitabilitas Perjalanan'}</span>
                  <Badge
                    variant="outline"
                    className="font-mono text-xs border-indigo-300 text-indigo-700 bg-indigo-50/70 dark:bg-indigo-950/40 dark:text-indigo-300 flex items-center gap-1"
                  >
                    <Building2 className="w-3 h-3" />
                    {defaultCostCenterCode}
                  </Badge>
                  <Badge
                    variant="secondary"
                    className={`text-xs font-semibold ${
                      detail?.info.serviceType === 'WISATA'
                        ? 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300'
                        : 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300'
                    }`}
                  >
                    {detail?.info.serviceType || 'TRIP'}
                  </Badge>
                  {detail?.info?.hasReplacement && (
                    <Badge variant="outline" className="border-amber-500 text-amber-700 bg-amber-50 dark:bg-amber-950/40 dark:text-amber-300">
                      Armada Pengganti (Skenario 3)
                    </Badge>
                  )}
                </DialogTitle>
                <p className="text-xs text-muted-foreground mt-1">
                  Sudut Pandang:{' '}
                  <span className="font-semibold text-foreground">
                    {viewMode === 'BY_JOURNEY_GROUP'
                      ? 'Kelompok Perjalanan Konsolidasi (Economic Journey Group)'
                      : 'Kinerja Bus Fisik Individual (Per Bus)'}
                  </span>{' '}
                  • Segmen: <strong className="text-foreground">{defaultCostCenterName}</strong>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => refetch()}
                disabled={isFetching}
                className="text-xs gap-1.5 h-8 border-slate-300 dark:border-zinc-700"
                title="Muat ulang data audit terbaru dari server"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
                Segarkan
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handlePrint}
                className="text-xs gap-1.5 hidden sm:flex h-8"
              >
                <Printer className="w-3.5 h-3.5" />
                Cetak Lembar Audit
              </Button>
            </div>
          </div>
        </DialogHeader>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 text-muted-foreground gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
            <span className="text-sm">Menyiapkan data pembukuan &amp; audit profitabilitas...</span>
          </div>
        ) : !detail ? (
          <div className="text-center py-16 text-muted-foreground">
            <AlertCircle className="h-10 w-10 mx-auto text-amber-500 mb-2" />
            <p className="font-semibold">Data audit tidak ditemukan.</p>
            <p className="text-xs mt-1">Periksa kembali nomor SPJ atau izin akses Anda.</p>
          </div>
        ) : (
          <div className="mt-4 space-y-5">
            {/* QUICK INFO STRIP */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 bg-slate-50 dark:bg-zinc-900/60 p-3.5 rounded-xl border border-slate-200 dark:border-white/10 text-xs">
              <div>
                <span className="text-muted-foreground block text-[11px]">Armada Bus</span>
                <span className="font-bold text-foreground text-sm">{detail.info.vehicleCode}</span>
                <span className="text-muted-foreground block font-mono text-[11px]">{detail.info.vehiclePlate}</span>
              </div>
              <div>
                <span className="text-muted-foreground block text-[11px]">Trayek &amp; Tanggal Berangkat</span>
                <span className="font-semibold text-foreground block truncate">
                  {detail.info.origin} <ArrowRight className="inline h-3 w-3 text-muted-foreground mx-0.5" /> {detail.info.destination}
                </span>
                <span className="text-muted-foreground text-[11px] font-mono font-semibold block">
                  {formatDepartureDate(detail.info.departureDate)}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block text-[11px]">Driver &amp; Okupansi</span>
                <span className="font-semibold text-foreground block truncate">{detail.info.driverName || '-'}</span>
                <div className="text-[11px] text-muted-foreground">
                  {detail.info.serviceType === 'WISATA' ? (
                    <div>
                      <span className="font-semibold text-foreground block">
                        {detail.info.paxCount > 0 ? `${detail.info.paxCount} Pax (Rombongan Charter)` : 'Sewa Wisata (Tanpa Manifes Tiket)'}
                      </span>
                      <span className="text-[10px] text-muted-foreground block font-mono">
                        Charter Kontrak Paket Wisata
                      </span>
                    </div>
                  ) : (
                    <div>
                      <span className="font-semibold text-foreground block">
                        {detail.info.hasReplacement
                          ? `${detail.info.paxCount} Pax Unik (Estafet Oper Penumpang)`
                          : `${detail.info.paxCount} Pax (Total Kumulatif PP)`}
                      </span>
                      <span className="text-[10px] text-muted-foreground block font-mono">
                        {detail.info.hasReplacement
                          ? `Deduplikasi Estafet Armada (${detail.info.vehicleCode || 'SS-08 ➔ SS-10'})`
                          : detail.info.paxBreakdownText ||
                            `Kapasitas Bus: ${detail.info.vehicleCapacity || 24} Kursi/Leg`}
                      </span>
                    </div>
                  )}
                </div>
              </div>
              <div>
                <span className="text-muted-foreground block text-[11px]">Cost Center</span>
                <span className="font-mono font-semibold text-foreground block">{defaultCostCenterCode}</span>
                <span className="text-[10px] text-muted-foreground truncate block">{defaultCostCenterName}</span>
              </div>
              <div>
                <span className="text-muted-foreground block text-[11px]">Status SPJ</span>
                <Badge variant="outline" className="mt-1 font-semibold border-emerald-500/50 text-emerald-700 bg-emerald-50/50 dark:bg-emerald-950/30">
                  {detail.info.status}
                </Badge>
              </div>
            </div>

            {/* CALLOUT DATA SEMENTARA (INTERIM DATA) JIKA SPJ BELUM SETTLED */}
            {detail.info.status !== 'SETTLED' && (
              <div className="p-3.5 bg-amber-50/80 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 rounded-xl flex items-start gap-3 text-xs leading-relaxed">
                <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1.5 flex-wrap">
                    <span>
                      {detail.info.operationalStatus === 'ISSUED'
                        ? 'Status: SPJ Terbit (Armada Standby di Garasi / Belum Berangkat)'
                        : 'Status: Perjalanan Sedang Berlangsung / Belum Rekonsiliasi Kasir Pool (Interim Data)'}
                    </span>
                    <Badge variant="outline" className="text-[10px] font-mono border-amber-400 text-amber-800 bg-amber-100/50">
                      Ops: {detail.info.operationalStatus || 'ISSUED'} • Fin: {detail.info.status}
                    </Badge>
                  </div>
                  <p className="text-amber-800/90 dark:text-amber-300/90">
                    Angka laba rugi di bawah ini mencerminkan transaksi yang <strong>telah terposting resmi ke Buku Besar GL</strong> (seperti piutang tiket agen terakrual).
                    Seluruh nota fisik biaya jalan (BBM Solar, Tol, Parkir/Cuci), tiket kas kru di jalan, dan kargo bagasi akan <strong>dibukukan secara otomatis dan definitif</strong> saat armada bus tiba di garasi pool dan diselesaikan di Meja Kasir (Settlement BKM).
                  </p>
                </div>
              </div>
            )}

            {/* TABBED INTERFACE */}
            <Tabs defaultValue="bookkeeping" className="w-full">
              <TabsList className="grid w-full grid-cols-4 mb-4">
                <TabsTrigger value="bookkeeping" className="text-xs flex items-center gap-1.5 py-2">
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Buku Pembukuan</span>
                </TabsTrigger>
                <TabsTrigger value="overview" className="text-xs flex items-center gap-1.5 py-2">
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>Grafik &amp; Margin</span>
                </TabsTrigger>
                <TabsTrigger value="breakdown" className="text-xs flex items-center gap-1.5 py-2">
                  <Receipt className="w-3.5 h-3.5" />
                  <span>Pos Finansial ({detail.revenueDetails.length + detail.costDetails.length})</span>
                </TabsTrigger>
                <TabsTrigger value="journals" className="text-xs flex items-center gap-1.5 py-2">
                  <FileText className="w-3.5 h-3.5" />
                  <span>Jurnal GL ({detail.journalEntries.length})</span>
                </TabsTrigger>
              </TabsList>

              {/* ======================================================== */}
              {/* TAB 1: BUKU PEMBUKUAN (CASH FLOW, HUTANG & PIUTANG)       */}
              {/* ======================================================== */}
              <TabsContent value="bookkeeping" className="space-y-4 mt-0">
                <div className="bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-800/40 p-3.5 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 text-emerald-900 dark:text-emerald-200">
                    <BookOpen className="w-4 h-4 text-emerald-600" />
                    <span>
                      <strong>Format Pembukuan Keuangan Perjalanan:</strong> Menyajikan arus uang kas fisik, pos beban operasional, serta posisi kewajiban hutang &amp; piutang terbuka.
                    </span>
                  </div>
                  <Badge variant="outline" className="border-emerald-300 text-emerald-700 bg-white dark:bg-zinc-800 font-mono text-[11px] self-start sm:self-auto">
                    Status Kasir: {detail.info.status}
                  </Badge>
                </div>

                {/* 4 KUADRAN UTAMA PEMBUKUAN */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* KUADRAN 1: UANG MASUK (INFLOW) */}
                  <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-zinc-900 overflow-hidden flex flex-col justify-between">
                    <div>
                      <div className="p-3.5 bg-emerald-50/80 dark:bg-emerald-950/30 border-b border-emerald-100 dark:border-emerald-900/30 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <ArrowDownLeft className="w-4 h-4 text-emerald-600" />
                          <h4 className="text-xs font-bold text-emerald-950 dark:text-emerald-200 uppercase tracking-wider">
                            1. Arus Uang Masuk (Inflow)
                          </h4>
                        </div>
                        <Badge variant="secondary" className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200 text-[10px] font-mono">
                          {bookkeeping?.cashInflow?.items?.length || 0} Sumber
                        </Badge>
                      </div>

                      <div className="p-3.5 space-y-2.5">
                        {(!bookkeeping?.cashInflow?.items || bookkeeping.cashInflow.items.length === 0) && (
                          <div className="py-6 text-center text-xs text-muted-foreground italic">
                            Belum ada arus penerimaan kas masuk atau mutasi bank yang tercatat.
                          </div>
                        )}
                        {bookkeeping?.cashInflow?.items?.map((item, idx) => (
                          <div key={idx} className="flex items-start justify-between text-xs pb-2 border-b border-slate-100 dark:border-zinc-800 last:border-0 last:pb-0">
                            <div className="space-y-0.5">
                              <span className="font-semibold text-foreground block">{item.source}</span>
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <Badge
                                  variant="outline"
                                  className={`text-[9px] px-1.5 py-0 ${
                                    item.channel === 'ROLLOVER'
                                      ? 'border-indigo-300 text-indigo-700 bg-indigo-50 dark:bg-indigo-950/40'
                                      : item.channel === 'CASHIER_DRAWER' || item.channel === 'UJ_RETURN'
                                      ? 'border-emerald-300 text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40'
                                      : 'border-blue-300 text-blue-700 bg-blue-50 dark:bg-blue-950/40'
                                  }`}
                                >
                                  {item.channel === 'CASHIER_DRAWER'
                                    ? '💵 Masuk Laci Kasir'
                                    : item.channel === 'UJ_RETURN'
                                    ? '↩️ Pengembalian Fisik Sisa UJ'
                                    : item.channel === 'ROLLOVER'
                                    ? '⇄ Estafet Rollover (Bus Pengganti)'
                                    : '🏦 Transfer Bank Kantor'}
                                </Badge>
                                {item.reference && (
                                  <span className="font-mono text-[10px] text-muted-foreground">
                                    Ref: {item.reference}
                                  </span>
                                )}
                              </div>
                            </div>
                            <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 text-sm whitespace-nowrap ml-2">
                              + Rp {Number(item.amount).toLocaleString('id-ID')}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="p-3 bg-slate-50 dark:bg-zinc-800/60 border-t border-slate-200 dark:border-zinc-800 text-xs flex flex-col gap-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-muted-foreground flex items-center gap-1">
                          <span>💵</span> Kas Fisik Disetor Kru ke Laci:
                        </span>
                        <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300">
                          Rp {Number(bookkeeping?.cashInflow?.totalCashDesk || 0).toLocaleString('id-ID')}
                        </span>
                      </div>
                      {(() => {
                        const bankInflow = bookkeeping?.cashInflow?.items
                          ?.filter((i) => i.channel === 'BANK_TRANSFER')
                          ?.reduce((acc, curr) => acc + Number(curr.amount || 0), 0) || 0;
                        if (bankInflow > 0) {
                          return (
                            <div className="flex items-center justify-between text-[11px] text-blue-700 dark:text-blue-300 font-medium">
                              <span className="flex items-center gap-1">
                                <span>🏦</span> Penerimaan via Transfer Bank (DP / Non-Tunai):
                              </span>
                              <span className="font-mono font-bold">
                                Rp {bankInflow.toLocaleString('id-ID')}
                              </span>
                            </div>
                          );
                        }
                        return null;
                      })()}
                      <div className="flex items-center justify-between text-[11px] text-muted-foreground border-t border-slate-200/60 dark:border-zinc-700/60 pt-1">
                        <span className="font-semibold text-foreground">
                          {detail.info.status !== 'SETTLED' && detail.info.serviceType === 'WISATA'
                            ? 'Nilai Kontrak Paket Sewa:'
                            : 'Total Omzet Bruto Diakui:'}
                        </span>
                        <span className="font-mono font-bold text-foreground">
                          Rp {gross.toLocaleString('id-ID')}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* KUADRAN 2: UANG KELUAR (OUTFLOW) */}
                  <div className="rounded-xl border border-rose-200 dark:border-rose-900/40 bg-white dark:bg-zinc-900 overflow-hidden flex flex-col justify-between">
                    <div>
                      <div className="p-3.5 bg-rose-50/80 dark:bg-rose-950/30 border-b border-rose-100 dark:border-rose-900/30 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <ArrowUpRight className="w-4 h-4 text-rose-600" />
                          <h4 className="text-xs font-bold text-rose-950 dark:text-rose-200 uppercase tracking-wider">
                            2. Arus Uang Keluar (Outflow)
                          </h4>
                        </div>
                        <Badge variant="secondary" className="bg-rose-100 text-rose-800 dark:bg-rose-900 dark:text-rose-200 text-[10px] font-mono">
                          Modal Kasir: Rp {Number(bookkeeping?.cashOutflow?.totalCashDisbursedFromDrawer || bookkeeping?.cashOutflow?.totalUjDisbursed || 0).toLocaleString('id-ID')}
                        </Badge>
                      </div>

                      <div className="p-3.5 space-y-2.5">
                        <div className="text-[11px] text-muted-foreground italic mb-1">
                          Realisasi nota pengeluaran operasional kru dari amplop Uang Jalan:
                        </div>

                        {bookkeeping?.cashOutflow?.items?.map((item, idx) => (
                          <div key={idx} className="flex items-start justify-between text-xs pb-2 border-b border-slate-100 dark:border-zinc-800 last:border-0 last:pb-0">
                            <div>
                              <span className="font-semibold text-foreground block">{item.category}</span>
                              {item.notes && (
                                <span className="text-[10px] text-muted-foreground block">{item.notes}</span>
                              )}
                            </div>
                            <span className="font-mono font-bold text-rose-600 dark:text-rose-400 text-sm whitespace-nowrap ml-2">
                              - Rp {Number(item.amount).toLocaleString('id-ID')}
                            </span>
                          </div>
                        ))}

                        <div className="space-y-1.5 pt-1 border-t border-slate-100 dark:border-zinc-800 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-medium text-foreground flex items-center gap-1">
                              <Wallet className="w-3.5 h-3.5 text-blue-500" />
                              Sisa Fisik UJ Disetor ke Laci Kasir:
                            </span>
                            <span className="font-mono font-bold text-blue-600 dark:text-blue-400">
                              Rp {Number(bookkeeping?.cashOutflow?.totalCashReturnedToDrawer || 0).toLocaleString('id-ID')}
                            </span>
                          </div>

                          {Number(bookkeeping?.cashOutflow?.totalRolloverReturned || 0) > 0 && (
                            <div className="flex items-center justify-between text-indigo-700 dark:text-indigo-400">
                              <span className="font-medium flex items-center gap-1">
                                <span>⇄</span> Estafet Sisa UJ ke Bus Pengganti:
                              </span>
                              <span className="font-mono font-bold">
                                Rp {Number(bookkeeping?.cashOutflow?.totalRolloverReturned || 0).toLocaleString('id-ID')}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="p-3 bg-slate-50 dark:bg-zinc-800/60 border-t border-slate-200 dark:border-zinc-800 text-xs flex flex-col gap-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-muted-foreground">Total Realisasi Nota Operasional:</span>
                        <span className="font-mono font-bold text-rose-700 dark:text-rose-300">
                          Rp {Number(bookkeeping?.cashOutflow?.totalSpentOnRoad || 0).toLocaleString('id-ID')}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-0.5">
                        <span>Status Pertanggungjawaban UJ:</span>
                        {(() => {
                          const disb = Number(bookkeeping?.cashOutflow?.totalUjDisbursed || 0);
                          const spent = Number(bookkeeping?.cashOutflow?.totalSpentOnRoad || 0);
                          const ret = Number(bookkeeping?.cashOutflow?.totalUjReturned || 0);
                          const unreturned = disb - spent - ret;
                          const isSettled = detail.info.status === 'SETTLED';

                          if (disb === 0) {
                            return (
                              <Badge variant="outline" className="border-slate-300 text-slate-500 bg-slate-50 dark:bg-zinc-800 text-[10px] py-0 font-medium">
                                Belum Ada UJ Dicairkan
                              </Badge>
                            );
                          }
                          if (isSettled && unreturned === 0) {
                            return (
                              <Badge variant="outline" className="border-emerald-300 text-emerald-700 bg-emerald-50 text-[10px] py-0 font-bold">
                                BALANCED (Pas Rp 0)
                              </Badge>
                            );
                          }
                          if (!isSettled && unreturned > 0) {
                            return (
                              <Badge variant="outline" className="border-amber-400 text-amber-800 bg-amber-50 dark:bg-amber-950/40 text-[10px] py-0 font-bold">
                                ⏳ Sisa UJ di Kru: Rp {unreturned.toLocaleString('id-ID')} (Menunggu Setor)
                              </Badge>
                            );
                          }
                          if (unreturned !== 0) {
                            return (
                              <Badge variant="outline" className="border-rose-400 text-rose-800 bg-rose-50 dark:bg-rose-950/40 text-[10px] py-0 font-bold">
                                DISCREPANCY (Selisih Rp {Math.abs(unreturned).toLocaleString('id-ID')})
                              </Badge>
                            );
                          }
                          return (
                            <Badge variant="outline" className="border-emerald-300 text-emerald-700 bg-emerald-50 text-[10px] py-0 font-bold">
                              BALANCED
                            </Badge>
                          );
                        })()}
                      </div>
                    </div>
                  </div>

                  {/* KUADRAN 3: POSISI HUTANG (LIABILITIES) */}
                  <div className="rounded-xl border border-amber-200 dark:border-amber-900/40 bg-white dark:bg-zinc-900 overflow-hidden flex flex-col justify-between">
                    <div>
                      <div className="p-3.5 bg-amber-50/80 dark:bg-amber-950/30 border-b border-amber-100 dark:border-amber-900/30 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-amber-600" />
                          <h4 className="text-xs font-bold text-amber-950 dark:text-amber-200 uppercase tracking-wider">
                            3. Posisi Hutang (Belum Dibayar Kantor)
                          </h4>
                        </div>
                        <Badge variant="secondary" className="bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200 text-[10px] font-mono">
                          {bookkeeping?.outstandingLiabilities?.items?.length || 0} Kewajiban
                        </Badge>
                      </div>

                      <div className="p-3.5 space-y-2.5">
                        {(!bookkeeping?.outstandingLiabilities?.items || bookkeeping.outstandingLiabilities.items.length === 0) ? (
                          <div className="text-center py-6 text-muted-foreground italic text-xs">
                            Seluruh kewajiban hutang perjalanan ini telah lunas diselesaikan.
                          </div>
                        ) : (
                          bookkeeping.outstandingLiabilities.items.map((item, idx) => (
                            <div key={idx} className="flex items-start justify-between text-xs pb-2 border-b border-slate-100 dark:border-zinc-800 last:border-0 last:pb-0">
                              <div className="space-y-0.5">
                                <span className="font-semibold text-foreground block">{item.partnerName}</span>
                                <span className="text-[11px] text-muted-foreground block">{item.category}</span>
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <Badge variant="outline" className="text-[9px] px-1.5 py-0 border-amber-300 text-amber-700 bg-amber-50/60 dark:bg-amber-950/40">
                                    {item.status}
                                  </Badge>
                                  {item.reference && (
                                    <span className="font-mono text-[10px] text-muted-foreground">
                                      Tagihan: {item.reference}
                                    </span>
                                  )}
                                </div>
                              </div>
                              <span className="font-mono font-bold text-amber-700 dark:text-amber-400 text-sm whitespace-nowrap ml-2">
                                Rp {Number(item.amount).toLocaleString('id-ID')}
                              </span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    <div className="p-3 bg-slate-50 dark:bg-zinc-800/60 border-t border-slate-200 dark:border-zinc-800 text-xs flex items-center justify-between">
                      <span className="font-medium text-muted-foreground">Total Hutang Mengendap:</span>
                      <span className="font-mono font-bold text-amber-700 dark:text-amber-300 text-sm">
                        Rp {Number(bookkeeping?.outstandingLiabilities?.totalLiabilities || 0).toLocaleString('id-ID')}
                      </span>
                    </div>
                  </div>

                  {/* KUADRAN 4: POSISI PIUTANG (RECEIVABLES) */}
                  <div className="rounded-xl border border-sky-200 dark:border-sky-900/40 bg-white dark:bg-zinc-900 overflow-hidden flex flex-col justify-between">
                    <div>
                      <div className="p-3.5 bg-sky-50/80 dark:bg-sky-950/30 border-b border-sky-100 dark:border-sky-900/30 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Receipt className="w-4 h-4 text-sky-600" />
                          <h4 className="text-xs font-bold text-sky-950 dark:text-sky-200 uppercase tracking-wider">
                            4. Posisi Piutang (Belum Diterima Kas)
                          </h4>
                        </div>
                        <Badge variant="secondary" className="bg-sky-100 text-sky-800 dark:bg-sky-900 dark:text-sky-200 text-[10px] font-mono">
                          {bookkeeping?.outstandingReceivables?.items?.length || 0} Tagihan
                        </Badge>
                      </div>

                      <div className="p-3.5 space-y-2.5">
                        {(!bookkeeping?.outstandingReceivables?.items || bookkeeping.outstandingReceivables.items.length === 0) ? (
                          <div className="text-center py-6 text-muted-foreground text-xs space-y-1">
                            <p className="font-semibold text-foreground">Tidak ada piutang terbuka.</p>
                            <p className="text-[11px] text-muted-foreground">
                              {detail.info.serviceType === 'WISATA'
                                ? 'Seluruh penerimaan kontrak sewa telah lunas diterima via transfer bank & kas.'
                                : 'Seluruh penerimaan telah lunas diterima (termasuk setor tunai kru dan transfer bank tiket OTA).'}
                            </p>
                          </div>
                        ) : (
                          bookkeeping.outstandingReceivables.items.map((item, idx) => (
                            <div key={idx} className="flex items-start justify-between text-xs pb-2 border-b border-slate-100 dark:border-zinc-800 last:border-0 last:pb-0">
                              <div className="space-y-0.5">
                                <span className="font-semibold text-foreground block">{item.debtorName}</span>
                                <span className="text-[11px] text-muted-foreground block">{item.category}</span>
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <Badge
                                    variant="outline"
                                    className={`text-[9px] px-1.5 py-0 font-semibold ${
                                      item.status === 'Lunas'
                                        ? 'border-emerald-300 text-emerald-700 bg-emerald-50/60 dark:bg-emerald-950/40'
                                        : item.status.includes('Menunggu')
                                        ? 'border-amber-400 text-amber-800 bg-amber-50/60 dark:bg-amber-950/40 font-semibold'
                                        : item.status === 'Sebagian Lunas'
                                        ? 'border-amber-300 text-amber-700 bg-amber-50/60 dark:bg-amber-950/40'
                                        : 'border-sky-300 text-sky-700 bg-sky-50/60 dark:bg-sky-950/40'
                                    }`}
                                  >
                                    {item.status}
                                  </Badge>
                                  {item.invoiceNo && (
                                    <span className="font-mono text-[10px] text-muted-foreground">
                                      Faktur: {item.invoiceNo}
                                    </span>
                                  )}
                                </div>
                              </div>
                              <span className="font-mono font-bold text-sky-700 dark:text-sky-400 text-sm whitespace-nowrap ml-2">
                                Rp {Number(item.amount).toLocaleString('id-ID')}
                              </span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    <div className="p-3 bg-slate-50 dark:bg-zinc-800/60 border-t border-slate-200 dark:border-zinc-800 text-xs flex flex-col gap-1.5">
                      {(() => {
                        const items = bookkeeping?.outstandingReceivables?.items || [];
                        const billedInvoices = items.filter((i) => i.invoiceNo);
                        const unbilledCommitments = items.filter((i) => !i.invoiceNo);

                        const totalBilled = billedInvoices.reduce((acc, curr) => acc + Number(curr.amount || 0), 0);
                        const totalUnbilled = unbilledCommitments.reduce((acc, curr) => acc + Number(curr.amount || 0), 0);

                        if (totalUnbilled > 0 && totalBilled > 0) {
                          return (
                            <>
                              <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                                <span>Faktur Piutang Terbit (AR Usaha):</span>
                                <span className="font-mono font-semibold text-foreground">
                                  Rp {totalBilled.toLocaleString('id-ID')}
                                </span>
                              </div>
                              <div className="flex items-center justify-between text-[11px] text-amber-700 dark:text-amber-300">
                                <span>Sisa Kontrak Belum Ditagih:</span>
                                <span className="font-mono font-semibold">
                                  Rp {totalUnbilled.toLocaleString('id-ID')}
                                </span>
                              </div>
                            </>
                          );
                        } else if (totalUnbilled > 0 && totalBilled === 0) {
                          return (
                            <div className="flex items-center justify-between text-[11px] text-amber-700 dark:text-amber-300">
                              <span>Sisa Kontrak Belum Ditagihkan (Faktur Belum Terbit):</span>
                              <span className="font-mono font-semibold">
                                Rp {totalUnbilled.toLocaleString('id-ID')}
                              </span>
                            </div>
                          );
                        }
                        return null;
                      })()}
                      <div className="flex items-center justify-between border-t border-slate-200/60 dark:border-zinc-700/60 pt-1">
                        <span className="font-semibold text-foreground">
                          {(() => {
                            const items = bookkeeping?.outstandingReceivables?.items || [];
                            const hasOnlyUnbilled = items.length > 0 && items.every((i) => !i.invoiceNo);
                            return hasOnlyUnbilled
                              ? 'Total Komitmen Sisa Kontrak:'
                              : 'Total Piutang & Komitmen:';
                          })()}
                        </span>
                        <span className="font-mono font-bold text-sky-700 dark:text-sky-300 text-sm">
                          Rp {Number(bookkeeping?.outstandingReceivables?.totalReceivables || 0).toLocaleString('id-ID')}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 5. REKAPITULASI NERACA KAS & SALDO AKHIR PERJALANAN */}
                <div className="p-4 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-zinc-900/60 space-y-3">
                  <div className="flex items-center justify-between border-b pb-2">
                    <h4 className="text-xs font-bold text-foreground flex items-center gap-1.5 uppercase tracking-wider">
                      <Scale className="w-4 h-4 text-emerald-600" />
                      Ikhtisar Rekapitulasi Pembukuan Keuangan Perjalanan
                    </h4>
                    <span className="text-[11px] text-muted-foreground font-mono">
                      Ref SPJ: {detail.info.spjNo}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                    <div className="p-2.5 rounded-lg bg-white dark:bg-zinc-800 border border-slate-100 dark:border-zinc-700">
                      <span className="text-[11px] text-muted-foreground block">Arus Kas Bersih Kasir Pool</span>
                      <span className="text-sm font-bold font-mono text-foreground block mt-0.5">
                        Rp {Number(bookkeeping?.summary?.netCashierDeskCash || 0).toLocaleString('id-ID')}
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        {(() => {
                          const cashDesk = Number(bookkeeping?.cashInflow?.totalCashDesk || 0);
                          const cashDisb = Number(
                            bookkeeping?.cashOutflow?.totalCashDisbursedFromDrawer ??
                              bookkeeping?.cashOutflow?.totalUjDisbursed ??
                              0,
                          );
                          const rolloverDisb = Number(bookkeeping?.cashOutflow?.totalRolloverDisbursed || 0);

                          return (
                            <>
                              Masuk Rp {cashDesk.toLocaleString('id-ID')} - Modal Kasir Rp {cashDisb.toLocaleString('id-ID')}
                              {rolloverDisb > 0 && ` (Rollover UJ: Rp ${rolloverDisb.toLocaleString('id-ID')})`}
                            </>
                          );
                        })()}
                      </span>
                    </div>

                    <div className="p-2.5 rounded-lg bg-white dark:bg-zinc-800 border border-slate-100 dark:border-zinc-700">
                      <span className="text-[11px] text-muted-foreground flex items-center justify-between">
                        <span>
                          {hasRecognizedRevenueInGl
                            ? 'Margin Operasional Diakui'
                            : detail.info.status !== 'SETTLED'
                            ? 'Estimasi Margin Kontrak'
                            : 'Margin Operasional Trip'}
                        </span>
                        {hasRecognizedRevenueInGl ? (
                          <Badge variant="outline" className="text-[9px] px-1 py-0 border-emerald-300 text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 font-semibold">
                            ✓ GL Diakui
                          </Badge>
                        ) : detail.info.status !== 'SETTLED' ? (
                          <Badge variant="outline" className="text-[9px] px-1 py-0 border-amber-300 text-amber-700 bg-amber-50 dark:bg-amber-950/40 font-semibold">
                            Interim
                          </Badge>
                        ) : null}
                      </span>
                      <span className={`text-sm font-bold font-mono block mt-0.5 ${isPositive ? 'text-emerald-600' : 'text-red-600'}`}>
                        Rp {margin.toLocaleString('id-ID')}
                      </span>
                      <span className="text-[10px] text-muted-foreground block">
                        {hasRecognizedRevenueInGl
                          ? `Omzet Diakui Rp ${gross.toLocaleString('id-ID')} - Beban Rp ${totalCost.toLocaleString('id-ID')} (${ratio}%)`
                          : detail.info.status !== 'SETTLED'
                          ? `Est. Kontrak Rp ${gross.toLocaleString('id-ID')} - Beban Rp ${totalCost.toLocaleString('id-ID')} (${ratio}%)`
                          : `Omzet Rp ${gross.toLocaleString('id-ID')} - Beban Rp ${totalCost.toLocaleString('id-ID')} (${ratio}%)`}
                      </span>
                      {detail.info.serviceType === 'WISATA' && (
                        hasRecognizedRevenueInGl ? (
                          <span className="text-[9px] text-emerald-600 dark:text-emerald-400 block mt-0.5 font-medium">
                            ✓ Pendapatan sewa telah resmi diakui di GL (Akun 42101)
                          </span>
                        ) : (
                          <span className="text-[9px] text-amber-600 dark:text-amber-400 block mt-0.5 italic">
                            *Pendapatan kontrak belum diakui di GL (menunggu pelunasan)
                          </span>
                        )
                      )}
                    </div>

                    <div className="p-2.5 rounded-lg bg-white dark:bg-zinc-800 border border-slate-100 dark:border-zinc-700">
                      <span className="text-[11px] text-muted-foreground block">Kewajiban Hak Kru (Payroll)</span>
                      <span
                        className={`text-sm font-bold font-mono block mt-0.5 ${
                          Number(bookkeeping?.summary?.pendingCrewPayroll || 0) > 0
                            ? 'text-amber-600'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        Rp {Number(bookkeeping?.summary?.pendingCrewPayroll || 0).toLocaleString('id-ID')}
                      </span>
                      <span
                        className={`text-[10px] ${
                          Number(bookkeeping?.summary?.pendingCrewPayroll || 0) > 0
                            ? 'text-muted-foreground'
                            : 'text-emerald-600 dark:text-emerald-400 font-semibold'
                        }`}
                      >
                        {Number(bookkeeping?.summary?.pendingCrewPayroll || 0) > 0
                          ? 'Menunggu transfer bank kantor pusat'
                          : 'Lunas — dibayar via transfer bank'}
                      </span>
                    </div>

                    <div className="p-2.5 rounded-lg bg-white dark:bg-zinc-800 border border-slate-100 dark:border-zinc-700">
                      <span className="text-[11px] text-muted-foreground block">
                        {Number(detail.info.crewCost) > 0
                          ? 'Margin Bersih (Biaya Kru Sudah Termasuk)'
                          : detail.info.status !== 'SETTLED'
                          ? 'Estimasi Margin Bersih'
                          : 'Margin Setelah Hak Kru'}
                      </span>
                      <span
                        className={`text-sm font-bold font-mono block mt-0.5 ${
                          Number(bookkeeping?.summary?.netMarginAfterCrew || margin) >= 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600'
                        }`}
                      >
                        Rp {Number(bookkeeping?.summary?.netMarginAfterCrew || margin).toLocaleString('id-ID')}
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        {Number(detail.info.crewCost) > 0
                          ? 'Hak kru telah dibukukan di pos beban operasional'
                          : detail.info.status !== 'SETTLED'
                          ? 'Estimasi laba bersih setelah hak kru'
                          : 'Margin bersih komprehensif trip'}
                      </span>
                    </div>
                  </div>
                </div>
              </TabsContent>

              {/* ======================================================== */}
              {/* TAB 2: GRAFIK & MARGIN (COST DRIVERS)                    */}
              {/* ======================================================== */}
              <TabsContent value="overview" className="space-y-5 mt-0">
                {/* 3 HERO KPI CARDS */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div className="p-4 rounded-xl border border-blue-100 dark:border-blue-900/40 bg-blue-50/60 dark:bg-blue-950/20">
                    <div className="flex items-center justify-between text-blue-700 dark:text-blue-400 text-xs font-semibold mb-1">
                      <span>
                        {detail.info.status !== 'SETTLED' && detail.info.serviceType === 'WISATA'
                          ? 'Nilai Kontrak Paket Sewa'
                          : 'Omzet Bruto (Pendapatan)'}
                      </span>
                      <DollarSign className="h-4 w-4" />
                    </div>
                    <div className="text-xl font-bold font-mono text-blue-900 dark:text-blue-300">
                      Rp {gross.toLocaleString('id-ID')}
                    </div>
                    <div className="text-[11px] text-blue-600 dark:text-blue-400 font-mono mt-1">
                      {detail.info.serviceType === 'WISATA' ? (
                        detail.info.status !== 'SETTLED' ? (
                          (() => {
                            const dpReceived =
                              bookkeeping?.cashInflow?.items
                                ?.filter((i) => i.channel === 'BANK_TRANSFER')
                                ?.reduce((acc, curr) => acc + Number(curr.amount || 0), 0) || 0;
                            const remaining = gross - dpReceived;
                            return (
                              <span>
                                DP Masuk: Rp {dpReceived.toLocaleString('id-ID')} • Sisa Tagihan (70%): Rp {remaining.toLocaleString('id-ID')}
                              </span>
                            );
                          })()
                        ) : (
                          <span>Kontrak Paket Sewa: Rp {gross.toLocaleString('id-ID')}</span>
                        )
                      ) : (
                        `Tiket: Rp ${Number(detail.info.ticketRevenue).toLocaleString('id-ID')} • Kargo: Rp ${Number(detail.info.cargoRevenue).toLocaleString('id-ID')}`
                      )}
                    </div>
                  </div>

                  <div className="p-4 rounded-xl border border-rose-100 dark:border-rose-900/40 bg-rose-50/60 dark:bg-rose-950/20">
                    <div className="flex items-center justify-between text-rose-700 dark:text-rose-400 text-xs font-semibold mb-1">
                      <span>Total Beban Langsung</span>
                      <Receipt className="h-4 w-4" />
                    </div>
                    <div className="text-xl font-bold font-mono text-rose-900 dark:text-rose-300">
                      Rp {totalCost.toLocaleString('id-ID')}
                    </div>
                    <div className="text-[11px] text-rose-600 dark:text-rose-400 font-mono mt-1">
                      {gross > 0 ? `${((totalCost / gross) * 100).toFixed(1)}% dari Omzet Bruto` : '0.0%'}
                    </div>
                  </div>

                  <div
                    className={`p-4 rounded-xl border ${
                      isPositive
                        ? 'border-emerald-200 dark:border-emerald-900/40 bg-emerald-50/60 dark:bg-emerald-950/20'
                        : 'border-red-200 dark:border-red-900/40 bg-red-50/60 dark:bg-red-950/20'
                    }`}
                  >
                    <div
                      className={`flex items-center justify-between text-xs font-semibold mb-1 ${
                        isPositive ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'
                      }`}
                    >
                      <span>
                        {hasRecognizedRevenueInGl
                          ? 'Margin Kontribusi (Diakui GL)'
                          : detail.info.status !== 'SETTLED'
                          ? 'Estimasi Margin Kontrak (Interim)'
                          : 'Margin Kontribusi Bersih'}
                      </span>
                      {isPositive ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                    </div>
                    <div className={`text-xl font-bold font-mono ${isPositive ? 'text-emerald-900 dark:text-emerald-300' : 'text-red-900 dark:text-red-300'}`}>
                      Rp {margin.toLocaleString('id-ID')}
                    </div>
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-[11px] font-semibold text-muted-foreground">
                        Rasio: <strong className={isPositive ? 'text-emerald-600' : 'text-red-600'}>{ratio}%</strong>
                      </span>
                      <Badge variant="outline" className={`text-[10px] px-1.5 py-0 font-medium ${marginStatus.color}`}>
                        {hasRecognizedRevenueInGl
                          ? '✓ Pendapatan Diakui'
                          : detail.info.status !== 'SETTLED'
                          ? 'Estimasi Interim'
                          : marginStatus.label}
                      </Badge>
                    </div>
                  </div>
                </div>

                {/* STRUKTUR PENGELUARAN BIAYA LANGSUNG (6 COST DRIVERS) */}
                <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-white/10 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-foreground flex items-center gap-1.5 uppercase tracking-wider">
                      <Percent className="w-3.5 h-3.5 text-emerald-600" />
                      Struktur Komposisi Biaya Operasional (Share of Revenue)
                    </h4>
                    <span className="text-[11px] text-muted-foreground">
                      Total Beban: <strong className="text-foreground">Rp {totalCost.toLocaleString('id-ID')}</strong> ({gross > 0 ? ((totalCost / gross) * 100).toFixed(1) : 0}%)
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                    {/* 1. BBM */}
                    <div className="p-3 rounded-lg border border-slate-100 dark:border-white/5 bg-slate-50/50 dark:bg-zinc-800/40">
                      <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                        <span className="flex items-center gap-1.5 font-medium text-foreground">
                          <Fuel className="w-3.5 h-3.5 text-amber-500" /> BBM Solar
                        </span>
                        <span className="font-mono font-semibold text-foreground text-[11px]">
                          {getPctOfGross(Number(detail.info.fuelCost))}%
                        </span>
                      </div>
                      <div className="text-sm font-bold font-mono text-foreground">
                        Rp {Number(detail.info.fuelCost).toLocaleString('id-ID')}
                      </div>
                      <div className="h-1.5 w-full bg-slate-200 dark:bg-zinc-700 rounded-full mt-2 overflow-hidden">
                        <div
                          className="h-full bg-amber-500 rounded-full"
                          style={{ width: `${Math.min(100, Number(getPctOfGross(Number(detail.info.fuelCost))))}%` }}
                        />
                      </div>
                    </div>

                    {/* 2. Hak Kru */}
                    <div className="p-3 rounded-lg border border-slate-100 dark:border-white/5 bg-slate-50/50 dark:bg-zinc-800/40">
                      <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                        <span className="flex items-center gap-1.5 font-medium text-foreground">
                          <Users className="w-3.5 h-3.5 text-sky-500" /> Hak Kru &amp; Upah
                        </span>
                        <span className="font-mono font-semibold text-foreground text-[11px]">
                          {getPctOfGross(Number(detail.info.crewCost))}%
                        </span>
                      </div>
                      <div className="text-sm font-bold font-mono text-foreground">
                        Rp {Number(detail.info.crewCost).toLocaleString('id-ID')}
                      </div>
                      {detail.info.pendingCrewCompensation && Number(detail.info.pendingCrewCompensation) > 0 && (
                        <div className="text-[10px] text-amber-600 dark:text-amber-400 font-semibold mt-1">
                          ⏳ Payroll Bank: Rp {Number(detail.info.pendingCrewCompensation).toLocaleString('id-ID')}
                        </div>
                      )}
                      <div className="h-1.5 w-full bg-slate-200 dark:bg-zinc-700 rounded-full mt-2 overflow-hidden">
                        <div
                          className="h-full bg-sky-500 rounded-full"
                          style={{ width: `${Math.min(100, Number(getPctOfGross(Number(detail.info.crewCost))))}%` }}
                        />
                      </div>
                    </div>

                    {/* 3. Servis Makan RM */}
                    <div className="p-3 rounded-lg border border-slate-100 dark:border-white/5 bg-slate-50/50 dark:bg-zinc-800/40">
                      <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                        <span className="flex items-center gap-1.5 font-medium text-foreground">
                          <UtensilsCrossed className="w-3.5 h-3.5 text-emerald-500" /> Restoran Mitra (RM)
                        </span>
                        <span className="font-mono font-semibold text-foreground text-[11px]">
                          {getPctOfGross(Number(detail.info.mealCouponCost))}%
                        </span>
                      </div>
                      <div className="text-sm font-bold font-mono text-foreground">
                        Rp {Number(detail.info.mealCouponCost).toLocaleString('id-ID')}
                      </div>
                      <div className="h-1.5 w-full bg-slate-200 dark:bg-zinc-700 rounded-full mt-2 overflow-hidden">
                        <div
                          className="h-full bg-emerald-500 rounded-full"
                          style={{ width: `${Math.min(100, Number(getPctOfGross(Number(detail.info.mealCouponCost))))}%` }}
                        />
                      </div>
                    </div>

                    {/* 4. Koordinasi Jalur / Komisi & Cashback Rekanan */}
                    <div className="p-3 rounded-lg border border-slate-100 dark:border-white/5 bg-slate-50/50 dark:bg-zinc-800/40">
                      <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                        <span className="flex items-center gap-1.5 font-medium text-foreground">
                          <Coins className="w-3.5 h-3.5 text-indigo-500" />
                          {detail.info.serviceType === 'WISATA'
                            ? 'Komisi & Cashback Rekanan'
                            : 'Koordinasi Jalur & Komisi'}
                        </span>
                        <span className="font-mono font-semibold text-foreground text-[11px]">
                          {getPctOfGross(Number(detail.info.agentAndPartnerCost))}%
                        </span>
                      </div>
                      <div className="text-sm font-bold font-mono text-foreground">
                        Rp {Number(detail.info.agentAndPartnerCost).toLocaleString('id-ID')}
                      </div>
                      <div className="h-1.5 w-full bg-slate-200 dark:bg-zinc-700 rounded-full mt-2 overflow-hidden">
                        <div
                          className="h-full bg-indigo-500 rounded-full"
                          style={{ width: `${Math.min(100, Number(getPctOfGross(Number(detail.info.agentAndPartnerCost))))}%` }}
                        />
                      </div>
                    </div>

                    {/* 5. Tol & Parkir */}
                    <div className="p-3 rounded-lg border border-slate-100 dark:border-white/5 bg-slate-50/50 dark:bg-zinc-800/40">
                      <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                        <span className="flex items-center gap-1.5 font-medium text-foreground">
                          <Receipt className="w-3.5 h-3.5 text-blue-500" /> Tol &amp; Parkir
                        </span>
                        <span className="font-mono font-semibold text-foreground text-[11px]">
                          {getPctOfGross(Number(detail.info.tollAndParkingCost))}%
                        </span>
                      </div>
                      <div className="text-sm font-bold font-mono text-foreground">
                        Rp {Number(detail.info.tollAndParkingCost).toLocaleString('id-ID')}
                      </div>
                      <div className="h-1.5 w-full bg-slate-200 dark:bg-zinc-700 rounded-full mt-2 overflow-hidden">
                        <div
                          className="h-full bg-blue-500 rounded-full"
                          style={{ width: `${Math.min(100, Number(getPctOfGross(Number(detail.info.tollAndParkingCost))))}%` }}
                        />
                      </div>
                    </div>

                    {/* 6. Derek & Bengkel Insidental */}
                    <div className="p-3 rounded-lg border border-slate-100 dark:border-white/5 bg-slate-50/50 dark:bg-zinc-800/40">
                      <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                        <span className="flex items-center gap-1.5 font-medium text-foreground">
                          <Wrench className="w-3.5 h-3.5 text-rose-500" /> Derek / Perbaikan
                        </span>
                        <span className="font-mono font-semibold text-foreground text-[11px]">
                          {getPctOfGross(Number(detail.info.incidentalRepairCost))}%
                        </span>
                      </div>
                      <div className="text-sm font-bold font-mono text-foreground">
                        Rp {Number(detail.info.incidentalRepairCost).toLocaleString('id-ID')}
                      </div>
                      <div className="h-1.5 w-full bg-slate-200 dark:bg-zinc-700 rounded-full mt-2 overflow-hidden">
                        <div
                          className="h-full bg-rose-500 rounded-full"
                          style={{ width: `${Math.min(100, Number(getPctOfGross(Number(detail.info.incidentalRepairCost))))}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* CONSOLIDATION IF HAS REPLACEMENT */}
                {detail.relatedSpjs && detail.relatedSpjs.length > 1 && (
                  <div className="bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/40 p-4 rounded-xl text-xs space-y-2">
                    <span className="font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                      <Layers className="w-4 h-4 text-amber-600" />
                      Konsolidasi Skenario 3 (Armada Pengganti Breakdown):
                    </span>
                    <p className="text-amber-800 dark:text-amber-300 text-[11px]">
                      Pendapatan tiket tetap utuh di perjalanan awal, sementara biaya operasional bus pengganti digabungkan untuk mencerminkan profitabilitas perjalanan sebenarnya.
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {detail.relatedSpjs.map((r) => (
                        <Badge
                          key={r.id}
                          variant="secondary"
                          className="bg-white dark:bg-zinc-800 border border-amber-300 text-amber-900 dark:text-amber-200 font-mono py-1 px-2.5"
                        >
                          {r.role === 'PARENT' ? 'Armada Utama: ' : 'Armada Pengganti: '}
                          <strong className="ml-1">{r.vehicleCode}</strong> ({r.spjNo})
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </TabsContent>

              {/* ======================================================== */}
              {/* TAB 3: RINCIAN POS PENDAPATAN & BEBAN AKUNTANSI          */}
              {/* ======================================================== */}
              <TabsContent value="breakdown" className="space-y-5 mt-0">
                {/* 1. SEKSI PENDAPATAN */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-foreground flex items-center gap-1.5 uppercase tracking-wider">
                      <DollarSign className="h-4 w-4 text-blue-600" />
                      Pos Pendapatan Operasional (Gross Revenue)
                    </h4>
                    <span className="text-xs font-mono font-bold text-blue-600 dark:text-blue-400">
                      Subtotal: Rp {gross.toLocaleString('id-ID')}
                    </span>
                  </div>

                  <div className="border border-slate-200 dark:border-white/10 rounded-xl overflow-hidden text-xs bg-white dark:bg-zinc-900">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50 dark:bg-zinc-900/80 text-muted-foreground border-b border-slate-200 dark:border-white/10 font-semibold text-[11px]">
                        <tr>
                          <th className="py-2.5 px-3.5">Akun Pendapatan</th>
                          <th className="py-2.5 px-3">Cost Center</th>
                          <th className="py-2.5 px-3">Keterangan Transaksi</th>
                          <th className="py-2.5 px-3.5 text-right">Nominal</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                        {detail.revenueDetails.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="text-center py-6 text-muted-foreground italic">
                              Tidak ada rincian pendapatan terdaftar.
                            </td>
                          </tr>
                        ) : (
                          detail.revenueDetails.map((r, idx) => (
                            <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-white/5 transition-colors">
                              <td className="py-2.5 px-3.5 font-semibold text-foreground">
                                {r.source}
                              </td>
                              <td className="py-2.5 px-3">
                                <Badge variant="outline" className="font-mono text-[10px] text-muted-foreground">
                                  {r.costCenterCode || defaultCostCenterCode}
                                </Badge>
                              </td>
                              <td className="py-2.5 px-3 text-muted-foreground">
                                {r.description}
                              </td>
                              <td className="py-2.5 px-3.5 text-right font-mono font-bold text-blue-600 dark:text-blue-400">
                                Rp {Number(r.amount).toLocaleString('id-ID')}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* 2. SEKSI BEBAN OPERASIONAL */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-foreground flex items-center gap-1.5 uppercase tracking-wider">
                      <Receipt className="h-4 w-4 text-rose-600" />
                      Pos Beban Langsung Operasional (SPJ Direct Cost)
                    </h4>
                    <span className="text-xs font-mono font-bold text-rose-600 dark:text-rose-400">
                      Subtotal: - Rp {totalCost.toLocaleString('id-ID')}
                    </span>
                  </div>

                  <div className="border border-slate-200 dark:border-white/10 rounded-xl overflow-hidden text-xs bg-white dark:bg-zinc-900">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50 dark:bg-zinc-900/80 text-muted-foreground border-b border-slate-200 dark:border-white/10 font-semibold text-[11px]">
                        <tr>
                          <th className="py-2.5 px-3.5">Kategori Beban</th>
                          <th className="py-2.5 px-3">Kode &amp; Akun COA</th>
                          <th className="py-2.5 px-3">Cost Center</th>
                          <th className="py-2.5 px-3">Keterangan Transaksi</th>
                          <th className="py-2.5 px-3.5 text-right">Nominal</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                        {detail.costDetails.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="text-center py-6 text-muted-foreground italic">
                              Tidak ada rincian beban langsung terdaftar.
                            </td>
                          </tr>
                        ) : (
                          detail.costDetails.map((c, idx) => (
                            <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-white/5 transition-colors">
                              <td className="py-2.5 px-3.5 font-semibold text-foreground flex items-center gap-1.5">
                                {c.accountCode === '51101' ? (
                                  <Fuel className="w-3.5 h-3.5 text-amber-500" />
                                ) : c.accountCode === '51102' ? (
                                  <UtensilsCrossed className="w-3.5 h-3.5 text-emerald-500" />
                                ) : c.accountCode === '52105' ? (
                                  <Coins className="w-3.5 h-3.5 text-indigo-500" />
                                ) : c.accountCode === '53101' ? (
                                  <Users className="w-3.5 h-3.5 text-sky-500" />
                                ) : c.accountCode === '55101' ? (
                                  <Wrench className="w-3.5 h-3.5 text-rose-500" />
                                ) : (
                                  <Receipt className="w-3.5 h-3.5 text-blue-500" />
                                )}
                                <span>{c.category}</span>
                              </td>
                              <td className="py-2.5 px-3 font-mono text-muted-foreground text-[11px]">
                                <span className="font-bold text-foreground">{c.accountCode}</span> - {c.accountName}
                              </td>
                              <td className="py-2.5 px-3">
                                <Badge variant="outline" className="font-mono text-[10px] text-muted-foreground">
                                  {c.costCenterCode || defaultCostCenterCode}
                                </Badge>
                              </td>
                              <td className="py-2.5 px-3 text-muted-foreground truncate max-w-[200px]">
                                {c.description}
                              </td>
                              <td className="py-2.5 px-3.5 text-right font-mono font-bold text-rose-600 dark:text-rose-400">
                                - Rp {Number(c.amount).toLocaleString('id-ID')}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Catatan Status Akrual Biaya Koordinasi Lapangan */}
                  {bookkeeping?.outstandingLiabilities?.items?.some((i) =>
                    i.category.toLowerCase().includes('koordinasi'),
                  ) && (
                    <div className="p-3 bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/40 rounded-xl flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
                      <Coins className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                      <div className="space-y-0.5">
                        <span className="font-semibold block">
                          Status Jasa Koordinasi Lapangan (Rp 240.000):
                        </span>
                        <span className="text-[11px] text-amber-800 dark:text-amber-300 leading-relaxed block">
                          Kewajiban koordinasi telah tercatat operasional di sistem (lihat tab <strong>Buku Pembukuan ➔ Kewajiban</strong>). Sesuai aturan akuntansi <em>Titik Beku (Freeze Point)</em>, jurnal akrual GL (Debit 52105 Beban Koordinasi, Kredit 22102 Utang Koordinasi) baru diposting otomatis ke Buku Besar saat status SPJ armada menjadi <strong>COMPLETED</strong> atau <strong>SETTLED</strong> untuk mencegah multi-reversal selama perjalanan berlangsung.
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* BOTTOM WATERFALL EQUATION */}
                <div className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-zinc-900/60 flex flex-wrap items-center justify-between text-xs gap-3">
                  <div className="flex items-center gap-2">
                    <Scale className="w-4 h-4 text-emerald-600" />
                    <span className="font-medium text-muted-foreground">Rekapitulasi:</span>
                    <span className="font-mono font-semibold text-blue-600">
                      Omzet Rp {gross.toLocaleString('id-ID')}
                    </span>
                    <span className="text-muted-foreground">-</span>
                    <span className="font-mono font-semibold text-rose-600">
                      Beban Rp {totalCost.toLocaleString('id-ID')}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 font-bold">
                    <span className="text-muted-foreground">Net Margin:</span>
                    <span className={`font-mono text-sm ${isPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                      Rp {margin.toLocaleString('id-ID')} ({ratio}%)
                    </span>
                  </div>
                </div>
              </TabsContent>

              {/* ======================================================== */}
              {/* TAB 4: JURNAL GL (DOUBLE ENTRY INTEGRITY)                 */}
              {/* ======================================================== */}
              <TabsContent value="journals" className="space-y-4 mt-0">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 bg-slate-50 dark:bg-zinc-900/60 rounded-xl border border-slate-200 dark:border-white/10 text-xs">
                  <div className="flex items-center gap-2 flex-wrap">
                    <CheckCircle2 className={`w-4 h-4 ${isJournalBalanced ? 'text-emerald-600' : 'text-amber-500'}`} />
                    <span className="font-semibold text-foreground">
                      Double-Entry Posting Integrity:
                    </span>
                    <Badge variant="outline" className={isJournalBalanced ? 'text-emerald-700 bg-emerald-50 border-emerald-200' : 'text-amber-700 bg-amber-50'}>
                      {isJournalBalanced ? 'Seimbang (Balance)' : 'Discrepancy'}
                    </Badge>
                    {detail.journalEntries.some((j) => j.status === 'REVERSED') && (
                      <Badge variant="outline" className="text-[10px] border-rose-300 text-rose-700 bg-rose-50 dark:bg-rose-950/40 font-semibold">
                        {detail.journalEntries.filter((j) => j.status === 'REVERSED').length} Jurnal Dibalik (Reversed)
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-3 font-mono text-muted-foreground">
                    <span>Total Debit: <strong className="text-foreground">Rp {totalJurnalDebit.toLocaleString('id-ID')}</strong></span>
                    <span>•</span>
                    <span>Total Kredit: <strong className="text-foreground">Rp {totalJurnalCredit.toLocaleString('id-ID')}</strong></span>
                  </div>
                </div>

                <div className="border border-slate-200 dark:border-white/10 rounded-xl overflow-hidden text-xs bg-white dark:bg-zinc-900">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50 dark:bg-zinc-900/80 text-muted-foreground border-b border-slate-200 dark:border-white/10 font-semibold text-[11px]">
                      <tr>
                        <th className="py-2.5 px-3.5">No Jurnal</th>
                        <th className="py-2.5 px-3">Tanggal</th>
                        <th className="py-2.5 px-3">Sumber</th>
                        <th className="py-2.5 px-3">Keterangan / Uraian</th>
                        <th className="py-2.5 px-3 text-right">Debit</th>
                        <th className="py-2.5 px-3 text-right">Kredit</th>
                        <th className="py-2.5 px-3 text-center">Status GL</th>
                        <th className="py-2.5 px-3.5 text-center">Rincian</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                      {detail.journalEntries.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="text-center py-8 text-muted-foreground italic">
                            Belum ada entri jurnal terposting untuk perjalanan ini.
                          </td>
                        </tr>
                      ) : (
                        detail.journalEntries.map((j) => {
                          const isExpanded = !!expandedJournals[j.journalId];
                          const debNum = Number(j.totalDebit || 0);
                          const credNum = Number(j.totalCredit || 0);
                          const isBal = Math.abs(debNum - credNum) < 1;
                          const diffNum = Math.abs(debNum - credNum);
                          const isReversed = j.status === 'REVERSED';

                          return (
                            <>
                              <tr
                                key={j.journalId}
                                className={`hover:bg-slate-50/50 dark:hover:bg-white/5 transition-colors ${
                                  isReversed ? 'bg-rose-50/30 dark:bg-rose-950/20 opacity-80' : ''
                                }`}
                              >
                                <td className="py-2.5 px-3.5 font-mono font-bold text-foreground">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className={isReversed ? 'line-through text-muted-foreground' : ''}>
                                      {j.journalNo}
                                    </span>
                                    {isReversed && (
                                      <Badge variant="outline" className="text-[9px] px-1 py-0 border-rose-300 text-rose-700 bg-rose-50 dark:bg-rose-950/40 font-semibold">
                                        Dibalik
                                      </Badge>
                                    )}
                                  </div>
                                </td>
                                <td className="py-2.5 px-3 text-muted-foreground font-mono text-[11px]">
                                  {j.journalDate}
                                </td>
                                <td className="py-2.5 px-3">
                                  <Badge variant="outline" className="font-mono text-[10px]">
                                    {j.sourceType}
                                  </Badge>
                                </td>
                                <td className="py-2.5 px-3 text-muted-foreground truncate max-w-[200px]" title={j.description}>
                                  {j.description}
                                </td>
                                <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                                  Rp {debNum.toLocaleString('id-ID')}
                                </td>
                                <td className="py-2.5 px-3 text-right font-mono font-bold text-blue-600 dark:text-blue-400">
                                  Rp {credNum.toLocaleString('id-ID')}
                                </td>
                                <td className="py-2.5 px-3 text-center">
                                  <div className="flex flex-col items-center gap-0.5">
                                    <Badge
                                      variant="outline"
                                      className={`text-[9px] px-1.5 py-0 font-bold ${
                                        isReversed
                                          ? 'border-rose-400 text-rose-700 bg-rose-50 dark:bg-rose-950/40'
                                          : 'border-emerald-400 text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40'
                                      }`}
                                    >
                                      {isReversed ? 'REVERSED' : 'POSTED'}
                                    </Badge>
                                    <span className={`text-[9px] font-mono ${isBal ? 'text-muted-foreground' : 'text-amber-600 font-semibold'}`}>
                                      {isBal ? '✓ Seimbang' : '⚠ Selisih'}
                                    </span>
                                  </div>
                                </td>
                                <td className="py-2.5 px-3.5 text-center">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => toggleJournal(j.journalId)}
                                    className="h-6 px-2 text-[10px] text-muted-foreground hover:text-foreground gap-1"
                                  >
                                    {isExpanded ? (
                                      <>
                                        <span>Tutup</span>
                                        <ChevronUp className="w-3 h-3" />
                                      </>
                                    ) : (
                                      <>
                                        <span>Lihat ({j.lines?.length || 0})</span>
                                        <ChevronDown className="w-3 h-3" />
                                      </>
                                    )}
                                  </Button>
                                </td>
                              </tr>

                              {/* EXPANDABLE LINE ITEMS ACCORDION */}
                              {isExpanded && j.lines && j.lines.length > 0 && (
                                <tr key={`${j.journalId}-lines`} className="bg-slate-50/70 dark:bg-zinc-800/50">
                                  <td colSpan={8} className="p-3">
                                    <div className="rounded-lg border border-slate-200 dark:border-zinc-700 overflow-hidden bg-white dark:bg-zinc-900">
                                      <div className="px-3 py-1.5 bg-slate-100/70 dark:bg-zinc-800 text-[10px] font-semibold text-muted-foreground flex items-center justify-between border-b flex-wrap gap-2">
                                        <div className="flex items-center gap-2">
                                          <span>Rincian Baris Jurnal Double-Entry ({j.journalNo})</span>
                                          <Badge
                                            variant="outline"
                                            className={`text-[9px] px-1.5 py-0 font-bold ${
                                              isReversed
                                                ? 'border-rose-400 text-rose-700 bg-rose-50 dark:bg-rose-950/40'
                                                : 'border-emerald-400 text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40'
                                            }`}
                                          >
                                            Status: {isReversed ? 'REVERSED (Dibatalkan)' : 'POSTED (Aktif)'}
                                          </Badge>
                                        </div>
                                        <div className="flex items-center gap-1.5 font-mono text-[10px] text-muted-foreground flex-wrap">
                                          <span>Debit: <strong className="text-foreground">Rp {debNum.toLocaleString('id-ID')}</strong></span>
                                          <span>•</span>
                                          <span>Kredit: <strong className="text-foreground">Rp {credNum.toLocaleString('id-ID')}</strong></span>
                                          <span>•</span>
                                          <span className={isBal ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-rose-600 font-bold'}>
                                            Selisih: Rp {diffNum.toLocaleString('id-ID')}
                                          </span>
                                        </div>
                                      </div>
                                      <table className="w-full text-left text-[11px]">
                                        <thead className="bg-slate-50/40 dark:bg-zinc-900 border-b text-[10px] text-muted-foreground">
                                          <tr>
                                            <th className="py-1.5 px-3">#</th>
                                            <th className="py-1.5 px-3">Kode Akun</th>
                                            <th className="py-1.5 px-3">Nama Akun COA</th>
                                            <th className="py-1.5 px-3">Uraian Transaksi</th>
                                            <th className="py-1.5 px-3 text-right">Debit</th>
                                            <th className="py-1.5 px-3 text-right">Kredit</th>
                                          </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                                          {j.lines.map((line, lIdx) => (
                                            <tr key={lIdx} className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/30">
                                              <td className="py-1.5 px-3 font-mono text-muted-foreground text-[10px]">
                                                {line.lineNo || lIdx + 1}
                                              </td>
                                              <td className="py-1.5 px-3 font-mono font-bold text-foreground">
                                                {line.accountCode}
                                              </td>
                                              <td className="py-1.5 px-3 font-medium text-foreground">
                                                {line.accountName}
                                              </td>
                                              <td className="py-1.5 px-3 text-muted-foreground truncate max-w-[220px]">
                                                {line.description}
                                              </td>
                                              <td className="py-1.5 px-3 text-right font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                                                {Number(line.debit) > 0 ? `Rp ${Number(line.debit).toLocaleString('id-ID')}` : '-'}
                                              </td>
                                              <td className="py-1.5 px-3 text-right font-mono font-semibold text-blue-600 dark:text-blue-400">
                                                {Number(line.credit) > 0 ? `Rp ${Number(line.credit).toLocaleString('id-ID')}` : '-'}
                                              </td>
                                            </tr>
                                          ))}
                                        </tbody>
                                      </table>
                                    </div>
                                  </td>
                                </tr>
                              )}
                            </>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </TabsContent>
            </Tabs>
          </div>
        )}

        <div className="border-t pt-4 flex items-center justify-between mt-6">
          <div className="text-[11px] text-muted-foreground flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5 text-slate-400" />
            <span>Sistem Keuangan Terpadu SS Travel • Standar Akuntansi Pembukuan Bus Indonesia</span>
          </div>
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            Tutup
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
