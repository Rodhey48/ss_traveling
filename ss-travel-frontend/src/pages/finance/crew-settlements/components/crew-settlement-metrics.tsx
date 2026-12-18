import { MetricCardGridSkeleton } from '@/components/shared/skeleton-loaders';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type { PendingCrewSettlementsResponse } from '@/types';
import { Clock, FileCheck2, Receipt, Users } from 'lucide-react';
import React from 'react';
import { formatRupiah } from '../utils';

interface CrewSettlementMetricsProps {
  loading: boolean;
  pendingData: PendingCrewSettlementsResponse | null;
  batchCount: number;
}

export const CrewSettlementMetrics: React.FC<CrewSettlementMetricsProps> = ({
  loading,
  pendingData,
  batchCount,
}) => {
  if (loading && !pendingData) {
    return <MetricCardGridSkeleton count={4} />;
  }

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <Card className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs border-l-4 border-l-rose-600">
        <CardHeader className="p-4 pb-2">
          <CardDescription className="text-xs">
            Total Hak Kru Menggantung (Pending)
          </CardDescription>
          <CardTitle className="text-xl font-bold font-mono text-rose-600 dark:text-rose-400 flex items-center justify-between">
            <span>{formatRupiah(pendingData?.totalPendingAmount || 0)}</span>
            <Clock className="h-5 w-5 opacity-40 text-rose-600" />
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-3">
          <p className="text-[11px] text-muted-foreground">
            {pendingData?.totalPendingCount || 0} pos kompensasi menunggu
            pencairan transfer
          </p>
        </CardContent>
      </Card>

      <Card className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs border-l-4 border-l-amber-600">
        <CardHeader className="p-4 pb-2">
          <CardDescription className="text-xs">
            Personil Kru Menunggu Bayar
          </CardDescription>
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
          <CardDescription className="text-xs">
            Total Pos Hak Kompensasi
          </CardDescription>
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
          <CardDescription className="text-xs">
            Total Batch Pernah Diproses
          </CardDescription>
          <CardTitle className="text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400 flex items-center justify-between">
            <span>{batchCount} Batch</span>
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
  );
};
