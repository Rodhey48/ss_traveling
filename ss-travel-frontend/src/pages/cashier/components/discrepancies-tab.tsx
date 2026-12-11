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
import type { CrewCashDiscrepancy } from '@/types';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Scale,
  ShieldAlert,
} from 'lucide-react';
import React from 'react';
import { formatDate, formatRupiah } from '../utils';

interface DiscrepanciesTabProps {
  loading: boolean;
  discrepancies: CrewCashDiscrepancy[];
  limit: number;
  setLimit: (limit: number) => void;
  page: number;
  setPage: React.Dispatch<React.SetStateAction<number>>;
  totalPages: number;
  debouncedSearch: string;
  handleResetSearch: () => void;
  onOpenResolution: (d: CrewCashDiscrepancy) => void;
}

export const DiscrepanciesTab: React.FC<DiscrepanciesTabProps> = ({
  loading,
  discrepancies,
  limit,
  setLimit,
  page,
  setPage,
  totalPages,
  debouncedSearch,
  handleResetSearch,
  onOpenResolution,
}) => {
  return (
    <Card className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs overflow-hidden">
      <div className="bg-rose-50/70 dark:bg-rose-950/20 p-3.5 border-b border-rose-200/80 dark:border-rose-900/40 text-xs text-rose-900 dark:text-rose-200 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-5 w-5 text-rose-600 dark:text-rose-400 shrink-0" />
          <span>
            <strong>
              Skenario 4: Separasi Wewenang Meja Kasir vs Manajer Keuangan.
            </strong>{' '}
            Kasir hanya mencatat temuan fisik, putusan dispensasi beban (akun
            58101) vs potongan klaim gaji kru (akun 12901) adalah wewenang
            mutlak Finance Manager.
          </span>
        </div>
      </div>
      <Table>
        <TableHeader className="bg-slate-50/80 dark:bg-white/5 border-b border-slate-200/80 dark:border-white/10">
          <TableRow className="text-xs">
            <TableHead className="w-40 font-bold">No Selisih</TableHead>
            <TableHead className="w-32 font-bold">Tanggal Temuan</TableHead>
            <TableHead className="w-36 font-bold">Nomor SPJ / Armada</TableHead>
            <TableHead className="w-36 font-bold">Kategori Sumber</TableHead>
            <TableHead className="font-bold text-right w-36">
              Nominal Selisih
            </TableHead>
            <TableHead className="font-bold">
              Alasan / Catatan Telematika GPS
            </TableHead>
            <TableHead className="w-36 font-bold">Status Resolusi</TableHead>
            <TableHead className="font-bold text-right w-36">
              Otorisasi Putusan
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className="text-xs divide-y divide-slate-100 dark:divide-white/5">
          {loading ? (
            <TableSkeletonRows
              rows={limit}
              colWidths={[
                'w-28',
                'w-20',
                'w-24',
                'w-24',
                'w-20 ml-auto',
                'w-36',
                'w-20',
                'w-24 ml-auto',
              ]}
            />
          ) : discrepancies.length === 0 ? (
            <TableRow>
              <TableCell colSpan={8} className="py-12 text-center">
                <div className="flex flex-col items-center justify-center space-y-2">
                  <div className="p-3 rounded-full bg-primary/10 text-primary">
                    <Scale className="h-8 w-8 opacity-60" />
                  </div>
                  <h4 className="text-sm font-semibold text-foreground">
                    Tidak ada temuan selisih kas yang menunggu investigasi
                  </h4>
                  <p className="text-xs text-muted-foreground max-w-sm">
                    {debouncedSearch
                      ? 'Tidak ada kasus selisih yang cocok dengan kriteria pencarian Anda.'
                      : 'Seluruh settlement kasir dalam kondisi seimbang atau telah diputuskan oleh Finance Manager.'}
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
            discrepancies.map((d) => (
              <TableRow
                key={d.id}
                className="hover:bg-slate-50/80 dark:hover:bg-white/5 transition-colors"
              >
                <TableCell className="font-mono font-bold text-foreground">
                  {d.discrepancyNo}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {formatDate(d.createdAt)}
                </TableCell>
                <TableCell>
                  <span className="font-semibold text-foreground">
                    {d.spj?.spjNo}
                  </span>
                  <span className="block text-[11px] text-muted-foreground font-mono">
                    {d.spj?.vehicle?.code}
                  </span>
                </TableCell>
                <TableCell>
                  <span className="font-medium text-foreground">
                    {d.sourceType}
                  </span>
                </TableCell>
                <TableCell className="text-right font-mono font-bold text-rose-600 dark:text-rose-400">
                  {formatRupiah(d.differenceAmount)}
                </TableCell>
                <TableCell className="max-w-xs">
                  <p className="text-foreground truncate" title={d.reason}>
                    "{d.reason}"
                  </p>
                  {d.investigationNotes && (
                    <p
                      className="text-[10px] text-indigo-600 dark:text-indigo-400 truncate"
                      title={d.investigationNotes}
                    >
                      GPS: {d.investigationNotes}
                    </p>
                  )}
                </TableCell>
                <TableCell>
                  <Badge
                    variant="outline"
                    className={
                      d.resolutionStatus === 'RESOLVED'
                        ? 'bg-emerald-500/10 text-emerald-800 dark:text-emerald-400 border-emerald-500/30'
                        : 'bg-rose-500/10 text-rose-800 dark:text-rose-400 border-rose-500/30'
                    }
                  >
                    {d.resolutionStatus}
                  </Badge>
                  {d.resolutionDecision && (
                    <span className="block text-[10px] font-mono text-muted-foreground mt-0.5">
                      {d.resolutionDecision}
                    </span>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  {d.resolutionStatus === 'PENDING_INVESTIGATION' ? (
                    <Button
                      size="sm"
                      className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold h-7.5 px-2.5 shadow-2xs"
                      onClick={() => onOpenResolution(d)}
                    >
                      <Scale className="h-3.5 w-3.5 mr-1" />
                      Putusan FM
                    </Button>
                  ) : (
                    <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center justify-end gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Selesai
                    </span>
                  )}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      {/* Paginasi Tab 3 */}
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
