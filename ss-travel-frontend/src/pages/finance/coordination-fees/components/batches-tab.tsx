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
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { CoordinationFeeBatch } from '@/types';
import { CheckCircle2, RotateCcw } from 'lucide-react';
import React from 'react';
import { formatRupiah } from '../utils';

interface BatchesTabProps {
  batches: CoordinationFeeBatch[];
  dateFrom: string;
  setDateFrom: (d: string) => void;
  dateTo: string;
  setDateTo: (d: string) => void;
  sortDirection: 'ASC' | 'DESC';
  setSortDirection: (s: 'ASC' | 'DESC') => void;
  onResetDateFilters: () => void;
  onOpenBatchDetail: (batchId: string) => void;
}

export const BatchesTab: React.FC<BatchesTabProps> = ({
  batches,
  dateFrom,
  setDateFrom,
  dateTo,
  setDateTo,
  sortDirection,
  setSortDirection,
  onResetDateFilters,
  onOpenBatchDetail,
}) => {
  return (
    <div className="space-y-4">
      <Card className="border border-slate-200/80 dark:border-white/10 shadow-2xs">
        <CardContent className="p-4 flex flex-col sm:flex-row sm:items-end gap-3">
          <div className="space-y-1">
            <Label
              htmlFor="batch-date-from"
              className="text-[11px] text-muted-foreground"
            >
              Tanggal transfer dari
            </Label>
            <Input
              id="batch-date-from"
              type="date"
              value={dateFrom}
              max={dateTo || undefined}
              onChange={(e) => setDateFrom(e.target.value)}
              className="h-8.5 w-44 text-xs"
            />
          </div>
          <div className="space-y-1">
            <Label
              htmlFor="batch-date-to"
              className="text-[11px] text-muted-foreground"
            >
              sampai
            </Label>
            <Input
              id="batch-date-to"
              type="date"
              value={dateTo}
              min={dateFrom || undefined}
              onChange={(e) => setDateTo(e.target.value)}
              className="h-8.5 w-44 text-xs"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-[11px] text-muted-foreground">
              Urutan tanggal transfer
            </Label>
            <Select
              value={sortDirection}
              onValueChange={(v: 'ASC' | 'DESC') => setSortDirection(v)}
            >
              <SelectTrigger
                className="h-8.5 w-44 text-xs"
                aria-label="Urutan tanggal transfer"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="DESC" className="text-xs">
                  Terbaru dahulu
                </SelectItem>
                <SelectItem value="ASC" className="text-xs">
                  Terlama dahulu
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
          {(dateFrom || dateTo || sortDirection !== 'DESC') && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onResetDateFilters}
              className="h-8.5 text-xs gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset tanggal
            </Button>
          )}
          <div className="sm:ml-auto text-xs text-muted-foreground sm:pb-2">
            {batches.length} batch
          </div>
        </CardContent>
      </Card>

      <Card className="border border-slate-200/80 dark:border-white/10 shadow-2xs overflow-hidden">
        <CardHeader className="p-4 pb-2 border-b border-border/50 bg-slate-50/50 dark:bg-zinc-900/30">
          <CardTitle className="text-sm font-bold flex items-center gap-2">
            Riwayat Pembayaran Gelondongan yang Telah Ditransfer
          </CardTitle>
          <CardDescription className="text-xs text-muted-foreground">
            Setiap batch transfer bank langsung terhubung ke buku besar
            (Pelunasan Utang 22102) dan siap dikirim via chat WhatsApp.
          </CardDescription>
        </CardHeader>

        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-slate-50 dark:bg-zinc-900/60">
              <TableRow>
                <TableHead className="text-xs font-semibold">
                  Nomor Batch
                </TableHead>
                <TableHead className="text-xs font-semibold">
                  Tanggal Transfer
                </TableHead>
                <TableHead className="text-xs font-semibold">Rute</TableHead>
                <TableHead className="text-xs font-semibold min-w-48">
                  Penerima &amp; Rekening Tujuan
                </TableHead>
                <TableHead className="text-xs font-semibold">
                  Rekening Asal Kantor
                </TableHead>
                <TableHead className="text-xs font-semibold">
                  Ref Transfer
                </TableHead>
                <TableHead className="text-xs font-semibold text-center">
                  Volume SPJ / Tiket
                </TableHead>
                <TableHead className="text-xs font-semibold text-right">
                  Total Transfer
                </TableHead>
                <TableHead className="text-xs font-semibold text-center">
                  Status
                </TableHead>
                <TableHead className="text-xs font-semibold text-right">
                  Aksi
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {batches.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={10}
                    className="text-center py-10 text-xs text-muted-foreground"
                  >
                    Belum ada riwayat pembayaran transfer gelondongan.
                  </TableCell>
                </TableRow>
              ) : (
                batches.map((batch) => (
                  <TableRow key={batch.id} className="hover:bg-muted/20">
                    <TableCell className="text-xs font-bold font-mono text-foreground">
                      <div>{batch.batchNo}</div>
                      {batch.journal?.journalNo ? (
                        <div className="flex items-center gap-1 mt-0.5">
                          <Badge
                            variant="outline"
                            className="text-[10px] font-mono border-blue-300 text-blue-700 dark:text-blue-300 bg-blue-50/60 dark:bg-blue-950/30 px-1 py-0 h-4"
                          >
                            📖 {batch.journal.journalNo}
                          </Badge>
                        </div>
                      ) : batch.journalId ? (
                        <div className="text-[10px] text-muted-foreground font-mono mt-0.5">
                          JV: {batch.journalId.slice(0, 8)}...
                        </div>
                      ) : null}
                    </TableCell>
                    <TableCell className="text-xs font-mono text-muted-foreground">
                      {batch.paymentDate}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className="text-[10px] font-mono border-slate-300 dark:border-white/10 bg-slate-50 dark:bg-white/5"
                      >
                        {batch.origin} &rarr; {batch.destination}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs font-medium text-foreground">
                      <div className="font-bold flex items-center gap-1.5">
                        👤 {batch.coordinatorName || 'Koordinator Lapangan'}
                      </div>
                      {batch.coordinatorBankName && (
                        <div className="text-[11px] text-muted-foreground font-mono mt-0.5">
                          🏦 {batch.coordinatorBankName} -{' '}
                          {batch.coordinatorBankAccountNo}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      🏦 {batch.bankAccount?.name || 'Bank BCA'}
                    </TableCell>
                    <TableCell className="text-xs font-mono text-muted-foreground">
                      {batch.referenceNumber || '-'}
                    </TableCell>
                    <TableCell className="text-xs text-center font-mono font-semibold">
                      {batch.totalSpjs} SPJ ({batch.totalTickets} Pax)
                    </TableCell>
                    <TableCell className="text-xs font-mono font-bold text-right text-emerald-600 dark:text-emerald-400">
                      {formatRupiah(batch.totalAmount)}
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge
                        variant="default"
                        className="text-[10px] bg-emerald-600 font-semibold gap-1"
                      >
                        <CheckCircle2 className="w-3 h-3" /> Lunas Terposting
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onOpenBatchDetail(batch.id)}
                        className="h-7 text-[11px] font-medium border-slate-300 dark:border-zinc-700 gap-1 hover:bg-slate-100 dark:hover:bg-zinc-800"
                      >
                        👁️ Rincian &amp; WA
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};
