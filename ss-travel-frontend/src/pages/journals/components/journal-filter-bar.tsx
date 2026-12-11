import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { BusinessUnit } from '@/types';
import {
  ArrowUpDown,
  FilterX,
  Layers,
  Search,
  X,
} from 'lucide-react';
import React from 'react';

interface JournalFilterBarProps {
  searchInput: string;
  setSearchInput: (v: string) => void;
  statusFilter: string;
  setStatusFilter: (v: string) => void;
  sourceTypeFilter: string;
  setSourceTypeFilter: (v: string) => void;
  businessUnitFilter: string;
  setBusinessUnitFilter: (v: string) => void;
  businessUnits: BusinessUnit[];
  startDate: string;
  setStartDate: (v: string) => void;
  endDate: string;
  setEndDate: (v: string) => void;
  sortBy: 'journalDate' | 'createdAt';
  setSortBy: (v: 'journalDate' | 'createdAt') => void;
  sortOrder: 'ASC' | 'DESC';
  setSortOrder: (v: 'ASC' | 'DESC') => void;
  setPage: React.Dispatch<React.SetStateAction<number>>;
  handleResetFilters: () => void;
  handleShowAllDates: () => void;
  hasActiveFilters: boolean;
  startItem: number;
  endItem: number;
  total: number;
}

export const JournalFilterBar: React.FC<JournalFilterBarProps> = ({
  searchInput,
  setSearchInput,
  statusFilter,
  setStatusFilter,
  sourceTypeFilter,
  setSourceTypeFilter,
  businessUnitFilter,
  setBusinessUnitFilter,
  businessUnits,
  startDate,
  setStartDate,
  endDate,
  setEndDate,
  sortBy,
  setSortBy,
  sortOrder,
  setSortOrder,
  setPage,
  handleResetFilters,
  handleShowAllDates,
  hasActiveFilters,
  startItem,
  endItem,
  total,
}) => {
  return (
    <div className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md p-4 rounded-xl border border-slate-200/80 dark:border-white/10 shadow-xs space-y-3">
      {/* Row 1: Search, Status, Sumber */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Search */}
        <div className="lg:col-span-2 space-y-1">
          <label
            htmlFor="journal-search"
            className="text-[11px] font-medium text-muted-foreground"
          >
            Cari jurnal
          </label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              id="journal-search"
              placeholder="Nomor jurnal atau keterangan..."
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
        </div>

        {/* Status Filter */}
        <div className="space-y-1">
          <span className="text-[11px] font-medium text-muted-foreground">
            Status jurnal
          </span>
          <Select
            value={statusFilter}
            onValueChange={(val) => {
              setStatusFilter(val);
              setPage(1);
            }}
          >
            <SelectTrigger
              className="h-8.5 text-xs"
              aria-label="Filter status jurnal"
            >
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL" className="text-xs">
                Semua Status
              </SelectItem>
              <SelectItem value="POSTED" className="text-xs">
                POSTED (Aktif)
              </SelectItem>
              <SelectItem value="REVERSED" className="text-xs">
                REVERSED (Dibalik)
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Source Type Filter */}
        <div className="space-y-1">
          <span className="text-[11px] font-medium text-muted-foreground">
            Sumber transaksi
          </span>
          <Select
            value={sourceTypeFilter}
            onValueChange={(val) => {
              setSourceTypeFilter(val);
              setPage(1);
            }}
          >
            <SelectTrigger
              className="h-8.5 text-xs"
              aria-label="Filter sumber transaksi"
            >
              <SelectValue placeholder="Sumber" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL" className="text-xs">
                Semua Sumber
              </SelectItem>
              <SelectItem value="MANUAL" className="text-xs">
                MANUAL (Memorial)
              </SelectItem>
              <SelectItem value="SPJ" className="text-xs">
                SPJ (Operasional)
              </SelectItem>
              <SelectItem value="AR_INVOICE" className="text-xs">
                AR_INVOICE (Piutang)
              </SelectItem>
              <SelectItem value="AP_INVOICE" className="text-xs">
                AP_INVOICE (Utang)
              </SelectItem>
              <SelectItem value="CASH_TRANSACTION" className="text-xs">
                CASH_TRANSACTION
              </SelectItem>
              <SelectItem value="BANK_TRANSACTION" className="text-xs">
                BANK_TRANSACTION
              </SelectItem>
              <SelectItem value="SETTLEMENT" className="text-xs">
                SETTLEMENT
              </SelectItem>
              <SelectItem value="PERIOD_CLOSING" className="text-xs">
                PERIOD_CLOSING
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Row 2: Unit Bisnis, Tanggal Awal, Tanggal Akhir, Sort Selector, Reset */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2 border-t border-slate-100 dark:border-white/5">
        {/* Unit Bisnis Filter */}
        <div className="space-y-1">
          <span className="text-[11px] font-medium text-muted-foreground">
            Unit bisnis
          </span>
          <Select
            value={businessUnitFilter}
            onValueChange={(val) => {
              setBusinessUnitFilter(val);
              setPage(1);
            }}
          >
            <SelectTrigger
              className="h-8.5 text-xs"
              aria-label="Filter unit bisnis"
            >
              <div className="flex items-center gap-1.5 truncate">
                <Layers className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                <SelectValue placeholder="Semua Unit Bisnis" />
              </div>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL" className="text-xs font-semibold">
                Semua Unit Bisnis
              </SelectItem>
              {businessUnits.map((bu) => (
                <SelectItem key={bu.id} value={bu.id} className="text-xs">
                  <span className="font-bold text-blue-600 dark:text-blue-400">
                    {bu.code}
                  </span>{' '}
                  — {bu.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Start Date */}
        <label className="space-y-1 block">
          <span className="text-[11px] font-medium text-muted-foreground">
            Tanggal jurnal mulai
          </span>
          <Input
            type="date"
            aria-label="Tanggal jurnal mulai"
            value={startDate}
            max={endDate || undefined}
            onChange={(e) => {
              setStartDate(e.target.value);
              setPage(1);
            }}
            className="h-8.5 text-xs"
            placeholder="Dari Tanggal"
          />
        </label>

        {/* End Date */}
        <label className="space-y-1 block">
          <span className="text-[11px] font-medium text-muted-foreground">
            Tanggal jurnal sampai
          </span>
          <Input
            type="date"
            aria-label="Tanggal jurnal sampai"
            value={endDate}
            min={startDate || undefined}
            onChange={(e) => {
              setEndDate(e.target.value);
              setPage(1);
            }}
            className="h-8.5 text-xs"
            placeholder="Sampai Tanggal"
          />
        </label>

        {/* Sort Selector Dropdown */}
        <div className="space-y-1">
          <span className="text-[11px] font-medium text-muted-foreground">
            Urutan data
          </span>
          <Select
            value={`${sortBy}_${sortOrder}`}
            onValueChange={(val) => {
              const [f, o] = val.split('_') as [
                'journalDate' | 'createdAt',
                'ASC' | 'DESC',
              ];
              setSortBy(f);
              setSortOrder(o);
              setPage(1);
            }}
          >
            <SelectTrigger
              className="h-8.5 text-xs"
              aria-label="Urutkan jurnal berdasarkan tanggal transaksi atau waktu input"
            >
              <div className="flex items-center gap-1.5 truncate">
                <ArrowUpDown className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                <SelectValue placeholder="Urutan Data" />
              </div>
            </SelectTrigger>
            <SelectContent className="max-h-72">
              <SelectGroup>
                <SelectLabel className="text-[11px] font-bold text-muted-foreground bg-slate-100 dark:bg-white/10 py-1 px-2 my-1">
                  Tanggal Transaksi (journalDate)
                </SelectLabel>
                <SelectItem value="journalDate_DESC" className="text-xs">
                  Tanggal Jurnal: Terbaru → Terlama (DESC)
                </SelectItem>
                <SelectItem value="journalDate_ASC" className="text-xs">
                  Tanggal Jurnal: Terlama → Terbaru (ASC)
                </SelectItem>
              </SelectGroup>
              <SelectGroup>
                <SelectLabel className="text-[11px] font-bold text-muted-foreground bg-slate-100 dark:bg-white/10 py-1 px-2 my-1">
                  Waktu Input Sistem (createdAt)
                </SelectLabel>
                <SelectItem value="createdAt_DESC" className="text-xs">
                  Waktu Input: Terbaru → Terlama (DESC)
                </SelectItem>
                <SelectItem value="createdAt_ASC" className="text-xs">
                  Waktu Input: Terlama → Terbaru (ASC)
                </SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>

        {/* Reset & Quick Range Action Buttons */}
        <div className="flex gap-1.5 items-center">
          <Button
            variant="outline"
            size="sm"
            onClick={handleResetFilters}
            className="h-8.5 text-xs px-2.5 flex-1 gap-1"
            title="Kembali ke Bulan Berjalan & Reset Semua Filter"
          >
            <FilterX className="h-3.5 w-3.5" />
            Reset (Bulan Ini)
          </Button>
          {!startDate && !endDate ? null : (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleShowAllDates}
              className="h-8.5 text-xs px-2.5 text-muted-foreground hover:text-foreground text-[11px]"
              title="Lihat semua transaksi tanpa batasan tanggal"
            >
              Semua
            </Button>
          )}
        </div>
      </div>

      {hasActiveFilters && (
        <div className="flex items-center justify-between pt-1 text-xs text-muted-foreground">
          <span>Filter kustom aktif</span>
          <span className="font-medium text-foreground">
            Menampilkan{' '}
            <strong>
              {startItem} - {endItem}
            </strong>{' '}
            dari {total} entri jurnal
          </span>
        </div>
      )}
    </div>
  );
};
