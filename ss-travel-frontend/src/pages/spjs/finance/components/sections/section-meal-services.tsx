import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { SpjLeg, SpjMealRecord } from '@/types';
import { CheckCircle2, Info, Lock, Pencil, Plus, Trash2, UtensilsCrossed } from 'lucide-react';
import { formatRupiah } from '../../utils';

interface SectionMealServicesProps {
  legs?: SpjLeg[];
  spjMealRecords: SpjMealRecord[];
  totalMealCoupons: number;
  totalManifestPax: number;
  totalEstimatedMealCost: number;
  isWisata: boolean;
  isTripInProgress?: boolean;
  financialStatus?: string;
  onManageSettlements: () => void;
  onOpenMealCoupon: (leg: SpjLeg, existingRecord?: SpjMealRecord | null) => void;
  onDeleteMealRecord: (id: string) => void;
}

export default function SectionMealServices({
  legs,
  spjMealRecords,
  totalMealCoupons,
  totalManifestPax,
  totalEstimatedMealCost,
  isWisata,
  financialStatus,
  onManageSettlements,
  onOpenMealCoupon,
  onDeleteMealRecord,
}: SectionMealServicesProps) {
  const isSettled = financialStatus === 'SETTLED';
  const isLocked = isWisata || financialStatus === 'UNDER_REVIEW' || isSettled;

  return (
    <div className="space-y-4 pt-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-bold text-foreground flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
                <UtensilsCrossed className="w-4 h-4" />
              </span>
              4. Tagihan Servis Makan Restoran Mitra
            </h3>
            <div className="flex items-center gap-1.5 flex-wrap">
              <Badge variant="outline" className="font-mono text-[11px] bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800 font-bold">
                🍽️ Kupon Ditukar: {totalMealCoupons} Pax
              </Badge>
              <Badge variant="outline" className="font-mono text-[11px] text-muted-foreground">
                Manifes: {totalManifestPax} Pax
              </Badge>
              {totalMealCoupons > totalManifestPax && (
                <div className="flex items-center gap-1.5 flex-wrap">
                  <Badge variant="outline" className="font-mono text-[11px] bg-rose-50/80 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-800 font-bold shadow-2xs">
                    ⚠️ Selisih: +{totalMealCoupons - totalManifestPax} Pax
                  </Badge>
                  <Badge variant="outline" className="text-[10px] font-mono bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-800 font-semibold">
                    {spjMealRecords.some((m) => m.status === 'PAID')
                      ? '✓ Disetujui & Telah Dibayar Kantor'
                      : isSettled
                        ? '✓ Disetujui & Diverifikasi Kasir'
                        : 'Menunggu Verifikasi'}
                  </Badge>
                </div>
              )}
              <Badge variant="outline" className="font-mono text-[11px] bg-amber-50/70 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-800 font-semibold">
                Beban 51102: {formatRupiah(totalEstimatedMealCost)}
              </Badge>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Rekapitulasi penukaran kupon makan penumpang riil per leg dan status pembayaran transfer gelondongan kantor ke pemilik restoran.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={isWisata}
            onClick={onManageSettlements}
            className={`h-8 text-xs font-semibold gap-1.5 ${isWisata
              ? 'border-border text-muted-foreground opacity-60 cursor-not-allowed hover:bg-transparent'
              : 'border-amber-500/60 text-amber-700 dark:text-amber-300 bg-amber-50/50 dark:bg-amber-950/20 hover:bg-amber-100'
              }`}
            title={
              isWisata
                ? 'Khusus Layanan AKAP (Layanan Wisata tidak menggunakan kupon restoran mitra)'
                : isSettled
                  ? 'SPJ telah selesai direkonsiliasi (SETTLED). Buka riwayat pembayaran batch restoran mitra'
                  : undefined
            }
          >
            <UtensilsCrossed className="w-3.5 h-3.5" /> {isSettled ? 'Lihat Riwayat Pembayaran ➔' : 'Kelola Pembayaran Restoran ➔'}
          </Button>
        </div>
      </div>

      {/* Info Restoran Mitra Callout */}
      <div className="p-3.5 bg-slate-50 dark:bg-zinc-900/40 border border-slate-200/80 dark:border-white/10 rounded-xl flex items-start gap-3">
        <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
        <div className="text-xs text-muted-foreground leading-relaxed">
          <strong className="text-foreground font-semibold">
            {isWisata
              ? 'Catatan Layanan Pariwisata (Non-Kupon Restoran):'
              : 'Standar Pelayanan Tiket Termasuk Makan (Beban 51102 vs Utang 21101):'}
          </strong>{' '}
          {isWisata
            ? 'Pada layanan sewa bus pariwisata (Wisata/Charter), konsumsi penumpang dan rombongan dikelola mandiri oleh panitia/klien penyewa. Fitur kupon makan restoran mitra (@ Rp 25.000) dinonaktifkan khusus untuk armada pariwisata.'
            : 'Tiket resmi penumpang bus SS Travelink sudah termasuk 1x makan prasmanan di Rumah Makan Mitra (misal: Subang / Cipali / Gringsing). Tagihan diakumulasi dan ditransfer langsung oleh kantor pusat secara gelondongan tanpa memotong Uang Jalan (UJ) supir.'}
        </div>
      </div>

      {/* Tabel Legs & Penukaran Kupon Makan Penumpang */}
      <div className="border border-slate-200/80 dark:border-white/10 rounded-xl overflow-hidden bg-background">
        <Table>
          <TableHeader className="bg-slate-50 dark:bg-zinc-900/60">
            <TableRow>
              <TableHead className="text-xs font-semibold">Leg</TableHead>
              <TableHead className="text-xs font-semibold">Rute Perjalanan</TableHead>
              <TableHead className="text-xs font-semibold">Restoran Mitra Singgah</TableHead>
              <TableHead className="text-xs font-semibold text-center">Manifes Penumpang</TableHead>
              <TableHead className="text-xs font-semibold text-center">Kupon Ditukarkan</TableHead>
              <TableHead className="text-xs font-semibold text-center">Selisih Kupon</TableHead>
              <TableHead className="text-xs font-semibold text-right">Tagihan (51102)</TableHead>
              <TableHead className="text-xs font-semibold text-center">Status Pembayaran</TableHead>
              <TableHead className="text-xs font-semibold text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {!legs || legs.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-6 text-xs text-muted-foreground">
                  Belum ada data leg perjalanan untuk SPJ ini.
                </TableCell>
              </TableRow>
            ) : (
              legs.map((leg, idx) => {
                const mealRec = spjMealRecords.find((r) => r.spjLegId === leg.id);
                const manifest = leg.passengerCount || 0;
                const hasRecord = Boolean(mealRec);
                const mealCount = mealRec ? mealRec.actualPax : 0;
                const diff = hasRecord ? mealCount - manifest : 0;
                const subtotal = mealRec ? Number(mealRec.totalAmount || 0) : 0;

                return (
                  <TableRow key={leg.id} className="hover:bg-muted/20">
                    <TableCell className="text-xs font-bold font-mono">Leg #{idx + 1}</TableCell>
                    <TableCell className="text-xs font-medium">
                      {leg.origin} ➔ {leg.destination}
                    </TableCell>
                    <TableCell className="text-xs">
                      {mealRec?.restaurant ? (
                        <div>
                          <div className="font-semibold text-foreground">
                            🍽️ {mealRec.restaurant.name}
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            {mealRec.restaurant.city}
                          </div>
                        </div>
                      ) : (
                        <span className="text-muted-foreground italic">Belum dipilih</span>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-center font-mono font-semibold">
                      {manifest} Pax
                    </TableCell>
                    <TableCell className="text-xs text-center font-mono">
                      {hasRecord ? (
                        <span className={`font-bold ${diff > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                          {mealCount} Kupon
                        </span>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-center font-mono">
                      {!hasRecord || diff === 0 ? (
                        <span className="text-muted-foreground">-</span>
                      ) : diff < 0 ? (
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 font-bold text-[11px]">
                          {diff} Pax
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 font-bold text-[11px]">
                          +{diff} Pax
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-xs font-mono font-bold text-right text-foreground">
                      {formatRupiah(subtotal)}
                    </TableCell>
                    <TableCell className="text-center">
                      {mealRec ? (
                        mealRec.status === 'PAID' ? (
                          <div className="flex flex-col items-center gap-1">
                            <Badge variant="default" className="text-[10px] bg-emerald-600 font-semibold gap-1">
                              <CheckCircle2 className="w-3 h-3" /> Lunas: #{mealRec.settlementBatch?.batchNo || 'BATCH'}
                            </Badge>
                            {(mealRec.settlementBatch as any)?.journal?.journalNo ? (
                              <span className="font-mono text-[10px] text-muted-foreground flex items-center gap-1">
                                GL: <span className="font-bold text-foreground">{(mealRec.settlementBatch as any).journal.journalNo}</span>
                              </span>
                            ) : null}
                          </div>
                        ) : isSettled || mealRec.journalId ? (
                          <Badge variant="outline" className="text-[10px] border-amber-400 text-amber-700 dark:text-amber-300 bg-amber-50/50">
                            🟡 Terakrual (Siap Ditransfer Kantor)
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-[10px] border-slate-300 dark:border-zinc-700 text-slate-600 dark:text-zinc-400 bg-slate-50 dark:bg-zinc-850/50 font-normal">
                            ⏳ Draf (Menunggu Settlement Kasir)
                          </Badge>
                        )
                      ) : (
                        <Badge variant="outline" className="text-[10px] text-muted-foreground">
                          Belum Dicatat
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right space-x-1">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isLocked || Boolean(mealRec?.journalId)}
                        onClick={() => onOpenMealCoupon(leg, mealRec || null)}
                        className={`h-7 text-[11px] font-medium gap-1 ${
                          isLocked || Boolean(mealRec?.journalId)
                            ? 'border-border text-muted-foreground opacity-60 cursor-not-allowed hover:bg-transparent'
                            : hasRecord
                              ? 'border-slate-300 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-800'
                              : 'border-amber-500/60 text-amber-700 dark:text-amber-300 bg-amber-50/50 dark:bg-amber-950/20 hover:bg-amber-100'
                        }`}
                        title={
                          isWisata
                            ? 'Khusus Layanan AKAP (Konsumsi wisata dikelola panitia rombongan)'
                            : mealRec?.journalId
                              ? 'Kupon makan telah dibukukan ke Jurnal Umum GL dan tidak dapat diedit.'
                              : isLocked
                                ? financialStatus === 'UNDER_REVIEW'
                                  ? 'Keuangan SPJ sedang dikunci untuk pemeriksaan Kasir Pool (UNDER_REVIEW)'
                                  : 'SPJ telah selesai direkonsiliasi (SETTLED). Kupon makan dikunci.'
                                : hasRecord
                                  ? 'Edit kupon servis makan penumpang'
                                  : 'Catat kupon servis makan penumpang di restoran mitra'
                        }
                      >
                        {hasRecord ? (
                          <>
                            <Pencil className="w-3.5 h-3.5" /> Edit Kupon
                          </>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5" /> Catat Kupon
                          </>
                        )}
                      </Button>
                      {!isSettled && mealRec && mealRec.status !== 'PAID' && !mealRec.journalId && (
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={isWisata}
                          onClick={() => onDeleteMealRecord(mealRec.id)}
                          className={`h-7 w-7 p-0 ${isWisata
                            ? 'text-muted-foreground opacity-40 cursor-not-allowed'
                            : 'text-muted-foreground hover:text-destructive hover:bg-destructive/10'
                            }`}
                          title={isWisata ? 'Khusus Layanan AKAP' : 'Hapus Kupon Makan'}
                          aria-label="Hapus Kupon Makan"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      )}
                      {mealRec?.journalId && (
                        <span
                          className="text-[11px] font-mono text-muted-foreground inline-flex items-center gap-1 justify-end font-medium"
                          title="Kupon makan telah dibukukan ke Jurnal Umum GL dan tidak dapat dihapus/diubah."
                        >
                          <Lock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" /> Terkunci (GL)
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
