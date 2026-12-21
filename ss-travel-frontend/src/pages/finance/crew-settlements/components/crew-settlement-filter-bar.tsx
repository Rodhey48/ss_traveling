import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DatePicker } from '@/components/ui/date-picker';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { PendingCrewPaymentGroup } from '@/types';
import {
  Clock,
  Filter,
  Receipt,
  RotateCcw,
  Search,
  Users,
  X,
} from 'lucide-react';
import React from 'react';

interface CrewSettlementFilterBarProps {
  activeTab: 'pending' | 'grouped' | 'batches';
  setActiveTab: (tab: 'pending' | 'grouped' | 'batches') => void;
  pendingCount: number;
  crewGroupedCount: number;
  batchesCount: number;
  searchInput: string;
  setSearchInput: (val: string) => void;
  categoryFilter: string;
  setCategoryFilter: (val: string) => void;
  crewFilter: string;
  setCrewFilter: (val: string) => void;
  byCrew?: PendingCrewPaymentGroup[];
  isFilterActive: boolean;
  onResetFilters: () => void;
  dateFrom: string;
  setDateFrom: (val: string) => void;
  dateTo: string;
  setDateTo: (val: string) => void;
  sortDirection: 'ASC' | 'DESC';
  setSortDirection: (val: 'ASC' | 'DESC') => void;
  setPendingPage: (page: number) => void;
  setBatchPage: (page: number) => void;
  totalPendingCount: number;
}

export const CrewSettlementFilterBar: React.FC<
  CrewSettlementFilterBarProps
> = ({
  activeTab,
  setActiveTab,
  pendingCount,
  crewGroupedCount,
  batchesCount,
  searchInput,
  setSearchInput,
  categoryFilter,
  setCategoryFilter,
  crewFilter,
  setCrewFilter,
  byCrew,
  isFilterActive,
  onResetFilters,
  dateFrom,
  setDateFrom,
  dateTo,
  setDateTo,
  sortDirection,
  setSortDirection,
  setPendingPage,
  setBatchPage,
  totalPendingCount,
}) => {
  return (
    <>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-200/80 dark:border-white/10 pb-4">
        <div className="tabs-container-pill">
          <Button
            variant={activeTab === 'pending' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setActiveTab('pending')}
            className="gap-2 text-xs font-semibold"
          >
            <Clock className="h-4 w-4" />
            Tagihan Hak Kru Siap Bayar
            <Badge className="bg-primary/20 text-primary-foreground border-none text-[10px] ml-1">
              {pendingCount}
            </Badge>
          </Button>

          <Button
            variant={activeTab === 'grouped' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setActiveTab('grouped')}
            className="gap-2 text-xs font-semibold"
          >
            <Users className="h-4 w-4" />
            Ringkasan per Personil Kru
            <Badge className="bg-primary/20 text-primary-foreground border-none text-[10px] ml-1">
              {crewGroupedCount}
            </Badge>
          </Button>

          <Button
            variant={activeTab === 'batches' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setActiveTab('batches')}
            className="gap-2 text-xs font-semibold"
          >
            <Receipt className="h-4 w-4" />
            Riwayat Batch Transfer Bank
            <Badge className="bg-primary/20 text-primary-foreground border-none text-[10px] ml-1">
              {batchesCount}
            </Badge>
          </Button>
        </div>

        {/* SEARCH INPUT */}
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              placeholder="Cari nama kru, no. SPJ, armada..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="pl-9 pr-8 h-8.5 text-xs uppercase"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* DROPDOWN FILTERS BAR (AKTIF PADA TAB PENDING & GROUPED) */}
      {activeTab !== 'batches' && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground mr-1">
              <Filter className="h-3.5 w-3.5" />
              <span>Filter:</span>
            </div>

            <Select
              value={categoryFilter}
              onValueChange={(val) => {
                setCategoryFilter(val);
                setPendingPage(1);
              }}
            >
              <SelectTrigger className="w-52 h-8 text-xs">
                <SelectValue placeholder="Semua Kategori Hak" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL" className="text-xs">
                  Semua Kategori Hak
                </SelectItem>
                <SelectItem value="TRIP_INCENTIVE" className="text-xs">
                  ⚡ Premi Ritase (53102)
                </SelectItem>
                <SelectItem value="PERPAL_ALLOWANCE" className="text-xs">
                  🚌 Uang Perpal (52106)
                </SelectItem>
                <SelectItem value="HOTEL_ALLOWANCE" className="text-xs">
                  🏨 Uang Hotel Kru (52106)
                </SelectItem>
                <SelectItem value="CARGO_COMMISSION" className="text-xs">
                  📦 Komisi Kargo (53104)
                </SelectItem>
                <SelectItem value="MEAL_ALLOWANCE" className="text-xs">
                  🍽️ Uang Makan (53101)
                </SelectItem>
                <SelectItem value="FULL_SEAT_BONUS" className="text-xs">
                  🎯 Bonus Full Seat (53103)
                </SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={crewFilter}
              onValueChange={(val) => {
                setCrewFilter(val);
                setPendingPage(1);
              }}
            >
              <SelectTrigger className="w-52 h-8 text-xs">
                <SelectValue placeholder="Semua Personil Kru" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL" className="text-xs">
                  Semua Personil Kru
                </SelectItem>
                {byCrew?.map((c) => (
                  <SelectItem
                    key={c.crewId}
                    value={c.crewId}
                    className="text-xs"
                  >
                    👤 {c.crewName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {isFilterActive && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onResetFilters}
                className="h-8 text-xs text-muted-foreground hover:text-foreground gap-1"
              >
                <RotateCcw className="h-3 w-3" />
                Reset Filter
              </Button>
            )}

            <div className="flex flex-wrap items-end gap-2">
              <div className="space-y-1">
                <Label
                  htmlFor="crew-date-from"
                  className="text-[11px] text-muted-foreground"
                >
                  Tanggal SPJ dari
                </Label>
                <DatePicker
                  id="crew-date-from"
                  value={dateFrom}
                  max={dateTo || undefined}
                  onChange={(val) => {
                    setDateFrom(val);
                    setPendingPage(1);
                    setBatchPage(1);
                  }}
                  className="h-8 w-40 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label
                  htmlFor="crew-date-to"
                  className="text-[11px] text-muted-foreground"
                >
                  sampai
                </Label>
                <DatePicker
                  id="crew-date-to"
                  value={dateTo}
                  min={dateFrom || undefined}
                  onChange={(val) => {
                    setDateTo(val);
                    setPendingPage(1);
                    setBatchPage(1);
                  }}
                  className="h-8 w-40 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[11px] text-muted-foreground">
                  Urutan tanggal SPJ
                </Label>
                <Select
                  value={sortDirection}
                  onValueChange={(v: 'ASC' | 'DESC') => {
                    setSortDirection(v);
                    setPendingPage(1);
                    setBatchPage(1);
                  }}
                >
                  <SelectTrigger
                    className="h-8 w-40 text-xs"
                    aria-label="Urutan tanggal SPJ"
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
            </div>
          </div>

          <div className="text-xs text-muted-foreground">
            Total <strong>{totalPendingCount}</strong> pos hak kru menunggu
            pencairan
          </div>
        </div>
      )}
    </>
  );
};
