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
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Building2,
  Bus,
  Clock,
  FileText,
  Loader2,
  Printer,
  Receipt,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';
import { ReportService } from '@/services/report.service';
import type { TripProfitabilityViewMode } from '@/types';
import { TabBookkeeping } from './components/tab-bookkeeping';
import { TabMarginOverview } from './components/tab-margin-overview';
import { TabFinancialBreakdown } from './components/tab-financial-breakdown';
import { TabGlJournals } from './components/tab-gl-journals';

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
    0,
  );
  const totalJurnalCredit = (detail?.journalEntries || []).reduce(
    (acc, curr) => acc + Number(curr.totalCredit || 0),
    0,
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

              {/* TAB 1: BUKU PEMBUKUAN (CASH FLOW, HUTANG & PIUTANG) */}
              <TabBookkeeping
                detail={detail}
                bookkeeping={bookkeeping}
                gross={gross}
                totalCost={totalCost}
                margin={margin}
                ratio={ratio}
                isPositive={isPositive}
                hasRecognizedRevenueInGl={hasRecognizedRevenueInGl}
              />

              {/* TAB 2: GRAFIK & MARGIN (COST DRIVERS) */}
              <TabMarginOverview
                detail={detail}
                gross={gross}
                totalCost={totalCost}
                margin={margin}
                ratio={ratio}
                isPositive={isPositive}
                hasRecognizedRevenueInGl={hasRecognizedRevenueInGl}
                marginStatus={marginStatus}
                getPctOfGross={getPctOfGross}
                bookkeeping={bookkeeping}
              />

              {/* TAB 3: RINCIAN POS PENDAPATAN & BEBAN AKUNTANSI */}
              <TabFinancialBreakdown
                detail={detail}
                gross={gross}
                totalCost={totalCost}
                margin={margin}
                ratio={ratio}
                isPositive={isPositive}
                defaultCostCenterCode={defaultCostCenterCode}
                bookkeeping={bookkeeping}
              />

              {/* TAB 4: JURNAL GL (DOUBLE ENTRY INTEGRITY) */}
              <TabGlJournals
                journalEntries={detail.journalEntries}
                totalJurnalDebit={totalJurnalDebit}
                totalJurnalCredit={totalJurnalCredit}
                isJournalBalanced={isJournalBalanced}
                expandedJournals={expandedJournals}
                toggleJournal={toggleJournal}
              />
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
