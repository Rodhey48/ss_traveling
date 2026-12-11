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
import type { CostCenter } from '@/types';
import { Edit, Layers, Plus, RotateCcw, Search, Trash2, X } from 'lucide-react';
import React from 'react';

interface CostCentersTabProps {
  loading: boolean;
  ccSearchInput: string;
  setCcSearchInput: (v: string) => void;
  ccParentFilter: string;
  setCcParentFilter: (v: string) => void;
  costCenters: CostCenter[];
  filteredCostCenters: CostCenter[];
  isCreate: boolean;
  isUpdate: boolean;
  isDelete: boolean;
  onAdd: () => void;
  onEdit: (cc: CostCenter) => void;
  onDelete: (cc: CostCenter) => void;
}

export const CostCentersTab: React.FC<CostCentersTabProps> = ({
  loading,
  ccSearchInput,
  setCcSearchInput,
  ccParentFilter,
  setCcParentFilter,
  costCenters,
  filteredCostCenters,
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
              placeholder="Cari kode atau nama CC..."
              value={ccSearchInput}
              onChange={(e) => setCcSearchInput(e.target.value)}
              className="pl-9 pr-8 h-8.5 text-xs uppercase"
            />
            {ccSearchInput && (
              <button
                type="button"
                onClick={() => setCcSearchInput('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                title="Hapus pencarian"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <Select value={ccParentFilter} onValueChange={setCcParentFilter}>
            <SelectTrigger className="w-full sm:w-48 h-8.5 text-xs">
              <SelectValue placeholder="Semua Tingkatan" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL" className="text-xs">
                Semua Tingkatan
              </SelectItem>
              <SelectItem value="ROOT" className="text-xs">
                Pusat / Tanpa Induk
              </SelectItem>
              {costCenters
                .filter((c) => !c.parentId)
                .map((rootCc) => (
                  <SelectItem
                    key={rootCc.id}
                    value={rootCc.id}
                    className="text-xs"
                  >
                    Sub dari {rootCc.code}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>

          {(ccSearchInput || ccParentFilter !== 'ALL') && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setCcSearchInput('');
                setCcParentFilter('ALL');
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
              {filteredCostCenters.length}
            </strong>{' '}
            cost center
          </div>
          {isCreate && (
            <Button size="sm" onClick={onAdd} className="h-8.5 text-xs gap-1.5">
              <Plus className="h-4 w-4" /> Tambah Cost Center
            </Button>
          )}
        </div>
      </div>

      <Card className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs overflow-hidden">
        <Table>
          <TableHeader className="bg-slate-50/80 dark:bg-white/5">
            <TableRow className="border-b border-slate-200/80 dark:border-white/10">
              <TableHead className="w-40">Kode CC</TableHead>
              <TableHead className="w-60">Nama Pusat Biaya</TableHead>
              <TableHead className="w-48">Induk (Parent)</TableHead>
              <TableHead className="min-w-64">Keterangan Alokasi</TableHead>
              <TableHead className="text-right w-20">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="divide-y divide-slate-100 dark:divide-white/5">
            {loading ? (
              <TableSkeletonRows
                rows={4}
                colWidths={['w-28', 'w-48', 'w-36', 'w-64', 'w-14 ml-auto']}
              />
            ) : filteredCostCenters.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="py-12 text-center">
                  <div className="flex flex-col items-center justify-center space-y-2">
                    <div className="p-3 rounded-full bg-primary/10 text-primary">
                      <Layers className="h-8 w-8 opacity-60" />
                    </div>
                    <h4 className="text-sm font-semibold text-foreground">
                      Tidak ada cost center yang cocok
                    </h4>
                    <p className="text-xs text-muted-foreground max-w-sm">
                      {ccSearchInput || ccParentFilter !== 'ALL'
                        ? 'Tidak ada cost center yang sesuai dengan kriteria filter.'
                        : 'Belum ada cost center yang dikonfigurasi di sistem.'}
                    </p>
                    {ccSearchInput || ccParentFilter !== 'ALL' ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setCcSearchInput('');
                          setCcParentFilter('ALL');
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
                          <Plus className="h-3.5 w-3.5" /> Tambah Cost Center
                          Baru
                        </Button>
                      )
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              filteredCostCenters.map((cc) => (
                <TableRow
                  key={cc.id}
                  className="hover:bg-slate-50/80 dark:hover:bg-white/5 transition-colors"
                >
                  <TableCell className="font-mono font-bold text-xs text-primary">
                    {cc.code}
                  </TableCell>
                  <TableCell className="font-semibold text-xs text-foreground">
                    {cc.name}
                  </TableCell>
                  <TableCell className="text-xs">
                    {cc.parent ? (
                      <Badge variant="outline" className="text-[10px]">
                        {cc.parent.name} ({cc.parent.code})
                      </Badge>
                    ) : (
                      <span className="text-muted-foreground italic text-[11px]">
                        - Pusat / Root -
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {cc.description || '-'}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      {isUpdate && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => onEdit(cc)}
                          title="Edit Cost Center"
                        >
                          <Edit className="h-3.5 w-3.5 text-primary" />
                        </Button>
                      )}
                      {isDelete && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-destructive hover:bg-destructive/10"
                          onClick={() => onDelete(cc)}
                          title="Hapus Cost Center"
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
