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
import type { Restaurant, SpjMealRecord } from '@/types';
import {
  Check,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  UtensilsCrossed,
} from 'lucide-react';
import React from 'react';
import { formatRupiah } from '../utils';

interface PendingMealsTabProps {
  loading: boolean;
  pendingRecords: SpjMealRecord[];
  restaurants: Restaurant[];
  restaurantFilter: string;
  setRestaurantFilter: (r: string) => void;
  searchQuery: string;
  setSearchQuery: (s: string) => void;
  dateFrom: string;
  setDateFrom: (d: string) => void;
  dateTo: string;
  setDateTo: (d: string) => void;
  sortDirection: 'ASC' | 'DESC';
  setSortDirection: (s: 'ASC' | 'DESC') => void;
  isFilterActive: boolean;
  onResetFilters: () => void;
  selectedRecordIds: string[];
  onToggleSelectRecord: (id: string) => void;
  onSelectAllPending: () => void;
  targetRestaurant?: Restaurant;
  selectedTotalAmount: number;
  selectedTotalCoupons: number;
  onOpenBatchModal: () => void;
  onClearSelection: () => void;
}

export const PendingMealsTab: React.FC<PendingMealsTabProps> = ({
  loading,
  pendingRecords,
  restaurants,
  restaurantFilter,
  setRestaurantFilter,
  searchQuery,
  setSearchQuery,
  dateFrom,
  setDateFrom,
  dateTo,
  setDateTo,
  sortDirection,
  setSortDirection,
  isFilterActive,
  onResetFilters,
  selectedRecordIds,
  onToggleSelectRecord,
  onSelectAllPending,
  targetRestaurant,
  selectedTotalAmount,
  selectedTotalCoupons,
  onOpenBatchModal,
  onClearSelection,
}) => {
  return (
    <div className="space-y-4">
      {/* Dynamic Filter Bar */}
      <Card className="border border-slate-200/80 dark:border-white/10 shadow-2xs">
        <CardContent className="p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            {/* Filter Restoran */}
            <div className="flex items-center gap-1.5 min-w-56">
              <UtensilsCrossed className="w-4 h-4 text-amber-500 shrink-0" />
              <Select
                value={restaurantFilter}
                onValueChange={setRestaurantFilter}
              >
                <SelectTrigger className="h-8.5 text-xs">
                  <SelectValue placeholder="Pilih Restoran Mitra" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL" className="text-xs font-semibold">
                    Semua Restoran Mitra
                  </SelectItem>
                  {restaurants.map((rm) => (
                    <SelectItem key={rm.id} value={rm.id} className="text-xs">
                      [{rm.code}] {rm.name} ({rm.city})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Search Bar */}
            <div className="relative w-full sm:w-60">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari No. SPJ / Plat Bus / Restoran..."
                className="pl-8 h-8.5 text-xs font-normal"
              />
            </div>

            <div className="flex items-center gap-2">
              <label className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <span className="whitespace-nowrap">Terbit SPJ dari</span>
                <Input
                  type="date"
                  aria-label="Tanggal terbit SPJ mulai"
                  value={dateFrom}
                  max={dateTo || undefined}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="h-8.5 w-36 text-xs"
                />
              </label>
              <label className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <span className="whitespace-nowrap">sampai</span>
                <Input
                  type="date"
                  aria-label="Tanggal terbit SPJ sampai"
                  value={dateTo}
                  min={dateFrom || undefined}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="h-8.5 w-36 text-xs"
                />
              </label>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-muted-foreground whitespace-nowrap">
                Urutkan
              </span>
              <Select
                value={sortDirection}
                onValueChange={(v: 'ASC' | 'DESC') => setSortDirection(v)}
              >
                <SelectTrigger
                  className="h-8.5 w-36 text-xs"
                  aria-label="Urutan tanggal terbit SPJ"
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

            {isFilterActive && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onResetFilters}
                className="h-8.5 px-2.5 text-xs text-muted-foreground hover:text-foreground gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset Filter
              </Button>
            )}
          </div>

          <div className="text-xs text-muted-foreground font-medium self-end sm:self-center">
            Menampilkan{' '}
            <strong className="text-foreground">{pendingRecords.length}</strong>{' '}
            SPJ siap bayar
          </div>
        </CardContent>
      </Card>

      {/* Tabel Pending Records */}
      <Card className="border border-slate-200/80 dark:border-white/10 shadow-2xs overflow-hidden">
        <CardHeader className="p-4 pb-2 border-b border-border/50 bg-slate-50/50 dark:bg-zinc-900/30 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              Daftar Tagihan Kupon Makan SPJ Belum Ditransfer
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground">
              Centang beberapa SPJ dari restoran yang sama untuk diproses ke
              dalam satu kali transfer bank gelondongan.
            </CardDescription>
          </div>

          {pendingRecords.length > 0 && (
            <Button
              size="sm"
              variant="outline"
              onClick={onSelectAllPending}
              className="h-7 text-[11px] font-medium border-slate-300 dark:border-zinc-700"
            >
              {selectedRecordIds.length === pendingRecords.length
                ? 'Batal Pilih Semua'
                : 'Pilih Semua'}
            </Button>
          )}
        </CardHeader>

        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-slate-50 dark:bg-zinc-900/60">
              <TableRow>
                <TableHead className="w-10 text-center sticky left-0 z-20 bg-slate-50 dark:bg-zinc-900">
                  Pilih
                </TableHead>
                <TableHead className="text-xs font-semibold sticky left-10 z-20 bg-slate-50 dark:bg-zinc-900 min-w-44 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.08)]">
                  No. SPJ &amp; Bus
                </TableHead>
                <TableHead className="text-xs font-semibold min-w-32">
                  Tanggal Terbit SPJ
                </TableHead>
                <TableHead className="text-xs font-semibold">
                  Rute Perjalanan
                </TableHead>
                <TableHead className="text-xs font-semibold">
                  Restoran Mitra Singgah
                </TableHead>
                <TableHead className="text-xs font-semibold text-center">
                  Manifes Pax
                </TableHead>
                <TableHead className="text-xs font-semibold text-center">
                  Kupon Riil
                </TableHead>
                <TableHead className="text-xs font-semibold text-right">
                  Tarif / Pax
                </TableHead>
                <TableHead className="text-xs font-semibold text-right">
                  Total Tagihan (21101)
                </TableHead>
                <TableHead className="text-xs font-semibold">
                  Catatan Selisih
                </TableHead>
                <TableHead className="text-xs font-semibold text-center">
                  Status
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell
                    colSpan={11}
                    className="text-center py-10 text-xs text-muted-foreground"
                  >
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-primary" />
                    Memuat daftar tagihan restoran mitra...
                  </TableCell>
                </TableRow>
              ) : pendingRecords.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={11}
                    className="text-center py-12 text-xs text-muted-foreground"
                  >
                    🎉 Tidak ada tagihan kupon makan yang tertunda. Seluruh kupon
                    SPJ telah lunas ditransfer gelondongan.
                  </TableCell>
                </TableRow>
              ) : (
                pendingRecords.map((record) => {
                  const isSelected = selectedRecordIds.includes(record.id);
                  return (
                    <TableRow
                      key={record.id}
                      onClick={() => onToggleSelectRecord(record.id)}
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-amber-50/80 dark:bg-amber-950/30'
                          : 'hover:bg-muted/20'
                      }`}
                    >
                      <TableCell
                        className={`text-center sticky left-0 z-10 ${
                          isSelected
                            ? 'bg-amber-50/95 dark:bg-amber-950/95'
                            : 'bg-white dark:bg-zinc-950'
                        }`}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={isSelected}
                          aria-label={`Pilih tagihan kupon makan SPJ ${record.spj?.spjNo || 'SPJ'}`}
                          onClick={() => onToggleSelectRecord(record.id)}
                          onKeyDown={(e) => {
                            if (e.key === ' ' || e.key === 'Enter') {
                              e.preventDefault();
                              onToggleSelectRecord(record.id);
                            }
                          }}
                          className={`w-4 h-4 rounded mx-auto flex items-center justify-center border cursor-pointer transition-colors focus:outline-hidden focus:ring-2 focus:ring-amber-500 focus:ring-offset-1 ${
                            isSelected
                              ? 'bg-amber-600 border-amber-600 text-white'
                              : 'border-slate-300 dark:border-zinc-700 bg-background hover:border-amber-400'
                          }`}
                        >
                          {isSelected && (
                            <Check className="w-3 h-3 stroke-[3]" />
                          )}
                        </button>
                      </TableCell>
                      <TableCell
                        className={`text-xs sticky left-10 z-10 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.08)] ${
                          isSelected
                            ? 'bg-amber-50/95 dark:bg-amber-950/95'
                            : 'bg-white dark:bg-zinc-950'
                        }`}
                      >
                        <span className="font-bold font-mono text-foreground block">
                          {record.spj?.spjNo || 'SPJ'}
                        </span>
                        <span className="text-[11px] text-muted-foreground font-mono block">
                          🚌 {record.spj?.vehicle?.plateNumber || 'Armada'} (
                          {record.spj?.vehicle?.nickname ||
                            record.spj?.vehicle?.bodyModel ||
                            'Bus'}
                          )
                        </span>
                        {record.journalId && (
                          <Badge
                            variant="outline"
                            className="font-mono text-[9px] mt-1 py-0 px-1 border-blue-300 text-blue-700 bg-blue-50/70 dark:bg-blue-950/40 dark:text-blue-300 flex items-center gap-1 w-fit"
                          >
                            <span>📖</span> Akrual GL
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                        {record.spj?.issuedAt
                          ? new Date(record.spj.issuedAt).toLocaleDateString(
                              'id-ID',
                              { timeZone: 'Asia/Jakarta' },
                            )
                          : '-'}
                      </TableCell>
                      <TableCell className="text-xs font-medium">
                        {record.spjLeg ? (
                          <span>
                            {record.spjLeg.origin} ➔ {record.spjLeg.destination}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">Rute SPJ</span>
                        )}
                      </TableCell>
                      <TableCell className="text-xs font-semibold text-foreground">
                        🍽️ {record.restaurant?.name || 'Restoran Mitra'} (
                        {record.restaurant?.city || '-'})
                      </TableCell>
                      <TableCell className="text-xs text-center font-mono text-muted-foreground">
                        {record.manifestPax} Pax
                      </TableCell>
                      <TableCell className="text-xs text-center font-mono font-bold text-emerald-600 dark:text-emerald-400">
                        {record.actualPax} Kupon
                      </TableCell>
                      <TableCell className="text-xs font-mono text-right text-muted-foreground">
                        {formatRupiah(record.ratePerPax)}
                      </TableCell>
                      <TableCell className="text-xs font-mono font-bold text-right text-amber-700 dark:text-amber-300">
                        {formatRupiah(record.totalAmount)}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground max-w-[150px] truncate">
                        {record.discrepancyNotes || '-'}
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge
                          variant="outline"
                          className="text-[10px] border-amber-400 text-amber-700 dark:text-amber-300 bg-amber-50/50 font-medium"
                        >
                          Belum Ditransfer
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Sticky Bottom Bar Pilihan Gelondongan */}
      {selectedRecordIds.length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 w-[90%] max-w-4xl z-40 bg-background/95 backdrop-blur-md border border-amber-500/50 rounded-2xl shadow-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 animate-in fade-in slide-in-from-bottom-4">
          <div className="flex items-center gap-3">
            <span className="p-2 rounded-xl bg-amber-500/10 text-amber-600">
              <UtensilsCrossed className="w-5 h-5" />
            </span>
            <div>
              <div className="text-xs font-bold text-foreground flex items-center gap-2">
                <span>Terpilih {selectedRecordIds.length} SPJ</span>
                <span className="text-muted-foreground">
                  ({selectedTotalCoupons} Kupon Makan)
                </span>
                {targetRestaurant && (
                  <Badge
                    variant="outline"
                    className="text-[10px] font-semibold border-amber-400 text-amber-700 dark:text-amber-300"
                  >
                    Mitra: {targetRestaurant.name}
                  </Badge>
                )}
              </div>
              <div className="text-sm font-mono font-extrabold text-amber-600 dark:text-amber-400">
                Total Transfer Gelondongan: {formatRupiah(selectedTotalAmount)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={onClearSelection}
              className="h-8 text-xs font-medium border-slate-300 dark:border-zinc-700"
            >
              Batal
            </Button>
            <Button
              size="sm"
              onClick={onOpenBatchModal}
              className="h-8 text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white shadow-xs gap-1.5"
            >
              <Send className="w-3.5 h-3.5" /> Bayar Tagihan Restoran Terpilih
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
