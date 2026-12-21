import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { PendingCrewPaymentGroup } from '@/types';
import { Users } from 'lucide-react';
import React from 'react';
import { formatRupiah } from '../utils';

interface GroupedTabProps {
  byCrew?: PendingCrewPaymentGroup[];
  onSelectAllForCrew: (crewId: string) => void;
}

export const GroupedTab: React.FC<GroupedTabProps> = ({
  byCrew,
  onSelectAllForCrew,
}) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
      {!byCrew || byCrew.length === 0 ? (
        <div className="col-span-3 text-center py-12 text-xs text-muted-foreground border rounded-2xl bg-white dark:bg-zinc-900">
          Tidak ada kompensasi kru yang menggantung atau SPJ yang berjalan masih menunggu penyelesaian rekonsiliasi Kasir Pool (SETTLED).
        </div>
      ) : (
        byCrew.map((c) => (
          <div
            key={c.crewId}
            className="p-4 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-2xs flex flex-col justify-between space-y-4"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-purple-50 text-purple-600 border border-purple-200 dark:bg-purple-950/40 dark:border-purple-800">
                    <Users className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-foreground">
                      {c.crewName}
                    </h4>
                    <span className="text-[11px] text-muted-foreground font-mono">
                      {c.phone || 'Nomor WA belum terdaftar'}
                    </span>
                  </div>
                </div>
                <Badge
                  variant="secondary"
                  className="text-xs font-mono font-bold"
                >
                  {c.itemCount} Pos
                </Badge>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800/60 space-y-1.5 text-xs">
                {c.items.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between text-[11px] pb-1 border-b border-slate-200/60 dark:border-zinc-700/60 last:border-0 last:pb-0"
                  >
                    <span className="text-muted-foreground truncate max-w-45">
                      {item.categoryLabel} ({item.spjNo})
                    </span>
                    <span className="font-mono font-semibold text-foreground">
                      {formatRupiah(item.amount)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t flex items-center justify-between">
              <div>
                <span className="text-[10px] text-muted-foreground block">
                  Total Hak Belum Cair:
                </span>
                <span className="text-base font-bold font-mono text-purple-700 dark:text-purple-300">
                  {formatRupiah(c.totalAmount)}
                </span>
              </div>
              <Button
                size="sm"
                onClick={() => onSelectAllForCrew(c.crewId)}
                className="text-xs h-8 bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800"
              >
                Pilih Semua Hak Ini ➔
              </Button>
            </div>
          </div>
        ))
      )}
    </div>
  );
};
