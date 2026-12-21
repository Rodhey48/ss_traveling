import { TableSkeletonRows } from '@/components/shared/skeleton-loaders';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
import type { CrewMealPayment } from '@/types';
import { CheckCircle2, ChevronLeft, ChevronRight, UserCheck } from 'lucide-react';
import React from 'react';
import { formatRupiah, renderCategoryBadge } from '../utils';

interface PendingTabProps {
  loading: boolean;
  paginatedPendingItems: CrewMealPayment[];
  selectedIds: string[];
  allSelected: boolean;
  onToggleSelectAll: () => void;
  onToggleSelectItem: (id: string) => void;
  isFilterActive: boolean;
  onResetFilters: () => void;
  pendingLimit: number;
  setPendingLimit: (limit: number) => void;
  pendingPage: number;
  setPendingPage: (page: number | ((p: number) => number)) => void;
  totalPendingPages: number;
  startPendingItem: number;
  endPendingItem: number;
  totalPendingCount: number;
}

export const PendingTab: React.FC<PendingTabProps> = ({
  loading,
  paginatedPendingItems,
  selectedIds,
  allSelected,
  onToggleSelectAll,
  onToggleSelectItem,
  isFilterActive,
  onResetFilters,
  pendingLimit,
  setPendingLimit,
  pendingPage,
  setPendingPage,
  totalPendingPages,
  startPendingItem,
  endPendingItem,
  totalPendingCount,
}) => {
  return (
    <div className="border border-slate-200/80 dark:border-white/10 rounded-xl overflow-hidden bg-background">
      <Table>
        <TableHeader className="bg-slate-50 dark:bg-zinc-900/60">
          <TableRow>
            <TableHead className="w-12 text-center">
              <Checkbox
                checked={allSelected}
                onCheckedChange={onToggleSelectAll}
                aria-label="Pilih Semua"
              />
            </TableHead>
            <TableHead className="text-xs font-semibold">Personil Kru</TableHead>
            <TableHead className="text-xs font-semibold">
              Kategori Hak &amp; Akun COA
            </TableHead>
            <TableHead className="text-xs font-semibold">
              Referensi SPJ &amp; Armada
            </TableHead>
            <TableHead className="text-xs font-semibold">
              Tanggal Terbit SPJ
            </TableHead>
            <TableHead className="text-xs font-semibold">
              Jadwal Pencairan
            </TableHead>
            <TableHead className="text-xs font-semibold text-right">
              Nominal Hak
            </TableHead>
            <TableHead className="text-xs font-semibold text-center">
              Status
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            <TableSkeletonRows
              rows={pendingLimit}
              colWidths={[
                'w-8',
                'w-36',
                'w-28',
                'w-28',
                'w-24',
                'w-24',
                'w-24',
                'w-20',
              ]}
            />
          ) : paginatedPendingItems.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={8}
                className="text-center py-12 text-xs text-muted-foreground"
              >
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2 opacity-80" />
                <p className="font-semibold text-foreground">
                  {isFilterActive
                    ? 'Tidak ada data hak kru yang sesuai dengan filter pencarian.'
                    : 'Seluruh hak kru telah lunas dicairkan!'}
                </p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  {isFilterActive
                    ? 'Coba atur ulang kata kunci atau filter kategori hak kru Anda.'
                    : 'Tidak ada tagihan kompensasi kru yang menggantung atau SPJ yang berjalan masih menunggu penyelesaian rekonsiliasi Kasir Pool (SETTLED).'}
                </p>
                {isFilterActive && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={onResetFilters}
                    className="mt-3 text-xs h-7.5"
                  >
                    Reset Pencarian
                  </Button>
                )}
              </TableCell>
            </TableRow>
          ) : (
            paginatedPendingItems.map((pay) => {
              const isSelected = selectedIds.includes(pay.id);
              return (
                <TableRow
                  key={pay.id}
                  className={`hover:bg-muted/30 cursor-pointer transition-colors ${
                    isSelected ? 'bg-purple-50/40 dark:bg-purple-950/20' : ''
                  }`}
                  onClick={() => onToggleSelectItem(pay.id)}
                >
                  <TableCell
                    className="text-center"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={() => onToggleSelectItem(pay.id)}
                      aria-label={`Pilih ${pay.id}`}
                    />
                  </TableCell>
                  <TableCell className="text-xs">
                    <div className="font-bold text-foreground flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5 text-purple-600" />
                      <span>{pay.crew?.name || 'Kru SPJ'}</span>
                    </div>
                    {pay.crew?.phone && (
                      <span className="text-[10px] text-muted-foreground font-mono block">
                        WA: {pay.crew.phone}
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    {renderCategoryBadge(pay.paymentCategory)}
                  </TableCell>
                  <TableCell className="text-xs">
                    <div className="font-mono font-semibold text-foreground">
                      {pay.spj?.spjNo || '-'}
                    </div>
                    <div className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
                      <Badge
                        variant="outline"
                        className="text-[9px] px-1 py-0 font-mono"
                      >
                        {pay.spj?.vehicle?.code || 'ARMADA'}
                      </Badge>
                      <span>• {pay.spj?.serviceType || 'AKAP'}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                    {pay.spj?.issuedAt
                      ? new Date(pay.spj.issuedAt).toLocaleDateString('id-ID', {
                          timeZone: 'Asia/Jakarta',
                        })
                      : '-'}
                  </TableCell>
                  <TableCell className="text-xs">
                    {pay.payoutTiming === 'EARLY_DISBURSEMENT' ? (
                      <Badge variant="secondary" className="text-[10px]">
                        Di Jalan (Early Payout)
                      </Badge>
                    ) : (
                      <Badge
                        variant="outline"
                        className="text-[10px] text-muted-foreground"
                      >
                        Pasca Settlement Pool
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-xs font-mono font-bold text-right text-foreground">
                    {formatRupiah(pay.amount)}
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge
                      variant="outline"
                      className="text-[10px] font-mono border-amber-400 text-amber-700 bg-amber-50/60 dark:bg-amber-950/30"
                    >
                      ⏳ Menunggu Bayar
                    </Badge>
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>

      {/* PAGINASI TAB 1 (PENDING) */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3.5 border-t border-slate-200/80 dark:border-white/10 text-xs">
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground">Baris per halaman:</span>
          <Select
            value={String(pendingLimit)}
            onValueChange={(val) => {
              setPendingLimit(Number(val));
              setPendingPage(1);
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
          Menampilkan {startPendingItem} - {endPendingItem} dari{' '}
          {totalPendingCount} pos hak kru
        </div>

        <div className="flex items-center gap-2">
          <span className="text-muted-foreground">
            Halaman {pendingPage} dari {totalPendingPages}
          </span>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              disabled={pendingPage <= 1 || loading}
              onClick={() => setPendingPage((p) => Math.max(1, p - 1))}
              className="h-7.5 w-7.5"
              title="Halaman Sebelumnya"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              disabled={pendingPage >= totalPendingPages || loading}
              onClick={() =>
                setPendingPage((p) => Math.min(totalPendingPages, p + 1))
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
  );
};
