import { TableSkeletonRows } from '@/components/shared/skeleton-loaders';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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
import type { CrewSettlementBatch } from '@/types';
import { ChevronLeft, ChevronRight, Receipt, RotateCcw } from 'lucide-react';
import React from 'react';
import { formatRupiah } from '../utils';

interface BatchesTabProps {
  loading: boolean;
  filteredBatches: CrewSettlementBatch[];
  paginatedBatches: CrewSettlementBatch[];
  dateFrom: string;
  setDateFrom: (d: string) => void;
  dateTo: string;
  setDateTo: (d: string) => void;
  sortDirection: 'ASC' | 'DESC';
  setSortDirection: (s: 'ASC' | 'DESC') => void;
  onResetDateFilters: () => void;
  debouncedSearch: string;
  batchLimit: number;
  setBatchLimit: (l: number) => void;
  batchPage: number;
  setBatchPage: (p: number | ((prev: number) => number)) => void;
  totalBatchPages: number;
  startBatchItem: number;
  endBatchItem: number;
  totalBatchCount: number;
  onOpenBatchDetail: (batchNo: string) => void;
}

export const BatchesTab: React.FC<BatchesTabProps> = ({
  loading,
  filteredBatches,
  paginatedBatches,
  dateFrom,
  setDateFrom,
  dateTo,
  setDateTo,
  sortDirection,
  setSortDirection,
  onResetDateFilters,
  debouncedSearch,
  batchLimit,
  setBatchLimit,
  batchPage,
  setBatchPage,
  totalBatchPages,
  startBatchItem,
  endBatchItem,
  totalBatchCount,
  onOpenBatchDetail,
}) => {
  return (
    <>
      <div className="flex flex-wrap items-end gap-3 p-3 rounded-lg border border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-zinc-900/40">
        <div className="space-y-1">
          <Label
            htmlFor="crew-batch-date-from"
            className="text-[11px] text-muted-foreground"
          >
            Tanggal transfer dari
          </Label>
          <Input
            id="crew-batch-date-from"
            type="date"
            value={dateFrom}
            max={dateTo || undefined}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setBatchPage(1);
            }}
            className="h-8 w-40 text-xs"
          />
        </div>
        <div className="space-y-1">
          <Label
            htmlFor="crew-batch-date-to"
            className="text-[11px] text-muted-foreground"
          >
            sampai
          </Label>
          <Input
            id="crew-batch-date-to"
            type="date"
            value={dateTo}
            min={dateFrom || undefined}
            onChange={(e) => {
              setDateTo(e.target.value);
              setBatchPage(1);
            }}
            className="h-8 w-40 text-xs"
          />
        </div>
        <div className="space-y-1">
          <Label className="text-[11px] text-muted-foreground">
            Urutan tanggal transfer
          </Label>
          <Select
            value={sortDirection}
            onValueChange={(v: 'ASC' | 'DESC') => {
              setSortDirection(v);
              setBatchPage(1);
            }}
          >
            <SelectTrigger
              className="h-8 w-40 text-xs"
              aria-label="Urutan tanggal transfer kru"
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
            className="h-8 text-xs gap-1"
          >
            <RotateCcw className="h-3 w-3" /> Reset tanggal
          </Button>
        )}
        <div className="ml-auto text-xs text-muted-foreground pb-2">
          {filteredBatches.length} batch
        </div>
      </div>

      <div className="border border-slate-200/80 dark:border-white/10 rounded-xl overflow-hidden bg-background">
        <Table>
          <TableHeader className="bg-slate-50 dark:bg-zinc-900/60">
            <TableRow>
              <TableHead className="text-xs font-semibold">
                No. Batch Transfer
              </TableHead>
              <TableHead className="text-xs font-semibold">
                Tanggal Transfer
              </TableHead>
              <TableHead className="text-xs font-semibold">
                Rekening Bank Pengirim
              </TableHead>
              <TableHead className="text-xs font-semibold text-center">
                Jumlah Kru
              </TableHead>
              <TableHead className="text-xs font-semibold text-center">
                Jumlah Pos Item
              </TableHead>
              <TableHead className="text-xs font-semibold text-right">
                Total Nominal Ditransfer
              </TableHead>
              <TableHead className="text-xs font-semibold text-center">
                Aksi
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableSkeletonRows
                rows={batchLimit}
                colWidths={[
                  'w-28',
                  'w-24',
                  'w-36',
                  'w-20',
                  'w-20',
                  'w-28',
                  'w-20',
                ]}
              />
            ) : paginatedBatches.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="text-center py-12 text-xs text-muted-foreground"
                >
                  <Receipt className="w-8 h-8 text-muted-foreground/50 mx-auto mb-2" />
                  <p className="font-semibold text-foreground">
                    {debouncedSearch
                      ? 'Tidak ada batch transfer yang sesuai dengan pencarian.'
                      : 'Belum ada riwayat batch transfer bank yang diproses.'}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    Setiap transaksi pembayaran batch akan terarsip di sini
                    lengkap dengan voucher GL dan teks konfirmasi WA.
                  </p>
                </TableCell>
              </TableRow>
            ) : (
              paginatedBatches.map((b) => (
                <TableRow key={b.batchNo} className="hover:bg-muted/20">
                  <TableCell className="font-mono font-bold text-xs text-foreground">
                    <div>{b.batchNo}</div>
                    {b.journalNo ? (
                      <div className="flex items-center gap-1 mt-0.5">
                        <Badge
                          variant="outline"
                          className="text-[10px] font-mono border-blue-300 text-blue-700 dark:text-blue-300 bg-blue-50/60 dark:bg-blue-950/30 px-1 py-0 h-4"
                        >
                          📖 {b.journalNo}
                        </Badge>
                      </div>
                    ) : null}
                  </TableCell>
                  <TableCell className="text-xs font-mono text-muted-foreground">
                    {b.paidAt
                      ? new Date(b.paidAt).toLocaleDateString('id-ID', {
                          timeZone: 'Asia/Jakarta',
                        })
                      : '-'}
                  </TableCell>
                  <TableCell className="text-xs">
                    <span className="font-semibold text-foreground block">
                      {b.bankName}
                    </span>
                    <span className="font-mono text-[10px] text-muted-foreground">
                      {b.accountNumber}
                    </span>
                  </TableCell>
                  <TableCell className="text-center text-xs font-semibold">
                    <Badge variant="outline" className="text-[10px] font-mono">
                      {b.totalCrew} Personil
                    </Badge>
                  </TableCell>
                  <TableCell className="text-center text-xs font-semibold">
                    <Badge variant="secondary" className="text-[10px] font-mono">
                      {b.totalItems} Pos
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs font-mono font-bold text-right text-emerald-600 dark:text-emerald-400">
                    {formatRupiah(b.totalAmount)}
                  </TableCell>
                  <TableCell className="text-center">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => onOpenBatchDetail(b.batchNo)}
                      className="h-7 text-xs gap-1 text-purple-600 hover:text-purple-700 hover:bg-purple-50 dark:hover:bg-purple-950/30 font-semibold"
                    >
                      <span>Rincian &amp; WA</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        {/* PAGINASI TAB 3 (BATCHES) */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3.5 border-t border-slate-200/80 dark:border-white/10 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">Baris per halaman:</span>
            <Select
              value={String(batchLimit)}
              onValueChange={(val) => {
                setBatchLimit(Number(val));
                setBatchPage(1);
              }}
            >
              <SelectTrigger className="w-18 h-7.5 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="10" className="text-xs">
                  10
                </SelectItem>
                <SelectItem value="20" className="text-xs">
                  20
                </SelectItem>
                <SelectItem value="50" className="text-xs">
                  50
                </SelectItem>
                <SelectItem value="100" className="text-xs">
                  100
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="text-muted-foreground text-center">
            Menampilkan {startBatchItem} - {endBatchItem} dari {totalBatchCount}{' '}
            batch transfer
          </div>

          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">
              Halaman {batchPage} dari {totalBatchPages}
            </span>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon"
                disabled={batchPage <= 1 || loading}
                onClick={() => setBatchPage((p) => Math.max(1, p - 1))}
                className="h-7.5 w-7.5"
                title="Halaman Sebelumnya"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                disabled={batchPage >= totalBatchPages || loading}
                onClick={() =>
                  setBatchPage((p) => Math.min(totalBatchPages, p + 1))
                }
                className="h-7.5 w-7.5"
                title="Halaman Berikutnya"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
