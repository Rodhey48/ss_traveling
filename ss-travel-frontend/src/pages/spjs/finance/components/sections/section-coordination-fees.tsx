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
import type { SpjCoordinationFee, SpjRevenueDeclaration } from '@/types';
import { CheckCircle2, Coins, Edit2, Info, Lock, RefreshCw, Trash2 } from 'lucide-react';
import { formatRupiah } from '../../utils';

interface SectionCoordinationFeesProps {
  coordinationFees: SpjCoordinationFee[];
  totalCoordinationFee: number;
  totalCoordinationTickets: number;
  isWisata: boolean;
  isTripInProgress: boolean;
  isTripCompleted: boolean;
  financialStatus?: string;
  onSyncCoordination: () => void;
  onManageCoordinationFees: () => void;
  onDeleteCoordinationFee: (id: string) => void;
  onEditCoordinationFee?: (fee: SpjCoordinationFee) => void;
}

export default function SectionCoordinationFees({
  coordinationFees,
  totalCoordinationFee,
  totalCoordinationTickets,
  isWisata,
  isTripInProgress,
  isTripCompleted,
  financialStatus,
  onSyncCoordination,
  onManageCoordinationFees,
  onDeleteCoordinationFee,
  onEditCoordinationFee,
}: SectionCoordinationFeesProps) {
  const isFinLocked = financialStatus === 'UNDER_REVIEW' || financialStatus === 'SETTLED';
  const isSettled = financialStatus === 'SETTLED';
  return (
    <div className="space-y-4 pt-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-bold text-foreground flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
                <Coins className="w-4 h-4" />
              </span>
              5. Beban Koordinasi Lapangan &amp; Pengurus Jalur
            </h3>
            <div className="flex items-center gap-1.5">
              <Badge variant="outline" className="font-mono text-[11px] bg-amber-50/70 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-800 font-bold">
                🤝 Beban 52105: {formatRupiah(totalCoordinationFee)}
              </Badge>
              <Badge variant="outline" className="font-mono text-[11px] text-muted-foreground">
                {totalCoordinationTickets} Pax Terhitung
              </Badge>
              <Badge variant="outline" className="text-[10px] border-border text-muted-foreground bg-muted/40">
                Non-UJ (Transfer Kantor)
              </Badge>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Kewajiban snapshot uang koordinasi per tiket terjual atas SPJ bus ini. Diakui sebagai beban operasional rute SPJ dan ditransfer gelondongan oleh kantor pusat.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={isWisata || isFinLocked || (!isTripInProgress && !isTripCompleted)}
            onClick={onSyncCoordination}
            className={`h-8 text-xs font-medium gap-1.5 ${
              isWisata || isFinLocked || (!isTripInProgress && !isTripCompleted)
                ? 'border-border text-muted-foreground opacity-60 cursor-not-allowed hover:bg-transparent'
                : 'border-slate-300 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-800'
            }`}
            title={
              isWisata
                ? 'Khusus Layanan AKAP (Tidak ada biaya koordinasi pengurus jalur terminal pada bus pariwisata)'
                : isFinLocked
                  ? financialStatus === 'UNDER_REVIEW'
                    ? 'Keuangan SPJ sedang dikunci untuk pemeriksaan Kasir Pool (UNDER_REVIEW)'
                    : 'SPJ telah selesai direkonsiliasi (SETTLED). Sinkronisasi kewajiban koordinasi telah dikunci.'
                  : !isTripInProgress && !isTripCompleted
                    ? 'Uang koordinasi pengurus jalur dihitung proporsional dari tiket penumpang saat bus beroperasi (IN_PROGRESS)'
                    : 'Sinkronkan kalkulasi uang koordinasi SPJ'
            }
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isWisata || isFinLocked ? 'text-muted-foreground' : 'text-amber-600'}`} /> Sinkronkan Koordinasi
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={isWisata}
            onClick={onManageCoordinationFees}
            className={`h-8 text-xs font-semibold gap-1.5 ${isWisata
              ? 'border-border text-muted-foreground opacity-60 cursor-not-allowed hover:bg-transparent'
              : 'border-amber-500/60 text-amber-700 dark:text-amber-300 bg-amber-50/50 dark:bg-amber-950/20 hover:bg-amber-100'
              }`}
            title={
              isWisata
                ? 'Khusus Layanan AKAP (Tidak ada biaya koordinasi pengurus jalur terminal pada bus pariwisata)'
                : isSettled
                  ? 'SPJ telah selesai direkonsiliasi (SETTLED). Buka riwayat pembayaran transfer gelondongan koordinasi jalur'
                  : undefined
            }
          >
            {isSettled ? 'Lihat Riwayat Pembayaran ➔' : 'Kelola Transfer Gelondongan ➔'}
          </Button>
        </div>
      </div>

      {/* Info Callout Beban 52105 & Utang 22102 */}
      <div className="p-3.5 bg-slate-50 dark:bg-zinc-900/40 border border-slate-200/80 dark:border-white/10 rounded-xl flex items-start gap-3">
        <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
        <div className="text-xs text-muted-foreground leading-relaxed">
          <strong className="text-foreground font-semibold">
            {isWisata
              ? 'Catatan Layanan Pariwisata (Bebas Koordinasi Jalur):'
              : 'Standar Matching Principle (Beban 52105 vs Utang 22102):'}
          </strong>{' '}
          {isWisata
            ? 'Sewa bus pariwisata beroperasi berdasarkan izin insidentil / kontrak rombongan tanpa melalui jalur terminal reguler. Biaya koordinasi pengurus jalur terminal (Akun 52105) dinonaktifkan untuk layanan ini.'
            : 'Uang koordinasi pengurus jalur dihitung proporsional dari tiket penumpang yang terjual per leg. Beban ini otomatis melekat pada dokumen SPJ ini untuk mengukur profitabilitas riil perjalanan bus, namun supir tidak perlu membayar di jalan karena penyelesaian dilakukan langsung oleh kantor pusat secara akumulatif gelondongan.'}
        </div>
      </div>

      {/* Tabel Rincian Fee per Leg */}
      <div className="border border-slate-200/80 dark:border-white/10 rounded-xl overflow-hidden bg-background">
        <Table>
          <TableHeader className="bg-slate-50 dark:bg-zinc-900/60">
            <TableRow>
              <TableHead className="text-xs font-semibold">Rute Trayek</TableHead>
              <TableHead className="text-xs font-semibold">Leg Perjalanan</TableHead>
              <TableHead className="text-xs font-semibold text-center">Tiket Terjual</TableHead>
              <TableHead className="text-xs font-semibold text-right">Tarif / Pax</TableHead>
              <TableHead className="text-xs font-semibold text-right">Total Beban (52105)</TableHead>
              <TableHead className="text-xs font-semibold">Koordinator Lapangan</TableHead>
              <TableHead className="text-xs font-semibold text-center">Status Pembayaran</TableHead>
              <TableHead className="text-xs font-semibold text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {coordinationFees.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-6 text-xs text-muted-foreground">
                  Belum ada perhitungan uang koordinasi untuk SPJ ini. Klik tombol 'Sinkronkan Koordinasi' di atas.
                </TableCell>
              </TableRow>
            ) : (
              coordinationFees.map((cf) => (
                <TableRow key={cf.id} className="hover:bg-muted/20">
                  <TableCell className="text-xs font-bold">
                    <Badge variant="outline" className="text-[10px] font-mono border-slate-300 dark:border-white/10 bg-slate-50 dark:bg-white/5">
                      {cf.origin} &rarr; {cf.destination}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs font-medium">
                    {cf.spjLeg ? `${cf.spjLeg.origin} ➔ ${cf.spjLeg.destination}` : 'Rute SPJ'}
                  </TableCell>
                  <TableCell className="text-xs">
                    {(() => {
                      const legDeclarations = (cf.spj?.revenueDeclarations || []).filter((r: SpjRevenueDeclaration) => {
                        if (r.spjLegId) return r.spjLegId === cf.spjLegId;
                        return !cf.spjLegId || cf.spj?.legs?.[0]?.id === cf.spjLegId;
                      });
                      const cashTickets = legDeclarations
                        .filter((r: SpjRevenueDeclaration) => r.settlementType === 'CASH_TO_CREW' || r.declarationType === 'TICKET_CASH')
                        .reduce((sum: number, r: SpjRevenueDeclaration) => sum + (Number(r.ticketCount) || 0), 0);
                      const bankTickets = legDeclarations
                        .filter((r: SpjRevenueDeclaration) => r.settlementType === 'BANK_TRANSFER' || (r.declarationType === 'TICKET_AGENT' && r.settlementType !== 'CASH_TO_CREW'))
                        .reduce((sum: number, r: SpjRevenueDeclaration) => sum + (Number(r.ticketCount) || 0), 0);
                      const agentName = legDeclarations.find((r: SpjRevenueDeclaration) => r.settlementType === 'BANK_TRANSFER' && r.agent?.name)?.agent?.name;

                      return (
                        <div className="space-y-1 text-center">
                          <div className="font-mono font-bold text-foreground text-sm">
                            {cf.ticketCount} Pax
                          </div>
                          <div className="text-[10px] text-muted-foreground font-mono">
                            {cf.ticketCount} × {formatRupiah(cf.feePerPax)}
                          </div>
                          <div className="flex flex-wrap items-center justify-center gap-1 max-w-[190px] mx-auto">
                            {cashTickets > 0 && (
                              <Badge variant="outline" className="text-[10px] py-0 px-1.5 font-medium border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                                💵 {cashTickets} Tunai
                              </Badge>
                            )}
                            {bankTickets > 0 && (
                              <Badge variant="outline" className="text-[10px] py-0 px-1.5 font-medium border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-400" title={agentName || 'Transfer Bank'}>
                                🏦 {bankTickets} Bank {agentName ? `(${agentName.split(' ')[0]})` : ''}
                              </Badge>
                            )}
                            {cashTickets === 0 && bankTickets === 0 && cf.notes && (
                              <span className="text-[10px] text-muted-foreground font-mono">
                                {cf.notes.includes('(') ? cf.notes.split('|')[0].replace('Dasar Hitung: ', '') : `${cf.ticketCount} Tiket`}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })()}
                  </TableCell>
                  <TableCell className="text-xs text-right font-mono text-muted-foreground">
                    {formatRupiah(cf.feePerPax)}
                  </TableCell>
                  <TableCell className="text-xs text-right font-mono font-bold text-amber-700 dark:text-amber-300">
                    <div className="text-sm">{formatRupiah(cf.totalFee)}</div>
                    <div className="text-[10px] text-muted-foreground font-normal">
                      {cf.ticketCount} pax × {formatRupiah(cf.feePerPax)}
                    </div>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {cf.coordinator ? (
                      <div>
                        <span className="font-bold text-foreground">[{cf.coordinator.code}] {cf.coordinator.name}</span>
                        {cf.coordinator.organizationName && (
                          <span className="block text-[11px] text-muted-foreground">{cf.coordinator.organizationName}</span>
                        )}
                      </div>
                    ) : cf.coordinatorUser ? (
                      <span>👤 {cf.coordinatorUser.name}</span>
                    ) : (
                      <span>Umum (Semua SPJ)</span>
                    )}
                  </TableCell>
                  <TableCell className="text-center">
                    {cf.status === 'PAID' ? (
                      <div className="flex flex-col items-center gap-1">
                        <Badge variant="default" className="text-[10px] bg-emerald-600 font-semibold gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Lunas: #{cf.settlementBatch?.batchNo || 'BATCH'}
                        </Badge>
                        {(cf.settlementBatch as any)?.journal?.journalNo ? (
                          <span className="font-mono text-[10px] text-muted-foreground flex items-center gap-1">
                            GL: <span className="font-bold text-foreground">{(cf.settlementBatch as any).journal.journalNo}</span>
                          </span>
                        ) : cf.journal?.journalNo ? (
                          <span className="font-mono text-[10px] text-muted-foreground flex items-center gap-1">
                            GL: <span className="font-bold text-foreground">{cf.journal.journalNo}</span>
                          </span>
                        ) : null}
                      </div>
                    ) : isSettled || cf.journalId ? (
                      <div className="flex flex-col items-center gap-1">
                        <Badge variant="outline" className="text-[10px] border-amber-400 text-amber-700 dark:text-amber-300 bg-amber-50/50">
                          🟡 Terakrual (Siap Ditransfer Kantor)
                        </Badge>
                        {cf.journal?.journalNo && (
                          <span className="font-mono text-[10px] text-muted-foreground flex items-center gap-1">
                            GL: <span className="font-bold text-foreground">{cf.journal.journalNo}</span>
                          </span>
                        )}
                      </div>
                    ) : (
                      <Badge variant="outline" className="text-[10px] border-slate-300 dark:border-zinc-700 text-slate-600 dark:text-zinc-400 bg-slate-50 dark:bg-zinc-850/50 font-normal">
                        ⏳ Draf (Menunggu Rekonsiliasi Kasir)
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {!isSettled && cf.status !== 'PAID' && !cf.journalId && !cf.settlementBatchId ? (
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={isWisata}
                          onClick={() => onEditCoordinationFee?.(cf)}
                          className={`h-7 w-7 p-0 ${isWisata
                            ? 'text-muted-foreground opacity-40 cursor-not-allowed'
                            : 'text-muted-foreground hover:text-amber-600 hover:bg-amber-500/10'
                            }`}
                          title={isWisata ? 'Khusus Layanan AKAP' : 'Sesuaikan Uang Koordinasi'}
                          aria-label="Sesuaikan Uang Koordinasi"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={isWisata}
                          onClick={() => onDeleteCoordinationFee(cf.id)}
                          className={`h-7 w-7 p-0 ${isWisata
                            ? 'text-muted-foreground opacity-40 cursor-not-allowed'
                            : 'text-muted-foreground hover:text-destructive hover:bg-destructive/10'
                            }`}
                          title={isWisata ? 'Khusus Layanan AKAP' : 'Hapus Kewajiban Koordinasi'}
                          aria-label="Hapus Kewajiban Koordinasi"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    ) : (
                      <span
                        className="text-[11px] font-mono text-muted-foreground inline-flex items-center gap-1 justify-end font-medium"
                        title={
                          cf.journalId
                            ? `Terkunci: Jurnal Akrual GL (${cf.journal?.journalNo || 'JV'}) telah terbentuk dan tidak dapat diubah/dihapus.`
                            : 'Terkunci'
                        }
                      >
                        <Lock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" /> Terkunci (GL)
                      </span>
                    )}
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
