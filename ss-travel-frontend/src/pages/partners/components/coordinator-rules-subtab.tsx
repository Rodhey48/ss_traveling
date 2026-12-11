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
import type { CoordinatorFeeRule } from '@/types';
import { Edit, RotateCcw, Trash2 } from 'lucide-react';
import React from 'react';
import { formatCurrency } from '../utils';

interface CoordinatorRulesSubtabProps {
  loading: boolean;
  coordOriginFilter: string;
  setCoordOriginFilter: (val: string) => void;
  coordDestinationFilter: string;
  setCoordDestinationFilter: (val: string) => void;
  coordStatusFilter: 'ALL' | 'ACTIVE' | 'INACTIVE';
  setCoordStatusFilter: (val: 'ALL' | 'ACTIVE' | 'INACTIVE') => void;
  isCoordFilterActive: boolean;
  handleResetCoordFilters: () => void;
  filteredCoordinators: CoordinatorFeeRule[];
  isUpdate: boolean;
  isDelete: boolean;
  onEdit: (rule: CoordinatorFeeRule) => void;
  onDelete: (rule: CoordinatorFeeRule) => void;
}

export const CoordinatorRulesSubtab: React.FC<CoordinatorRulesSubtabProps> = ({
  loading,
  coordOriginFilter,
  setCoordOriginFilter,
  coordDestinationFilter,
  setCoordDestinationFilter,
  coordStatusFilter,
  setCoordStatusFilter,
  isCoordFilterActive,
  handleResetCoordFilters,
  filteredCoordinators,
  isUpdate,
  isDelete,
  onEdit,
  onDelete,
}) => {
  return (
    <div className="space-y-4">
      {/* Toolbar Multi-Filter Rules */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md p-3.5 rounded-xl border border-slate-200/80 dark:border-white/10 shadow-xs">
        <div className="flex flex-wrap items-center gap-2.5">
          <Input
            placeholder="Asal (Origin)"
            value={coordOriginFilter}
            onChange={(e) => setCoordOriginFilter(e.target.value)}
            className="w-full sm:w-32 h-8.5 text-xs uppercase"
          />
          <span className="text-xs text-muted-foreground px-1">&rarr;</span>
          <Input
            placeholder="Tujuan (Destination)"
            value={coordDestinationFilter}
            onChange={(e) => setCoordDestinationFilter(e.target.value)}
            className="w-full sm:w-32 h-8.5 text-xs uppercase"
          />

          <Select
            value={coordStatusFilter}
            onValueChange={(val: 'ALL' | 'ACTIVE' | 'INACTIVE') =>
              setCoordStatusFilter(val)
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

          {isCoordFilterActive && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleResetCoordFilters}
              className="h-8.5 px-2.5 text-xs text-muted-foreground hover:text-foreground gap-1.5"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </Button>
          )}
        </div>

        <div className="text-xs text-muted-foreground font-medium">
          Menampilkan{' '}
          <strong className="text-foreground">
            {filteredCoordinators.length}
          </strong>{' '}
          aturan tarif rute
        </div>
      </div>

      <Card className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs overflow-hidden">
        <Table>
          <TableHeader className="bg-slate-50/80 dark:bg-white/5">
            <TableRow className="border-b border-slate-200/80 dark:border-white/10">
              <TableHead className="min-w-48">
                Rute Trayek (Asal &rarr; Tujuan)
              </TableHead>
              <TableHead className="min-w-56">Master Rute</TableHead>
              <TableHead className="min-w-64">
                Koordinator Lapangan Penerima
              </TableHead>
              <TableHead className="text-right w-40">
                Besaran Fee / Pax
              </TableHead>
              <TableHead className="w-24 text-center">Status</TableHead>
              <TableHead className="text-right w-20">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="divide-y divide-slate-100 dark:divide-white/5">
            {loading ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="text-center py-10 text-xs text-muted-foreground"
                >
                  Memuat aturan tarif fee korlap...
                </TableCell>
              </TableRow>
            ) : filteredCoordinators.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="py-12 text-center text-xs text-muted-foreground"
                >
                  Tidak ada aturan tarif yang cocok.
                </TableCell>
              </TableRow>
            ) : (
              filteredCoordinators.map((f) => {
                const kor = f.coordinator;
                return (
                  <TableRow
                    key={f.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-white/5 transition-colors"
                  >
                    <TableCell className="font-bold text-xs text-foreground">
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-white/10 px-2.5 py-1 rounded-md text-xs font-mono font-bold">
                          <span className="text-primary">{f.origin}</span>
                          <span className="text-muted-foreground">&rarr;</span>
                          <span className="text-primary">{f.destination}</span>
                        </div>
                        {f.origin === 'ALL' && f.destination === 'ALL' && (
                          <Badge
                            variant="outline"
                            className="text-[10px] text-amber-600 dark:text-amber-400 border-amber-300"
                          >
                            Global Fallback
                          </Badge>
                        )}
                      </div>
                    </TableCell>

                    <TableCell className="text-xs">
                      {f.route ? (
                        <div>
                          <span className="font-semibold text-foreground font-mono">
                            [{f.route.code}]
                          </span>{' '}
                          <span>{f.route.name}</span>
                        </div>
                      ) : (
                        <span className="text-muted-foreground text-[11px] italic">
                          Rute Manual (ALL)
                        </span>
                      )}
                    </TableCell>

                    <TableCell className="text-xs">
                      {kor ? (
                        <div>
                          <div className="font-bold text-foreground flex items-center gap-1.5">
                            <span className="text-amber-600 font-mono">
                              [{kor.code}]
                            </span>{' '}
                            {kor.name}
                          </div>
                          <div className="text-[11px] text-muted-foreground font-mono mt-0.5">
                            🏦 {kor.bankName} - {kor.bankAccountNumber} (A.N.{' '}
                            {kor.bankAccountHolder})
                          </div>
                        </div>
                      ) : f.coordinatorUser ? (
                        <div className="font-bold text-foreground">
                          👤 {f.coordinatorUser.name}
                        </div>
                      ) : (
                        <span className="text-muted-foreground italic text-[11px]">
                          Umum (Berlaku Semua SPJ)
                        </span>
                      )}
                    </TableCell>

                    <TableCell className="text-right font-mono font-bold text-sm text-emerald-600 dark:text-emerald-400">
                      {formatCurrency(f.feePerPax)}
                    </TableCell>

                    <TableCell className="text-center">
                      <Badge
                        className={
                          f.isActive
                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 text-[10px]'
                            : 'bg-zinc-500/10 text-zinc-500 border-zinc-500/20 text-[10px]'
                        }
                      >
                        {f.isActive ? 'Aktif' : 'Non-Aktif'}
                      </Badge>
                    </TableCell>

                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        {isUpdate && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => onEdit(f)}
                            title="Edit Aturan Fee"
                          >
                            <Edit className="h-3.5 w-3.5 text-primary" />
                          </Button>
                        )}
                        {isDelete && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-destructive hover:bg-destructive/10"
                            onClick={() => onDelete(f)}
                            title="Hapus Aturan Fee"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
};
