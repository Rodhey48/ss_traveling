import { Badge } from '@/components/ui/badge';
import { TabsContent } from '@/components/ui/tabs';
import type { TripBookkeepingLedger, TripProfitabilityDetailResponse } from '@/types';
import {
  Coins,
  DollarSign,
  Fuel,
  Receipt,
  Scale,
  Users,
  UtensilsCrossed,
  Wrench,
} from 'lucide-react';

interface TabFinancialBreakdownProps {
  detail: TripProfitabilityDetailResponse;
  gross: number;
  totalCost: number;
  margin: number;
  ratio: number;
  isPositive: boolean;
  defaultCostCenterCode: string;
  bookkeeping?: TripBookkeepingLedger;
}

export function TabFinancialBreakdown({
  detail,
  gross,
  totalCost,
  margin,
  ratio,
  isPositive,
  defaultCostCenterCode,
  bookkeeping,
}: TabFinancialBreakdownProps) {
  return (
    <TabsContent value="breakdown" className="space-y-5 mt-0">
      {/* 1. SEKSI PENDAPATAN */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold text-foreground flex items-center gap-1.5 uppercase tracking-wider">
            <DollarSign className="h-4 w-4 text-blue-600" />
            Pos Pendapatan Operasional (Gross Revenue)
          </h4>
          <span className="text-xs font-mono font-bold text-blue-600 dark:text-blue-400">
            Subtotal: Rp {gross.toLocaleString('id-ID')}
          </span>
        </div>

        <div className="border border-slate-200 dark:border-white/10 rounded-xl overflow-hidden text-xs bg-white dark:bg-zinc-900">
          <table className="w-full text-left">
            <thead className="bg-slate-50 dark:bg-zinc-900/80 text-muted-foreground border-b border-slate-200 dark:border-white/10 font-semibold text-[11px]">
              <tr>
                <th className="py-2.5 px-3.5">Akun Pendapatan</th>
                <th className="py-2.5 px-3">Cost Center</th>
                <th className="py-2.5 px-3">Keterangan Transaksi</th>
                <th className="py-2.5 px-3.5 text-right">Nominal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              {detail.revenueDetails.length === 0 ? (
                <tr>
                  <td colSpan={4} className="text-center py-6 text-muted-foreground italic">
                    Tidak ada rincian pendapatan terdaftar.
                  </td>
                </tr>
              ) : (
                detail.revenueDetails.map((r, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-white/5 transition-colors">
                    <td className="py-2.5 px-3.5 font-semibold text-foreground">
                      {r.source}
                    </td>
                    <td className="py-2.5 px-3">
                      <Badge variant="outline" className="font-mono text-[10px] text-muted-foreground">
                        {r.costCenterCode || defaultCostCenterCode}
                      </Badge>
                    </td>
                    <td className="py-2.5 px-3 text-muted-foreground">
                      {r.description}
                    </td>
                    <td className="py-2.5 px-3.5 text-right font-mono font-bold text-blue-600 dark:text-blue-400">
                      Rp {Number(r.amount).toLocaleString('id-ID')}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 2. SEKSI BEBAN OPERASIONAL */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold text-foreground flex items-center gap-1.5 uppercase tracking-wider">
            <Receipt className="h-4 w-4 text-rose-600" />
            Pos Beban Langsung Operasional (SPJ Direct Cost)
          </h4>
          <span className="text-xs font-mono font-bold text-rose-600 dark:text-rose-400">
            Subtotal: - Rp {totalCost.toLocaleString('id-ID')}
          </span>
        </div>

        <div className="border border-slate-200 dark:border-white/10 rounded-xl overflow-hidden text-xs bg-white dark:bg-zinc-900">
          <table className="w-full text-left">
            <thead className="bg-slate-50 dark:bg-zinc-900/80 text-muted-foreground border-b border-slate-200 dark:border-white/10 font-semibold text-[11px]">
              <tr>
                <th className="py-2.5 px-3.5">Kategori Beban</th>
                <th className="py-2.5 px-3">Kode &amp; Akun COA</th>
                <th className="py-2.5 px-3">Cost Center</th>
                <th className="py-2.5 px-3">Keterangan Transaksi</th>
                <th className="py-2.5 px-3.5 text-right">Nominal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              {detail.costDetails.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-6 text-muted-foreground italic">
                    Tidak ada rincian beban langsung terdaftar.
                  </td>
                </tr>
              ) : (
                detail.costDetails.map((c, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-white/5 transition-colors">
                    <td className="py-2.5 px-3.5 font-semibold text-foreground flex items-center gap-1.5">
                      {c.accountCode === '51101' ? (
                        <Fuel className="w-3.5 h-3.5 text-amber-500" />
                      ) : c.accountCode === '51102' ? (
                        <UtensilsCrossed className="w-3.5 h-3.5 text-emerald-500" />
                      ) : c.accountCode === '52105' ? (
                        <Coins className="w-3.5 h-3.5 text-indigo-500" />
                      ) : c.accountCode === '53101' ? (
                        <Users className="w-3.5 h-3.5 text-sky-500" />
                      ) : c.accountCode === '55101' ? (
                        <Wrench className="w-3.5 h-3.5 text-rose-500" />
                      ) : (
                        <Receipt className="w-3.5 h-3.5 text-blue-500" />
                      )}
                      <span>{c.category}</span>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-muted-foreground text-[11px]">
                      <span className="font-bold text-foreground">{c.accountCode}</span> - {c.accountName}
                    </td>
                    <td className="py-2.5 px-3">
                      <Badge variant="outline" className="font-mono text-[10px] text-muted-foreground">
                        {c.costCenterCode || defaultCostCenterCode}
                      </Badge>
                    </td>
                    <td className="py-2.5 px-3 text-muted-foreground truncate max-w-[200px]">
                      {c.description}
                    </td>
                    <td className="py-2.5 px-3.5 text-right font-mono font-bold text-rose-600 dark:text-rose-400">
                      - Rp {Number(c.amount).toLocaleString('id-ID')}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Catatan Status Akrual Biaya Koordinasi Lapangan */}
        {bookkeeping?.outstandingLiabilities?.items?.some((i) =>
          i.category.toLowerCase().includes('koordinasi'),
        ) && (
          <div className="p-3 bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/40 rounded-xl flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
            <Coins className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <span className="font-semibold block">
                Status Jasa Koordinasi Lapangan (Rp 240.000):
              </span>
              <span className="text-[11px] text-amber-800 dark:text-amber-300 leading-relaxed block">
                Kewajiban koordinasi telah tercatat operasional di sistem (lihat tab <strong>Buku Pembukuan ➔ Kewajiban</strong>). Sesuai aturan akuntansi <em>Titik Beku (Freeze Point)</em>, jurnal akrual GL (Debit 52105 Beban Koordinasi, Kredit 22102 Utang Koordinasi) baru diposting otomatis ke Buku Besar saat status SPJ armada menjadi <strong>COMPLETED</strong> atau <strong>SETTLED</strong> untuk mencegah multi-reversal selama perjalanan berlangsung.
              </span>
            </div>
          </div>
        )}
      </div>

      {/* BOTTOM WATERFALL EQUATION */}
      <div className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-zinc-900/60 flex flex-wrap items-center justify-between text-xs gap-3">
        <div className="flex items-center gap-2">
          <Scale className="w-4 h-4 text-emerald-600" />
          <span className="font-medium text-muted-foreground">Rekapitulasi:</span>
          <span className="font-mono font-semibold text-blue-600">
            Omzet Rp {gross.toLocaleString('id-ID')}
          </span>
          <span className="text-muted-foreground">-</span>
          <span className="font-mono font-semibold text-rose-600">
            Beban Rp {totalCost.toLocaleString('id-ID')}
          </span>
        </div>
        <div className="flex items-center gap-1.5 font-bold">
          <span className="text-muted-foreground">Net Margin:</span>
          <span className={`font-mono text-sm ${isPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
            Rp {margin.toLocaleString('id-ID')} ({ratio}%)
          </span>
        </div>
      </div>
    </TabsContent>
  );
}
