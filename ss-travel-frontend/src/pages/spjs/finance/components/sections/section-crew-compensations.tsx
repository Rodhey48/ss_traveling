import { useNavigate } from 'react-router-dom';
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
import type { CrewMealPayment } from '@/types';
import { CreditCard, Hotel, Building2, Lock, RefreshCw, Sparkles, Trash2 } from 'lucide-react';
import { formatRupiah } from '../../utils';

interface SectionCrewCompensationsProps {
  crewPayments: CrewMealPayment[];
  totalCrewComp: number;
  totalCrewPaid: number;
  totalCrewPending: number;
  isWisata: boolean;
  isTripInProgress: boolean;
  isTripCompleted: boolean;
  financialStatus?: string;
  canDisburseUj: boolean;
  canUpdateSpj?: boolean;
  vehicleCapacity?: number;
  maxOccupancyPax?: number;
  isFullSeatEligible?: boolean;
  fullSeatEligibleLegsCount?: number;
  onOpenPerpal: () => void;
  onOpenHotel: () => void;
  onOpenFullSeat: () => void;
  onSyncCrewPayments: () => void;
  onOpenEarlyPayout: (payment: CrewMealPayment) => void;
  onDeleteCrewPayment?: (payment: CrewMealPayment) => void;
}

export default function SectionCrewCompensations({
  crewPayments,
  totalCrewComp,
  totalCrewPaid,
  totalCrewPending,
  isWisata,
  isTripInProgress,
  isTripCompleted,
  financialStatus,
  canDisburseUj,
  canUpdateSpj = false,
  vehicleCapacity = 24,
  maxOccupancyPax = 0,
  isFullSeatEligible: propIsFullSeatEligible,
  fullSeatEligibleLegsCount = 0,
  onOpenPerpal,
  onOpenHotel,
  onOpenFullSeat,
  onSyncCrewPayments,
  onOpenEarlyPayout,
  onDeleteCrewPayment,
}: SectionCrewCompensationsProps) {
  const navigate = useNavigate();
  const canManageComp = canDisburseUj || canUpdateSpj;
  const isSettled = financialStatus === 'SETTLED';
  const isFullSeatEligible =
    propIsFullSeatEligible !== undefined
      ? propIsFullSeatEligible
      : !isWisata && vehicleCapacity > 0 && maxOccupancyPax >= vehicleCapacity;

  return (
    <div className="space-y-4 pt-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-bold text-foreground flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400">
                <CreditCard className="w-4 h-4" />
              </span>
              6. Hak Kompensasi Kru
            </h3>
            <div className="flex items-center gap-1.5">
              <Badge variant="outline" className="font-mono text-[11px] bg-purple-50/70 dark:bg-purple-950/30 text-purple-700 dark:text-purple-300 border-purple-300 dark:border-purple-800 font-bold">
                Total Hak: {formatRupiah(totalCrewComp)}
              </Badge>
              <Badge variant="outline" className="font-mono text-[11px] bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800">
                Terbayar: {formatRupiah(totalCrewPaid)}
              </Badge>
              {totalCrewPending > 0 && (
                <Badge variant="outline" className="font-mono text-[11px] bg-amber-50/70 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-800">
                  Belum Cair: {formatRupiah(totalCrewPending)}
                </Badge>
              )}
              {isWisata ? (
                <Badge variant="outline" className="text-[10px] font-mono border-purple-400 text-purple-700 dark:text-purple-300 bg-purple-50/50">
                  🌴 Wisata: Tarif Harian (PER_DAY)
                </Badge>
              ) : (
                <Badge variant="outline" className="text-[10px] font-mono border-border text-muted-foreground">
                  🚌 AKAP: Tarif Ritase PP (PER_TRIP)
                </Badge>
              )}
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Uang makan jalan, uang perpal menginap di terminal, premi ritase supir, bonus full-seat 100%, komisi kargo, serta fasilitas transfer nafkah supir di jalan (Early Payout Skenario 2).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => navigate(`/finance/crew-settlements${totalCrewPending > 0 ? '?tab=pending' : '?tab=batches'}`)}
            className="h-8 text-xs font-semibold gap-1.5 border-purple-300 text-purple-700 bg-purple-50/50 hover:bg-purple-100 dark:border-purple-800 dark:text-purple-300 dark:bg-purple-950/30"
            title={
              totalCrewPending > 0
                ? `Terdapat ${formatRupiah(totalCrewPending)} hak kru belum dicairkan. Buka menu Pembayaran Kompensasi Kru`
                : 'Buka menu Pembayaran Kompensasi Kru'
            }
          >
            <CreditCard className="w-3.5 h-3.5 text-purple-600" />
            <span>
              {totalCrewPending > 0
                ? `Bayar Hak Kru (${formatRupiah(totalCrewPending)}) ➔`
                : 'Lihat Riwayat Pembayaran ➔'}
            </span>
          </Button>
          {canManageComp && (
            <>
              {/* Tombol Uang Perpal Kru: Terkunci khusus untuk Layanan AKAP */}
              <Button
                size="sm"
                disabled={isWisata || isSettled || (!isTripInProgress && !isTripCompleted)}
                onClick={onOpenPerpal}
                className={`h-8 text-xs font-semibold gap-1.5 transition-all ${
                  isWisata || isSettled || (!isTripInProgress && !isTripCompleted)
                    ? 'border border-slate-200 dark:border-zinc-800 bg-slate-100/80 text-slate-400 dark:bg-zinc-800/60 dark:text-zinc-500 opacity-60 cursor-not-allowed hover:bg-slate-100/80 dark:hover:bg-zinc-800/60 shadow-none'
                    : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs'
                }`}
                title={
                  isWisata
                    ? 'Khusus Layanan AKAP (Untuk wisata gunakan Hak Uang Hotel Kru)'
                    : isSettled
                      ? 'SPJ telah selesai direkonsiliasi (SETTLED). Penambahan uang perpal dikunci.'
                      : !isTripInProgress && !isTripCompleted
                        ? 'Uang perpal kru (menginap di terminal) dicatat saat armada bus sedang beroperasi (IN_PROGRESS) atau setelah tiba'
                        : 'Tambah uang perpal kru menginap di terminal (COA 52106)'
                }
              >
                {isWisata ? (
                  <>
                    <Lock className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-500" />
                    <span>Uang Perpal (Khusus AKAP)</span>
                  </>
                ) : (
                  <>
                    <Hotel className="w-3.5 h-3.5" />
                    <span>+ Uang Perpal Kru (Menginap)</span>
                  </>
                )}
              </Button>

              {/* Tombol Hak Uang Hotel Kru: Terkunci khusus untuk Layanan Wisata */}
              <Button
                size="sm"
                disabled={!isWisata || isSettled || (!isTripInProgress && !isTripCompleted)}
                onClick={onOpenHotel}
                className={`h-8 text-xs font-semibold gap-1.5 transition-all ${
                  !isWisata || isSettled || (!isTripInProgress && !isTripCompleted)
                    ? 'border border-slate-200 dark:border-zinc-800 bg-slate-100/80 text-slate-400 dark:bg-zinc-800/60 dark:text-zinc-500 opacity-60 cursor-not-allowed hover:bg-slate-100/80 dark:hover:bg-zinc-800/60 shadow-none'
                    : 'bg-teal-600 hover:bg-teal-700 text-white shadow-xs'
                }`}
                title={
                  !isWisata
                    ? 'Khusus Layanan Wisata (Untuk AKAP gunakan Uang Perpal Terminal)'
                    : isSettled
                      ? 'SPJ telah selesai direkonsiliasi (SETTLED). Penambahan uang hotel dikunci.'
                      : !isTripInProgress && !isTripCompleted
                        ? 'Uang hotel kru dicatat saat armada bus wisata sedang beroperasi (IN_PROGRESS) atau setelah tiba'
                        : 'Tambah hak uang hotel kru pariwisata (COA 52106)'
                }
              >
                {!isWisata ? (
                  <>
                    <Lock className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-500" />
                    <span>Uang Hotel (Khusus Wisata)</span>
                  </>
                ) : (
                  <>
                    <Building2 className="w-3.5 h-3.5" />
                    <span>+ Uang Hotel Kru (Wisata)</span>
                  </>
                )}
              </Button>

              <Button
                size="sm"
                disabled={isSettled || isWisata || (!isTripInProgress && !isTripCompleted) || !isFullSeatEligible}
                onClick={onOpenFullSeat}
                className={`h-8 text-xs font-semibold gap-1.5 transition-all ${
                  isSettled || isWisata || (!isTripInProgress && !isTripCompleted) || !isFullSeatEligible
                    ? 'border border-slate-200 dark:border-zinc-800 bg-slate-100/80 text-slate-400 dark:bg-zinc-800/60 dark:text-zinc-500 opacity-60 cursor-not-allowed hover:bg-slate-100/80 dark:hover:bg-zinc-800/60 shadow-none'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
                }`}
                title={
                  isSettled
                    ? 'SPJ telah selesai direkonsiliasi (SETTLED). Klaim bonus full seat dikunci.'
                    : isWisata
                      ? 'Khusus Layanan AKAP (Bonus Full Seat tidak berlaku untuk charter wisata)'
                      : !isTripInProgress && !isTripCompleted
                        ? 'Klaim bonus full seat dilakukan saat armada bus sedang beroperasi (IN_PROGRESS) atau setelah tiba'
                        : !isFullSeatEligible
                          ? `Terkunci: Bonus Full Seat membutuhkan okupansi 100% (${vehicleCapacity} kursi). Manifes tertinggi saat ini baru ${maxOccupancyPax} pax.`
                          : 'Klaim bonus full seat kru (okupansi 100% terpenuhi)'
                }
              >
                {!isFullSeatEligible ? (
                  <>
                    <Lock className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-500" />
                    <span>Bonus Full Seat ({maxOccupancyPax}/{vehicleCapacity})</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>
                      + Klaim Bonus Full Seat{fullSeatEligibleLegsCount > 0 ? ` (${fullSeatEligibleLegsCount} Leg)` : ''}
                    </span>
                  </>
                )}
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={isSettled}
                onClick={onSyncCrewPayments}
                title={
                  isSettled
                    ? 'SPJ telah selesai direkonsiliasi (SETTLED). Sinkronisasi hak kru dikunci.'
                    : 'Sinkronkan hak kru dari penugasan SPJ'
                }
                className={`h-8 text-xs font-medium border-slate-300 dark:border-zinc-700 gap-1.5 ${
                  isSettled
                    ? 'opacity-50 cursor-not-allowed hover:bg-transparent'
                    : 'hover:bg-slate-100 dark:hover:bg-zinc-800'
                }`}
              >
                <RefreshCw className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" /> Sinkronkan Hak Kru
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="border border-slate-200/80 dark:border-white/10 rounded-xl overflow-hidden bg-background">
        <Table>
          <TableHeader className="bg-slate-50 dark:bg-zinc-900/60">
            <TableRow>
              <TableHead className="text-xs font-semibold">Nama Personil Kru</TableHead>
              <TableHead className="text-xs font-semibold">Kategori Hak</TableHead>
              <TableHead className="text-xs font-semibold">Metode / Jadwal Pembayaran</TableHead>
              <TableHead className="text-xs font-semibold text-right">Nominal</TableHead>
              <TableHead className="text-xs font-semibold">Status Pembayaran</TableHead>
              <TableHead className="text-xs font-semibold">Keterangan / Ref Transfer</TableHead>
              <TableHead className="text-xs font-semibold text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {crewPayments.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-xs text-muted-foreground">
                  Belum ada baris hak kompensasi kru. Klik 'Sinkronkan Hak Kru' untuk mengambil dari snapshot penugasan SPJ.
                </TableCell>
              </TableRow>
            ) : (
              crewPayments.map((pay) => (
                <TableRow key={pay.id} className="hover:bg-muted/20">
                  <TableCell className="text-xs font-semibold text-foreground">👤 {pay.crew?.name || 'Kru SPJ'}</TableCell>
                  <TableCell>
                    {pay.paymentCategory === 'PERPAL_ALLOWANCE' ? (
                      <Badge variant="outline" className="text-[10px] font-mono border-indigo-400 text-indigo-700 dark:text-indigo-300 bg-indigo-50/60 dark:bg-indigo-950/20 font-semibold" title="COA: 52106 - Beban Akomodasi & Penginapan Kru Bus">
                        🚌 Uang Perpal Terminal (AKAP)
                      </Badge>
                    ) : pay.paymentCategory === 'HOTEL_ALLOWANCE' ? (
                      <Badge variant="outline" className="text-[10px] font-mono border-teal-400 text-teal-700 dark:text-teal-300 bg-teal-50/60 dark:bg-teal-950/20 font-semibold" title="COA: 52106 - Beban Akomodasi & Penginapan Kru Bus">
                        🏨 Uang Hotel Kru (Wisata)
                      </Badge>
                    ) : pay.paymentCategory === 'FULL_SEAT_BONUS' ? (
                      <Badge variant="outline" className="text-[10px] font-mono border-emerald-400 text-emerald-700 dark:text-emerald-300 bg-emerald-50/60 dark:bg-emerald-950/20 font-bold">
                        🎯 Bonus Full Seat
                      </Badge>
                    ) : pay.paymentCategory === 'CARGO_COMMISSION' ? (
                      <Badge variant="outline" className="text-[10px] font-mono border-amber-400 text-amber-700 dark:text-amber-300 bg-amber-50/60 dark:bg-amber-950/20">
                        📦 Komisi Kargo
                      </Badge>
                    ) : pay.paymentCategory === 'TRIP_INCENTIVE' ? (
                      <Badge variant="outline" className="text-[10px] font-mono border-purple-400 text-purple-700 dark:text-purple-300 bg-purple-50/60 dark:bg-purple-950/20">
                        ⚡ Premi Ritase
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-[10px] font-mono">
                        🍽️ Uang Makan
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-xs">
                    {pay.status === 'PAID' ? (
                      pay.receiptRef?.startsWith('BATCH-KRU') || pay.paymentMethod === 'BANK_TRANSFER' ? (
                        <div className="space-y-0.5">
                          <Badge variant="outline" className="text-[10px] bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-300 font-semibold flex items-center gap-1 w-fit">
                            💳 Transfer Bank
                          </Badge>
                          <span className="text-[10px] text-muted-foreground font-mono block">
                            {pay.paidAt ? new Date(pay.paidAt).toLocaleDateString('id-ID') : 'Terbayar'}
                          </span>
                        </div>
                      ) : (
                        <div className="space-y-0.5">
                          <Badge variant="outline" className="text-[10px] bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border-amber-300 font-semibold flex items-center gap-1 w-fit">
                            💵 Tunai Kasir Pool (BKK)
                          </Badge>
                          <span className="text-[10px] text-muted-foreground font-mono block">
                            {pay.paidAt ? new Date(pay.paidAt).toLocaleDateString('id-ID') : 'Terbayar'}
                          </span>
                        </div>
                      )
                    ) : pay.payoutTiming === 'EARLY_DISBURSEMENT' ? (
                      <Badge variant="secondary" className="text-[10px]">
                        Di Jalan (Early Payout)
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-[10px] text-muted-foreground">
                        Saat Rekonsiliasi Pool
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-xs font-mono font-bold text-right text-foreground">{formatRupiah(pay.amount)}</TableCell>
                  <TableCell>
                    <Badge variant={pay.status === 'PAID' ? 'default' : 'secondary'} className="text-[10px]">
                      {pay.status === 'PAID' ? 'TERBAYAR' : 'BELUM CAIR'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {pay.receiptRef ? (
                      <div>
                        <span className="font-mono text-[11px] font-semibold text-purple-700 dark:text-purple-300 bg-purple-50 dark:bg-purple-950/50 px-1.5 py-0.5 rounded border border-purple-200 dark:border-purple-800">
                          {pay.receiptRef}
                        </span>
                        {pay.notes && <div className="text-[11px] text-muted-foreground mt-0.5">{pay.notes}</div>}
                      </div>
                    ) : (
                      <span>{pay.notes || '-'}</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {pay.status === 'PENDING' && canDisburseUj && !isSettled && (
                        <Button
                          size="sm"
                          onClick={() => onOpenEarlyPayout(pay)}
                          className="h-7 text-[11px] font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
                          title="Transfer hak kompensasi kru via rekening bank operasional"
                        >
                          💸 Transfer Bank
                        </Button>
                      )}
                      {pay.status === 'PENDING' && !isSettled && canManageComp && onDeleteCrewPayment && (
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => onDeleteCrewPayment(pay)}
                          className="h-7 w-7 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                          title="Hapus / batalkan baris kompensasi kru"
                          aria-label="Hapus / batalkan baris kompensasi kru"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
