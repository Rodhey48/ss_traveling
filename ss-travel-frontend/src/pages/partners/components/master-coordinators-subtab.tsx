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
import type { Coordinator } from '@/types';
import {
  Building2,
  Edit,
  ExternalLink,
  Landmark,
  Phone,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import React from 'react';

interface MasterCoordinatorsSubtabProps {
  loading: boolean;
  masterCoordSearch: string;
  setMasterCoordSearch: (val: string) => void;
  masterCoordTypeFilter: 'ALL' | 'INDIVIDUAL' | 'ORGANIZATION';
  setMasterCoordTypeFilter: (val: 'ALL' | 'INDIVIDUAL' | 'ORGANIZATION') => void;
  filteredMasterCoordinators: Coordinator[];
  isUpdate: boolean;
  isDelete: boolean;
  onEdit: (c: Coordinator) => void;
  onDelete: (c: Coordinator) => void;
}

export const MasterCoordinatorsSubtab: React.FC<
  MasterCoordinatorsSubtabProps
> = ({
  loading,
  masterCoordSearch,
  setMasterCoordSearch,
  masterCoordTypeFilter,
  setMasterCoordTypeFilter,
  filteredMasterCoordinators,
  isUpdate,
  isDelete,
  onEdit,
  onDelete,
}) => {
  return (
    <div className="space-y-4">
      {/* Toolbar Master Korlap */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md p-3.5 rounded-xl border border-slate-200/80 dark:border-white/10 shadow-xs">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Cari kode, nama PIC, paguyuban, no rek..."
              value={masterCoordSearch}
              onChange={(e) => setMasterCoordSearch(e.target.value)}
              className="pl-9 h-8.5 text-xs"
            />
          </div>

          <Select
            value={masterCoordTypeFilter}
            onValueChange={(val: 'ALL' | 'INDIVIDUAL' | 'ORGANIZATION') =>
              setMasterCoordTypeFilter(val)
            }
          >
            <SelectTrigger className="w-full sm:w-44 h-8.5 text-xs">
              <SelectValue placeholder="Tipe Entitas" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL" className="text-xs">
                Semua Tipe
              </SelectItem>
              <SelectItem value="ORGANIZATION" className="text-xs">
                Paguyuban / Organisasi
              </SelectItem>
              <SelectItem value="INDIVIDUAL" className="text-xs">
                Perorangan (Personal)
              </SelectItem>
            </SelectContent>
          </Select>

          {masterCoordSearch && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setMasterCoordSearch('')}
              className="h-8.5 px-2 text-xs text-muted-foreground hover:text-foreground"
            >
              <RotateCcw className="h-3.5 w-3.5 mr-1" /> Reset
            </Button>
          )}
        </div>

        <div className="text-xs text-muted-foreground font-medium">
          Menampilkan{' '}
          <strong className="text-foreground">
            {filteredMasterCoordinators.length}
          </strong>{' '}
          koordinator lapangan
        </div>
      </div>

      {/* Tabel Master Koordinator */}
      <Card className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs overflow-hidden">
        <Table>
          <TableHeader className="bg-slate-50/80 dark:bg-white/5">
            <TableRow className="border-b border-slate-200/80 dark:border-white/10">
              <TableHead className="w-28">Kode Korlap</TableHead>
              <TableHead className="min-w-56">
                Nama PIC &amp; Paguyuban
              </TableHead>
              <TableHead className="w-36">Tipe</TableHead>
              <TableHead className="min-w-44">Basis Operasional</TableHead>
              <TableHead className="w-44">Kontak WhatsApp</TableHead>
              <TableHead className="min-w-60">
                Rekening Tujuan Transfer
              </TableHead>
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
                  Memuat data master koordinator lapangan...
                </TableCell>
              </TableRow>
            ) : filteredMasterCoordinators.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={8}
                  className="py-12 text-center text-xs text-muted-foreground"
                >
                  Belum ada master koordinator lapangan yang cocok.
                </TableCell>
              </TableRow>
            ) : (
              filteredMasterCoordinators.map((c) => (
                <TableRow
                  key={c.id}
                  className="hover:bg-slate-50/80 dark:hover:bg-white/5 transition-colors"
                >
                  <TableCell className="font-mono font-bold text-xs text-amber-600 dark:text-amber-400">
                    {c.code}
                  </TableCell>
                  <TableCell>
                    <div className="font-bold text-xs text-foreground flex items-center gap-1.5">
                      {c.name}
                    </div>
                    {c.organizationName && (
                      <div className="text-[11px] text-muted-foreground font-medium flex items-center gap-1 mt-0.5">
                        <Building2 className="w-3 h-3 text-blue-500" />
                        {c.organizationName}
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={
                        c.type === 'ORGANIZATION'
                          ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20 text-[10px]'
                          : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 text-[10px]'
                      }
                    >
                      {c.type === 'ORGANIZATION' ? 'Paguyuban' : 'Personal'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs">
                    <span className="font-semibold text-foreground block">
                      {c.area}
                    </span>
                    {c.address && (
                      <span className="text-[11px] text-muted-foreground line-clamp-1">
                        {c.address}
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-xs">
                    <a
                      href={`https://wa.me/${c.phone.replace(/^0/, '62').replace(/\D/g, '')}`}
                      target="_blank"
                      rel="noreferrer"
                      className="font-mono text-emerald-600 dark:text-emerald-400 hover:underline inline-flex items-center gap-1 font-semibold"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      {c.phone}
                      <ExternalLink className="w-3 h-3 opacity-60" />
                    </a>
                    {c.email && (
                      <div className="text-[11px] text-muted-foreground">
                        {c.email}
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="p-2 rounded-lg bg-amber-500/5 border border-amber-500/20 inline-block min-w-48">
                      <div className="flex items-center gap-1.5 font-bold text-xs text-amber-700 dark:text-amber-300">
                        <Landmark className="w-3.5 h-3.5" />
                        <span>{c.bankName}</span>
                        <span className="font-mono font-semibold tracking-wider text-foreground">
                          {c.bankAccountNumber}
                        </span>
                      </div>
                      <div className="text-[11px] text-muted-foreground font-semibold mt-0.5">
                        A.N. {c.bankAccountHolder}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge
                      className={
                        c.isActive
                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 text-[10px]'
                          : 'bg-zinc-500/10 text-zinc-500 border-zinc-500/20 text-[10px]'
                      }
                    >
                      {c.isActive ? 'Aktif' : 'Non-Aktif'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      {isUpdate && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => onEdit(c)}
                          title="Edit Koordinator"
                        >
                          <Edit className="h-3.5 w-3.5 text-primary" />
                        </Button>
                      )}
                      {isDelete && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-destructive hover:bg-destructive/10"
                          onClick={() => onDelete(c)}
                          title="Hapus Koordinator"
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
