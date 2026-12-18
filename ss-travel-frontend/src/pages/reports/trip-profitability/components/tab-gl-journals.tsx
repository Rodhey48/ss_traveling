import { Fragment } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { TabsContent } from '@/components/ui/tabs';
import type { TripJournalEntryItem } from '@/types';
import { CheckCircle2, ChevronDown, ChevronUp } from 'lucide-react';

interface TabGlJournalsProps {
  journalEntries: TripJournalEntryItem[];
  totalJurnalDebit: number;
  totalJurnalCredit: number;
  isJournalBalanced: boolean;
  expandedJournals: Record<string, boolean>;
  toggleJournal: (id: string) => void;
}

export function TabGlJournals({
  journalEntries,
  totalJurnalDebit,
  totalJurnalCredit,
  isJournalBalanced,
  expandedJournals,
  toggleJournal,
}: TabGlJournalsProps) {
  return (
    <TabsContent value="journals" className="space-y-4 mt-0">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 bg-slate-50 dark:bg-zinc-900/60 rounded-xl border border-slate-200 dark:border-white/10 text-xs">
        <div className="flex items-center gap-2 flex-wrap">
          <CheckCircle2 className={`w-4 h-4 ${isJournalBalanced ? 'text-emerald-600' : 'text-amber-500'}`} />
          <span className="font-semibold text-foreground">
            Double-Entry Posting Integrity:
          </span>
          <Badge variant="outline" className={isJournalBalanced ? 'text-emerald-700 bg-emerald-50 border-emerald-200' : 'text-amber-700 bg-amber-50'}>
            {isJournalBalanced ? 'Seimbang (Balance)' : 'Discrepancy'}
          </Badge>
          {journalEntries.some((j) => j.status === 'REVERSED') && (
            <Badge variant="outline" className="text-[10px] border-rose-300 text-rose-700 bg-rose-50 dark:bg-rose-950/40 font-semibold">
              {journalEntries.filter((j) => j.status === 'REVERSED').length} Jurnal Dibalik (Reversed)
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-3 font-mono text-muted-foreground">
          <span>Total Debit: <strong className="text-foreground">Rp {totalJurnalDebit.toLocaleString('id-ID')}</strong></span>
          <span>•</span>
          <span>Total Kredit: <strong className="text-foreground">Rp {totalJurnalCredit.toLocaleString('id-ID')}</strong></span>
        </div>
      </div>

      <div className="border border-slate-200 dark:border-white/10 rounded-xl overflow-hidden text-xs bg-white dark:bg-zinc-900">
        <table className="w-full text-left">
          <thead className="bg-slate-50 dark:bg-zinc-900/80 text-muted-foreground border-b border-slate-200 dark:border-white/10 font-semibold text-[11px]">
            <tr>
              <th className="py-2.5 px-3.5">No Jurnal</th>
              <th className="py-2.5 px-3">Tanggal</th>
              <th className="py-2.5 px-3">Sumber</th>
              <th className="py-2.5 px-3">Keterangan / Uraian</th>
              <th className="py-2.5 px-3 text-right">Debit</th>
              <th className="py-2.5 px-3 text-right">Kredit</th>
              <th className="py-2.5 px-3 text-center">Status GL</th>
              <th className="py-2.5 px-3.5 text-center">Rincian</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-white/5">
            {journalEntries.length === 0 ? (
              <tr>
                <td colSpan={8} className="text-center py-8 text-muted-foreground italic">
                  Belum ada entri jurnal terposting untuk perjalanan ini.
                </td>
              </tr>
            ) : (
              journalEntries.map((j) => {
                const isExpanded = !!expandedJournals[j.journalId];
                const debNum = Number(j.totalDebit || 0);
                const credNum = Number(j.totalCredit || 0);
                const isBal = Math.abs(debNum - credNum) < 1;
                const diffNum = Math.abs(debNum - credNum);
                const isReversed = j.status === 'REVERSED';

                return (
                  <Fragment key={j.journalId}>
                    <tr
                      className={`hover:bg-slate-50/50 dark:hover:bg-white/5 transition-colors ${
                        isReversed ? 'bg-rose-50/30 dark:bg-rose-950/20 opacity-80' : ''
                      }`}
                    >
                      <td className="py-2.5 px-3.5 font-mono font-bold text-foreground">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className={isReversed ? 'line-through text-muted-foreground' : ''}>
                            {j.journalNo}
                          </span>
                          {isReversed && (
                            <Badge variant="outline" className="text-[9px] px-1 py-0 border-rose-300 text-rose-700 bg-rose-50 dark:bg-rose-950/40 font-semibold">
                              Dibalik
                            </Badge>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-muted-foreground font-mono text-[11px]">
                        {j.journalDate}
                      </td>
                      <td className="py-2.5 px-3">
                        <Badge variant="outline" className="font-mono text-[10px]">
                          {j.sourceType}
                        </Badge>
                      </td>
                      <td className="py-2.5 px-3 text-muted-foreground truncate max-w-[200px]" title={j.description}>
                        {j.description}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                        Rp {debNum.toLocaleString('id-ID')}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-blue-600 dark:text-blue-400">
                        Rp {credNum.toLocaleString('id-ID')}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <div className="flex flex-col items-center gap-0.5">
                          <Badge
                            variant="outline"
                            className={`text-[9px] px-1.5 py-0 font-bold ${
                              isReversed
                                ? 'border-rose-400 text-rose-700 bg-rose-50 dark:bg-rose-950/40'
                                : 'border-emerald-400 text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40'
                            }`}
                          >
                            {isReversed ? 'REVERSED' : 'POSTED'}
                          </Badge>
                          <span className={`text-[9px] font-mono ${isBal ? 'text-muted-foreground' : 'text-amber-600 font-semibold'}`}>
                            {isBal ? '✓ Seimbang' : '⚠ Selisih'}
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 px-3.5 text-center">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => toggleJournal(j.journalId)}
                          className="h-6 px-2 text-[10px] text-muted-foreground hover:text-foreground gap-1"
                        >
                          {isExpanded ? (
                            <>
                              <span>Tutup</span>
                              <ChevronUp className="w-3 h-3" />
                            </>
                          ) : (
                            <>
                              <span>Lihat ({j.lines?.length || 0})</span>
                              <ChevronDown className="w-3 h-3" />
                            </>
                          )}
                        </Button>
                      </td>
                    </tr>

                    {/* EXPANDABLE LINE ITEMS ACCORDION */}
                    {isExpanded && j.lines && j.lines.length > 0 && (
                      <tr className="bg-slate-50/70 dark:bg-zinc-800/50">
                        <td colSpan={8} className="p-3">
                          <div className="rounded-lg border border-slate-200 dark:border-zinc-700 overflow-hidden bg-white dark:bg-zinc-900">
                            <div className="px-3 py-1.5 bg-slate-100/70 dark:bg-zinc-800 text-[10px] font-semibold text-muted-foreground flex items-center justify-between border-b flex-wrap gap-2">
                              <div className="flex items-center gap-2">
                                <span>Rincian Baris Jurnal Double-Entry ({j.journalNo})</span>
                                <Badge
                                  variant="outline"
                                  className={`text-[9px] px-1.5 py-0 font-bold ${
                                    isReversed
                                      ? 'border-rose-400 text-rose-700 bg-rose-50 dark:bg-rose-950/40'
                                      : 'border-emerald-400 text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40'
                                  }`}
                                >
                                  Status: {isReversed ? 'REVERSED (Dibatalkan)' : 'POSTED (Aktif)'}
                                </Badge>
                              </div>
                              <div className="flex items-center gap-1.5 font-mono text-[10px] text-muted-foreground flex-wrap">
                                <span>Debit: <strong className="text-foreground">Rp {debNum.toLocaleString('id-ID')}</strong></span>
                                <span>•</span>
                                <span>Kredit: <strong className="text-foreground">Rp {credNum.toLocaleString('id-ID')}</strong></span>
                                <span>•</span>
                                <span className={isBal ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-rose-600 font-bold'}>
                                  Selisih: Rp {diffNum.toLocaleString('id-ID')}
                                </span>
                              </div>
                            </div>
                            <table className="w-full text-left text-[11px]">
                              <thead className="bg-slate-50/40 dark:bg-zinc-900 border-b text-[10px] text-muted-foreground">
                                <tr>
                                  <th className="py-1.5 px-3">#</th>
                                  <th className="py-1.5 px-3">Kode Akun</th>
                                  <th className="py-1.5 px-3">Nama Akun COA</th>
                                  <th className="py-1.5 px-3">Uraian Transaksi</th>
                                  <th className="py-1.5 px-3 text-right">Debit</th>
                                  <th className="py-1.5 px-3 text-right">Kredit</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                                {j.lines.map((line, lIdx) => (
                                  <tr key={lIdx} className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/30">
                                    <td className="py-1.5 px-3 font-mono text-muted-foreground text-[10px]">
                                      {line.lineNo || lIdx + 1}
                                    </td>
                                    <td className="py-1.5 px-3 font-mono font-bold text-foreground">
                                      {line.accountCode}
                                    </td>
                                    <td className="py-1.5 px-3 font-medium text-foreground">
                                      {line.accountName}
                                    </td>
                                    <td className="py-1.5 px-3 text-muted-foreground truncate max-w-[220px]">
                                      {line.description}
                                    </td>
                                    <td className="py-1.5 px-3 text-right font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                                      {Number(line.debit) > 0 ? `Rp ${Number(line.debit).toLocaleString('id-ID')}` : '-'}
                                    </td>
                                    <td className="py-1.5 px-3 text-right font-mono font-semibold text-blue-600 dark:text-blue-400">
                                      {Number(line.credit) > 0 ? `Rp ${Number(line.credit).toLocaleString('id-ID')}` : '-'}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </TabsContent>
  );
}
