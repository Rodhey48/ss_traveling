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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type {
  CalculatedCoordinatorFeeResult,
  CalculatedMealResult,
  Restaurant,
} from '@/types';
import { Calculator, UserCheck, Utensils } from 'lucide-react';
import React from 'react';
import { formatCurrency } from '../utils';

interface SimulationTabProps {
  restaurants: Restaurant[];
  simRestId: string;
  setSimRestId: (id: string) => void;
  simMealPax: number | string;
  setSimMealPax: (pax: number | string) => void;
  handleSimulateMeal: () => void;
  mealResult: CalculatedMealResult | null;
  simCoordOrigin: string;
  setSimCoordOrigin: (origin: string) => void;
  simCoordDestination: string;
  setSimCoordDestination: (dest: string) => void;
  simCoordPax: number | string;
  setSimCoordPax: (pax: number | string) => void;
  handleSimulateCoord: () => void;
  coordResult: CalculatedCoordinatorFeeResult | null;
  simulating: boolean;
}

export const SimulationTab: React.FC<SimulationTabProps> = ({
  restaurants,
  simRestId,
  setSimRestId,
  simMealPax,
  setSimMealPax,
  handleSimulateMeal,
  mealResult,
  simCoordOrigin,
  setSimCoordOrigin,
  simCoordDestination,
  setSimCoordDestination,
  simCoordPax,
  setSimCoordPax,
  handleSimulateCoord,
  coordResult,
  simulating,
}) => {
  return (
    <div className="space-y-6 pt-1">
      {/* Section A: Meal Expense Simulation */}
      <Card className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs">
        <CardHeader className="p-4 pb-2 border-b border-slate-200/80 dark:border-white/10">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-primary/10 text-primary">
              <Utensils className="h-4 w-4" />
            </div>
            <div>
              <CardTitle className="text-sm font-bold text-foreground">
                Kalkulator Servis Makan Penumpang (Addendum v1.9)
              </CardTitle>
              <CardDescription className="text-[11px]">
                Simulasi beban konsumsi kupon makan bus dan mekanisme settlement
                akuntansinya.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-4 pt-3 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <div className="sm:col-span-2 space-y-1">
              <label className="text-[11px] font-semibold text-muted-foreground">
                Pilih Rumah Makan
              </label>
              <Select value={simRestId} onValueChange={setSimRestId}>
                <SelectTrigger className="h-8.5 text-xs">
                  <SelectValue placeholder="Pilih RM Mitra" />
                </SelectTrigger>
                <SelectContent>
                  {restaurants.map((rm) => (
                    <SelectItem key={rm.id} value={rm.id} className="text-xs">
                      {rm.name} ({rm.city}) — {formatCurrency(rm.ratePerPax)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-semibold text-muted-foreground">
                  Pax
                </label>
                <div className="flex items-center gap-1">
                  {[12, 24, 32, 48].map((pax) => (
                    <button
                      key={pax}
                      type="button"
                      onClick={() => setSimMealPax(pax)}
                      className={`text-[10px] px-1.5 py-0.5 rounded cursor-pointer ${
                        simMealPax === pax
                          ? 'bg-primary text-primary-foreground font-bold'
                          : 'bg-muted text-muted-foreground hover:bg-muted/80'
                      }`}
                    >
                      {pax}
                    </button>
                  ))}
                </div>
              </div>
              <Input
                type="number"
                min={1}
                value={simMealPax}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === '') {
                    setSimMealPax('');
                    return;
                  }
                  const num = parseInt(val, 10);
                  setSimMealPax(isNaN(num) ? '' : num);
                }}
                onBlur={() => {
                  if (!simMealPax || Number(simMealPax) < 1) {
                    setSimMealPax(1);
                  }
                }}
                className="h-8.5 text-xs"
              />
            </div>

            <div>
              <Button
                onClick={handleSimulateMeal}
                disabled={simulating}
                className="w-full h-8.5 text-xs gap-1.5"
              >
                <Calculator className="h-3.5 w-3.5" /> Hitung Beban
              </Button>
            </div>
          </div>

          {mealResult && (
            <div className="p-3.5 rounded-xl border border-primary/20 bg-primary/5 flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-foreground flex items-center gap-2">
                  <span>{mealResult.restaurantName}</span>
                  <Badge variant="outline" className="text-[10px]">
                    {mealResult.settlementType === 'INVOICED_MONTHLY_AP'
                      ? 'Tagihan AP'
                      : 'Tunai UJ'}
                  </Badge>
                </div>
                <p className="text-[11px] text-muted-foreground font-mono">
                  {formatCurrency(mealResult.ratePerPax)} &times;{' '}
                  {mealResult.paxCount} Pax
                </p>
              </div>
              <div className="text-right">
                <div className="text-[11px] text-muted-foreground font-medium">
                  Total Beban Makan
                </div>
                <div className="text-2xl font-black font-mono text-primary">
                  {formatCurrency(mealResult.totalExpense)}
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Section B: Coordinator Fee Simulation */}
      <Card className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs">
        <CardHeader className="p-4 pb-2 border-b border-slate-200/80 dark:border-white/10">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-600">
              <UserCheck className="h-4 w-4" />
            </div>
            <div>
              <CardTitle className="text-sm font-bold text-foreground">
                Kalkulator Fee Koordinator Lapangan
              </CardTitle>
              <CardDescription className="text-[11px]">
                Simulasi kewajiban uang koordinasi rute perjalanan per lembar
                tiket terjual.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-4 pt-3 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-muted-foreground">
                Kota Asal (Origin)
              </label>
              <Input
                value={simCoordOrigin}
                onChange={(e) =>
                  setSimCoordOrigin(e.target.value.toUpperCase())
                }
                className="h-8.5 text-xs uppercase"
                placeholder="JAKARTA"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-muted-foreground">
                Kota Tujuan (Destination)
              </label>
              <Input
                value={simCoordDestination}
                onChange={(e) =>
                  setSimCoordDestination(e.target.value.toUpperCase())
                }
                className="h-8.5 text-xs uppercase"
                placeholder="YOGYAKARTA"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-muted-foreground">
                Jumlah Penumpang (Pax)
              </label>
              <Input
                type="number"
                min={1}
                value={simCoordPax}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === '') {
                    setSimCoordPax('');
                    return;
                  }
                  const num = parseInt(val, 10);
                  setSimCoordPax(isNaN(num) ? '' : num);
                }}
                onBlur={() => {
                  if (!simCoordPax || Number(simCoordPax) < 1) {
                    setSimCoordPax(1);
                  }
                }}
                className="h-8.5 text-xs"
              />
            </div>

            <div>
              <Button
                onClick={handleSimulateCoord}
                disabled={simulating}
                className="w-full h-8.5 text-xs gap-1.5 bg-amber-600 hover:bg-amber-700 text-white font-semibold"
              >
                <Calculator className="h-3.5 w-3.5" /> Hitung Fee
              </Button>
            </div>
          </div>

          {coordResult && (
            <div className="p-3.5 rounded-xl border border-amber-500/20 bg-amber-500/5 flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-foreground flex items-center gap-2">
                  <span>
                    Rute {coordResult.origin} &rarr; {coordResult.destination}
                  </span>
                  {coordResult.coordinatorName && (
                    <Badge
                      variant="outline"
                      className="text-[10px] text-amber-700 dark:text-amber-300 border-amber-300"
                    >
                      PIC: {coordResult.coordinatorName}
                    </Badge>
                  )}
                </div>
                <p className="text-[11px] text-muted-foreground font-mono mt-0.5">
                  Fee: {formatCurrency(coordResult.feePerPax)} &times;{' '}
                  {coordResult.paxCount} Pax
                </p>
                {coordResult.bankName && (
                  <p className="text-[11px] text-amber-700 dark:text-amber-300 font-mono mt-0.5">
                    🏦 Rekening: {coordResult.bankName} -{' '}
                    {coordResult.bankAccountNumber} (A.N.{' '}
                    {coordResult.bankAccountHolder})
                  </p>
                )}
              </div>

              <div className="text-right">
                <div className="text-[11px] text-muted-foreground font-medium">
                  Total Fee Jasa Korlap
                </div>
                <div className="text-2xl font-black font-mono text-amber-600 dark:text-amber-400">
                  {formatCurrency(coordResult.totalFee)}
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
