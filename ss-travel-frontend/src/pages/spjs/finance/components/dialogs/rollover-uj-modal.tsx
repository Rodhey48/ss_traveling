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
import { ArrowRightLeft } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { cleanDots, formatNumberWithDots } from '../../utils';

interface RolloverUjModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  spjId?: string;
  defaultAmount?: string | number;
  availableSpjs: Spj[];
  onSuccess: () => void;
}

export default function RolloverUjModal({
  open,
  onOpenChange,
  spjId,
  defaultAmount,
  availableSpjs,
  onSuccess,
}: RolloverUjModalProps) {
  const [rolloverTargetSpj, setRolloverTargetSpj] = useState('');
  const [rolloverAmount, setRolloverAmount] = useState('');
  const [rolloverNotes, setRolloverNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      if (defaultAmount) {
        setRolloverAmount(formatNumberWithDots(String(defaultAmount)));
      }
    } else {
      setRolloverTargetSpj('');
      setRolloverAmount('');
      setRolloverNotes('');
    }
  }, [open, defaultAmount]);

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
        <form onSubmit={handleSubmit} className="space-y-3.5 pt-2">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-foreground">Pilih SPJ Armada Pengganti</Label>
            <Select value={rolloverTargetSpj} onValueChange={setRolloverTargetSpj}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder="Pilih SPJ Bus Pengganti" />
              </SelectTrigger>
              <SelectContent>
                {availableSpjs.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.spjNo} (Bus {s.vehicle?.code || 'SS-xx'})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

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
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-foreground">Catatan Serah Terima Fisik</Label>
            <Textarea
              value={rolloverNotes}
              onChange={(e) => setRolloverNotes(e.target.value)}
              placeholder="Contoh: Serah terima sisa uang solar di KM 102 Tol Cipali..."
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
