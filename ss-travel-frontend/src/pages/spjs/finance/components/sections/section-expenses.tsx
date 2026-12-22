import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { SpjExpense } from '@/types';
import { Fuel, Lock, PlusCircle, Receipt, Trash2 } from 'lucide-react';
import { formatRupiah } from '../../utils';

interface SectionExpensesProps {
  expenses: SpjExpense[];
  canDisburseUj: boolean;
  isTripInProgress?: boolean;
  financialStatus?: string;
  totalExpensesAmount: number;
  totalFuelLiters: number;
  totalCoordinationFee: number;
  totalCoordinationTickets: number;
  onOpenExpenseForm: () => void;
  onVerifyExpense: (id: string, status: 'APPROVED' | 'REJECTED') => void;
  onDeleteExpense: (id: string) => void;
}

export default function SectionExpenses({
  expenses,
  canDisburseUj,
  financialStatus,
  totalExpensesAmount,
  totalFuelLiters,
  totalCoordinationFee,
  totalCoordinationTickets,
  onOpenExpenseForm,
  onVerifyExpense,
  onDeleteExpense,
}: SectionExpensesProps) {
  const isSettled = financialStatus === 'SETTLED';
  const isLocked = financialStatus === 'UNDER_REVIEW' || isSettled;
  return (
    <div className="space-y-3 pt-6">
      {/* Header Utama & Toolbar Tombol Aksi */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-1 border-b border-border/40">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h3 className="text-base font-bold text-foreground flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <Receipt className="w-4 h-4" />
            </span>
            2. Biaya Operasional SPJ
          </h3>
          <Badge variant="outline" className="text-[11px] text-muted-foreground font-semibold">
            {expenses.length} Nota Tercatat
          </Badge>
        </div>

        {canDisburseUj && (
          <div className="w-full sm:w-auto shrink-0">
            <Button
              size="sm"
              disabled={isLocked}
              onClick={onOpenExpenseForm}
              title={
                isLocked
                  ? financialStatus === 'UNDER_REVIEW'
                    ? 'Keuangan SPJ sedang dikunci untuk pemeriksaan Kasir Pool (UNDER_REVIEW). Buka kunci untuk revisi.'
                    : 'SPJ telah selesai direkonsiliasi (SETTLED). Pencatatan biaya operasional dikunci.'
                  : 'Catat nota fisik pengeluaran operasional (BBM, Tol, Retribusi, dll)'
              }
              className="h-8.5 text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white shadow-xs gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed justify-center w-full sm:w-auto"
            >
              <PlusCircle className="w-3.5 h-3.5 shrink-0" /> + Catat Pengeluaran
            </Button>
          </div>
        )}
      </div>

      {/* Sub-bar Ringkasan Nilai Biaya & Solar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-2.5 rounded-lg bg-slate-50/80 dark:bg-zinc-900/50 border border-slate-200/60 dark:border-white/5">
        <div className="flex items-center gap-1.5 flex-wrap">
          <Badge variant="outline" className="font-mono text-[11px] bg-amber-50/70 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-800 font-bold">
            Total Biaya: {formatRupiah(totalExpensesAmount)}
          </Badge>
          {totalFuelLiters > 0 && (
            <Badge variant="outline" className="font-mono text-[11px] bg-blue-50/70 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-800 font-semibold">
              ⛽ Solar: {totalFuelLiters} L
            </Badge>
          )}
          {totalCoordinationFee > 0 && (
            <Badge variant="outline" className="font-mono text-[11px] bg-indigo-50/70 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-300 border-indigo-300 dark:border-indigo-800 font-semibold">
              🤝 Koordinasi: {formatRupiah(totalCoordinationFee)} ({totalCoordinationTickets} Pax)
            </Badge>
          )}
        </div>

        <p className="text-xs text-muted-foreground flex items-center gap-1.5 flex-wrap">
          <span>Seluruh bukti sah nota fisik BBM solar (liter + odometer), tol Trans-Jawa, dan retribusi.</span>
        </p>
      </div>

      <div className="border border-slate-200/80 dark:border-white/10 rounded-xl overflow-hidden bg-background">
        <Table>
          <TableHeader className="bg-slate-50 dark:bg-zinc-900/60">
            <TableRow>
              <TableHead className="text-xs font-semibold">Tanggal</TableHead>
              <TableHead className="text-xs font-semibold">Kategori</TableHead>
              <TableHead className="text-xs font-semibold">Sumber Dana</TableHead>
              <TableHead className="text-xs font-semibold">Rincian Nota (BBM / SPBU / Ref)</TableHead>
              <TableHead className="text-xs font-semibold text-right">Nominal</TableHead>
              <TableHead className="text-xs font-semibold">Status</TableHead>
              {canDisburseUj && <TableHead className="text-xs font-semibold text-right">Aksi</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {expenses.length === 0 ? (
              <TableRow>
                <TableCell colSpan={canDisburseUj ? 7 : 6} className="text-center py-8 text-xs text-muted-foreground">
                  Belum ada nota pengeluaran operasional yang dicatat pada SPJ ini.
                </TableCell>
              </TableRow>
            ) : (
              expenses.map((exp) => (
                <TableRow key={exp.id} className="hover:bg-muted/20">
                  <TableCell className="text-xs font-mono">{new Date(exp.expenseDate).toLocaleDateString('id-ID')}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-[10px] font-mono">
                      {exp.expenseType}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs">
                    <Badge variant="secondary" className="text-[10px]">
                      {exp.paymentSource}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs">
                    {exp.expenseType === 'FUEL' ? (
                      <div className="space-y-0.5">
                        <div className="font-semibold flex items-center gap-1 text-foreground">
                          <Fuel className="w-3 h-3 text-muted-foreground" />
                          {exp.fuelLiters} Liter • Odo: {exp.odometerKm || '-'} KM
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          {exp.fuelStation || 'SPBU Tol'} • No: {exp.receiptNumber || '-'}
                        </div>
                      </div>
                    ) : (
                      <div>
                        <div className="font-medium text-foreground">{exp.receiptNumber || 'Tanpa No Struk'}</div>
                        <div className="text-[11px] text-muted-foreground">{exp.notes || '-'}</div>
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="text-xs font-mono font-bold text-right text-foreground">{formatRupiah(exp.amount)}</TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        exp.status === 'APPROVED' ? 'default' : exp.status === 'REJECTED' ? 'destructive' : 'secondary'
                      }
                      className="text-[10px]"
                    >
                      {exp.status}
                    </Badge>
                  </TableCell>
                  {canDisburseUj && (
                    <TableCell className="text-right space-x-1">
                      {exp.status === 'PENDING' && !isLocked && (
                        <Button
                          size="sm"
                          onClick={() => onVerifyExpense(exp.id, 'APPROVED')}
                          className="h-7 text-[11px] font-semibold"
                          title="Verifikasi nota fisik pengeluaran operasional"
                          aria-label="Verifikasi nota fisik pengeluaran operasional"
                        >
                          Verifikasi
                        </Button>
                      )}
                      {!isLocked && exp.status !== 'APPROVED' && !(exp as any).journalId ? (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => onDeleteExpense(exp.id)}
                          className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                          title="Hapus Pengeluaran"
                          aria-label="Hapus Pengeluaran"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      ) : (exp as any).journalId || exp.status === 'APPROVED' ? (
                        <span
                          className="text-[11px] font-mono text-muted-foreground inline-flex items-center gap-1 justify-end font-medium"
                          title={
                            (exp as any).journalId
                              ? 'Terkunci: Jurnal GL telah terbentuk.'
                              : 'Terkunci: Pengeluaran telah diverifikasi.'
                          }
                        >
                          <Lock className="w-3.5 h-3.5 text-muted-foreground" /> Terkunci
                        </span>
                      ) : null}
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
