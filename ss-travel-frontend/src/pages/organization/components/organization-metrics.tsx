import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { MetricCardGridSkeleton } from '@/components/shared/skeleton-loaders';
import {
  Briefcase,
  Building2,
  Layers,
  TrendingUp,
} from 'lucide-react';
import React from 'react';

interface OrganizationMetricsProps {
  loading: boolean;
  companyName: string;
  companyCode: string;
  currency: string;
  timezone: string;
  businessUnitCount: number;
  costCenterCount: number;
  profitCenterCount: number;
}

export const OrganizationMetrics: React.FC<OrganizationMetricsProps> = ({
  loading,
  companyName,
  companyCode,
  currency,
  timezone,
  businessUnitCount,
  costCenterCount,
  profitCenterCount,
}) => {
  if (loading) {
    return <MetricCardGridSkeleton count={4} />;
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      <Card className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs border-l-4 border-l-primary">
        <CardHeader className="p-4 pb-2">
          <CardDescription className="text-xs">Entitas Perusahaan</CardDescription>
          <CardTitle className="text-lg font-black text-primary flex items-center justify-between">
            <span className="truncate">{companyName || 'PT SS Travelink'}</span>
            <Building2 className="h-5 w-5 opacity-40 text-primary shrink-0" />
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-3">
          <p className="text-[11px] text-muted-foreground font-mono">
            Kode: <strong>{companyCode || 'SST'}</strong> &bull; {currency} &bull; {timezone}
          </p>
        </CardContent>
      </Card>

      <Card className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs border-l-4 border-l-blue-600">
        <CardHeader className="p-4 pb-2">
          <CardDescription className="text-xs">Lini Unit Bisnis</CardDescription>
          <CardTitle className="text-2xl font-bold text-blue-600 dark:text-blue-400 flex items-center justify-between">
            <span>
              {businessUnitCount}{' '}
              <span className="text-sm font-semibold text-muted-foreground">
                Unit Usaha
              </span>
            </span>
            <Briefcase className="h-5 w-5 opacity-40 text-blue-600" />
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-3">
          <p className="text-[11px] text-muted-foreground">
            AKAP Reguler, Pariwisata / Charter, Shuttle
          </p>
        </CardContent>
      </Card>

      <Card className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs border-l-4 border-l-purple-600">
        <CardHeader className="p-4 pb-2">
          <CardDescription className="text-xs">Pusat Biaya (Cost Center)</CardDescription>
          <CardTitle className="text-2xl font-bold text-purple-700 dark:text-purple-400 flex items-center justify-between">
            <span>
              {costCenterCount}{' '}
              <span className="text-sm font-semibold text-muted-foreground">
                Pusat Biaya
              </span>
            </span>
            <Layers className="h-5 w-5 opacity-40 text-purple-600" />
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-3">
          <p className="text-[11px] text-muted-foreground">
            Pool Ciputat, Garasi, HQ, Ops AKAP &amp; Wisata
          </p>
        </CardContent>
      </Card>

      <Card className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs border-l-4 border-l-amber-500">
        <CardHeader className="p-4 pb-2">
          <CardDescription className="text-xs">Pusat Laba (Profit Center)</CardDescription>
          <CardTitle className="text-2xl font-bold text-amber-700 dark:text-amber-400 flex items-center justify-between">
            <span>
              {profitCenterCount}{' '}
              <span className="text-sm font-semibold text-muted-foreground">
                Pusat Laba
              </span>
            </span>
            <TrendingUp className="h-5 w-5 opacity-40 text-amber-500" />
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-3">
          <p className="text-[11px] text-muted-foreground">
            Analisis Margin Kontribusi Per Lini Usaha
          </p>
        </CardContent>
      </Card>
    </div>
  );
};
