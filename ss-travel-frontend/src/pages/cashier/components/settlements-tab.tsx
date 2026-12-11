import { TableSkeletonRows } from '@/components/shared/skeleton-loaders';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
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
import type { CrewCashSettlement } from '@/types';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Lock,
  Printer,
  RotateCcw,
} from 'lucide-react';
import React from 'react';
import { formatRupiah } from '../utils';

interface SettlementsTabProps {
  loading: boolean;
  settlements: CrewCashSettlement[];
  limit: number;
  setLimit: (limit: number) => void;
  page: number;
  setPage: React.Dispatch<React.SetStateAction<number>>;
  totalPages: number;
  debouncedSearch: string;
  handleResetSearch: () => void;
  onUnblockPeriodClosing: (settlementId: string) => void;
  onPrintVoucher: (s: CrewCashSettlement) => void;
}

export const SettlementsTab: React.FC<SettlementsTabProps> = ({
  loading,
  settlements,
  limit,
  setLimit,
  page,
  setPage,
  totalPages,
  debouncedSearch,
  handleResetSearch,
  onUnblockPeriodClosing,
  onPrintVoucher,
}) => {
  return (
    <Card className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs overflow-hidden">
      <Table>
        <TableHeader className="bg-slate-50/80 dark:bg-white/5 border-b border-slate-200/80 dark:border-white/10">
          <TableRow className="text-xs">
            <TableHead className="w-40 font-bold">No Settlement</TableHead>
            <TableHead className="w-36 font-bold">Nomor SPJ / Bus</TableHead>
            <TableHead className="w-36 font-bold">Status Kantong 1 (UJ)</TableHead>
            <TableHead className="w-36 font-bold">
              Status Kantong 2 (Setoran)
            </TableHead>
            <TableHead className="font-bold text-right w-36">
              Kas Masuk (BKM)
            </TableHead>
            <TableHead className="font-bold text-right w-36">
              Kas Bayar Kru (BKK)
            </TableHead>
            <TableHead className="w-36 font-bold">Voucher Ref</TableHead>
            <TableHead className="font-bold text-right w-44">Aksi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className="text-xs divide-y divide-slate-100 dark:divide-white/5">
          {loading ? (
            <TableSkeletonRows
              rows={limit}
              colWidths={[
                'w-28',
                'w-24',
                'w-16',
                'w-16',
                'w-24 ml-auto',
                'w-24 ml-auto',
                'w-20',
                'w-24 ml-auto',
              ]}
            />
          ) : settlements.length === 0 ? (
            <TableRow>
              <TableCell colSpan={8} className="py-12 text-center">
                <div className="flex flex-col items-center justify-center space-y-2">
                  <div className="p-3 rounded-full bg-primary/10 text-primary">
                    <CheckCircle2 className="h-8 w-8 opacity-60" />
                  </div>
                  <h4 className="text-sm font-semibold text-foreground">
                    Belum ada rekonsiliasi kasir yang tercatat
                  </h4>
                  <p className="text-xs text-muted-foreground max-w-sm">
                    {debouncedSearch
                      ? 'Tidak ada settlement yang cocok dengan kriteria pencarian Anda.'
                      : 'Dokumen rekonsiliasi kas meja kasir pool akan muncul setelah proses settlement selesai.'}
                  </p>
                  {debouncedSearch && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleResetSearch}
                      className="text-xs gap-1.5 h-8 mt-1"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Reset Pencarian
                    </Button>
                  )}
                </div>
              </TableCell>
            </TableRow>
          ) : (
            settlements.map((s) => (
              <TableRow
                key={s.id}
                className="hover:bg-slate-50/80 dark:hover:bg-white/5 transition-colors"
              >
                <TableCell className="font-mono font-bold text-foreground">
                  {s.settlementNo}
                  <span className="block text-[10px] text-muted-foreground font-normal">
                    {s.submittedAt
                      ? new Date(s.submittedAt).toLocaleDateString('id-ID')
                      : '-'}
                  </span>
                </TableCell>
                <TableCell>
                  <span className="font-semibold text-foreground">
                    {s.spj?.spjNo}
                  </span>
                  <span className="block text-[11px] text-muted-foreground font-mono">
                    {s.spj?.vehicle?.code}
                  </span>
                </TableCell>
                <TableCell>
                  <Badge
                    className={
                      s.ujStatus === 'BALANCED'
                        ? 'bg-emerald-600 text-white text-[10px]'
                        : 'bg-rose-600 text-white text-[10px]'
                    }
                  >
                    {s.ujStatus}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge
                    className={
                      s.revenueStatus === 'MATCHED'
                        ? 'bg-emerald-600 text-white text-[10px]'
                        : 'bg-amber-600 text-white text-[10px]'
                    }
                  >
                    {s.revenueStatus}
                  </Badge>
                </TableCell>
                <TableCell className="text-right font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                  {formatRupiah(s.totalCashReceived)}
                </TableCell>
                <TableCell className="text-right font-mono">
                  {s.totalCashPaid > 0 ? (
                    <span className="text-amber-600 dark:text-amber-400 font-semibold">
                      {formatRupiah(s.totalCashPaid)}
                    </span>
                  ) : (
                    <div className="text-[10px] leading-tight text-right">
                      <span className="text-muted-foreground font-semibold">
                        Rp 0 (Tunai)
                      </span>
                      <span className="block text-[9px] text-muted-foreground/80 italic">
                        Hak kru via transfer bank
                      </span>
                    </div>
                  )}
                </TableCell>
                <TableCell>
                  <div className="font-mono text-[11px]">
                    {s.bkmNo && (
                      <span className="text-emerald-600 dark:text-emerald-400 font-bold block">
                        {s.bkmNo}
                      </span>
                    )}
                    {s.bkkNo && (
                      <span className="text-amber-600 dark:text-amber-400 block">
                        {s.bkkNo}
                      </span>
                    )}
                  </div>
                </TableCell>
                <TableCell className="text-right space-x-1.5">
                  {s.status !== 'VERIFIED' && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs border-amber-300 text-amber-800 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30"
                      onClick={() => onUnblockPeriodClosing(s.id)}
                      title="Posting Penampung 11999 untuk unblock tutup buku bulanan"
                    >
                      <Lock className="h-3 w-3 mr-1" /> Unblock Tutup Buku
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs"
                    onClick={() => onPrintVoucher(s)}
                  >
                    <Printer className="h-3.5 w-3.5 mr-1 text-muted-foreground" />{' '}
                    Cetak BKM
                  </Button>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      {/* Paginasi Tab 2 */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3.5 border-t border-slate-200/80 dark:border-white/10 text-xs">
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground">Baris per halaman:</span>
          <Select
            value={String(limit)}
            onValueChange={(val) => {
              setLimit(Number(val));
              setPage(1);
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

        <div className="flex items-center gap-2">
          <span className="text-muted-foreground">
            Halaman {page} dari {totalPages}
          </span>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="h-7.5 w-7.5"
              title="Halaman Sebelumnya"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="h-7.5 w-7.5"
              title="Halaman Berikutnya"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
};
