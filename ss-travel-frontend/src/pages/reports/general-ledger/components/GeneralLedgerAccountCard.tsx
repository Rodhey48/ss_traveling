import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ChevronRight,
  ChevronLeft,
  AlertTriangle,
  Clock,
  MapPin,
  RefreshCw,
  FileText,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ReportService } from '@/services/report.service';
import type { AccountLedgerReport } from '@/types';

interface GeneralLedgerAccountCardProps {
  account: AccountLedgerReport;
  startDate?: string;
  endDate?: string;
  costCenterId?: string;
  businessUnitId?: string;
  defaultOpen?: boolean;
}

export const GeneralLedgerAccountCard: React.FC<GeneralLedgerAccountCardProps> = ({
  account,
  startDate,
  endDate,
  costCenterId,
  businessUnitId,
  defaultOpen = false,
}) => {
  const [isOpen, setIsOpen] = useState<boolean>(defaultOpen);
  const [page, setPage] = useState<number>(1);

  const isNegativeAsset =
    account.accountType === 'ASSET' &&
    account.normalBalance === 'DEBIT' &&
    Number(account.endingBalance) < 0;

  const isPoolAccount =
    account.accountCode === '11101' ||
    account.accountName.toLowerCase().includes('rempoa') ||
    account.accountName.toLowerCase().includes('ciputat');

  // Query lines on-demand when expanded
  const {
    data: linesResponse,
    isLoading: isLinesLoading,
    isFetching: isLinesFetching,
  } = useQuery({
    queryKey: [
      'report-gl-account-lines',
      account.accountId,
      startDate,
      endDate,
      costCenterId,
      businessUnitId,
      page,
    ],
    queryFn: () =>
      ReportService.getAccountLedgerLines(account.accountId, {
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        costCenterId: costCenterId === 'ALL' ? undefined : costCenterId,
        businessUnitId: businessUnitId === 'ALL' ? undefined : businessUnitId,
        page,
        limit: 20,
      }),
    enabled: isOpen,
    staleTime: 5 * 60 * 1000, // Cache 5 menit agar buka-tutup kartu instan
  });

  const paginatedData = linesResponse?.data;
  const lines = paginatedData?.lines || [];
  const total = paginatedData?.total ?? account.transactionCount ?? 0;
  const totalPages = paginatedData?.totalPages ?? 1;

  const toggleOpen = () => {
    setIsOpen((prev) => !prev);
  };

  return (
    <div className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 rounded-xl shadow-xs overflow-hidden transition-all duration-200">
      {/* CARD ACCORDION HEADER */}
      <div
        onClick={toggleOpen}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggleOpen();
          }
        }}
        className={cn(
          'px-4 py-3 border-slate-200/80 dark:border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs cursor-pointer select-none transition-colors',
          isOpen
            ? 'bg-slate-100/90 dark:bg-white/10 border-b'
            : 'bg-slate-50/80 dark:bg-white/5 hover:bg-slate-100/60 dark:hover:bg-white/8',
        )}
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <ChevronRight
            className={cn(
              'h-4 w-4 text-slate-500 transition-transform duration-200 shrink-0',
              isOpen && 'rotate-90 text-blue-600 dark:text-blue-400',
            )}
          />

          <span className="font-mono font-bold text-sm text-blue-800 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/60 px-2 py-0.5 rounded">
            {account.accountCode}
          </span>

          <span className="font-bold text-foreground text-sm">{account.accountName}</span>

          {isPoolAccount && (
            <Badge
              variant="outline"
              className="text-[10px] border-amber-400 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 gap-1 font-medium"
            >
              <MapPin className="w-2.5 h-2.5 text-amber-600" /> Pool Ciputat - Rempoa
            </Badge>
          )}

          {isNegativeAsset && (
            <Badge
              variant="destructive"
              className="text-[10px] bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30 gap-1 font-semibold animate-pulse"
            >
              <AlertTriangle className="w-3 h-3 text-rose-600" /> Saldo Kas Negatif (Overdraft)
            </Badge>
          )}

          <Badge variant="outline" className="text-[10px]">
            {account.accountType}
          </Badge>

          <Badge
            variant="secondary"
            className="text-[10px] bg-slate-200/70 dark:bg-white/10 font-mono"
          >
            {total} Mutasi
          </Badge>
        </div>

        {/* FINANCIAL SUMMARY TOTALS */}
        <div className="flex items-center gap-4 text-xs font-mono ml-auto">
          <div className="hidden sm:block">
            <span className="text-muted-foreground text-[10px] block font-sans">Saldo Awal</span>
            <span className="font-semibold text-foreground">
              Rp {Number(account.openingBalance).toLocaleString('id-ID')}
            </span>
          </div>

          <div className="hidden md:block">
            <span className="text-muted-foreground text-[10px] block font-sans">Mutasi Debit</span>
            <span className="font-semibold text-blue-700 dark:text-blue-400">
              Rp {Number(account.totalDebit).toLocaleString('id-ID')}
            </span>
          </div>

          <div className="hidden md:block">
            <span className="text-muted-foreground text-[10px] block font-sans">Mutasi Kredit</span>
            <span className="font-semibold text-rose-700 dark:text-rose-400">
              Rp {Number(account.totalCredit).toLocaleString('id-ID')}
            </span>
          </div>

          <div className="border-l border-slate-200 dark:border-white/10 pl-4">
            <span className="text-muted-foreground text-[10px] block font-sans">Saldo Akhir</span>
            <span
              className={cn(
                'font-bold text-sm',
                isNegativeAsset
                  ? 'text-rose-600 dark:text-rose-400 font-black'
                  : 'text-emerald-800 dark:text-emerald-300',
              )}
            >
              Rp {Number(account.endingBalance).toLocaleString('id-ID')}
            </span>
          </div>
        </div>
      </div>

      {/* COLLAPSIBLE DETAILS BODY */}
      {isOpen && (
        <div className="p-0 animate-in fade-in-50 duration-200">
          {isNegativeAsset && (
            <div className="mx-4 my-2.5 p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs text-rose-800 dark:text-rose-300 flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-[12px]">
                    Peringatan Audit Kas: Saldo Kas Mengalami Defisit (Overdraft Rp{' '}
                    {Math.abs(Number(account.endingBalance)).toLocaleString('id-ID')})
                  </p>
                  <p className="text-[11px] text-rose-700 dark:text-rose-300/90 mt-0.5">
                    Pengeluaran kas fisik (pencairan UJ) telah dibukukan tanpa adanya saldo awal kas atau
                    transfer pengisian kas (replenishment) dari Bank. Secara akuntansi neraca tetap
                    seimbang, namun secara fisik laci kasir pool tidak boleh bernilai negatif.
                  </p>
                </div>
              </div>
            </div>
          )}

          {isLinesLoading ? (
            <div className="p-8 text-center text-muted-foreground flex items-center justify-center gap-2 text-xs">
              <RefreshCw className="h-4 w-4 animate-spin text-blue-600" />
              <span>Memuat rincian mutasi akun {account.accountCode}...</span>
            </div>
          ) : (
            <>
              {/* LINES TABLE */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50/50 dark:bg-white/5 text-muted-foreground border-b border-slate-100 dark:border-white/5 uppercase text-[10px] font-semibold">
                    <tr>
                      <th className="py-2.5 px-3">Tanggal</th>
                      <th className="py-2.5 px-3">No Jurnal</th>
                      <th className="py-2.5 px-3">Sumber</th>
                      <th className="py-2.5 px-3">Keterangan Transaksi</th>
                      <th className="py-2.5 px-3 text-right">Debit</th>
                      <th className="py-2.5 px-3 text-right">Kredit</th>
                      <th className="py-2.5 px-3 text-right">Saldo Berjalan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-white/5 font-mono">
                    {lines.length === 0 ? (
                      <tr>
                        <td
                          colSpan={7}
                          className="text-center py-6 text-muted-foreground font-sans text-xs"
                        >
                          <FileText className="h-5 w-5 mx-auto mb-1 text-muted-foreground/50" />
                          Tidak ada mutasi dalam rentang tanggal ini. (Hanya membawa saldo awal)
                        </td>
                      </tr>
                    ) : (
                      lines.map((line) => {
                        const isNegativeLine =
                          Number(line.runningBalance) < 0 &&
                          account.accountType === 'ASSET' &&
                          account.normalBalance === 'DEBIT';

                        return (
                          <tr
                            key={line.lineId}
                            className="hover:bg-slate-50/60 dark:hover:bg-white/5 transition-colors"
                          >
                            <td className="py-2 px-3 font-sans">
                              <div className="font-medium text-foreground whitespace-nowrap">
                                {line.journalDate}
                              </div>
                              {line.createdAt && (
                                <div
                                  className="text-[10px] text-muted-foreground font-mono flex items-center gap-1 mt-0.5 whitespace-nowrap"
                                  title={`Waktu Riil Input Sistem: ${new Date(line.createdAt).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB`}
                                >
                                  <Clock className="w-2.5 h-2.5 text-muted-foreground/70 shrink-0" />
                                  <span>
                                    {new Date(line.createdAt)
                                      .toLocaleTimeString('id-ID', {
                                        hour: '2-digit',
                                        minute: '2-digit',
                                        second: '2-digit',
                                        timeZone: 'Asia/Jakarta',
                                        hour12: false,
                                      })
                                      .replace(/\./g, ':')}{' '}
                                    WIB
                                  </span>
                                </div>
                              )}
                            </td>
                            <td className="py-2 px-3 font-bold text-blue-700 dark:text-blue-400">
                              {line.journalNo}
                            </td>
                            <td className="py-2 px-3">
                              <Badge variant="outline" className="text-[9px]">
                                {line.sourceType}
                              </Badge>
                            </td>
                            <td className="py-2 px-3 text-foreground font-sans">
                              {line.description}
                            </td>
                            <td className="py-2 px-3 text-right text-foreground">
                              {Number(line.debit) > 0
                                ? `Rp ${Number(line.debit).toLocaleString('id-ID')}`
                                : '-'}
                            </td>
                            <td className="py-2 px-3 text-right text-foreground">
                              {Number(line.credit) > 0
                                ? `Rp ${Number(line.credit).toLocaleString('id-ID')}`
                                : '-'}
                            </td>
                            <td
                              className={cn(
                                'py-2 px-3 text-right font-bold',
                                isNegativeLine
                                  ? 'text-rose-600 dark:text-rose-400 font-black'
                                  : 'text-emerald-800 dark:text-emerald-300',
                              )}
                            >
                              Rp {Number(line.runningBalance).toLocaleString('id-ID')}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* PAGINATION FOOTER */}
              {totalPages > 1 && (
                <div className="px-4 py-2.5 bg-slate-50/60 dark:bg-white/5 border-t border-slate-100 dark:border-white/5 flex items-center justify-between text-xs text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <span>
                      Halaman <strong className="text-foreground">{page}</strong> dari{' '}
                      <strong className="text-foreground">{totalPages}</strong> ({total} total mutasi)
                    </span>
                    {isLinesFetching && !isLinesLoading && (
                      <RefreshCw className="h-3 w-3 animate-spin text-blue-600" />
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPage((p) => Math.max(1, p - 1));
                      }}
                      disabled={page <= 1 || isLinesLoading}
                      className="h-7 text-xs px-2 gap-1"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      Sebelumnya
                    </Button>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPage((p) => Math.min(totalPages, p + 1));
                      }}
                      disabled={page >= totalPages || isLinesLoading}
                      className="h-7 text-xs px-2 gap-1"
                    >
                      Berikutnya
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};
