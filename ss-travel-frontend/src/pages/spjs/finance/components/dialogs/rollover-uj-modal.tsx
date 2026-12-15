import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { SpjFinanceService } from '@/services/spj-finance.service';
import type { Spj } from '@/types';
import { ArrowRightLeft, CheckCircle2 } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { preventEnterSubmit } from '@/lib/utils';
import { cleanDots, formatNumberWithDots } from '../../utils';

interface RolloverUjModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  spjId?: string;
  currentSpj?: Spj | null;
  defaultAmount?: string | number;
  availableSpjs: Spj[];
  onSuccess: () => void;
}

export default function RolloverUjModal({
  open,
  onOpenChange,
  spjId,
  currentSpj,
  defaultAmount,
  availableSpjs,
  onSuccess,
}: RolloverUjModalProps) {
  const [rolloverTargetSpj, setRolloverTargetSpj] = useState('');
  const [rolloverAmount, setRolloverAmount] = useState('');
  const [rolloverNotes, setRolloverNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Pisahkan SPJ pengganti resmi (tertaut parent_spj_id) vs SPJ lainnya
  const linkedReplacements = useMemo(
    () =>
      availableSpjs.filter(
        (s) =>
          s.parentSpjId === spjId ||
          (currentSpj?.id && s.parentSpjId === currentSpj.id),
      ),
    [availableSpjs, spjId, currentSpj],
  );

  const otherSpjs = useMemo(
    () =>
      availableSpjs.filter(
        (s) =>
          s.parentSpjId !== spjId &&
          (!currentSpj?.id || s.parentSpjId !== currentSpj.id),
      ),
    [availableSpjs, spjId, currentSpj],
  );

  useEffect(() => {
    if (open) {
      if (defaultAmount !== undefined && defaultAmount !== null) {
        setRolloverAmount(formatNumberWithDots(String(defaultAmount)));
      }
      // Otomatis arahkan ke SPJ pengganti resmi yang tertaut jika ada
      const matchedReplacement = availableSpjs.find(
        (s) =>
          s.parentSpjId === spjId ||
          (currentSpj?.id && s.parentSpjId === currentSpj.id),
      );
      if (matchedReplacement) {
        setRolloverTargetSpj(matchedReplacement.id);
        setRolloverNotes(
          `Estafet rollover sisa fisik UJ dari ${currentSpj?.spjNo || 'SPJ Asal'} (${currentSpj?.vehicle?.code || 'Bus Induk'}) ke armada pengganti ${matchedReplacement.spjNo} (${matchedReplacement.vehicle?.code || 'Bus Pengganti'}).`,
        );
      }
    } else {
      setRolloverTargetSpj('');
      setRolloverAmount('');
      setRolloverNotes('');
    }
  }, [open, defaultAmount, availableSpjs, spjId, currentSpj]);

  const selectedTarget = availableSpjs.find((s) => s.id === rolloverTargetSpj);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!spjId || !rolloverTargetSpj) return;
    setSubmitting(true);
    try {
      await SpjFinanceService.rolloverUj(spjId, {
        targetSpjId: rolloverTargetSpj,
        amount: cleanDots(rolloverAmount),
        notes: rolloverNotes,
      });
      toast.success('Sisa saldo UJ berhasil diestafetkan ke SPJ armada pengganti!');
      onOpenChange(false);
      setRolloverAmount('');
      setRolloverTargetSpj('');
      setRolloverNotes('');
      onSuccess();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gagal melakukan estafet UJ.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md bg-background border border-border/70 rounded-xl shadow-lg">
        <DialogHeader className="pb-2 border-b border-border/50">
          <DialogTitle className="text-base font-semibold flex items-center gap-2 text-destructive">
            <ArrowRightLeft className="w-4 h-4" /> Estafet Rollover UJ (Skenario 3 Breakdown)
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Mentransfer sisa fisik saldo amplop UJ dari bus yang rusak ke dokumen SPJ bus pengganti.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} onKeyDown={preventEnterSubmit} className="space-y-3.5 pt-2">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-foreground">Pilih SPJ Armada Pengganti</Label>
            <Select value={rolloverTargetSpj} onValueChange={setRolloverTargetSpj}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder="Pilih SPJ Bus Pengganti" />
              </SelectTrigger>
              <SelectContent>
                {linkedReplacements.length > 0 && (
                  <div className="px-2 py-1.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50/80 dark:bg-emerald-950/40 uppercase tracking-wider rounded-sm">
                    ⭐ Armada Pengganti Resmi (Tertaut Insiden Ini)
                  </div>
                )}
                {linkedReplacements.map((s) => (
                  <SelectItem key={s.id} value={s.id} className="font-semibold text-emerald-800 dark:text-emerald-300">
                    ⭐ {s.spjNo} (Bus {s.vehicle?.code || 'SS-xx'}{s.vehicle?.plateNumber ? ` - ${s.vehicle.plateNumber}` : ''}) [Pengganti Resmi]
                  </SelectItem>
                ))}

                {otherSpjs.length > 0 && (
                  <div className="px-2 py-1.5 text-[10px] font-bold text-muted-foreground uppercase tracking-wider border-t mt-1">
                    SPJ Perjalanan Lainnya
                  </div>
                )}
                {otherSpjs.map((s) => (
                  <SelectItem key={s.id} value={s.id} className="text-muted-foreground">
                    {s.spjNo} (Bus {s.vehicle?.code || 'SS-xx'})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {selectedTarget && (
            <div
              className={`p-2.5 rounded-lg border text-xs flex items-start gap-2 shadow-2xs ${
                selectedTarget.parentSpjId === spjId || (currentSpj?.id && selectedTarget.parentSpjId === currentSpj.id)
                  ? 'border-emerald-200/80 bg-emerald-50/60 text-emerald-950 dark:border-emerald-900/40 dark:bg-emerald-950/20'
                  : 'border-amber-200/80 bg-amber-50/60 text-amber-950 dark:border-amber-900/40 dark:bg-amber-950/20'
              }`}
            >
              <CheckCircle2
                className={`w-4 h-4 mt-0.5 shrink-0 ${
                  selectedTarget.parentSpjId === spjId || (currentSpj?.id && selectedTarget.parentSpjId === currentSpj.id)
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-amber-600 dark:text-amber-400'
                }`}
              />
              <div className="leading-relaxed">
                <span className="font-bold">
                  {selectedTarget.parentSpjId === spjId || (currentSpj?.id && selectedTarget.parentSpjId === currentSpj.id)
                    ? 'Target Pengganti Terverifikasi:'
                    : 'Peringatan Target Manual:'}
                </span>{' '}
                {selectedTarget.spjNo} (Bus {selectedTarget.vehicle?.code} - {selectedTarget.vehicle?.plateNumber}).
                {selectedTarget.parentSpjId === spjId || (currentSpj?.id && selectedTarget.parentSpjId === currentSpj.id)
                  ? ' Saldo UJ akan diestafetkan secara zero-sum ke armada ini.'
                  : ' Dokumen ini tidak memiliki tautan parent_spj_id ke SPJ saat ini.'}
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-foreground">Nominal Sisa UJ Diestafetkan</Label>
            <div className="relative">
              <span className="absolute left-3 top-2.5 text-xs font-semibold text-muted-foreground select-none">Rp</span>
              <Input
                type="text"
                inputMode="numeric"
                value={rolloverAmount}
                onChange={(e) => setRolloverAmount(formatNumberWithDots(e.target.value))}
                placeholder="0"
                className="pl-9 h-9 text-xs font-mono font-semibold"
                required
              />
            </div>
            <p className="text-[11px] text-muted-foreground">
              Nominal default otomatis mengambil sisa saldo riil di amplop kas supir (Rp 2.000.000).
            </p>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-foreground">Catatan Serah Terima Fisik</Label>
            <Textarea
              value={rolloverNotes}
              onChange={(e) => setRolloverNotes(e.target.value)}
              placeholder="Contoh: Serah terima fisik sisa uang solar di KM 214 Tol Cipali..."
              className="text-xs resize-none h-16"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-border/50">
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              Batal
            </Button>
            <Button
              type="submit"
              size="sm"
              variant="destructive"
              disabled={submitting}
              className="font-semibold"
            >
              {submitting ? 'Memproses...' : 'Eksekusi Estafet UJ'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
