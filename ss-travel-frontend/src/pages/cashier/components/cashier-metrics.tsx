import { MetricCardGridSkeleton } from '@/components/shared/skeleton-loaders';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  AlertTriangle,
  Bus,
  CheckCircle2,
  Coins,
} from 'lucide-react';
import React from 'react';
import { formatRupiah } from '../utils';

interface CashierMetricsProps {
  loading: boolean;
  hasInitialData: boolean;
  totalPending: number;
  totalDiscrepancies: number;
  totalSettled: number;
  totalBkmToday: number;
}

export const CashierMetrics: React.FC<CashierMetricsProps> = ({
  loading,
  hasInitialData,
  totalPending,
  totalDiscrepancies,
  totalSettled,
  totalBkmToday,
}) => {
  if (loading && !hasInitialData) {
    return <MetricCardGridSkeleton count={4} />;
  }

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <Card className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs border-l-4 border-l-blue-600">
        <CardHeader className="p-4 pb-2">
          <CardDescription className="text-xs">
            SPJ Siap Rekonsiliasi
          </CardDescription>
          <CardTitle className="text-2xl font-black text-blue-600 dark:text-blue-400 flex items-center justify-between">
            <span>
              {totalPending}{' '}
              <span className="text-sm font-semibold text-muted-foreground">
                SPJ
              </span>
            </span>
            <Bus className="h-5 w-5 opacity-40 text-blue-600" />
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-3">
          <p className="text-[11px] text-muted-foreground">
            Menunggu bus tiba &amp; hitung kas fisik
          </p>
        </CardContent>
      </Card>

      <Card className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs border-l-4 border-l-rose-600">
        <CardHeader className="p-4 pb-2">
          <CardDescription className="text-xs">
            Temuan Selisih (Investigasi FM)
          </CardDescription>
          <CardTitle className="text-2xl font-bold text-rose-600 dark:text-rose-400 flex items-center justify-between">
            <span>
              {totalDiscrepancies}{' '}
              <span className="text-sm font-semibold text-muted-foreground">
                Kasus
              </span>
            </span>
            <AlertTriangle className="h-5 w-5 opacity-40 text-rose-600" />
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-3">
          <p className="text-[11px] text-muted-foreground">
            Skenario 4: Butuh otorisasi Manajer Keuangan
          </p>
        </CardContent>
      </Card>

      <Card className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs border-l-4 border-l-emerald-600">
        <CardHeader className="p-4 pb-2">
          <CardDescription className="text-xs">
            Settlement Terverifikasi
          </CardDescription>
          <CardTitle className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 flex items-center justify-between">
            <span>
              {totalSettled}{' '}
              <span className="text-sm font-semibold text-muted-foreground">
                Tuntas
              </span>
            </span>
            <CheckCircle2 className="h-5 w-5 opacity-40 text-emerald-600" />
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-3">
          <p className="text-[11px] text-muted-foreground">
            Kas seimbang &amp; jurnal GL diposting
          </p>
        </CardContent>
      </Card>

      <Card className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs border-l-4 border-l-amber-600">
        <CardHeader className="p-4 pb-2">
          <CardDescription className="text-xs">
            Kas Fisik Masuk (BKM)
          </CardDescription>
          <CardTitle className="text-xl font-bold text-amber-700 dark:text-amber-400 flex items-center justify-between font-mono">
            <span>{formatRupiah(totalBkmToday)}</span>
            <Coins className="h-5 w-5 opacity-40 text-amber-600" />
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-3">
          <p className="text-[11px] text-muted-foreground">
            Sisa UJ kembali + penerimaan tiket &amp; kargo
          </p>
        </CardContent>
      </Card>
    </div>
  );
};
