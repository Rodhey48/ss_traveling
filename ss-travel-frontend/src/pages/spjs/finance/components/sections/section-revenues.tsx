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
import type { SpjRevenueDeclaration } from '@/types';
import {
  BadgeCheck,
  Building2,
  Coins,
  Info,
  Lock,
  Pencil,
  Trash2,
} from 'lucide-react';
import { formatRupiah } from '../../utils';

interface SectionRevenuesProps {
  revenues: SpjRevenueDeclaration[];
  isWisata: boolean;
  isDraft: boolean;
  isTripCompleted?: boolean;
  financialStatus?: string;
  isCancelled: boolean;
  canDisburseUj: boolean;
  totalTicketsSold: number;
  totalRevenuesGross: number;
  totalAgentCommissions: number;
  cargoDeclarationsCount: number;
  totalCargoAmount: number;
  onOpenAgentTicket: () => void;
  onOpenRevenueForm: () => void;
  onEditRevenue?: (rev: SpjRevenueDeclaration) => void;
  onVerifyRevenue?: (id: string, status: 'VERIFIED' | 'DISCREPANCY') => void;
  onDeleteRevenue: (id: string) => void;
}

export default function SectionRevenues({
  revenues,
  isWisata,
  isDraft,
  financialStatus,
  isCancelled,
  canDisburseUj,
  totalTicketsSold,
  totalRevenuesGross,
  totalAgentCommissions,
  cargoDeclarationsCount,
  totalCargoAmount,
  onOpenAgentTicket,
  onOpenRevenueForm,
  onEditRevenue,
  onDeleteRevenue,
}: SectionRevenuesProps) {
  const isFinLocked = financialStatus === 'UNDER_REVIEW' || financialStatus === 'SETTLED';
  const isLocked = isWisata || isDraft || isCancelled || isFinLocked;
  const isRevenueFormLocked = isDraft || isCancelled || isFinLocked;

  const totalCashHeldByCrew = revenues
    .filter((r) => !r.settlementType || r.settlementType === 'CASH_TO_CREW')
    .reduce((acc, r) => acc + Number(r.amount || 0), 0);
  const totalNonCrew = totalRevenuesGross - totalCashHeldByCrew;

  return (
    <div className="space-y-3 pt-6">
      {/* Header Utama & Toolbar Tombol Aksi */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-1 border-b border-border/40">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h3 className="text-base font-bold text-foreground flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
              <Coins className="w-4 h-4" />
            </span>
            3. Deklarasi Kas &amp; Penjualan Tiket Mitra Agen
          </h3>
          <Badge variant="default" className="font-mono text-[11px] bg-emerald-600 hover:bg-emerald-700 text-white font-bold">
            🎟️ Terjual: {totalTicketsSold} Pax
          </Badge>
        </div>

        {/* Action Buttons Toolbar Bagian 3 - Tersusun Rapi & Simetris */}
        {canDisburseUj && (
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full lg:w-auto shrink-0">
            <Button
              size="sm"
              disabled={isLocked}
              onClick={onOpenAgentTicket}
              className={`h-8.5 text-xs font-semibold gap-1.5 justify-center transition-all ${
                isLocked
                  ? 'border border-slate-200 dark:border-zinc-800 bg-slate-100/80 text-slate-400 dark:bg-zinc-800/60 dark:text-zinc-500 opacity-60 cursor-not-allowed hover:bg-slate-100/80 dark:hover:bg-zinc-800/60 shadow-none'
                  : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs'
              }`}
              title={
                isWisata
                  ? 'Khusus Layanan AKAP (Layanan Wisata berbasis kontrak charter rombongan)'
                  : isFinLocked
                    ? financialStatus === 'UNDER_REVIEW'
                      ? 'Keuangan SPJ sedang dikunci untuk pemeriksaan Kasir Pool (UNDER_REVIEW)'
                      : 'Rekonsiliasi kasir telah ditutup (SETTLED)'
                    : isDraft
                      ? 'SPJ masih berstatus DRAFT'
                      : isCancelled
                        ? 'SPJ telah dibatalkan'
                        : 'Input penjualan tiket agen'
              }
            >
              <Building2 className="w-3.5 h-3.5 shrink-0" />
              <span>+ Input Tiket Agen</span>
            </Button>

            <Button
              size="sm"
              variant="outline"
              disabled={isRevenueFormLocked}
              onClick={onOpenRevenueForm}
              title={
                isFinLocked
                  ? financialStatus === 'UNDER_REVIEW'
                    ? 'Keuangan SPJ sedang dikunci untuk pemeriksaan Kasir Pool (UNDER_REVIEW)'
                    : 'Rekonsiliasi kasir telah ditutup (SETTLED)'
                  : isDraft
                    ? 'SPJ masih berstatus DRAFT'
                    : isCancelled
                      ? 'SPJ telah dibatalkan'
                      : isWisata
                        ? 'Terima Pelunasan Tunai (Charter)'
                        : 'Input Tiket Langsung / Kargo Motor'
              }
              className="h-8.5 text-xs font-medium border-slate-300 dark:border-zinc-700 hover:bg-muted/60 gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed justify-center"
            >
              <Coins className="w-3.5 h-3.5 shrink-0 text-blue-600 dark:text-blue-400" />
              <span>{isWisata ? '+ Terima Pelunasan Tunai' : '+ Tiket Langsung / Kargo'}</span>
            </Button>
          </div>
        )}
      </div>

      {/* Sub-bar Ringkasan Nilai Omzet & Penjelasan */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-2.5 rounded-lg bg-slate-50/80 dark:bg-zinc-900/50 border border-slate-200/60 dark:border-white/5">
        <div className="flex items-center gap-1.5 flex-wrap">
          <Badge variant="outline" className="font-mono text-[11px] bg-indigo-50/70 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-300 border-indigo-300 dark:border-indigo-800 font-bold" title="Total omzet bruto seluruh tiket dan kargo">
            Total Bruto: {formatRupiah(totalRevenuesGross)}
          </Badge>
          <Badge variant="outline" className="font-mono text-[11px] bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800 font-semibold" title="Total fisik kas yang dipegang supir dan wajib disetor ke kasir pool (Kantong 2)">
            💵 Setoran Fisik Kru: {formatRupiah(totalCashHeldByCrew)}
          </Badge>
          {totalNonCrew > 0 && (
            <Badge variant="outline" className="font-mono text-[11px] bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-300 border-sky-300 dark:border-sky-800 font-semibold" title="Pendapatan transfer bank langsung ke rekening kantor (tidak ditagihkan kasir ke supir)">
              🏦 Transfer Bank: {formatRupiah(totalNonCrew)}
            </Badge>
          )}
          {totalAgentCommissions > 0 && (
            <Badge variant="outline" className="font-mono text-[11px] bg-amber-50/70 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-800">
              Komisi: {formatRupiah(totalAgentCommissions)}
            </Badge>
          )}
          {cargoDeclarationsCount > 0 && (
            <Badge variant="outline" className="font-mono text-[11px] text-muted-foreground">
              📦 {cargoDeclarationsCount} Kargo ({formatRupiah(totalCargoAmount)})
            </Badge>
          )}
        </div>

        <p className="text-xs text-muted-foreground flex items-center gap-1.5 flex-wrap">
          <span>Pencatatan pendapatan tiket agen terminal, OTA, tiket supir, dan kargo motor/kardus 100% Bruto.</span>
        </p>
      </div>

      {/* Info Anti-Netting & Otomasi Tiket Agen */}
      <div className="p-3.5 bg-slate-50 dark:bg-zinc-900/40 border border-slate-200/80 dark:border-white/10 rounded-xl flex items-start gap-3">
        <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
        <div className="text-xs text-muted-foreground leading-relaxed">
          <strong className="text-foreground font-semibold">
            {isWisata
              ? 'Standar Pendapatan Layanan Wisata (Kontrak Charter):'
              : 'Standar Akuntansi Bruto & Komisi Terjadwal :'}
          </strong>{' '}
          {isWisata
            ? 'Pendapatan bus pariwisata diakui secara terpusat dari nilai kontrak sewa paket (Akun 42101) melalui DP 30% dan Pelunasan AR 70%. Kru di lapangan tidak menjual tiket agen atau kargo eceran, namun dapat mencatat penerimaan pelunasan sewa tunai (CHARTER_CASH) jika diserahkan langsung oleh penyewa.'
            : 'Penjualan tiket agen loket maupun OTA diakui penuh 100% sebagai Pendapatan Tiket (`41101`). Komisi agen diakui sebagai Beban Komisi (`54101`) berpasangan dengan Utang Komisi (`22101`), sehingga hak komisi tidak dipotong di jalan melainkan dibayarkan resmi secara terjadwal oleh tim Finance via transfer bank korporat.'}
        </div>
      </div>

      <div className="border border-slate-200/80 dark:border-white/10 rounded-xl overflow-hidden bg-background">
        <Table>
          <TableHeader className="bg-slate-50 dark:bg-zinc-900/60">
            <TableRow>
              <TableHead className="text-xs font-semibold">Waktu / Resi</TableHead>
              <TableHead className="text-xs font-semibold">Jenis</TableHead>
              <TableHead className="text-xs font-semibold">Mitra Agen / Pengirim</TableHead>
              <TableHead className="text-xs font-semibold">Rincian Tiket / Kuota</TableHead>
              <TableHead className="text-xs font-semibold text-right">Pendapatan Bruto</TableHead>
              <TableHead className="text-xs font-semibold text-right">Hak Komisi</TableHead>
              <TableHead className="text-xs font-semibold">Metode Setoran</TableHead>
              <TableHead className="text-xs font-semibold">Status Pembayaran Finance</TableHead>
              {canDisburseUj && <TableHead className="text-xs font-semibold text-right">Aksi</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {revenues.length === 0 ? (
              <TableRow>
                <TableCell colSpan={canDisburseUj ? 9 : 8} className="text-center py-8 text-xs text-muted-foreground">
                  Belum ada deklarasi tiket agen atau kargo yang dicatat. Klik '+ Input Tiket Agen' di atas.
                </TableCell>
              </TableRow>
            ) : (
              revenues.map((rev) => (
                <TableRow key={rev.id} className="hover:bg-muted/20">
                  <TableCell className="text-xs font-mono">
                    <div>{new Date(rev.declaredAt).toLocaleDateString('id-ID')}</div>
                    <div className="text-[11px] text-muted-foreground font-semibold">{rev.sourceReference || '-'}</div>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={rev.declarationType === 'TICKET_AGENT' ? 'default' : 'outline'}
                      className="text-[10px] font-mono"
                    >
                      {rev.declarationType}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs">
                    {rev.agent ? (
                      <div>
                        <div className="font-semibold text-foreground flex items-center gap-1">
                          <Building2 className="w-3 h-3 text-muted-foreground" />
                          {rev.agent.name}
                        </div>
                        <div className="text-[11px] text-muted-foreground">{rev.agent.city} • {rev.agent.agentType}</div>
                        {rev.arInvoice && (
                          <div className="text-[10px] font-mono text-blue-600 dark:text-blue-400 font-medium flex items-center gap-1 mt-1">
                            <span>📄 AR:</span>
                            <span className="font-bold">{rev.arInvoice.invoiceNo}</span>
                            <span className="text-[9px] px-1 py-0.2 rounded bg-blue-100 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-900">
                              {rev.arInvoice.status}
                            </span>
                          </div>
                        )}
                        {rev.apInvoice && (
                          <div className="text-[10px] font-mono text-purple-600 dark:text-purple-400 font-medium flex items-center gap-1">
                            <span>📋 AP:</span>
                            <span className="font-bold">{rev.apInvoice.billNo}</span>
                            <span className="text-[9px] px-1 py-0.2 rounded bg-purple-100 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-900">
                              {rev.apInvoice.status}
                            </span>
                          </div>
                        )}
                      </div>
                    ) : rev.cargoSenderName ? (
                      <div>
                        <strong>Dari:</strong> {rev.cargoSenderName} ➔ {rev.cargoReceiverName}
                        <div className="text-[11px] text-muted-foreground">{rev.cargoItemDescription}</div>
                      </div>
                    ) : (
                      <span className="text-muted-foreground">{rev.notes || '-'}</span>
                    )}
                  </TableCell>
                  <TableCell className="text-xs">
                    {rev.ticketCount ? (
                      <div>
                        <span className="font-bold text-foreground">{rev.ticketCount} Pax</span>{' '}
                        <span className="text-[11px] text-muted-foreground">@ {formatRupiah(rev.ticketPrice)}</span>
                        {rev.seatClass && <div className="text-[10px] text-muted-foreground">{rev.seatClass.name}</div>}
                      </div>
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </TableCell>
                  <TableCell className="text-xs font-mono text-right">
                    <div className="font-bold text-foreground">{formatRupiah(rev.amount)}</div>
                    {rev.settlementType === 'BANK_TRANSFER' ? (
                      <Badge variant="outline" className="text-[9px] px-1.5 py-0 mt-0.5 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800 font-sans font-medium">
                        🏦 Transfer Bank (Bukan Fisik Kru)
                      </Badge>
                    ) : rev.settlementType === 'CASH_TO_OFFICE' ? (
                      <Badge variant="outline" className="text-[9px] px-1.5 py-0 mt-0.5 bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800 font-sans font-medium">
                        🏢 Kasir Kantor (Bukan Kru)
                      </Badge>
                    ) : (
                      <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-sans block mt-0.5 font-medium">
                        💵 Kas Fisik di Kru (Kantong 2)
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-xs font-mono font-semibold text-right text-muted-foreground">
                    {Number(rev.agentCommissionAmount) > 0 ? (
                      <span className="text-amber-600 dark:text-amber-400 font-bold">
                        {formatRupiah(rev.agentCommissionAmount)}
                      </span>
                    ) : Number(rev.crewCommissionAmount) > 0 ? (
                      <span>
                        {formatRupiah(rev.crewCommissionAmount)}{' '}
                        <span className="text-[10px] text-muted-foreground">({rev.crewCommissionPercentage}%)</span>
                      </span>
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </TableCell>
                  <TableCell className="text-xs">
                    {rev.settlementType === 'BANK_TRANSFER' ? (
                      <div>
                        <Badge variant="outline" className="text-[10px] font-semibold bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-300 border-sky-300 dark:border-sky-800">
                          🏦 Transfer Bank
                        </Badge>
                        {rev.bankAccount && (
                          <div className="text-[10px] text-muted-foreground mt-0.5 font-mono">
                            {rev.bankAccount.bankName} ({rev.bankAccount.accountNumberMasked || rev.bankAccount.accountNumber})
                          </div>
                        )}
                      </div>
                    ) : rev.settlementType === 'CASH_TO_OFFICE' ? (
                      <Badge variant="outline" className="text-[10px] font-semibold bg-purple-50 dark:bg-purple-950/40 text-purple-800 dark:text-purple-300 border-purple-300 dark:border-purple-800">
                        🏢 Kasir Kantor
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-[10px] font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800">
                        💵 Titip Kru Bus
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    {/* Logika Status Pembayaran Akurat Terhadap Modul AR & Saluran Penerimaan */}
                    {!rev.journalId && rev.status !== 'VERIFIED' ? (
                      <div>
                        <Badge variant="outline" className="text-[10px] bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border-sky-300 dark:border-sky-800 font-semibold">
                          📝 Draf Operasional
                        </Badge>
                        <div className="text-[10px] text-muted-foreground font-mono mt-0.5">
                          {rev.settlementType === 'CASH_TO_CREW'
                            ? 'Fisik kas dibawa kru (Settlement di Pool)'
                            : rev.settlementType === 'BANK_TRANSFER'
                              ? 'Transfer Bank (Verifikasi Kasir Pool)'
                              : 'Tempo AR (Finalisasi Kasir Pool)'}
                        </div>
                      </div>
                    ) : rev.settlementType === 'BANK_TRANSFER' ? (
                      rev.arInvoice?.status === 'PAID' ? (
                        <div>
                          <Badge variant="default" className="text-[10px] bg-emerald-600 hover:bg-emerald-700 flex items-center gap-1 w-fit font-bold">
                            <BadgeCheck className="w-3 h-3" /> Sudah Dibayar
                          </Badge>
                          <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-mono mt-0.5">
                            Lunas di Bank (AR: {rev.arInvoice.invoiceNo})
                          </div>
                        </div>
                      ) : rev.arInvoice?.status === 'PARTIALLY_PAID' ? (
                        <div>
                          <Badge variant="outline" className="text-[10px] bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-300 dark:border-amber-800 font-bold">
                            ⏳ Sebagian Dibayar
                          </Badge>
                          <div className="text-[10px] text-muted-foreground font-mono mt-0.5">
                            Diterima: {formatRupiah(rev.arInvoice.paidAmount)} / {formatRupiah(rev.arInvoice.totalAmount)}
                          </div>
                        </div>
                      ) : (
                        <div>
                          <Badge variant="outline" className="text-[10px] bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border-sky-300 dark:border-sky-800 font-bold">
                            ⏳ Piutang Belum Lunas (AR)
                          </Badge>
                          <div className="text-[10px] text-muted-foreground font-mono mt-0.5">
                            Menunggu Pelunasan OTA ke Bank ({rev.arInvoice?.invoiceNo || 'Faktur AR'})
                          </div>
                        </div>
                      )
                    ) : rev.settlementType === 'CASH_TO_OFFICE' ? (
                      rev.arInvoice?.status === 'PAID' ? (
                        <div>
                          <Badge variant="default" className="text-[10px] bg-emerald-600 hover:bg-emerald-700 flex items-center gap-1 w-fit font-bold">
                            <BadgeCheck className="w-3 h-3" /> Sudah Dibayar
                          </Badge>
                          <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-mono mt-0.5">
                            Lunas di Kasir Kantor
                          </div>
                        </div>
                      ) : (
                        <div>
                          <Badge variant="outline" className="text-[10px] bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border-purple-300 dark:border-purple-800 font-bold">
                            ⏳ Belum Disetor
                          </Badge>
                          <div className="text-[10px] text-muted-foreground font-mono mt-0.5">
                            Menunggu Kasir Kantor ({rev.arInvoice?.invoiceNo || 'Faktur AR'})
                          </div>
                        </div>
                      )
                    ) : (
                      /* Default: Kas Fisik Kru (CASH_TO_CREW, Tiket Langsung, Kargo) */
                      rev.status === 'VERIFIED' ? (
                        <div>
                          <Badge variant="default" className="text-[10px] bg-emerald-600 hover:bg-emerald-700 flex items-center gap-1 w-fit font-bold">
                            <BadgeCheck className="w-3 h-3" /> Sudah Disetor
                          </Badge>
                          <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-mono mt-0.5">
                            Lunas di Kasir Pool
                          </div>
                        </div>
                      ) : (
                        <div>
                          <Badge variant="outline" className="text-[10px] bg-muted text-muted-foreground font-mono">
                            🚚 Dititip Kru
                          </Badge>
                          <div className="text-[10px] text-muted-foreground font-mono mt-0.5">
                            Menunggu Setor Kasir Pool
                          </div>
                        </div>
                      )
                    )}
                  </TableCell>
                  {canDisburseUj && (
                    <TableCell className="text-right">
                      {!isLocked && rev.status !== 'VERIFIED' && financialStatus !== 'SETTLED' && !rev.journalId ? (
                        <div className="flex items-center justify-end gap-1">
                          {onEditRevenue && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => onEditRevenue(rev)}
                              className="h-7 w-7 p-0 text-muted-foreground hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/50"
                              title="Edit draf penerimaan"
                              aria-label="Edit draf penerimaan"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => onDeleteRevenue(rev.id)}
                            className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                            title="Hapus deklarasi penerimaan"
                            aria-label="Hapus deklarasi penerimaan"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      ) : rev.journalId || rev.status === 'VERIFIED' ? (
                        <span
                          className="text-[11px] font-mono text-muted-foreground inline-flex items-center gap-1 justify-end font-medium"
                          title={
                            rev.journalId
                              ? `Terkunci: Jurnal GL (${rev.journal?.journalNo || 'GL'}) telah terbentuk.`
                              : 'Terkunci: Sudah diverifikasi kasir.'
                          }
                        >
                          <Lock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> Terkunci (GL)
                        </span>
                      ) : null}
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
