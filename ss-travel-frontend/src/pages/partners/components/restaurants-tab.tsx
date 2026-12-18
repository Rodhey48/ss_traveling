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
import type { Restaurant } from '@/types';
import { Edit, RotateCcw, Search, Trash2 } from 'lucide-react';
import React from 'react';
import { formatCurrency } from '../utils';

interface RestaurantsTabProps {
  loading: boolean;
  restSearchInput: string;
  setRestSearchInput: (val: string) => void;
  restCityFilter: string;
  setRestCityFilter: (val: string) => void;
  restSettlementFilter: string;
  setRestSettlementFilter: (val: string) => void;
  isRestFilterActive: boolean;
  handleResetRestFilters: () => void;
  filteredRestaurants: Restaurant[];
  isUpdate: boolean;
  isDelete: boolean;
  onEdit: (rest: Restaurant) => void;
  onDelete: (rest: Restaurant) => void;
}

export const RestaurantsTab: React.FC<RestaurantsTabProps> = ({
  loading,
  restSearchInput,
  setRestSearchInput,
  restCityFilter,
  setRestCityFilter,
  restSettlementFilter,
  setRestSettlementFilter,
  isRestFilterActive,
  handleResetRestFilters,
  filteredRestaurants,
  isUpdate,
  isDelete,
  onEdit,
  onDelete,
}) => {
  return (
    <div className="space-y-4 pt-1">
      {/* Toolbar Search & Multi-Filter */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md p-3.5 rounded-xl border border-slate-200/80 dark:border-white/10 shadow-xs">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative w-full sm:w-60">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Cari nama RM, kota, lokasi..."
              value={restSearchInput}
              onChange={(e) => setRestSearchInput(e.target.value)}
              className="pl-9 h-8.5 text-xs"
            />
          </div>

          <Select value={restCityFilter} onValueChange={setRestCityFilter}>
            <SelectTrigger className="w-full sm:w-36 h-8.5 text-xs">
              <SelectValue placeholder="Semua Kota" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL" className="text-xs">
                Semua Wilayah
              </SelectItem>
              <SelectItem value="SUBANG" className="text-xs">
                Subang
              </SelectItem>
              <SelectItem value="GRINGSING" className="text-xs">
                Gringsing
              </SelectItem>
              <SelectItem value="BATANG" className="text-xs">
                Batang
              </SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={restSettlementFilter}
            onValueChange={setRestSettlementFilter}
          >
            <SelectTrigger className="w-full sm:w-44 h-8.5 text-xs">
              <SelectValue placeholder="Metode Pembayaran" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL" className="text-xs">
                Semua Settlement
              </SelectItem>
              <SelectItem value="INVOICED_MONTHLY_AP" className="text-xs">
                Tagihan Bulanan AP
              </SelectItem>
              <SelectItem value="PAID_BY_CREW_UJ" className="text-xs">
                Tunai Kas UJ Kru
              </SelectItem>
            </SelectContent>
          </Select>

          {isRestFilterActive && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleResetRestFilters}
              className="h-8.5 px-2.5 text-xs text-muted-foreground hover:text-foreground gap-1.5"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </Button>
          )}
        </div>

        <div className="text-xs text-muted-foreground font-medium">
          Menampilkan{' '}
          <strong className="text-foreground">
            {filteredRestaurants.length}
          </strong>{' '}
          rumah makan mitra
        </div>
      </div>

      {/* Table Rumah Makan */}
      <Card className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs overflow-hidden">
        <Table>
          <TableHeader className="bg-slate-50/80 dark:bg-white/5">
            <TableRow className="border-b border-slate-200/80 dark:border-white/10">
              <TableHead className="w-24">Kode</TableHead>
              <TableHead className="min-w-48">
                Nama Rumah Makan &amp; Alamat
              </TableHead>
              <TableHead className="w-32">Kota / Wilayah</TableHead>
              <TableHead className="text-right w-36">Tarif / Pax</TableHead>
              <TableHead className="w-44">Tipe Settlement</TableHead>
              <TableHead className="w-40">Kontak PIC</TableHead>
              <TableHead className="w-24 text-center">Status</TableHead>
              <TableHead className="text-right w-20">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="divide-y divide-slate-100 dark:divide-white/5">
            {loading ? (
              <TableRow>
                <TableCell
                  colSpan={8}
                  className="text-center py-10 text-xs text-muted-foreground"
                >
                  Memuat data rumah makan...
                </TableCell>
              </TableRow>
            ) : filteredRestaurants.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={8}
                  className="py-12 text-center text-xs text-muted-foreground"
                >
                  Tidak ada rumah makan mitra yang cocok.
                </TableCell>
              </TableRow>
            ) : (
              filteredRestaurants.map((r) => (
                <TableRow
                  key={r.id}
                  className="hover:bg-slate-50/80 dark:hover:bg-white/5 transition-colors"
                >
                  <TableCell className="font-mono font-bold text-xs text-primary">
                    {r.code}
                  </TableCell>
                  <TableCell>
                    <div className="font-bold text-xs text-foreground">
                      {r.name}
                    </div>
                    {r.address && (
                      <div className="text-[11px] text-muted-foreground line-clamp-1">
                        {r.address}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="text-xs font-semibold text-muted-foreground">
                    {r.city}
                  </TableCell>
                  <TableCell className="text-right font-mono font-bold text-xs text-foreground">
                    {formatCurrency(r.ratePerPax)}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={
                        r.settlementType === 'INVOICED_MONTHLY_AP'
                          ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20 text-[10px]'
                          : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 text-[10px]'
                      }
                    >
                      {r.settlementType === 'INVOICED_MONTHLY_AP'
                        ? 'Tagihan AP Bulanan'
                        : 'Tunai UJ Kru'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {r.contactPerson ? <div>👤 {r.contactPerson}</div> : null}
                    {r.phone && (
                      <div className="font-mono text-[11px]">📞 {r.phone}</div>
                    )}
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge
                      className={
                        r.isActive
                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 text-[10px]'
                          : 'bg-zinc-500/10 text-zinc-500 border-zinc-500/20 text-[10px]'
                      }
                    >
                      {r.isActive ? 'Aktif' : 'Non-Aktif'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      {isUpdate && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => onEdit(r)}
                        >
                          <Edit className="h-3.5 w-3.5 text-primary" />
                        </Button>
                      )}
                      {isDelete && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-destructive hover:bg-destructive/10"
                          onClick={() => onDelete(r)}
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
      </Card>
    </div>
  );
};
