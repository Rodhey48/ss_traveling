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
import { CoordinationFeeService } from '@/services/coordination-fee.service';
import type { Coordinator, CoordinatorFeeRule } from '@/types';
import { ShieldAlert } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { preventEnterSubmit } from '@/lib/utils';

interface EditRuleModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  rule: CoordinatorFeeRule | null;
  availableCoordinators: Coordinator[];
  onSuccess: () => void;
}

export const EditRuleModal: React.FC<EditRuleModalProps> = ({
  open,
  onOpenChange,
  rule,
  availableCoordinators,
  onSuccess,
}) => {
  const [inputRuleFeePerPax, setInputRuleFeePerPax] = useState('10000');
  const [inputRuleCoordinatorId, setInputRuleCoordinatorId] = useState<string>('NONE');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (rule) {
      setInputRuleFeePerPax(String(rule.feePerPax));
      setInputRuleCoordinatorId(rule.coordinatorId || 'NONE');
    }
  }, [rule]);

  const handleUpdateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rule) return;
    setSubmitting(true);
    try {
      await CoordinationFeeService.updateRule(rule.id, {
        feePerPax: inputRuleFeePerPax,
        coordinatorId:
          inputRuleCoordinatorId === 'NONE'
            ? undefined
            : inputRuleCoordinatorId,
      });
      toast.success('Aturan tarif koordinasi berhasil diperbarui!');
      onOpenChange(false);
      onSuccess();
    } catch {
      toast.error('Gagal memperbarui tarif koordinasi.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md bg-background border border-border/70 rounded-2xl shadow-xl p-5">
        <DialogHeader className="pb-3 border-b border-border/50">
          <DialogTitle className="text-base font-bold flex items-center gap-2 text-foreground">
            <ShieldAlert className="w-5 h-5 text-amber-600" />
            Edit Aturan Rute {rule?.origin} &rarr; {rule?.destination}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Ubah tarif rupiah per tiket dan tentukan koordinator lapangan
            penerima fee rute ini.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleUpdateRule} onKeyDown={preventEnterSubmit} className="pt-3 space-y-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">
              Koordinator Lapangan Penerima Transfer
            </Label>
            <Select
              value={inputRuleCoordinatorId}
              onValueChange={setInputRuleCoordinatorId}
            >
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder="Pilih Koordinator" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem
                  value="NONE"
                  className="text-xs text-muted-foreground"
                >
                  -- Tanpa Koordinator Spesifik (Umum) --
                </SelectItem>
                {availableCoordinators.map((c) => (
                  <SelectItem key={c.id} value={c.id} className="text-xs">
                    [{c.code}] {c.name}{' '}
                    {c.organizationName ? `(${c.organizationName})` : ''} -{' '}
                    {c.bankName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">
              Tarif Koordinasi per Tiket (Rp){' '}
              <span className="text-destructive">*</span>
            </Label>
            <div className="relative">
              <span className="absolute left-3 top-2.5 text-xs font-semibold text-muted-foreground select-none">
                Rp
              </span>
              <Input
                type="number"
                min="0"
                step="500"
                value={inputRuleFeePerPax}
                onChange={(e) => setInputRuleFeePerPax(e.target.value)}
                className="pl-9 h-9 text-xs font-mono font-bold"
                required
              />
            </div>
            <p className="text-[11px] text-muted-foreground">
              Standar SS Travelink: Rp 10.000 / pax penumpang terdaftar.
            </p>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-border/50">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
            >
              Batal
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={submitting}
              className="font-semibold bg-amber-600 hover:bg-amber-700 text-white"
            >
              {submitting ? 'Menyimpan...' : 'Simpan Perubahan'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
