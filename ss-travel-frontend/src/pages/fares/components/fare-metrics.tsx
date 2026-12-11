import { MetricCardGridSkeleton } from '@/components/shared/skeleton-loaders';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Calendar, Sparkles, Ticket } from 'lucide-react';
import React from 'react';
import { formatCurrency } from '../utils';

interface FareMetricsProps {
  loading: boolean;
  seasonsCount: number;
  activeSeasonsCount: number;
  matricesCount: number;
  avgRegulerFare: number;
  regulerCount: number;
  avgSeasonalFare: number;
  seasonalCount: number;
}

export const FareMetrics: React.FC<FareMetricsProps> = ({
  loading,
  seasonsCount,
  activeSeasonsCount,
  matricesCount,
  avgRegulerFare,
  regulerCount,
  avgSeasonalFare,
  seasonalCount,
}) => {
  if (loading) {
    return <MetricCardGridSkeleton count={4} />;
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      <Card className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs border-l-4 border-l-primary">
        <CardHeader className="p-4 pb-2">
          <CardDescription className="text-xs">
            Kalender Musim Tarif
          </CardDescription>
          <CardTitle className="text-2xl font-black text-primary flex items-center justify-between">
            <span>
              {seasonsCount}{' '}
              <span className="text-sm font-semibold text-muted-foreground">
                Musim
              </span>
            </span>
            <Calendar className="h-5 w-5 opacity-40 text-primary" />
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-3">
          <p className="text-[11px] text-muted-foreground">
            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
              {activeSeasonsCount} musim aktif
            </span>{' '}
            termasuk REGULER
          </p>
        </CardContent>
      </Card>

      <Card className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs border-l-4 border-l-blue-600">
        <CardHeader className="p-4 pb-2">
          <CardDescription className="text-xs">
            Matriks Terkonfigurasi
          </CardDescription>
          <CardTitle className="text-2xl font-bold text-blue-600 dark:text-blue-400 flex items-center justify-between">
            <span>
              {matricesCount}{' '}
              <span className="text-sm font-semibold text-muted-foreground">
                Entri
              </span>
            </span>
            <Ticket className="h-5 w-5 opacity-40 text-blue-600" />
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-3">
          <p className="text-[11px] text-muted-foreground">
            Kombinasi rute AKAP &amp; kelas kabin
          </p>
        </CardContent>
      </Card>

      <Card className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs border-l-4 border-l-emerald-600">
        <CardHeader className="p-4 pb-2">
          <CardDescription className="text-xs">
            Rata-Rata Tarif Reguler
          </CardDescription>
          <CardTitle className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 flex items-center justify-between">
            <span>{formatCurrency(avgRegulerFare)}</span>
            <Sparkles className="h-5 w-5 opacity-40 text-emerald-600" />
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-3">
          <p className="text-[11px] text-muted-foreground">
            Dari {regulerCount} entri tarif standar harian
          </p>
        </CardContent>
      </Card>

      <Card className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs border-l-4 border-l-amber-500">
        <CardHeader className="p-4 pb-2">
          <CardDescription className="text-xs">
            Rata-Rata Tarif Peak / Tuslah
          </CardDescription>
          <CardTitle className="text-2xl font-bold text-amber-600 dark:text-amber-400 flex items-center justify-between">
            <span>{formatCurrency(avgSeasonalFare)}</span>
            <Ticket className="h-5 w-5 opacity-40 text-amber-500" />
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-3">
          <p className="text-[11px] text-muted-foreground">
            Dari {seasonalCount} entri kalender musim khusus
          </p>
        </CardContent>
      </Card>
    </div>
  );
};
