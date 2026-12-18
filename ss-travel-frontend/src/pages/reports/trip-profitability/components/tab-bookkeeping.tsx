import { Badge } from '@/components/ui/badge';
import { TabsContent } from '@/components/ui/tabs';
import type { TripBookkeepingLedger, TripProfitabilityDetailResponse } from '@/types';
import {
  ArrowDownLeft,
  ArrowUpRight,
  BookOpen,
  Clock,
  Receipt,
  Scale,
  Wallet,
} from 'lucide-react';

interface TabBookkeepingProps {
  detail: TripProfitabilityDetailResponse;
  bookkeeping?: TripBookkeepingLedger;
  gross: number;
  totalCost: number;
  margin: number;
  ratio: number;
  isPositive: boolean;
  hasRecognizedRevenueInGl: boolean;
}

export function TabBookkeeping({
  detail,
  bookkeeping,
  gross,
  totalCost,
  margin,
  ratio,
  isPositive,
  hasRecognizedRevenueInGl,
}: TabBookkeepingProps) {
  return (
    <TabsContent value="bookkeeping" className="space-y-4 mt-0">
      <div className="bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-800/40 p-3.5 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-emerald-900 dark:text-emerald-200">
          <BookOpen className="w-4 h-4 text-emerald-600" />
          <span>
            <strong>Format Pembukuan Keuangan Perjalanan:</strong> Menyajikan arus uang kas fisik, pos beban operasional, serta posisi kewajiban hutang &amp; piutang terbuka.
          </span>
        </div>
        <Badge variant="outline" className="border-emerald-300 text-emerald-700 bg-white dark:bg-zinc-800 font-mono text-[11px] self-start sm:self-auto">
          Status Kasir: {detail.info.status}
        </Badge>
      </div>

      {/* 4 KUADRAN UTAMA PEMBUKUAN */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* KUADRAN 1: UANG MASUK (INFLOW) */}
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-zinc-900 overflow-hidden flex flex-col justify-between">
          <div>
            <div className="p-3.5 bg-emerald-50/80 dark:bg-emerald-950/30 border-b border-emerald-100 dark:border-emerald-900/30 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ArrowDownLeft className="w-4 h-4 text-emerald-600" />
                <h4 className="text-xs font-bold text-emerald-950 dark:text-emerald-200 uppercase tracking-wider">
                  1. Arus Uang Masuk (Inflow)
                </h4>
              </div>
              <Badge variant="secondary" className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200 text-[10px] font-mono">
                {bookkeeping?.cashInflow?.items?.length || 0} Sumber
              </Badge>
            </div>

            <div className="p-3.5 space-y-2.5">
              {(!bookkeeping?.cashInflow?.items || bookkeeping.cashInflow.items.length === 0) && (
                <div className="py-6 text-center text-xs text-muted-foreground italic">
                  Belum ada arus penerimaan kas masuk atau mutasi bank yang tercatat.
                </div>
              )}
              {bookkeeping?.cashInflow?.items?.map((item, idx) => (
                <div key={idx} className="flex items-start justify-between text-xs pb-2 border-b border-slate-100 dark:border-zinc-800 last:border-0 last:pb-0">
                  <div className="space-y-0.5">
                    <span className="font-semibold text-foreground block">{item.source}</span>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Badge
                        variant="outline"
                        className={`text-[9px] px-1.5 py-0 ${
                          item.channel === 'ROLLOVER'
                            ? 'border-indigo-300 text-indigo-700 bg-indigo-50 dark:bg-indigo-950/40'
                            : item.channel === 'CASHIER_DRAWER' || item.channel === 'UJ_RETURN'
                            ? 'border-emerald-300 text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40'
                            : 'border-blue-300 text-blue-700 bg-blue-50 dark:bg-blue-950/40'
                        }`}
                      >
                        {item.channel === 'CASHIER_DRAWER'
                          ? '💵 Masuk Laci Kasir'
                          : item.channel === 'UJ_RETURN'
                          ? '↩️ Pengembalian Fisik Sisa UJ'
                          : item.channel === 'ROLLOVER'
                          ? '⇄ Estafet Rollover (Bus Pengganti)'
                          : '🏦 Transfer Bank Kantor'}
                      </Badge>
                      {item.reference && (
                        <span className="font-mono text-[10px] text-muted-foreground">
                          Ref: {item.reference}
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 text-sm whitespace-nowrap ml-2">
                    + Rp {Number(item.amount).toLocaleString('id-ID')}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-3 bg-slate-50 dark:bg-zinc-800/60 border-t border-slate-200 dark:border-zinc-800 text-xs flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="font-medium text-muted-foreground flex items-center gap-1">
                <span>💵</span> Kas Fisik Disetor Kru ke Laci:
              </span>
              <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300">
                Rp {Number(bookkeeping?.cashInflow?.totalCashDesk || 0).toLocaleString('id-ID')}
              </span>
            </div>
            {(() => {
              const bankInflow = bookkeeping?.cashInflow?.items
                ?.filter((i) => i.channel === 'BANK_TRANSFER')
                ?.reduce((acc, curr) => acc + Number(curr.amount || 0), 0) || 0;
              if (bankInflow > 0) {
                return (
                  <div className="flex items-center justify-between text-[11px] text-blue-700 dark:text-blue-300 font-medium">
                    <span className="flex items-center gap-1">
                      <span>🏦</span> Penerimaan via Transfer Bank (DP / Non-Tunai):
                    </span>
                    <span className="font-mono font-bold">
                      Rp {bankInflow.toLocaleString('id-ID')}
                    </span>
                  </div>
                );
              }
              return null;
            })()}
            <div className="flex items-center justify-between text-[11px] text-muted-foreground border-t border-slate-200/60 dark:border-zinc-700/60 pt-1">
              <span className="font-semibold text-foreground">
                {detail.info.status !== 'SETTLED' && detail.info.serviceType === 'WISATA'
                  ? 'Nilai Kontrak Paket Sewa:'
                  : 'Total Omzet Bruto Diakui:'}
              </span>
              <span className="font-mono font-bold text-foreground">
                Rp {gross.toLocaleString('id-ID')}
              </span>
            </div>
          </div>
        </div>

        {/* KUADRAN 2: UANG KELUAR (OUTFLOW) */}
        <div className="rounded-xl border border-rose-200 dark:border-rose-900/40 bg-white dark:bg-zinc-900 overflow-hidden flex flex-col justify-between">
          <div>
            <div className="p-3.5 bg-rose-50/80 dark:bg-rose-950/30 border-b border-rose-100 dark:border-rose-900/30 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ArrowUpRight className="w-4 h-4 text-rose-600" />
                <h4 className="text-xs font-bold text-rose-950 dark:text-rose-200 uppercase tracking-wider">
                  2. Arus Uang Keluar (Outflow)
                </h4>
              </div>
              <Badge variant="secondary" className="bg-rose-100 text-rose-800 dark:bg-rose-900 dark:text-rose-200 text-[10px] font-mono">
                Modal Kasir: Rp {Number(bookkeeping?.cashOutflow?.totalCashDisbursedFromDrawer || bookkeeping?.cashOutflow?.totalUjDisbursed || 0).toLocaleString('id-ID')}
              </Badge>
            </div>

            <div className="p-3.5 space-y-2.5">
              <div className="text-[11px] text-muted-foreground italic mb-1">
                Realisasi nota pengeluaran operasional kru dari amplop Uang Jalan:
              </div>

              {bookkeeping?.cashOutflow?.items?.map((item, idx) => (
                <div key={idx} className="flex items-start justify-between text-xs pb-2 border-b border-slate-100 dark:border-zinc-800 last:border-0 last:pb-0">
                  <div>
                    <span className="font-semibold text-foreground block">{item.category}</span>
                    {item.notes && (
                      <span className="text-[10px] text-muted-foreground block">{item.notes}</span>
                    )}
                  </div>
                  <span className="font-mono font-bold text-rose-600 dark:text-rose-400 text-sm whitespace-nowrap ml-2">
                    - Rp {Number(item.amount).toLocaleString('id-ID')}
                  </span>
                </div>
              ))}

              <div className="space-y-1.5 pt-1 border-t border-slate-100 dark:border-zinc-800 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-foreground flex items-center gap-1">
                    <Wallet className="w-3.5 h-3.5 text-blue-500" />
                    Sisa Fisik UJ Disetor ke Laci Kasir:
                  </span>
                  <span className="font-mono font-bold text-blue-600 dark:text-blue-400">
                    Rp {Number(bookkeeping?.cashOutflow?.totalCashReturnedToDrawer || 0).toLocaleString('id-ID')}
                  </span>
                </div>

                {Number(bookkeeping?.cashOutflow?.totalRolloverReturned || 0) > 0 && (
                  <div className="flex items-center justify-between text-indigo-700 dark:text-indigo-400">
                    <span className="font-medium flex items-center gap-1">
                      <span>⇄</span> Estafet Sisa UJ ke Bus Pengganti:
                    </span>
                    <span className="font-mono font-bold">
                      Rp {Number(bookkeeping?.cashOutflow?.totalRolloverReturned || 0).toLocaleString('id-ID')}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="p-3 bg-slate-50 dark:bg-zinc-800/60 border-t border-slate-200 dark:border-zinc-800 text-xs flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="font-medium text-muted-foreground">Total Realisasi Nota Operasional:</span>
              <span className="font-mono font-bold text-rose-700 dark:text-rose-300">
                Rp {Number(bookkeeping?.cashOutflow?.totalSpentOnRoad || 0).toLocaleString('id-ID')}
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-0.5">
              <span>Status Pertanggungjawaban UJ:</span>
              {(() => {
                const disb = Number(bookkeeping?.cashOutflow?.totalUjDisbursed || 0);
                const spent = Number(bookkeeping?.cashOutflow?.totalSpentOnRoad || 0);
                const ret = Number(bookkeeping?.cashOutflow?.totalUjReturned || 0);
                const unreturned = disb - spent - ret;
                const isSettled = detail.info.status === 'SETTLED';

                if (disb === 0) {
                  return (
                    <Badge variant="outline" className="border-slate-300 text-slate-500 bg-slate-50 dark:bg-zinc-800 text-[10px] py-0 font-medium">
                      Belum Ada UJ Dicairkan
                    </Badge>
                  );
                }
                if (isSettled && unreturned === 0) {
                  return (
                    <Badge variant="outline" className="border-emerald-300 text-emerald-700 bg-emerald-50 text-[10px] py-0 font-bold">
                      BALANCED (Pas Rp 0)
                    </Badge>
                  );
                }
                if (!isSettled && unreturned > 0) {
                  return (
                    <Badge variant="outline" className="border-amber-400 text-amber-800 bg-amber-50 dark:bg-amber-950/40 text-[10px] py-0 font-bold">
                      ⏳ Sisa UJ di Kru: Rp {unreturned.toLocaleString('id-ID')} (Menunggu Setor)
                    </Badge>
                  );
                }
                if (unreturned !== 0) {
                  return (
                    <Badge variant="outline" className="border-rose-400 text-rose-800 bg-rose-50 dark:bg-rose-950/40 text-[10px] py-0 font-bold">
                      DISCREPANCY (Selisih Rp {Math.abs(unreturned).toLocaleString('id-ID')})
                    </Badge>
                  );
                }
                return (
                  <Badge variant="outline" className="border-emerald-300 text-emerald-700 bg-emerald-50 text-[10px] py-0 font-bold">
                    BALANCED
                  </Badge>
                );
              })()}
            </div>
          </div>
        </div>

        {/* KUADRAN 3: POSISI HUTANG (LIABILITIES) */}
        <div className="rounded-xl border border-amber-200 dark:border-amber-900/40 bg-white dark:bg-zinc-900 overflow-hidden flex flex-col justify-between">
          <div>
            <div className="p-3.5 bg-amber-50/80 dark:bg-amber-950/30 border-b border-amber-100 dark:border-amber-900/30 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-600" />
                <h4 className="text-xs font-bold text-amber-950 dark:text-amber-200 uppercase tracking-wider">
                  3. Posisi Hutang (Belum Dibayar Kantor)
                </h4>
              </div>
              <Badge variant="secondary" className="bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200 text-[10px] font-mono">
                {bookkeeping?.outstandingLiabilities?.items?.length || 0} Kewajiban
              </Badge>
            </div>

            <div className="p-3.5 space-y-2.5">
              {(!bookkeeping?.outstandingLiabilities?.items || bookkeeping.outstandingLiabilities.items.length === 0) ? (
                <div className="text-center py-6 text-muted-foreground italic text-xs">
                  Seluruh kewajiban hutang perjalanan ini telah lunas diselesaikan.
                </div>
              ) : (
                bookkeeping.outstandingLiabilities.items.map((item, idx) => (
                  <div key={idx} className="flex items-start justify-between text-xs pb-2 border-b border-slate-100 dark:border-zinc-800 last:border-0 last:pb-0">
                    <div className="space-y-0.5">
                      <span className="font-semibold text-foreground block">{item.partnerName}</span>
                      <span className="text-[11px] text-muted-foreground block">{item.category}</span>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <Badge variant="outline" className="text-[9px] px-1.5 py-0 border-amber-300 text-amber-700 bg-amber-50/60 dark:bg-amber-950/40">
                          {item.status}
                        </Badge>
                        {item.reference && (
                          <span className="font-mono text-[10px] text-muted-foreground">
                            Tagihan: {item.reference}
                          </span>
                        )}
                      </div>
                    </div>
                    <span className="font-mono font-bold text-amber-700 dark:text-amber-400 text-sm whitespace-nowrap ml-2">
                      Rp {Number(item.amount).toLocaleString('id-ID')}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="p-3 bg-slate-50 dark:bg-zinc-800/60 border-t border-slate-200 dark:border-zinc-800 text-xs flex items-center justify-between">
            <span className="font-medium text-muted-foreground">Total Hutang Mengendap:</span>
            <span className="font-mono font-bold text-amber-700 dark:text-amber-300 text-sm">
              Rp {Number(bookkeeping?.outstandingLiabilities?.totalLiabilities || 0).toLocaleString('id-ID')}
            </span>
          </div>
        </div>

        {/* KUADRAN 4: POSISI PIUTANG (RECEIVABLES) */}
        <div className="rounded-xl border border-sky-200 dark:border-sky-900/40 bg-white dark:bg-zinc-900 overflow-hidden flex flex-col justify-between">
          <div>
            <div className="p-3.5 bg-sky-50/80 dark:bg-sky-950/30 border-b border-sky-100 dark:border-sky-900/30 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Receipt className="w-4 h-4 text-sky-600" />
                <h4 className="text-xs font-bold text-sky-950 dark:text-sky-200 uppercase tracking-wider">
                  4. Posisi Piutang (Belum Diterima Kas)
                </h4>
              </div>
              <Badge variant="secondary" className="bg-sky-100 text-sky-800 dark:bg-sky-900 dark:text-sky-200 text-[10px] font-mono">
                {bookkeeping?.outstandingReceivables?.items?.length || 0} Tagihan
              </Badge>
            </div>

            <div className="p-3.5 space-y-2.5">
              {(!bookkeeping?.outstandingReceivables?.items || bookkeeping.outstandingReceivables.items.length === 0) ? (
                <div className="text-center py-6 text-muted-foreground text-xs space-y-1">
                  <p className="font-semibold text-foreground">Tidak ada piutang terbuka.</p>
                  <p className="text-[11px] text-muted-foreground">
                    {detail.info.serviceType === 'WISATA'
                      ? 'Seluruh penerimaan kontrak sewa telah lunas diterima via transfer bank & kas.'
                      : 'Seluruh penerimaan telah lunas diterima (termasuk setor tunai kru dan transfer bank tiket OTA).'}
                  </p>
                </div>
              ) : (
                bookkeeping.outstandingReceivables.items.map((item, idx) => (
                  <div key={idx} className="flex items-start justify-between text-xs pb-2 border-b border-slate-100 dark:border-zinc-800 last:border-0 last:pb-0">
                    <div className="space-y-0.5">
                      <span className="font-semibold text-foreground block">{item.debtorName}</span>
                      <span className="text-[11px] text-muted-foreground block">{item.category}</span>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <Badge
                          variant="outline"
                          className={`text-[9px] px-1.5 py-0 font-semibold ${
                            item.status === 'Lunas'
                              ? 'border-emerald-300 text-emerald-700 bg-emerald-50/60 dark:bg-emerald-950/40'
                              : item.status.includes('Menunggu')
                              ? 'border-amber-400 text-amber-800 bg-amber-50/60 dark:bg-amber-950/40 font-semibold'
                              : item.status === 'Sebagian Lunas'
                              ? 'border-amber-300 text-amber-700 bg-amber-50/60 dark:bg-amber-950/40'
                              : 'border-sky-300 text-sky-700 bg-sky-50/60 dark:bg-sky-950/40'
                          }`}
                        >
                          {item.status}
                        </Badge>
                        {item.invoiceNo && (
                          <span className="font-mono text-[10px] text-muted-foreground">
                            Faktur: {item.invoiceNo}
                          </span>
                        )}
                      </div>
                    </div>
                    <span className="font-mono font-bold text-sky-700 dark:text-sky-400 text-sm whitespace-nowrap ml-2">
                      Rp {Number(item.amount).toLocaleString('id-ID')}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="p-3 bg-slate-50 dark:bg-zinc-800/60 border-t border-slate-200 dark:border-zinc-800 text-xs flex flex-col gap-1.5">
            {(() => {
              const items = bookkeeping?.outstandingReceivables?.items || [];
              const billedInvoices = items.filter((i) => i.invoiceNo);
              const unbilledCommitments = items.filter((i) => !i.invoiceNo);

              const totalBilled = billedInvoices.reduce((acc, curr) => acc + Number(curr.amount || 0), 0);
              const totalUnbilled = unbilledCommitments.reduce((acc, curr) => acc + Number(curr.amount || 0), 0);

              if (totalUnbilled > 0 && totalBilled > 0) {
                return (
                  <>
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                      <span>Faktur Piutang Terbit (AR Usaha):</span>
                      <span className="font-mono font-semibold text-foreground">
                        Rp {totalBilled.toLocaleString('id-ID')}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-amber-700 dark:text-amber-300">
                      <span>Sisa Kontrak Belum Ditagih:</span>
                      <span className="font-mono font-semibold">
                        Rp {totalUnbilled.toLocaleString('id-ID')}
                      </span>
                    </div>
                  </>
                );
              } else if (totalUnbilled > 0 && totalBilled === 0) {
                return (
                  <div className="flex items-center justify-between text-[11px] text-amber-700 dark:text-amber-300">
                    <span>Sisa Kontrak Belum Ditagihkan (Faktur Belum Terbit):</span>
                    <span className="font-mono font-semibold">
                      Rp {totalUnbilled.toLocaleString('id-ID')}
                    </span>
                  </div>
                );
              }
              return null;
            })()}
            <div className="flex items-center justify-between border-t border-slate-200/60 dark:border-zinc-700/60 pt-1">
              <span className="font-semibold text-foreground">
                {(() => {
                  const items = bookkeeping?.outstandingReceivables?.items || [];
                  const hasOnlyUnbilled = items.length > 0 && items.every((i) => !i.invoiceNo);
                  return hasOnlyUnbilled
                    ? 'Total Komitmen Sisa Kontrak:'
                    : 'Total Piutang & Komitmen:';
                })()}
              </span>
              <span className="font-mono font-bold text-sky-700 dark:text-sky-300 text-sm">
                Rp {Number(bookkeeping?.outstandingReceivables?.totalReceivables || 0).toLocaleString('id-ID')}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 5. REKAPITULASI NERACA KAS & SALDO AKHIR PERJALANAN */}
      <div className="p-4 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-zinc-900/60 space-y-3">
        <div className="flex items-center justify-between border-b pb-2">
          <h4 className="text-xs font-bold text-foreground flex items-center gap-1.5 uppercase tracking-wider">
            <Scale className="w-4 h-4 text-emerald-600" />
            Ikhtisar Rekapitulasi Pembukuan Keuangan Perjalanan
          </h4>
          <span className="text-[11px] text-muted-foreground font-mono">
            Ref SPJ: {detail.info.spjNo}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
          <div className="p-2.5 rounded-lg bg-white dark:bg-zinc-800 border border-slate-100 dark:border-zinc-700">
            <span className="text-[11px] text-muted-foreground block">Arus Kas Bersih Kasir Pool</span>
            <span className="text-sm font-bold font-mono text-foreground block mt-0.5">
              Rp {Number(bookkeeping?.summary?.netCashierDeskCash || 0).toLocaleString('id-ID')}
            </span>
            <span className="text-[10px] text-muted-foreground">
              {(() => {
                const cashDesk = Number(bookkeeping?.cashInflow?.totalCashDesk || 0);
                const cashDisb = Number(
                  bookkeeping?.cashOutflow?.totalCashDisbursedFromDrawer ??
                    bookkeeping?.cashOutflow?.totalUjDisbursed ??
                    0,
                );
                const rolloverDisb = Number(bookkeeping?.cashOutflow?.totalRolloverDisbursed || 0);

                return (
                  <>
                    Masuk Rp {cashDesk.toLocaleString('id-ID')} - Modal Kasir Rp {cashDisb.toLocaleString('id-ID')}
                    {rolloverDisb > 0 && ` (Rollover UJ: Rp ${rolloverDisb.toLocaleString('id-ID')})`}
                  </>
                );
              })()}
            </span>
          </div>

          <div className="p-2.5 rounded-lg bg-white dark:bg-zinc-800 border border-slate-100 dark:border-zinc-700">
            <span className="text-[11px] text-muted-foreground flex items-center justify-between">
              <span>
                {hasRecognizedRevenueInGl
                  ? 'Margin Operasional Diakui'
                  : detail.info.status !== 'SETTLED'
                  ? 'Estimasi Margin Kontrak'
                  : 'Margin Operasional Trip'}
              </span>
              {hasRecognizedRevenueInGl ? (
                <Badge variant="outline" className="text-[9px] px-1 py-0 border-emerald-300 text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 font-semibold">
                  ✓ GL Diakui
                </Badge>
              ) : detail.info.status !== 'SETTLED' ? (
                <Badge variant="outline" className="text-[9px] px-1 py-0 border-amber-300 text-amber-700 bg-amber-50 dark:bg-amber-950/40 font-semibold">
                  Interim
                </Badge>
              ) : null}
            </span>
            <span className={`text-sm font-bold font-mono block mt-0.5 ${isPositive ? 'text-emerald-600' : 'text-red-600'}`}>
              Rp {margin.toLocaleString('id-ID')}
            </span>
            <span className="text-[10px] text-muted-foreground block">
              {hasRecognizedRevenueInGl
                ? `Omzet Diakui Rp ${gross.toLocaleString('id-ID')} - Beban Rp ${totalCost.toLocaleString('id-ID')} (${ratio}%)`
                : detail.info.status !== 'SETTLED'
                ? `Est. Kontrak Rp ${gross.toLocaleString('id-ID')} - Beban Rp ${totalCost.toLocaleString('id-ID')} (${ratio}%)`
                : `Omzet Rp ${gross.toLocaleString('id-ID')} - Beban Rp ${totalCost.toLocaleString('id-ID')} (${ratio}%)`}
            </span>
            {detail.info.serviceType === 'WISATA' && (
              hasRecognizedRevenueInGl ? (
                <span className="text-[9px] text-emerald-600 dark:text-emerald-400 block mt-0.5 font-medium">
                  ✓ Pendapatan sewa telah resmi diakui di GL (Akun 42101)
                </span>
              ) : (
                <span className="text-[9px] text-amber-600 dark:text-amber-400 block mt-0.5 italic">
                  *Pendapatan kontrak belum diakui di GL (menunggu pelunasan)
                </span>
              )
            )}
          </div>

          <div className="p-2.5 rounded-lg bg-white dark:bg-zinc-800 border border-slate-100 dark:border-zinc-700">
            <span className="text-[11px] text-muted-foreground block">Kewajiban Hak Kru (Payroll)</span>
            <span
              className={`text-sm font-bold font-mono block mt-0.5 ${
                Number(bookkeeping?.summary?.pendingCrewPayroll || 0) > 0
                  ? 'text-amber-600'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              Rp {Number(bookkeeping?.summary?.pendingCrewPayroll || 0).toLocaleString('id-ID')}
            </span>
            <span
              className={`text-[10px] ${
                Number(bookkeeping?.summary?.pendingCrewPayroll || 0) > 0
                  ? 'text-muted-foreground'
                  : 'text-emerald-600 dark:text-emerald-400 font-semibold'
              }`}
            >
              {Number(bookkeeping?.summary?.pendingCrewPayroll || 0) > 0
                ? 'Menunggu transfer bank kantor pusat'
                : 'Lunas — dibayar via transfer bank'}
            </span>
          </div>

          <div className="p-2.5 rounded-lg bg-white dark:bg-zinc-800 border border-slate-100 dark:border-zinc-700">
            <span className="text-[11px] text-muted-foreground block">
              {Number(detail.info.crewCost) > 0
                ? 'Margin Bersih (Biaya Kru Sudah Termasuk)'
                : detail.info.status !== 'SETTLED'
                ? 'Estimasi Margin Bersih'
                : 'Margin Setelah Hak Kru'}
            </span>
            <span
              className={`text-sm font-bold font-mono block mt-0.5 ${
                Number(bookkeeping?.summary?.netMarginAfterCrew || margin) >= 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600'
              }`}
            >
              Rp {Number(bookkeeping?.summary?.netMarginAfterCrew || margin).toLocaleString('id-ID')}
            </span>
            <span className="text-[10px] text-muted-foreground">
              {Number(detail.info.crewCost) > 0
                ? 'Hak kru telah dibukukan di pos beban operasional'
                : detail.info.status !== 'SETTLED'
                ? 'Estimasi laba bersih setelah hak kru'
                : 'Margin bersih komprehensif trip'}
            </span>
          </div>
        </div>
      </div>
    </TabsContent>
  );
}
