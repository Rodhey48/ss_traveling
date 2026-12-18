import { Badge } from '@/components/ui/badge';
import { TabsContent } from '@/components/ui/tabs';
import type { TripBookkeepingLedger, TripProfitabilityDetailResponse } from '@/types';
import {
  Coins,
  DollarSign,
  Fuel,
  Layers,
  Percent,
  Receipt,
  TrendingDown,
  TrendingUp,
  Users,
  UtensilsCrossed,
  Wrench,
} from 'lucide-react';

interface TabMarginOverviewProps {
  detail: TripProfitabilityDetailResponse;
  gross: number;
  totalCost: number;
  margin: number;
  ratio: number;
  isPositive: boolean;
  hasRecognizedRevenueInGl: boolean;
  marginStatus: { label: string; color: string };
  getPctOfGross: (cost: number) => string;
  bookkeeping?: TripBookkeepingLedger;
}

export function TabMarginOverview({
  detail,
  gross,
  totalCost,
  margin,
  ratio,
  isPositive,
  hasRecognizedRevenueInGl,
  marginStatus,
  getPctOfGross,
  bookkeeping,
}: TabMarginOverviewProps) {
  return (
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
  );
}
