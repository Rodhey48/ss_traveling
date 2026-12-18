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
import type { BusinessUnit, ProfitCenter } from '@/types';
import { Edit, Plus, RotateCcw, Search, Trash2, TrendingUp, X } from 'lucide-react';
import React from 'react';

interface ProfitCentersTabProps {
  loading: boolean;
  pcSearchInput: string;
  setPcSearchInput: (v: string) => void;
  pcBuFilter: string;
  setPcBuFilter: (v: string) => void;
  businessUnits: BusinessUnit[];
  filteredProfitCenters: ProfitCenter[];
  isCreate: boolean;
  isUpdate: boolean;
  isDelete: boolean;
  onAdd: () => void;
  onEdit: (pc: ProfitCenter) => void;
  onDelete: (pc: ProfitCenter) => void;
}

export const ProfitCentersTab: React.FC<ProfitCentersTabProps> = ({
  loading,
  pcSearchInput,
  setPcSearchInput,
  pcBuFilter,
  setPcBuFilter,
  businessUnits,
  filteredProfitCenters,
  isCreate,
  isUpdate,
  isDelete,
  onAdd,
  onEdit,
  onDelete,
}) => {
  return (
    <div className="space-y-4 pt-1">
      {/* Toolbar Multi-Filter */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md p-3.5 rounded-xl border border-slate-200/80 dark:border-white/10 shadow-xs">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Cari kode atau nama PC..."
              value={pcSearchInput}
              onChange={(e) => setPcSearchInput(e.target.value)}
              className="pl-9 pr-8 h-8.5 text-xs uppercase"
            />
            {pcSearchInput && (
              <button
                type="button"
                onClick={() => setPcSearchInput('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                title="Hapus pencarian"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <Select value={pcBuFilter} onValueChange={setPcBuFilter}>
            <SelectTrigger className="w-full sm:w-52 h-8.5 text-xs">
              <SelectValue placeholder="Semua Unit Bisnis" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL" className="text-xs">
                Semua Unit Bisnis
              </SelectItem>
              {businessUnits.map((bu) => (
                <SelectItem key={bu.id} value={bu.id} className="text-xs">
                  {bu.code} — {bu.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {(pcSearchInput || pcBuFilter !== 'ALL') && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setPcSearchInput('');
                setPcBuFilter('ALL');
              }}
              className="h-8.5 px-2.5 text-xs text-muted-foreground hover:text-foreground gap-1.5"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </Button>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="text-xs text-muted-foreground font-medium hidden sm:block">
            Total:{' '}
            <strong className="text-foreground">
              {filteredProfitCenters.length}
            </strong>{' '}
            profit center
          </div>
          {isCreate && (
            <Button size="sm" onClick={onAdd} className="h-8.5 text-xs gap-1.5">
              <Plus className="h-4 w-4" /> Tambah Profit Center
            </Button>
          )}
        </div>
      </div>

      <Card className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs overflow-hidden">
        <Table>
          <TableHeader className="bg-slate-50/80 dark:bg-white/5">
            <TableRow className="border-b border-slate-200/80 dark:border-white/10">
              <TableHead className="w-40">Kode PC</TableHead>
              <TableHead className="w-60">Nama Profit Center</TableHead>
              <TableHead className="w-48">Unit Bisnis Terkait</TableHead>
              <TableHead className="min-w-64">Keterangan Analisis</TableHead>
              <TableHead className="text-right w-20">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="divide-y divide-slate-100 dark:divide-white/5">
            {loading ? (
              <TableSkeletonRows
                rows={3}
                colWidths={['w-28', 'w-48', 'w-36', 'w-64', 'w-14 ml-auto']}
              />
            ) : filteredProfitCenters.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="py-12 text-center">
                  <div className="flex flex-col items-center justify-center space-y-2">
                    <div className="p-3 rounded-full bg-primary/10 text-primary">
                      <TrendingUp className="h-8 w-8 opacity-60" />
                    </div>
                    <h4 className="text-sm font-semibold text-foreground">
                      Tidak ada profit center yang cocok
                    </h4>
                    <p className="text-xs text-muted-foreground max-w-sm">
                      {pcSearchInput || pcBuFilter !== 'ALL'
                        ? 'Tidak ada profit center yang sesuai dengan kriteria filter.'
                        : 'Belum ada profit center yang dikonfigurasi di sistem.'}
                    </p>
                    {pcSearchInput || pcBuFilter !== 'ALL' ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setPcSearchInput('');
                          setPcBuFilter('ALL');
                        }}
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
                          <Plus className="h-3.5 w-3.5" /> Tambah Profit Center
                          Baru
                        </Button>
                      )
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              filteredProfitCenters.map((pc) => (
                <TableRow
                  key={pc.id}
                  className="hover:bg-slate-50/80 dark:hover:bg-white/5 transition-colors"
                >
                  <TableCell className="font-mono font-bold text-xs text-primary">
                    {pc.code}
                  </TableCell>
                  <TableCell className="font-semibold text-xs text-foreground">
                    {pc.name}
                  </TableCell>
                  <TableCell>
                    {pc.businessUnit ? (
                      <Badge
                        variant="outline"
                        className="bg-primary/5 text-primary border-primary/20 text-[10px]"
                      >
                        {pc.businessUnit.name} ({pc.businessUnit.code})
                      </Badge>
                    ) : (
                      <span className="text-muted-foreground text-xs italic">
                        -
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {pc.description || '-'}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      {isUpdate && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => onEdit(pc)}
                          title="Edit Profit Center"
                        >
                          <Edit className="h-3.5 w-3.5 text-primary" />
                        </Button>
                      )}
                      {isDelete && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-destructive hover:bg-destructive/10"
                          onClick={() => onDelete(pc)}
                          title="Hapus Profit Center"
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
