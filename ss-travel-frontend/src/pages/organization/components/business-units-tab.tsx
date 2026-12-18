import { TableSkeletonRows } from '@/components/shared/skeleton-loaders';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { BusinessUnit } from '@/types';
import { Briefcase, Edit, Plus, RotateCcw, Search, Trash2, X } from 'lucide-react';
import React from 'react';

interface BusinessUnitsTabProps {
  loading: boolean;
  buSearchInput: string;
  setBuSearchInput: (v: string) => void;
  filteredBusinessUnits: BusinessUnit[];
  isCreate: boolean;
  isUpdate: boolean;
  isDelete: boolean;
  onAdd: () => void;
  onEdit: (bu: BusinessUnit) => void;
  onDelete: (bu: BusinessUnit) => void;
}

export const BusinessUnitsTab: React.FC<BusinessUnitsTabProps> = ({
  loading,
  buSearchInput,
  setBuSearchInput,
  filteredBusinessUnits,
  isCreate,
  isUpdate,
  isDelete,
  onAdd,
  onEdit,
  onDelete,
}) => {
  return (
    <div className="space-y-4 pt-1">
      {/* Toolbar Search */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md p-3.5 rounded-xl border border-slate-200/80 dark:border-white/10 shadow-xs">
        <div className="flex items-center gap-2.5 flex-1">
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Cari kode atau nama unit bisnis..."
              value={buSearchInput}
              onChange={(e) => setBuSearchInput(e.target.value)}
              className="pl-9 pr-8 h-8.5 text-xs uppercase"
            />
            {buSearchInput && (
              <button
                type="button"
                onClick={() => setBuSearchInput('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                title="Hapus pencarian"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {buSearchInput && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setBuSearchInput('')}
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
              {filteredBusinessUnits.length}
            </strong>{' '}
            unit
          </div>
          {isCreate && (
            <Button size="sm" onClick={onAdd} className="h-8.5 text-xs gap-1.5">
              <Plus className="h-4 w-4" /> Tambah Unit Bisnis
            </Button>
          )}
        </div>
      </div>

      <Card className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs overflow-hidden">
        <Table>
          <TableHeader className="bg-slate-50/80 dark:bg-white/5">
            <TableRow className="border-b border-slate-200/80 dark:border-white/10">
              <TableHead className="w-36">Kode Unit</TableHead>
              <TableHead className="w-56">Nama Unit Bisnis</TableHead>
              <TableHead className="min-w-64">Keterangan Layanan</TableHead>
              <TableHead className="w-24 text-center">Status</TableHead>
              <TableHead className="text-right w-20">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="divide-y divide-slate-100 dark:divide-white/5">
            {loading ? (
              <TableSkeletonRows
                rows={3}
                colWidths={[
                  'w-24',
                  'w-48',
                  'w-64',
                  'w-16 mx-auto',
                  'w-14 ml-auto',
                ]}
              />
            ) : filteredBusinessUnits.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="py-12 text-center">
                  <div className="flex flex-col items-center justify-center space-y-2">
                    <div className="p-3 rounded-full bg-primary/10 text-primary">
                      <Briefcase className="h-8 w-8 opacity-60" />
                    </div>
                    <h4 className="text-sm font-semibold text-foreground">
                      Tidak ada unit bisnis yang cocok
                    </h4>
                    <p className="text-xs text-muted-foreground max-w-sm">
                      {buSearchInput
                        ? 'Tidak ada unit bisnis yang sesuai dengan kata kunci pencarian.'
                        : 'Belum ada unit bisnis operasional yang didaftarkan di sistem.'}
                    </p>
                    {buSearchInput ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setBuSearchInput('')}
                        className="text-xs gap-1.5 h-8 mt-1"
                      >
                        <RotateCcw className="h-3.5 w-3.5" /> Reset Pencarian
                      </Button>
                    ) : (
                      isCreate && (
                        <Button
                          size="sm"
                          onClick={onAdd}
                          className="text-xs gap-1.5 h-8 mt-1"
                        >
                          <Plus className="h-3.5 w-3.5" /> Tambah Unit Bisnis Baru
                        </Button>
                      )
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              filteredBusinessUnits.map((bu) => (
                <TableRow
                  key={bu.id}
                  className="hover:bg-slate-50/80 dark:hover:bg-white/5 transition-colors"
                >
                  <TableCell className="font-mono font-bold text-xs text-primary">
                    {bu.code}
                  </TableCell>
                  <TableCell className="font-semibold text-xs text-foreground">
                    {bu.name}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {bu.description || '-'}
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 text-[10px]">
                      <span className="h-1.5 w-1.5 rounded-full bg-current mr-1 inline-block" />
                      Aktif
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      {isUpdate && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => onEdit(bu)}
                          title="Edit Unit Bisnis"
                        >
                          <Edit className="h-3.5 w-3.5 text-primary" />
                        </Button>
                      )}
                      {isDelete && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-destructive hover:bg-destructive/10"
                          onClick={() => onDelete(bu)}
                          title="Hapus Unit Bisnis"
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
