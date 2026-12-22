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
import type { SpjUj, SpjUjAdditionalRequest } from '@/types';
import {
  ArrowRightLeft,
  PlusCircle,
  RotateCcw,
  Send,
  Wallet,
} from 'lucide-react';
import { formatRupiah } from '../../utils';

interface SectionUjProps {
  uj: SpjUj | null;
  canDisburseUj: boolean;
  canManageSpj?: boolean;
  isDraft: boolean;
  isTripInProgress: boolean;
  isTripCompleted: boolean;
  isCancelled: boolean;
  onOpenDisburse: () => void;
  onOpenReturn: () => void;
  onOpenAdditionalReq: () => void;
  onOpenRollover: () => void;
  onProcessAddReq: (requestId: string, status: 'APPROVED' | 'REJECTED') => void;
  onOpenApproveAddReq?: (req: SpjUjAdditionalRequest) => void;
}

export default function SectionUj({
  uj,
  canDisburseUj,
  canManageSpj,
  isDraft,
  isTripInProgress,
  isTripCompleted,
  isCancelled,
  onOpenDisburse,
  onOpenReturn,
  onOpenAdditionalReq,
  onOpenRollover,
  onProcessAddReq,
  onOpenApproveAddReq,
}: SectionUjProps) {
  return (
    <div className="space-y-3 pt-1 first:pt-0">
      {/* Header Utama & Toolbar Tombol Aksi */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-1 border-b border-border/40">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h3 className="text-base font-bold text-foreground flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <Wallet className="w-4 h-4" />
            </span>
            1. Amplop Uang Jalan (UJ) &amp; Pengembalian Kasir
          </h3>
          {uj?.status && (
            <Badge
              variant="outline"
              className={`font-mono text-[10px] font-bold ${
                uj.status === 'DISBURSED'
                  ? 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : uj.status === 'BALANCED'
                    ? 'bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-950/60 dark:text-blue-300'
                    : uj.status === 'DISCREPANCY'
                      ? 'bg-red-100 text-red-800 border-red-300 dark:bg-red-950/60 dark:text-red-300'
                      : 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300'
              }`}
            >
              {uj.status === 'DISBURSED'
                ? 'DISBURSED (Tercairkan)'
                : uj.status === 'BALANCED'
                  ? 'BALANCED (Selesai Kasir)'
                  : uj.status === 'DISCREPANCY'
                    ? 'DISCREPANCY (Selisih)'
                    : uj.status}
            </Badge>
          )}
        </div>

        {/* 4 Action Buttons Bagian 1 - Tersusun Rapi & Responsif */}
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full lg:w-auto shrink-0">
          <Button
            size="sm"
            onClick={onOpenDisburse}
            disabled={!canDisburseUj || isDraft || isTripCompleted || isCancelled}
            title={
              !canDisburseUj
                ? 'Anda tidak memiliki hak otorisasi untuk mencairkan UJ (memerlukan izin disburse_uj)'
                : isDraft
                  ? 'SPJ masih berstatus DRAFT, terbitkan SPJ terlebih dahulu'
                  : isTripCompleted
                    ? 'Perjalanan telah selesai (Pencairan UJ ditutup)'
                    : isCancelled
                      ? 'SPJ telah dibatalkan'
                      : 'Cairkan uang jalan operasional'
            }
            className="h-8.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed justify-center"
          >
            <PlusCircle className="w-3.5 h-3.5 shrink-0" /> Cairkan UJ
          </Button>

          {canDisburseUj && (
            <Button
              size="sm"
              variant="outline"
              disabled={(!isTripCompleted && !isCancelled) || Number(uj?.balance || 0) <= 0}
              onClick={onOpenReturn}
              title={
                Number(uj?.balance || 0) <= 0
                  ? 'Tidak ada sisa saldo UJ untuk dikembalikan'
                  : !isTripCompleted && !isCancelled
                    ? 'Pengembalian sisa UJ dilakukan setelah perjalanan selesai (COMPLETED) dan bus tiba kembali di pool'
                    : 'Kembalikan sisa uang jalan fisik ke kasir pool'
              }
              className="h-8.5 text-xs font-medium border-slate-300 dark:border-zinc-700 hover:bg-muted/60 gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed justify-center"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0 text-muted-foreground" /> Kembalikan Sisa
            </Button>
          )}

          <Button
            size="sm"
            variant="outline"
            disabled={!isTripInProgress}
            onClick={onOpenAdditionalReq}
            title={
              !isTripInProgress
                ? 'Permintaan tambahan UJ hanya aktif saat armada bus sedang dalam perjalanan (IN_PROGRESS)'
                : 'Kru mengajukan transfer tambahan dana operasional di jalan akibat keperluan darurat'
            }
            className="h-8.5 text-xs font-medium border-slate-300 dark:border-zinc-700 hover:bg-muted/60 gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed justify-center"
          >
            <Send className="w-3.5 h-3.5 shrink-0 text-muted-foreground" /> Minta Tambahan UJ
          </Button>

          {(canDisburseUj || canManageSpj) && (
            <Button
              size="sm"
              variant="outline"
              disabled={isDraft || isCancelled || Number(uj?.balance || 0) <= 0}
              onClick={onOpenRollover}
              title={
                isDraft || isCancelled
                  ? 'Estafet rollover saldo UJ tidak aktif untuk SPJ draft/dibatalkan'
                  : Number(uj?.balance || 0) <= 0
                    ? 'Tidak ada saldo UJ yang dapat diestafetkan'
                    : 'Estafet UJ saat penggantian armada bus di tol (Skenario 3)'
              }
              className="h-8.5 text-xs font-medium text-amber-700 dark:text-amber-400 border-amber-300 dark:border-amber-800/70 hover:bg-amber-50 dark:hover:bg-amber-950/30 gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed justify-center"
            >
              <ArrowRightLeft className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400" /> Estafet Rollover
            </Button>
          )}
        </div>
      </div>

      {/* Sub-bar Ringkasan Nilai UJ & Kru Penerima */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-2.5 rounded-lg bg-slate-50/80 dark:bg-zinc-900/50 border border-slate-200/60 dark:border-white/5">
        <div className="flex items-center gap-1.5 flex-wrap">
          <Badge variant="outline" className="font-mono text-[11px] bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800">
            Dicairkan: {formatRupiah(uj?.totalDisbursed)}
          </Badge>
          <Badge variant="outline" className="font-mono text-[11px] bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-800">
            Terpakai: {formatRupiah(uj?.totalSpent)}
          </Badge>
          {Number(uj?.totalReturned || 0) > 0 && (
            <Badge variant="outline" className="font-mono text-[11px] bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 border-teal-300 dark:border-teal-800 font-semibold">
              Pengembalian Fisik: {formatRupiah(uj?.totalReturned)}
            </Badge>
          )}
          <Badge variant="outline" className="font-mono text-[11px] bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-800 font-bold">
            Sisa Saldo: {formatRupiah(uj?.balance)}
          </Badge>
        </div>

        <p className="text-xs text-muted-foreground flex items-center gap-1.5 flex-wrap">
          <span>Pencairan kasir garasi &amp; estafet armada bus.</span>
          {uj?.crew && (
            <span className="text-foreground font-medium">
              • Penerima Fisik: <strong className="text-emerald-700 dark:text-emerald-400">{uj.crew.name}</strong>
            </span>
          )}
        </p>
      </div>

      {/* Riwayat Pencairan Bertahap & Pengembalian */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Riwayat Pencairan Bertahap */}
        <div className="space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
            <span>Riwayat Pencairan UJ (Disbursements)</span>
            <span className="font-mono text-foreground font-semibold">{formatRupiah(uj?.totalDisbursed)}</span>
          </h4>
          <div className="border border-slate-200/80 dark:border-white/10 rounded-xl overflow-hidden bg-background">
            <Table>
              <TableHeader className="bg-slate-50 dark:bg-zinc-900/60">
                <TableRow>
                  <TableHead className="text-xs font-semibold">Waktu</TableHead>
                  <TableHead className="text-xs font-semibold">Penerima &amp; Kasir</TableHead>
                  <TableHead className="text-xs font-semibold">Metode / Akun</TableHead>
                  <TableHead className="text-xs font-semibold">Ref BKK</TableHead>
                  <TableHead className="text-xs font-semibold text-right">Nominal</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {!uj?.disbursements || uj.disbursements.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-6 text-xs text-muted-foreground">
                      Belum ada pencairan dana UJ. Klik 'Cairkan UJ'.
                    </TableCell>
                  </TableRow>
                ) : (
                  uj.disbursements.map((d) => (
                    <TableRow key={d.id} className="hover:bg-muted/20">
                      <TableCell className="text-xs font-mono">{new Date(d.disbursedAt).toLocaleDateString('id-ID')}</TableCell>
                      <TableCell className="text-xs">
                        <div className="font-semibold text-foreground">
                          {d.crewAssignment?.crew?.name || uj?.crew?.name || 'Pak Budi'}
                        </div>
                        <div className="text-[10px] text-muted-foreground">
                          Oleh: {d.disburser?.name || 'Kasir Pool'}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {d.paymentMethod === 'CASH'
                          ? `Tunai (${d.cashAccount?.name || 'Kas Pool'})`
                          : `Bank (${d.bankAccount?.bankName || 'Transfer'})`}
                      </TableCell>
                      <TableCell className="text-xs font-mono text-muted-foreground">{d.receiptRef || '-'}</TableCell>
                      <TableCell className="text-xs font-mono font-bold text-right text-foreground">{formatRupiah(d.amount)}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>

        {/* Riwayat Pengembalian Sisa UJ */}
        <div className="space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
            <span>Riwayat Pengembalian Fisik UJ (Returns)</span>
            <span className="font-mono text-foreground font-semibold">{formatRupiah(uj?.totalReturned)}</span>
          </h4>
          <div className="border border-slate-200/80 dark:border-white/10 rounded-xl overflow-hidden bg-background">
            <Table>
              <TableHeader className="bg-slate-50 dark:bg-zinc-900/60">
                <TableRow>
                  <TableHead className="text-xs font-semibold">Waktu Terima</TableHead>
                  <TableHead className="text-xs font-semibold">Metode</TableHead>
                  <TableHead className="text-xs font-semibold">Ref BKM</TableHead>
                  <TableHead className="text-xs font-semibold text-right">Nominal</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {!uj?.returns || uj.returns.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-6 text-xs text-muted-foreground">
                      Belum ada pengembalian sisa UJ dari supir.
                    </TableCell>
                  </TableRow>
                ) : (
                  uj.returns.map((r) => (
                    <TableRow key={r.id} className="hover:bg-muted/20">
                      <TableCell className="text-xs font-mono">{new Date(r.returnedAt).toLocaleDateString('id-ID')}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{r.paymentMethod}</TableCell>
                      <TableCell className="text-xs font-mono text-muted-foreground">{r.receiptRef || '-'}</TableCell>
                      <TableCell className="text-xs font-mono font-bold text-right text-foreground">{formatRupiah(r.amount)}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>

      {/* Pengajuan Tambahan UJ di Jalan (Jika Ada) */}
      {uj?.additionalRequests && uj.additionalRequests.length > 0 && (
        <div className="space-y-2 pt-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Permintaan Tambahan UJ di Tengah Perjalanan
          </h4>
          <div className="border border-slate-200/80 dark:border-white/10 rounded-xl overflow-hidden bg-background">
            <Table>
              <TableHeader className="bg-slate-50 dark:bg-zinc-900/60">
                <TableRow>
                  <TableHead className="text-xs font-semibold">Waktu</TableHead>
                  <TableHead className="text-xs font-semibold">Alasan Permintaan</TableHead>
                  <TableHead className="text-xs font-semibold text-right">Nominal</TableHead>
                  <TableHead className="text-xs font-semibold">Status</TableHead>
                  <TableHead className="text-xs font-semibold text-right">Aksi Kasir</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {uj.additionalRequests.map((req) => (
                  <TableRow key={req.id} className="hover:bg-muted/20">
                    <TableCell className="text-xs font-mono">{new Date(req.createdAt).toLocaleString('id-ID')}</TableCell>
                    <TableCell className="text-xs">{req.reason}</TableCell>
                    <TableCell className="text-xs font-mono font-bold text-right text-foreground">{formatRupiah(req.amount)}</TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          req.status === 'APPROVED' ? 'default' : req.status === 'REJECTED' ? 'destructive' : 'secondary'
                        }
                        className="text-[10px]"
                      >
                        {req.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right space-x-1">
                      {req.status === 'PENDING' && canDisburseUj && (
                        <>
                          <Button
                            size="sm"
                            onClick={() =>
                              onOpenApproveAddReq
                                ? onOpenApproveAddReq(req)
                                : onProcessAddReq(req.id, 'APPROVED')
                            }
                            className="h-7 text-[11px] font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
                          >
                            Setujui &amp; Transfer
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => onProcessAddReq(req.id, 'REJECTED')}
                            className="h-7 text-[11px] text-destructive hover:bg-destructive/10"
                          >
                            Tolak
                          </Button>
                        </>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}
    </div>
  );
}
