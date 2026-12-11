import { CashierPendingTableSkeletonRows } from '@/components/shared/skeleton-loaders';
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
import {
  ArrowRight,
  Bus,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Wallet,
} from 'lucide-react';
import React from 'react';
import { formatDate } from '../utils';

interface PendingSpjsTabProps {
  loading: boolean;
  pendingSpjs: any[];
  limit: number;
  setLimit: (limit: number) => void;
  page: number;
  setPage: React.Dispatch<React.SetStateAction<number>>;
  totalPages: number;
  debouncedSearch: string;
  handleResetSearch: () => void;
  onOpenSettlement: (spjId: string) => void;
}

export const PendingSpjsTab: React.FC<PendingSpjsTabProps> = ({
  loading,
  pendingSpjs,
  limit,
  setLimit,
  page,
  setPage,
  totalPages,
  debouncedSearch,
  handleResetSearch,
  onOpenSettlement,
}) => {
  return (
    <Card className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs overflow-hidden">
      <Table>
        <TableHeader className="bg-slate-50/80 dark:bg-white/5 border-b border-slate-200/80 dark:border-white/10">
          <TableRow className="text-xs">
            <TableHead className="w-40 font-bold">Nomor SPJ</TableHead>
            <TableHead className="w-36 font-bold">Armada / Layanan</TableHead>
            <TableHead className="w-56 font-bold">Rute Operasional</TableHead>
            <TableHead className="w-44 font-bold">Kru Perjalanan</TableHead>
            <TableHead className="w-36 font-bold">Status Finansial</TableHead>
            <TableHead className="font-bold text-right w-44">
              Aksi Meja Kasir
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className="text-xs divide-y divide-slate-100 dark:divide-white/5">
          {loading ? (
            <CashierPendingTableSkeletonRows rows={limit} />
          ) : pendingSpjs.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="py-12 text-center">
                <div className="flex flex-col items-center justify-center space-y-2">
                  <div className="p-3 rounded-full bg-primary/10 text-primary">
                    <Bus className="h-8 w-8 opacity-60" />
                  </div>
                  <h4 className="text-sm font-semibold text-foreground">
                    Tidak ada SPJ kepulangan yang menunggu rekonsiliasi kasir
                  </h4>
                  <p className="text-xs text-muted-foreground max-w-sm">
                    {debouncedSearch
                      ? 'Tidak ada SPJ yang cocok dengan kriteria pencarian Anda.'
                      : 'Seluruh armada bus yang tiba di pool telah tuntas direkonsiliasi di meja kasir.'}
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
            pendingSpjs.map((spj) => (
              <TableRow
                key={spj.id}
                className="hover:bg-slate-50/80 dark:hover:bg-white/5 transition-colors"
              >
                <TableCell className="font-mono font-bold text-foreground">
                  {spj.spjNo}
                  <span className="block text-[10px] text-muted-foreground font-sans font-normal">
                    Tiba di pool:{' '}
                    {formatDate(
                      spj.operationallyCompletedAt ||
                        spj.issuedAt ||
                        spj.createdAt,
                    )}
                  </span>
                </TableCell>
                <TableCell>
                  <div className="font-bold text-foreground">
                    {spj.vehicle?.code}
                  </div>
                  <div className="text-[11px] text-muted-foreground font-mono">
                    {spj.vehicle?.plateNumber} ({spj.serviceType})
                  </div>
                </TableCell>
                <TableCell>
                  {spj.route ? (
                    <div className="text-foreground font-medium flex items-center flex-wrap">
                      {spj.route.origin}{' '}
                      <ArrowRight className="inline h-3 w-3 text-muted-foreground mx-1" />{' '}
                      {spj.route.destination}
                      {spj.legs && spj.legs.length > 1 && (
                        <Badge
                          variant="outline"
                          className="text-[10px] ml-1.5 px-1 py-0 font-semibold text-muted-foreground"
                        >
                          PP
                        </Badge>
                      )}
                    </div>
                  ) : spj.legs && spj.legs.length > 0 ? (
                    <div className="text-foreground font-medium flex items-center flex-wrap">
                      {spj.legs[0].origin}{' '}
                      <ArrowRight className="inline h-3 w-3 text-muted-foreground mx-1" />{' '}
                      {spj.legs.length > 1 ? (
                        <>
                          {spj.legs[0].destination}
                          <Badge
                            variant="outline"
                            className="text-[10px] ml-1.5 px-1 py-0 font-semibold text-muted-foreground"
                          >
                            PP
                          </Badge>
                        </>
                      ) : (
                        spj.legs[0].destination
                      )}
                    </div>
                  ) : (
                    <span className="text-muted-foreground">-</span>
                  )}
                </TableCell>
                <TableCell>
                  {spj.crewAssignments && spj.crewAssignments.length > 0 ? (
                    <div className="space-y-0.5">
                      {spj.crewAssignments.map((ca: any) => (
                        <span
                          key={ca.id}
                          className="inline-block text-[11px] text-muted-foreground bg-muted rounded px-1.5 py-0.5 mr-1 mb-0.5 font-medium"
                        >
                          {ca.crew?.name} ({ca.role})
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span className="text-muted-foreground">-</span>
                  )}
                </TableCell>
                <TableCell>
                  <Badge
                    variant="outline"
                    className={
                      spj.financialStatus === 'DISCREPANCY'
                        ? 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/30'
                        : 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30'
                    }
                  >
                    {spj.financialStatus}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    size="sm"
                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold h-7.5 px-2.5 shadow-2xs"
                    onClick={() => onOpenSettlement(spj.id)}
                  >
                    <Wallet className="h-3.5 w-3.5 mr-1" />
                    Buka Rekonsiliasi Kasir
                  </Button>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      {/* Paginasi Tab 1 */}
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
