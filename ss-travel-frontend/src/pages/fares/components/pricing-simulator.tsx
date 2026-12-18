import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { DatePicker } from '@/components/ui/date-picker';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { CalculatedFareResult, Route, SeatClass } from '@/types';
import {
  ArrowRight,
  Calculator,
  Route as RouteIcon,
} from 'lucide-react';
import React from 'react';
import { formatCurrency } from '../utils';

interface PricingSimulatorProps {
  routes: Route[];
  seatClasses: SeatClass[];
  simRouteId: string;
  setSimRouteId: (v: string) => void;
  simOrigin: string;
  setSimOrigin: (v: string) => void;
  simDestination: string;
  setSimDestination: (v: string) => void;
  simSeatClassId: string;
  setSimSeatClassId: (v: string) => void;
  simTravelDate: string;
  setSimTravelDate: (v: string) => void;
  calcResult: CalculatedFareResult | null;
  calculating: boolean;
  onSimulate: () => Promise<void>;
}

export const PricingSimulator: React.FC<PricingSimulatorProps> = ({
  routes,
  seatClasses,
  simRouteId,
  setSimRouteId,
  simOrigin,
  setSimOrigin,
  simDestination,
  setSimDestination,
  simSeatClassId,
  setSimSeatClassId,
  simTravelDate,
  setSimTravelDate,
  calcResult,
  calculating,
  onSimulate,
}) => {
  return (
    <Card className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs">
      <CardHeader className="p-4 pb-2">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-primary/10 text-primary">
            <Calculator className="h-4 w-4" />
          </div>
          <div>
            <CardTitle className="text-sm font-bold text-foreground">
              Simulator Engine Dynamic Pricing
            </CardTitle>
            <CardDescription className="text-[11px]">
              Uji perhitungan tarif tiket real-time: f(Rute, Tanggal Musim, Kelas
              Kursi)
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-4 pt-2">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-6 gap-3 items-end">
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1">
              <RouteIcon className="h-3 w-3 text-indigo-500" />
              Pilih Rute Trayek
            </label>
            <Select
              value={simRouteId}
              onValueChange={(val) => {
                setSimRouteId(val);
                if (val !== 'CUSTOM') {
                  const r = routes.find((item) => item.id === val);
                  if (r) {
                    setSimOrigin(r.origin);
                    setSimDestination(r.destination);
                  }
                }
              }}
            >
              <SelectTrigger className="h-8.5 text-xs">
                <SelectValue placeholder="Pilih Rute..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="CUSTOM" className="text-xs">
                  -- Manual Asal-Tujuan --
                </SelectItem>
                {routes.map((r) => (
                  <SelectItem key={r.id} value={r.id} className="text-xs">
                    {r.code} ({r.origin} ➔ {r.destination})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-muted-foreground">
              Kota Asal
            </label>
            <Input
              value={simOrigin}
              onChange={(e) => {
                setSimRouteId('CUSTOM');
                setSimOrigin(e.target.value.toUpperCase());
              }}
              placeholder="TANGERANG"
              className="h-8.5 text-xs font-mono font-bold uppercase"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-muted-foreground">
              Kota Tujuan
            </label>
            <Input
              value={simDestination}
              onChange={(e) => {
                setSimRouteId('CUSTOM');
                setSimDestination(e.target.value.toUpperCase());
              }}
              placeholder="YOGYAKARTA"
              className="h-8.5 text-xs font-mono font-bold uppercase"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-muted-foreground">
              Kelas Kursi Bus
            </label>
            <Select value={simSeatClassId} onValueChange={setSimSeatClassId}>
              <SelectTrigger className="h-8.5 text-xs">
                <SelectValue placeholder="Pilih Kelas" />
              </SelectTrigger>
              <SelectContent>
                {seatClasses.map((sc) => (
                  <SelectItem key={sc.id} value={sc.id} className="text-xs">
                    {sc.name} ({sc.code})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-muted-foreground">
              Tanggal Perjalanan
            </label>
            <DatePicker
              value={simTravelDate}
              onChange={setSimTravelDate}
              className="h-8.5 text-xs font-mono"
            />
          </div>
          <div>
            <Button
              onClick={onSimulate}
              disabled={calculating}
              className="w-full h-8.5 text-xs gap-1.5"
            >
              {calculating ? 'Menghitung...' : 'Hitung Tarif'}
            </Button>
          </div>
        </div>

        {calcResult && (
          <div className="mt-3.5 p-3.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-xs flex items-center gap-1.5">
                  {calcResult.origin}{' '}
                  <ArrowRight className="h-3 w-3 text-muted-foreground" />{' '}
                  {calcResult.destination}
                </span>
                {calcResult.routeCode && (
                  <Badge
                    variant="outline"
                    className="text-[10px] font-mono text-indigo-600 dark:text-indigo-400 border-indigo-200"
                  >
                    {calcResult.routeCode}
                  </Badge>
                )}
                <Badge variant="outline" className="text-[10px] font-mono">
                  {calcResult.seatClass.name}
                </Badge>
                {calcResult.isSeasonal ? (
                  <Badge className="bg-amber-600/15 text-amber-700 dark:text-amber-400 border-amber-200 text-[10px]">
                    Musim: {calcResult.seasonName}
                  </Badge>
                ) : (
                  <Badge variant="secondary" className="text-[10px]">
                    Tarif Reguler Harian
                  </Badge>
                )}
              </div>
              {calcResult.routeName && (
                <p className="text-[11px] text-indigo-600 dark:text-indigo-400 font-medium flex items-center gap-1">
                  <RouteIcon className="h-3 w-3" /> Trayek Terpilih:{' '}
                  {calcResult.routeName}
                </p>
              )}
              <p className="text-[11px] text-muted-foreground">
                Tanggal Keberangkatan Terpilih:{' '}
                <strong className="text-foreground">
                  {calcResult.travelDate}
                </strong>
              </p>
            </div>
            <div className="text-right shrink-0">
              <div className="text-[11px] text-muted-foreground font-medium">
                Harga Tiket Final
              </div>
              <div className="text-xl font-black text-emerald-600 dark:text-emerald-400">
                {formatCurrency(calcResult.amount)}
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
