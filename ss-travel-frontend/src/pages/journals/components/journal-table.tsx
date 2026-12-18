import { TableSkeletonRows } from '@/components/shared/skeleton-loaders';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import type { JournalEntry } from '@/types';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  Layers,
  RotateCcw,
} from 'lucide-react';
import React from 'react';
import {
  formatRupiah,
  getNonManualReversalInfo,
  getSourceBadgeColor,
} from '../utils';

interface JournalTableProps {
  loading: boolean;
  journals: JournalEntry[];
  total: number;
  page: number;
  setPage: React.Dispatch<React.SetStateAction<number>>;
  limit: number;
  setLimit: (limit: number) => void;
  totalPages: number;
  startItem: number;
  endItem: number;
  sortBy: 'journalDate' | 'createdAt';
  sortOrder: 'ASC' | 'DESC';
  handleToggleColumnSort: (field: 'journalDate' | 'createdAt') => void;
  isCurrentMonthActive: boolean;
  defaultRangeLabel: string;
  handleShowAllDates: () => void;
  hasActiveFilters: boolean;
  handleResetFilters: () => void;
  isUpdate: boolean;
  onViewDetail: (journal: JournalEntry) => void;
  onReverse: (journal: JournalEntry) => void;
}

export const JournalTable: React.FC<JournalTableProps> = ({
  loading,
  journals,
  total,
  page,
  setPage,
  limit,
  setLimit,
  totalPages,
  startItem,
  endItem,
  sortBy,
  sortOrder,
  handleToggleColumnSort,
  isCurrentMonthActive,
  defaultRangeLabel,
  handleShowAllDates,
  hasActiveFilters,
  handleResetFilters,
  isUpdate,
  onViewDetail,
  onReverse,
}) => {
  return (
    <div className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 rounded-xl overflow-hidden shadow-xs">
      <Table>
        <TableHeader className="bg-slate-50/80 dark:bg-white/5 border-b border-slate-200/80 dark:border-white/10">
          <TableRow className="text-xs">
            <TableHead className="font-bold text-foreground">
              Nomor Jurnal
            </TableHead>

            {/* Clickable Column: Tanggal Transaksi */}
            <TableHead
              onClick={() => handleToggleColumnSort('journalDate')}
              className="font-bold text-foreground cursor-pointer select-none hover:bg-slate-100/60 dark:hover:bg-white/10 transition-colors"
              title="Klik untuk mengubah urutan tanggal"
            >
              <div className="flex items-center gap-1.5">
                <span>Tanggal Jurnal</span>
                {sortBy === 'journalDate' ? (
                  sortOrder === 'DESC' ? (
                    <ArrowDown className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400 font-bold" />
                  ) : (
                    <ArrowUp className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400 font-bold" />
                  )
                ) : (
                  <ArrowUpDown className="h-3 w-3 text-muted-foreground" />
                )}
              </div>
            </TableHead>

            {/* Dedicated Column: Unit Bisnis */}
            <TableHead className="font-bold text-foreground">
              Unit Bisnis
            </TableHead>
            <TableHead className="font-bold text-foreground">Sumber</TableHead>
            <TableHead className="font-bold text-foreground">
              Keterangan Transaksi
            </TableHead>
            <TableHead className="text-right font-bold text-foreground">
              Total Transaksi (Rp)
            </TableHead>
            <TableHead className="text-center font-bold text-foreground">
              Status
            </TableHead>

            {/* Clickable Column: Waktu Dibuat */}
            <TableHead
              onClick={() => handleToggleColumnSort('createdAt')}
              className="font-bold text-foreground cursor-pointer select-none hover:bg-slate-100/60 dark:hover:bg-white/10 transition-colors"
              title="Klik untuk mengubah urutan waktu input"
            >
              <div className="flex items-center gap-1.5 justify-center">
                <span>Waktu Input</span>
                {sortBy === 'createdAt' ? (
                  sortOrder === 'DESC' ? (
                    <ArrowDown className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400 font-bold" />
                  ) : (
                    <ArrowUp className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400 font-bold" />
                  )
                ) : (
                  <ArrowUpDown className="h-3 w-3 text-muted-foreground" />
                )}
              </div>
            </TableHead>

            <TableHead className="text-center font-bold text-foreground w-24">
              Aksi
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className="text-xs divide-y divide-slate-100 dark:divide-white/5">
          {loading ? (
            <TableSkeletonRows
              rows={limit}
              colWidths={[
                'w-32',
                'w-24',
                'w-28',
                'w-24',
                'w-48',
                'w-28 ml-auto',
                'w-20 mx-auto',
                'w-24 mx-auto',
                'w-20 mx-auto',
              ]}
            />
          ) : journals.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={9}
                className="h-48 text-center text-muted-foreground"
              >
                <div className="flex flex-col items-center justify-center space-y-2">
                  <div className="p-3 rounded-full bg-primary/10 text-primary">
                    <FileText className="h-8 w-8 opacity-60" />
                  </div>
                  <p className="font-semibold text-foreground">
                    Tidak ada jurnal akuntansi ditemukan pada filter ini
                  </p>
                  <p className="text-xs text-muted-foreground max-w-sm">
                    {isCurrentMonthActive ? (
                      <>
                        Tidak ada transaksi di bulan berjalan (
                        {defaultRangeLabel}).{' '}
                        <button
                          onClick={handleShowAllDates}
                          className="text-blue-600 dark:text-blue-400 underline font-semibold hover:text-blue-800 cursor-pointer"
                        >
                          Klik di sini untuk melihat semua periode
                        </button>
                      </>
                    ) : (
                      'Coba ubah filter unit bisnis, kata kunci pencarian, atau rentang tanggal.'
                    )}
                  </p>
                  {hasActiveFilters && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleResetFilters}
                      className="text-xs gap-1.5 h-8 mt-1"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Reset Filter
                    </Button>
                  )}
                </div>
              </TableCell>
            </TableRow>
          ) : (
            journals.map((journal) => {
              const isReversed = journal.status === 'REVERSED';
              const isReversalEntry = Boolean(journal.reversalOfId);

              // Deteksi unit bisnis yang terdapat pada baris jurnal
              const lineBuCodes = Array.from(
                new Set(
                  journal.lines
                    ?.map((l) => {
                      if (l.businessUnit?.code) return l.businessUnit.code;
                      if (l.costCenter?.code?.includes('AKAP')) return 'AKAP';
                      if (l.costCenter?.code?.includes('WISATA')) return 'WISATA';
                      return undefined;
                    })
                    .filter(Boolean),
                ),
              );

              return (
                <TableRow
                  key={journal.id}
                  className="hover:bg-slate-50/80 dark:hover:bg-white/5 transition-colors"
                >
                  <TableCell>
                    <div className="font-mono font-bold text-foreground">
                      {journal.journalNo}
                    </div>
                    {isReversalEntry && (
                      <span className="text-[10px] text-amber-600 dark:text-amber-400 font-medium block">
                        ↳ Pembalik {journal.reversalOf?.journalNo}
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground whitespace-nowrap">
                    <div className="flex items-center gap-1.5 font-medium">
                      <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                      {journal.journalDate}
                    </div>
                  </TableCell>

                  {/* Kolom Informasi Unit Bisnis */}
                  <TableCell className="whitespace-nowrap">
                    {lineBuCodes.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {lineBuCodes.map((code) => (
                          <Badge
                            key={code}
                            className={`text-[10px] font-bold px-1.5 py-0.5 shadow-none ${
                              code === 'AKAP'
                                ? 'bg-purple-100 text-purple-800 dark:bg-purple-950/40 dark:text-purple-300 border border-purple-200 dark:border-purple-800/60'
                                : code === 'WISATA'
                                  ? 'bg-blue-100 text-blue-800 dark:bg-blue-950/40 dark:text-blue-300 border border-blue-200 dark:border-blue-800/60'
                                  : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60'
                            }`}
                          >
                            <Layers className="h-3 w-3 mr-1 inline-block" />
                            {code}
                          </Badge>
                        ))}
                      </div>
                    ) : (
                      <Badge
                        variant="outline"
                        className="text-[10px] font-medium text-muted-foreground bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-white/10"
                      >
                        Kantor Pusat
                      </Badge>
                    )}
                  </TableCell>

                  <TableCell>
                    <Badge
                      variant="outline"
                      className={`text-[10px] font-mono border ${getSourceBadgeColor(
                        journal.sourceType,
                      )}`}
                    >
                      {journal.sourceType}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="text-xs font-medium text-foreground line-clamp-2">
                      {journal.description}
                    </div>
                    <span className="text-[10px] text-muted-foreground">
                      {journal.lines?.length || 0} Baris Jurnal
                    </span>
                  </TableCell>
                  <TableCell className="text-right font-mono font-bold text-foreground">
                    {isReversalEntry ? (
                      <div className="flex flex-col items-end">
                        <span className="text-amber-700 dark:text-amber-400">
                          -{formatRupiah(journal.totalDebit)}
                        </span>
                        <span className="text-[9px] font-sans font-normal text-amber-600/90 dark:text-amber-400/90">
                          (Pembalik / Koreksi)
                        </span>
                      </div>
                    ) : (
                      formatRupiah(journal.totalDebit)
                    )}
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge
                      className={`text-[10px] font-bold ${
                        isReversed
                          ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 hover:bg-rose-200'
                          : isReversalEntry
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-300 dark:border-amber-700/60'
                            : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 hover:bg-emerald-200'
                      }`}
                    >
                      {isReversalEntry ? 'REVERSAL (POSTED)' : journal.status}
                    </Badge>
                  </TableCell>

                  {/* Created At Timestamp */}
                  <TableCell className="text-center font-mono text-[10px] text-muted-foreground whitespace-nowrap">
                    {new Date(journal.createdAt).toLocaleString('id-ID', {
                      dateStyle: 'short',
                      timeStyle: 'short',
                    })}
                  </TableCell>

                  <TableCell className="text-center">
                    <div className="flex items-center justify-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => onViewDetail(journal)}
                        className="h-7.5 w-7.5 text-blue-600 dark:text-blue-400 hover:text-blue-800 hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer"
                        title="Lihat Rincian Baris Jurnal"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </Button>

                      {journal.status === 'POSTED' &&
                        isUpdate &&
                        (journal.sourceType === 'MANUAL' ? (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => onReverse(journal)}
                            className="h-7.5 w-7.5 text-rose-600 dark:text-rose-400 hover:text-rose-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                            title="Pembalik Jurnal (Reversal)"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                          </Button>
                        ) : (
                          <TooltipProvider delayDuration={150}>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <span
                                  tabIndex={0}
                                  className="inline-block cursor-not-allowed"
                                >
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    disabled
                                    className="h-7.5 w-7.5 text-muted-foreground opacity-40 cursor-not-allowed hover:bg-transparent"
                                  >
                                    <RotateCcw className="h-3.5 w-3.5" />
                                  </Button>
                                </span>
                              </TooltipTrigger>
                              <TooltipContent
                                side="left"
                                className="max-w-xs text-xs bg-slate-900 text-white p-2.5 shadow-xl border border-slate-700"
                              >
                                <p className="font-semibold text-amber-300 mb-1 flex items-center gap-1">
                                  <AlertTriangle className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                                  Reversal Manual Dinonaktifkan
                                </p>
                                <p className="text-[11px] leading-relaxed text-slate-200">
                                  {getNonManualReversalInfo(
                                    journal.sourceType,
                                  )}
                                </p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        ))}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>

      {/* Pagination Bar with Page Size / Limit Selector */}
      <div className="p-3.5 border-t border-slate-200/80 dark:border-white/10 bg-slate-50/80 dark:bg-zinc-900/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
        <div>
          Menampilkan{' '}
          <span className="font-bold text-foreground">
            {startItem} - {endItem}
          </span>{' '}
          dari <span className="font-bold text-foreground">{total}</span> total
          transaksi jurnal
        </div>

        <div className="flex flex-wrap items-center gap-4">
          {/* Limit Selector */}
          <div className="flex items-center gap-1.5">
            <span>Tampilkan:</span>
            <Select
              value={String(limit)}
              onValueChange={(val) => {
                setLimit(Number(val));
                setPage(1);
              }}
            >
              <SelectTrigger className="h-7.5 w-16 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="10" className="text-xs">
                  10
                </SelectItem>
                <SelectItem value="15" className="text-xs">
                  15
                </SelectItem>
                <SelectItem value="25" className="text-xs">
                  25
                </SelectItem>
                <SelectItem value="50" className="text-xs">
                  50
                </SelectItem>
                <SelectItem value="100" className="text-xs">
                  100
                </SelectItem>
              </SelectContent>
            </Select>
            <span>baris</span>
          </div>

          {/* Page Navigation */}
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              onClick={() => setPage((p) => Math.max(p - 1, 1))}
              disabled={page <= 1 || loading}
              className="h-7.5 w-7.5"
              title="Halaman Sebelumnya"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="font-medium text-foreground px-2">
              Halaman {page} dari {totalPages}
            </span>
            <Button
              variant="outline"
              size="icon"
              onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
              disabled={page >= totalPages || loading}
              className="h-7.5 w-7.5"
              title="Halaman Selanjutnya"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
