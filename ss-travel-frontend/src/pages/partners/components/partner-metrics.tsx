import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Compass, Receipt, Users, Utensils } from 'lucide-react';
import React from 'react';
import { formatCurrency } from '../utils';

interface PartnerMetricsProps {
  loading: boolean;
  restaurantCount: number;
  activeRestCount: number;
  avgRatePerPax: number;
  coordinatorCount: number;
  activeCoordCount: number;
  ruleCount: number;
}

export const PartnerMetrics: React.FC<PartnerMetricsProps> = ({
  loading,
  restaurantCount,
  activeRestCount,
  avgRatePerPax,
  coordinatorCount,
  activeCoordCount,
  ruleCount,
}) => {
  if (loading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 animate-pulse">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-24 rounded-xl bg-slate-200/60 dark:bg-zinc-800/60"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      <Card className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs border-l-4 border-l-primary">
        <CardHeader className="p-4 pb-2">
          <CardDescription className="text-xs">Rumah Makan Mitra</CardDescription>
          <CardTitle className="text-2xl font-black text-primary flex items-center justify-between">
            <span>
              {restaurantCount}{' '}
              <span className="text-sm font-semibold text-muted-foreground">
                Mitra
              </span>
            </span>
            <Utensils className="h-5 w-5 opacity-40 text-primary" />
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-3">
          <p className="text-[11px] text-muted-foreground">
            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
              {activeRestCount} RM aktif
            </span>{' '}
            (Subang, Gringsing, Batang)
          </p>
        </CardContent>
      </Card>

      <Card className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs border-l-4 border-l-blue-600">
        <CardHeader className="p-4 pb-2">
          <CardDescription className="text-xs">Tarif Servis Makan</CardDescription>
          <CardTitle className="text-2xl font-bold text-blue-600 dark:text-blue-400 flex items-center justify-between">
            <span>
              {formatCurrency(avgRatePerPax)}{' '}
              <span className="text-sm font-semibold text-muted-foreground">
                / pax
              </span>
            </span>
            <Receipt className="h-5 w-5 opacity-40 text-blue-600" />
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-3">
          <p className="text-[11px] text-muted-foreground">
            Standar Kupon Makan Penumpang AKAP
          </p>
        </CardContent>
      </Card>

      <Card className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs border-l-4 border-l-amber-500">
        <CardHeader className="p-4 pb-2">
          <CardDescription className="text-xs">Koordinator Lapangan</CardDescription>
          <CardTitle className="text-2xl font-bold text-amber-700 dark:text-amber-400 flex items-center justify-between">
            <span>
              {coordinatorCount}{' '}
              <span className="text-sm font-semibold text-muted-foreground">
                Mitra Korlap
              </span>
            </span>
            <Users className="h-5 w-5 opacity-40 text-amber-500" />
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-3">
          <p className="text-[11px] text-muted-foreground">
            <span className="text-emerald-600 font-semibold">
              {activeCoordCount} aktif
            </span>{' '}
            (Pengurus Jalur Barat, Timur, Tengah)
          </p>
        </CardContent>
      </Card>

      <Card className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs border-l-4 border-l-purple-600">
        <CardHeader className="p-4 pb-2">
          <CardDescription className="text-xs">Aturan Fee per Rute</CardDescription>
          <CardTitle className="text-2xl font-bold text-purple-700 dark:text-purple-400 flex items-center justify-between">
            <span>
              {ruleCount}{' '}
              <span className="text-sm font-semibold text-muted-foreground">
                Trayek
              </span>
            </span>
            <Compass className="h-5 w-5 opacity-40 text-purple-600" />
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-3">
          <p className="text-[11px] text-muted-foreground">
            Standar Rp 10.000 / pax per tiket terjual
          </p>
        </CardContent>
      </Card>
    </div>
  );
};
