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
  Trash2,
} from 'lucide-react';
import { formatRupiah } from '../../utils';

interface SectionRevenuesProps {
  revenues: SpjRevenueDeclaration[];
  isWisata: boolean;
  isDraft: boolean;
  isTripCompleted: boolean;
  isCancelled: boolean;
  canDisburseUj: boolean;
  totalTicketsSold: number;
  totalRevenuesGross: number;
  totalAgentCommissions: number;
  cargoDeclarationsCount: number;
  totalCargoAmount: number;
  onOpenAgentTicket: () => void;
  onOpenRevenueForm: () => void;
  onVerifyRevenue?: (id: string, status: 'VERIFIED' | 'DISCREPANCY') => void;
  onDeleteRevenue: (id: string) => void;
}

export default function SectionRevenues({
  revenues,
  isWisata,
  isDraft,
  isTripCompleted,
  isCancelled,
  canDisburseUj,
  totalTicketsSold,
  totalRevenuesGross,
  totalAgentCommissions,
  cargoDeclarationsCount,
  totalCargoAmount,
  onOpenAgentTicket,
  onOpenRevenueForm,
  onDeleteRevenue,
}: SectionRevenuesProps) {
  return (
    <div className="space-y-4 pt-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-bold text-foreground flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                <Coins className="w-4 h-4" />
              </span>
              3. Deklarasi Kas &amp; Penjualan Tiket Mitra Agen
            </h3>
            <div className="flex items-center gap-1.5">
              <Badge variant="default" className="font-mono text-[11px] bg-emerald-600 hover:bg-emerald-700 text-white font-bold">
                🎟️ Terjual: {totalTicketsSold} Pax
              </Badge>
              <Badge variant="outline" className="font-mono text-[11px] bg-indigo-50/70 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-300 border-indigo-300 dark:border-indigo-800 font-bold">
                Total Bruto: {formatRupiah(totalRevenuesGross)}
              </Badge>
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
          </div>
          <p className="text-xs text-muted-foreground">
            Pencatatan pendapatan tiket agen terminal, online OTA, tiket langsung, serta kargo motor/kardus dengan kepatuhan 100% Bruto.
          </p>
        </div>
        {canDisburseUj && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              disabled={isWisata || isDraft || isTripCompleted || isCancelled}
              onClick={onOpenAgentTicket}
              className={`h-8 text-xs font-semibold gap-1.5 ${isWisata || isDraft || isTripCompleted || isCancelled
                  ? 'bg-muted text-muted-foreground opacity-60 cursor-not-allowed hover:bg-muted'
                  : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs'
                }`}
              title={
                isWisata
                  ? 'Khusus Layanan AKAP (Layanan Wisata berbasis kontrak charter rombongan)'
                  : isTripCompleted
                    ? 'Perjalanan telah selesai (penjualan tiket agen ditutup)'
                    : isDraft
                      ? 'SPJ masih berstatus DRAFT'
                      : isCancelled
                        ? 'SPJ telah dibatalkan'
                        : 'Input penjualan tiket agen'
              }
            >
              <Building2 className="w-3.5 h-3.5" /> + Input Tiket Agen
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={isDraft || isTripCompleted || isCancelled}
              onClick={onOpenRevenueForm}
              title={
                isTripCompleted
                  ? 'Perjalanan telah selesai (penerimaan kas ditutup)'
                  : isDraft
                    ? 'SPJ masih berstatus DRAFT'
                    : isCancelled
                      ? 'SPJ telah dibatalkan'
                      : isWisata
                        ? 'Terima Pelunasan Tunai (Charter)'
                        : 'Input Tiket Langsung / Kargo Motor'
              }
              className="h-8 text-xs font-medium border-slate-300 dark:border-zinc-700 gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Coins className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />{' '}
              {isWisata ? '+ Terima Pelunasan Tunai (Charter)' : '+ Tiket Langsung / Kargo'}
            </Button>
          </div>
        )}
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
              <TableHead className="text-xs font-semibold text-right">Bruto Kas</TableHead>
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
                  <TableCell className="text-xs font-mono font-bold text-right text-foreground">{formatRupiah(rev.amount)}</TableCell>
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
                    <Badge variant="secondary" className="text-[10px]">
                      {rev.settlementType || 'CASH_TO_CREW'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {rev.status === 'VERIFIED' || rev.arInvoice?.status === 'PAID' ? (
                      <div>
                        <Badge variant="default" className="text-[10px] bg-emerald-600 hover:bg-emerald-700 flex items-center gap-1 w-fit font-bold">
                          <BadgeCheck className="w-3 h-3" /> Sudah Dibayar
                        </Badge>
                        <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-mono mt-0.5">
                          {rev.settlementType === 'BANK_TRANSFER'
                            ? 'Lunas di Bank (AR)'
                            : rev.settlementType === 'CASH_TO_OFFICE'
                              ? 'Lunas di Kasir Kantor'
                              : 'Lunas di Kasir Pool'}
                        </div>
                      </div>
                    ) : rev.settlementType === 'BANK_TRANSFER' ? (
                      <div>
                        <Badge variant="outline" className="text-[10px] bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-300 dark:border-amber-800 font-bold">
                          ⏳ Belum Dibayar
                        </Badge>
                        <div className="text-[10px] text-muted-foreground font-mono mt-0.5">
                          Menunggu Pelunasan Finance (AR)
                        </div>
                      </div>
                    ) : rev.settlementType === 'CASH_TO_OFFICE' ? (
                      <div>
                        <Badge variant="outline" className="text-[10px] bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-300 dark:border-amber-800 font-bold">
                          ⏳ Belum Disetor
                        </Badge>
                        <div className="text-[10px] text-muted-foreground font-mono mt-0.5">
                          Menunggu Kasir Kantor
                        </div>
                      </div>
                    ) : rev.settlementType === 'CASH_TO_CREW' || !rev.settlementType ? (
                      <div>
                        <Badge variant="outline" className="text-[10px] bg-muted text-muted-foreground font-mono">
                          🚚 Dititip Kru
                        </Badge>
                        <div className="text-[10px] text-muted-foreground font-mono mt-0.5">
                          Menunggu Setor Kasir Pool
                        </div>
                      </div>
                    ) : (
                      <Badge variant="outline" className="text-[10px] text-muted-foreground font-mono">
                        {rev.status}
                      </Badge>
                    )}
                  </TableCell>
                  {canDisburseUj && (
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => onDeleteRevenue(rev.id)}
                        className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                        title="Hapus deklarasi penerimaan"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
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
