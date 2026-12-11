import { MetricCardGridSkeleton } from '@/components/shared/skeleton-loaders';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { CheckCircle2, FileText, RotateCcw } from 'lucide-react';
import React from 'react';
import { formatRupiah } from '../utils';

interface JournalMetricsProps {
  loading: boolean;
  hasJournals: boolean;
  total: number;
  postedCount: number;
  totalDebitSum: number;
  reversedCount: number;
}

export const JournalMetrics: React.FC<JournalMetricsProps> = ({
  loading,
  hasJournals,
  total,
  postedCount,
  totalDebitSum,
  reversedCount,
}) => {
  if (loading && !hasJournals) {
    return <MetricCardGridSkeleton count={3} />;
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <Card className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs border-l-4 border-l-blue-600">
        <CardHeader className="flex flex-row items-center justify-between p-4 pb-2">
          <CardDescription className="text-xs">
            Total Jurnal Terdata
          </CardDescription>
          <div className="p-2 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 rounded-lg">
            <FileText className="h-4 w-4" />
          </div>
        </CardHeader>
        <CardContent className="px-4 pb-3">
          <CardTitle className="text-2xl font-bold font-mono text-slate-900 dark:text-white">
            {total} Jurnal
          </CardTitle>
          <p className="text-xs text-muted-foreground mt-1">
            {postedCount} aktif diposting pada filter terpilih
          </p>
        </CardContent>
      </Card>

      <Card className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs border-l-4 border-l-emerald-600">
        <CardHeader className="flex flex-row items-center justify-between p-4 pb-2">
          <CardDescription className="text-xs">
            Akumulasi Nominal Transaksi
          </CardDescription>
          <div className="p-2 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-lg">
            <CheckCircle2 className="h-4 w-4" />
          </div>
        </CardHeader>
        <CardContent className="px-4 pb-3">
          <CardTitle className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
            {formatRupiah(totalDebitSum)}
          </CardTitle>
          <p className="text-xs text-muted-foreground mt-1">
            Total Debit = Total Kredit (Seimbang)
          </p>
        </CardContent>
      </Card>

      <Card className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs border-l-4 border-l-rose-600">
        <CardHeader className="flex flex-row items-center justify-between p-4 pb-2">
          <CardDescription className="text-xs">
            Jurnal Dibalik (Reversed)
          </CardDescription>
          <div className="p-2 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 rounded-lg">
            <RotateCcw className="h-4 w-4" />
          </div>
        </CardHeader>
        <CardContent className="px-4 pb-3">
          <CardTitle className="text-2xl font-bold font-mono text-rose-600 dark:text-rose-400">
            {reversedCount} Dibatalkan
          </CardTitle>
          <p className="text-xs text-muted-foreground mt-1">
            Koreksi transaksi melalui jurnal pembalik sah
          </p>
        </CardContent>
      </Card>
    </div>
  );
};
