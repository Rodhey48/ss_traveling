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
import { Textarea } from '@/components/ui/textarea';
import { SpjFinanceService } from '@/services/spj-finance.service';
import { Send } from 'lucide-react';
import React, { useState } from 'react';
import { toast } from 'sonner';
import { preventEnterSubmit } from '@/lib/utils';
import { cleanDots, formatNumberWithDots } from '../../utils';

interface AdditionalUjModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  spjId?: string;
  onSuccess: () => void;
}

export default function AdditionalUjModal({
  open,
  onOpenChange,
  spjId,
  onSuccess,
}: AdditionalUjModalProps) {
  const [addReqAmount, setAddReqAmount] = useState('');
  const [addReqReason, setAddReqReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!spjId) return;
    setSubmitting(true);
    try {
      await SpjFinanceService.requestAdditionalUj(spjId, {
        amount: cleanDots(addReqAmount),
        reason: addReqReason,
      });
      toast.success('Permintaan tambahan UJ berhasil diajukan!');
      onOpenChange(false);
      setAddReqAmount('');
      setAddReqReason('');
      onSuccess();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gagal mengajukan tambahan UJ.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md bg-background border border-border/70 rounded-xl shadow-lg">
        <DialogHeader className="pb-2 border-b border-border/50">
          <DialogTitle className="text-base font-semibold flex items-center gap-2 text-foreground">
            <Send className="w-4 h-4 text-primary" /> Pengajuan Tambahan UJ di Perjalanan
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Kru mengajukan transfer tambahan dana operasional di jalan akibat keperluan darurat.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} onKeyDown={preventEnterSubmit} className="space-y-3.5 pt-2">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-foreground">Nominal Tambahan yang Diminta</Label>
            <div className="relative">
              <span className="absolute left-3 top-2.5 text-xs font-semibold text-muted-foreground select-none">Rp</span>
              <Input
                type="text"
                inputMode="numeric"
                value={addReqAmount}
                onChange={(e) => setAddReqAmount(formatNumberWithDots(e.target.value))}
                placeholder="0"
                className="pl-9 h-9 text-xs font-mono font-semibold"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-foreground">Alasan Kebutuhan Tambahan</Label>
            <Textarea
              value={addReqReason}
              onChange={(e) => setAddReqReason(e.target.value)}
              placeholder="Contoh: Rute pengalihan macet, perlu solar tambahan..."
              className="text-xs resize-none h-20"
              required
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-border/50">
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              Batal
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={submitting}
              className="font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              {submitting ? 'Mengirim...' : 'Kirim Pengajuan'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
