import { TableSkeletonRows } from '@/components/shared/skeleton-loaders';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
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
import type {
  CalculatedFareResult,
  FareMatrix,
  FareSeason,
  Route,
  SeatClass,
} from '@/types';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Edit,
  Plus,
  RotateCcw,
  Route as RouteIcon,
  Search,
  Ticket,
  Trash2,
  X,
} from 'lucide-react';
import React from 'react';
import { formatCurrency } from '../utils';
import { PricingSimulator } from './pricing-simulator';

interface FareMatrixTabProps {
  loading: boolean;
  routes: Route[];
  seatClasses: SeatClass[];
  seasons: FareSeason[];
  matrices: FareMatrix[];
  filteredMatrices: FareMatrix[];
  paginatedMatrices: FareMatrix[];
  searchInput: string;
  setSearchInput: (v: string) => void;
  selectedSeasonFilter: string;
  setSelectedSeasonFilter: (v: string) => void;
  selectedClassFilter: string;
  setSelectedClassFilter: (v: string) => void;
  statusFilter: 'ALL' | 'ACTIVE' | 'INACTIVE';
  setStatusFilter: (v: 'ALL' | 'ACTIVE' | 'INACTIVE') => void;
  isFilterActive: boolean;
  handleResetFilters: () => void;
  page: number;
  setPage: React.Dispatch<React.SetStateAction<number>>;
  limit: number;
  setLimit: React.Dispatch<React.SetStateAction<number>>;
  totalMatrices: number;
  totalPages: number;
  startItem: number;
  endItem: number;
  isCreate: boolean;
  isUpdate: boolean;
  isDelete: boolean;
  onAdd: () => void;
  onEdit: (m: FareMatrix) => void;
  onDelete: (m: FareMatrix) => void;
  // Simulator Props
  simRouteId: string;
  setSimRouteId: (v: string) => void;
  simOrigin: string;
  setSimOrigin: (v: string) => void;
  simDestination: string;
  setSimDestination: (v: string) => void;
  simSeatClassId: string;
  setSimSeatClassId: (v: string) => void;
  simTravelDate: string;
  setSimTravelDate: (v: string) => void;
  calcResult: CalculatedFareResult | null;
  calculating: boolean;
  onSimulate: () => Promise<void>;
}

export const FareMatrixTab: React.FC<FareMatrixTabProps> = ({
  loading,
  routes,
  seatClasses,
  seasons,
  matrices,
  filteredMatrices,
  paginatedMatrices,
  searchInput,
  setSearchInput,
  selectedSeasonFilter,
  setSelectedSeasonFilter,
  selectedClassFilter,
  setSelectedClassFilter,
  statusFilter,
  setStatusFilter,
  isFilterActive,
  handleResetFilters,
  page,
  setPage,
  limit,
  setLimit,
  totalMatrices,
  totalPages,
  startItem,
  endItem,
  isCreate,
  isUpdate,
  isDelete,
  onAdd,
  onEdit,
  onDelete,
  simRouteId,
  setSimRouteId,
  simOrigin,
  setSimOrigin,
  simDestination,
  setSimDestination,
  simSeatClassId,
  setSimSeatClassId,
  simTravelDate,
  setSimTravelDate,
  calcResult,
  calculating,
  onSimulate,
}) => {
  return (
    <div className="space-y-6 pt-1">
      {/* Kalkulator Simulasi Dinamis Widget */}
      <PricingSimulator
        routes={routes}
        seatClasses={seatClasses}
        simRouteId={simRouteId}
        setSimRouteId={setSimRouteId}
        simOrigin={simOrigin}
        setSimOrigin={setSimOrigin}
        simDestination={simDestination}
        setSimDestination={setSimDestination}
        simSeatClassId={simSeatClassId}
        setSimSeatClassId={setSimSeatClassId}
        simTravelDate={simTravelDate}
        setSimTravelDate={setSimTravelDate}
        calcResult={calcResult}
        calculating={calculating}
        onSimulate={onSimulate}
      />

      {/* Filter & Live Search Toolbar */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md p-3.5 rounded-xl border border-slate-200/80 dark:border-white/10 shadow-xs">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          {/* Input Search Debounced */}
          <div className="relative w-full sm:w-60">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Cari rute, musim, kelas..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="pl-9 pr-8 h-8.5 text-xs uppercase"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                title="Hapus pencarian"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Filter Musim */}
          <Select
            value={selectedSeasonFilter}
            onValueChange={setSelectedSeasonFilter}
          >
            <SelectTrigger className="w-full sm:w-48 h-8.5 text-xs">
              <SelectValue placeholder="Semua Musim" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL" className="text-xs">
                Semua Musim Tarif
              </SelectItem>
              {seasons.map((s) => (
                <SelectItem key={s.id} value={s.id} className="text-xs">
                  {s.name} ({s.code})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Filter Kelas */}
          <Select
            value={selectedClassFilter}
            onValueChange={setSelectedClassFilter}
          >
            <SelectTrigger className="w-full sm:w-44 h-8.5 text-xs">
              <SelectValue placeholder="Semua Kelas" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL" className="text-xs">
                Semua Kelas Kursi
              </SelectItem>
              {seatClasses.map((sc) => (
                <SelectItem key={sc.id} value={sc.id} className="text-xs">
                  {sc.name} ({sc.code})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Filter Status */}
          <Select
            value={statusFilter}
            onValueChange={(val: 'ALL' | 'ACTIVE' | 'INACTIVE') =>
              setStatusFilter(val)
            }
          >
            <SelectTrigger className="w-full sm:w-36 h-8.5 text-xs">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL" className="text-xs">
                Semua Status
              </SelectItem>
              <SelectItem value="ACTIVE" className="text-xs">
                Hanya Aktif
              </SelectItem>
              <SelectItem value="INACTIVE" className="text-xs">
                Non-Aktif
              </SelectItem>
            </SelectContent>
          </Select>

          {/* Reset Filter Button */}
          {isFilterActive && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleResetFilters}
              className="h-8.5 px-2.5 text-xs text-muted-foreground hover:text-foreground gap-1.5"
              title="Reset seluruh filter"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </Button>
          )}
        </div>

        <div className="text-xs text-muted-foreground font-medium shrink-0 self-end lg:self-auto">
          Menampilkan{' '}
          <strong className="text-foreground">{filteredMatrices.length}</strong>{' '}
          dari {matrices.length} entri tarif
        </div>
      </div>

      {/* Matrix Table */}
      <Card className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs overflow-hidden">
        <Table>
          <TableHeader className="bg-slate-50/80 dark:bg-white/5">
            <TableRow className="border-b border-slate-200/80 dark:border-white/10">
              <TableHead className="w-52">Rute Perjalanan</TableHead>
              <TableHead className="w-48">Musim Tarif</TableHead>
              <TableHead className="w-40">Kelas Kursi Bus</TableHead>
              <TableHead className="text-right w-40">Tarif Dasar Tiket</TableHead>
              <TableHead className="w-32">Mulai Berlaku</TableHead>
              <TableHead className="w-24 text-center">Status</TableHead>
              <TableHead className="text-right w-24">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="divide-y divide-slate-100 dark:divide-white/5">
            {loading ? (
              <TableSkeletonRows
                rows={6}
                colWidths={[
                  'w-36',
                  'w-28',
                  'w-24',
                  'w-24 ml-auto',
                  'w-24',
                  'w-16 mx-auto',
                  'w-16 ml-auto',
                ]}
              />
            ) : filteredMatrices.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-12 text-center">
                  <div className="flex flex-col items-center justify-center space-y-2">
                    <div className="p-3 rounded-full bg-primary/10 text-primary">
                      <Ticket className="h-8 w-8 opacity-60" />
                    </div>
                    <h4 className="text-sm font-semibold text-foreground">
                      Tidak ada tarif tiket yang cocok
                    </h4>
                    <p className="text-xs text-muted-foreground max-w-sm">
                      {isFilterActive
                        ? 'Tidak ada entri matriks tarif yang cocok dengan kombinasi filter atau kata kunci rute.'
                        : 'Belum ada konfigurasi matriks tarif tiket yang terdaftar.'}
                    </p>
                    {isFilterActive ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleResetFilters}
                        className="text-xs gap-1.5 h-8 mt-1"
                      >
                        <RotateCcw className="h-3.5 w-3.5" /> Reset Filter
                      </Button>
                    ) : (
                      isCreate && (
                        <Button
                          size="sm"
                          onClick={onAdd}
                          className="text-xs gap-1.5 h-8 mt-1"
                        >
                          <Plus className="h-3.5 w-3.5" /> Tambah Matriks Tarif
                          Baru
                        </Button>
                      )
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              paginatedMatrices.map((m) => (
                <TableRow
                  key={m.id}
                  className="hover:bg-slate-50/80 dark:hover:bg-white/5 transition-colors"
                >
                  <TableCell className="font-semibold text-xs">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono font-bold text-foreground">
                        {m.origin}
                      </span>
                      <ArrowRight className="h-3 w-3 text-muted-foreground" />
                      <span className="font-mono font-bold text-foreground">
                        {m.destination}
                      </span>
                    </div>
                    {m.route && (
                      <div className="text-[10px] text-indigo-600 dark:text-indigo-400 font-mono flex items-center gap-1 mt-0.5">
                        <RouteIcon className="h-2.5 w-2.5" />
                        {m.route.name} ({m.route.code})
                      </div>
                    )}
                  </TableCell>

                  <TableCell>
                    <Badge
                      variant={
                        m.fareSeason?.code === 'REGULER'
                          ? 'secondary'
                          : 'default'
                      }
                      className={
                        m.fareSeason?.code === 'LEBARAN_2026'
                          ? 'bg-amber-600/15 text-amber-700 dark:text-amber-400 border-amber-200 text-[10px]'
                          : 'text-[10px]'
                      }
                    >
                      {m.fareSeason?.name || m.fareSeasonId}
                    </Badge>
                  </TableCell>

                  <TableCell>
                    <Badge variant="outline" className="text-[10px] font-mono">
                      {m.seatClass?.name || 'Kelas Kursi'}
                    </Badge>
                  </TableCell>

                  <TableCell className="text-right font-mono font-black text-sm text-emerald-700 dark:text-emerald-400">
                    {formatCurrency(m.amount)}
                  </TableCell>

                  <TableCell className="text-xs text-muted-foreground font-mono">
                    {m.effectiveFrom ? m.effectiveFrom.split('T')[0] : '-'}
                  </TableCell>

                  <TableCell className="text-center">
                    <Badge
                      className={
                        m.isActive
                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 text-[10px]'
                          : 'bg-zinc-500/10 text-zinc-500 border-zinc-500/20 text-[10px]'
                      }
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-current mr-1 inline-block" />
                      {m.isActive ? 'Aktif' : 'Non-Aktif'}
                    </Badge>
                  </TableCell>

                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      {isUpdate && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => onEdit(m)}
                          title="Edit Matriks Tarif"
                        >
                          <Edit className="h-3.5 w-3.5" />
                        </Button>
                      )}
                      {isDelete && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-destructive hover:bg-destructive/10"
                          onClick={() => onDelete(m)}
                          title="Hapus Matriks Tarif"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        {/* Paginasi Table */}
        {filteredMatrices.length > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3.5 border-t border-slate-200/80 dark:border-white/10 text-xs">
            <div className="text-muted-foreground">
              Menampilkan{' '}
              <strong className="text-foreground">
                {startItem} - {endItem}
              </strong>{' '}
              dari{' '}
              <strong className="text-foreground">{totalMatrices}</strong>{' '}
              entri tarif
            </div>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground">
                  Baris per halaman:
                </span>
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
          </div>
        )}
      </Card>
    </div>
  );
};
