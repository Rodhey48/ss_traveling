import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { RotateCcw, Search, X } from 'lucide-react';
import React from 'react';

interface CashierFilterBarProps {
  activeTab: 'pending' | 'settled' | 'discrepancies';
  searchInput: string;
  setSearchInput: (v: string) => void;
  debouncedSearch: string;
  handleSearchSubmit: (e: React.FormEvent) => void;
  handleResetSearch: () => void;
  startDate: string;
  setStartDate: (v: string) => void;
  endDate: string;
  setEndDate: (v: string) => void;
  sortDirection: 'ASC' | 'DESC';
  setSortDirection: (v: 'ASC' | 'DESC') => void;
  handleResetDateFilters: () => void;
  startItem: number;
  endItem: number;
  currentTotal: number;
}

export const CashierFilterBar: React.FC<CashierFilterBarProps> = ({
  activeTab,
  searchInput,
  setSearchInput,
  debouncedSearch,
  handleSearchSubmit,
  handleResetSearch,
  startDate,
  setStartDate,
  endDate,
  setEndDate,
  sortDirection,
  setSortDirection,
  handleResetDateFilters,
  startItem,
  endItem,
  currentTotal,
}) => {
  return (
    <div className="flex flex-col gap-3 bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md p-3.5 rounded-xl border border-slate-200/80 dark:border-white/10 shadow-xs">
      <div className="flex flex-col lg:flex-row items-stretch lg:items-end justify-between gap-3">
        <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Cari nomor SPJ, nomor settlement, atau plat bus..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="pl-9 pr-8 h-8.5 text-xs uppercase"
          />
          {searchInput && (
            <button
              type="button"
              onClick={handleResetSearch}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
              title="Hapus pencarian"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </form>

        <div className="flex flex-wrap items-end gap-2 text-xs text-muted-foreground font-medium">
          <label className="grid gap-1">
            <span className="text-[10px] font-semibold text-muted-foreground">
              {activeTab === 'pending'
                ? 'Tiba di Pool · Dari'
                : activeTab === 'settled'
                  ? 'Tanggal Settlement · Dari'
                  : 'Tanggal Temuan · Dari'}
            </span>
            <Input
              type="date"
              value={startDate}
              max={endDate || undefined}
              onChange={(e) => setStartDate(e.target.value)}
              className="h-8.5 w-40 text-xs"
            />
          </label>
          <label className="grid gap-1">
            <span className="text-[10px] font-semibold text-muted-foreground">
              {activeTab === 'pending'
                ? 'Tiba di Pool · Sampai'
                : activeTab === 'settled'
                  ? 'Tanggal Settlement · Sampai'
                  : 'Tanggal Temuan · Sampai'}
            </span>
            <Input
              type="date"
              value={endDate}
              min={startDate || undefined}
              onChange={(e) => setEndDate(e.target.value)}
              className="h-8.5 w-40 text-xs"
            />
          </label>
          <label className="grid gap-1">
            <span className="text-[10px] font-semibold text-muted-foreground">
              Urutan Tanggal
            </span>
            <Select
              value={sortDirection}
              onValueChange={(value) =>
                setSortDirection(value as 'ASC' | 'DESC')
              }
            >
              <SelectTrigger className="h-8.5 w-48 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="DESC" className="text-xs">
                  DESC · Terbaru dahulu
                </SelectItem>
                <SelectItem value="ASC" className="text-xs">
                  ASC · Terlama dahulu
                </SelectItem>
              </SelectContent>
            </Select>
          </label>
          {(startDate || endDate || sortDirection !== 'DESC') && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleResetDateFilters}
              className="h-8.5 px-2.5 text-xs text-muted-foreground hover:text-foreground gap-1.5"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset Tanggal
            </Button>
          )}
        </div>
      </div>
      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground font-medium">
        {debouncedSearch && (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleResetSearch}
            className="h-8.5 px-2.5 text-xs text-muted-foreground hover:text-foreground gap-1.5"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Pencarian
          </Button>
        )}
        <span>
          Menampilkan{' '}
          <strong className="text-foreground">
            {startItem} - {endItem}
          </strong>{' '}
          dari {currentTotal} item
        </span>
      </div>
    </div>
  );
};
