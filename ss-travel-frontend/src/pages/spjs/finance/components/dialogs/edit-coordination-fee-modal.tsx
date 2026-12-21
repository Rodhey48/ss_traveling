import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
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
import { CoordinationFeeService } from '@/services/coordination-fee.service';
import type { Coordinator, SpjCoordinationFee } from '@/types';
import { Coins, UserCheck } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { preventEnterSubmit } from '@/lib/utils';
import { cleanDots, formatNumberWithDots, formatRupiah } from '../../utils';

interface EditCoordinationFeeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  fee: SpjCoordinationFee | null;
  coordinatorsList: Coordinator[];
  onSuccess: () => void;
}

export default function EditCoordinationFeeModal({
  open,
  onOpenChange,
  fee,
  coordinatorsList,
  onSuccess,
}: EditCoordinationFeeModalProps) {
  const [selectedCoordinatorId, setSelectedCoordinatorId] = useState('');
  const [ticketCount, setTicketCount] = useState<number | string>(0);
  const [feePerPax, setFeePerPax] = useState('10.000');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open && fee) {
      setSelectedCoordinatorId(fee.coordinatorId || '');
      setTicketCount(fee.ticketCount || 0);
      setFeePerPax(formatNumberWithDots(fee.feePerPax || 10000));
      setNotes(fee.notes || '');
    }
  }, [open, fee]);

  const numPax = Math.max(0, Number(ticketCount) || 0);
  const numRate = Math.max(0, Number(cleanDots(feePerPax)) || 0);
  const calculatedTotal = numPax * numRate;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fee) return;

    if (!selectedCoordinatorId) {
      toast.error('Pilih koordinator lapangan penerima fee.');
      return;
    }

    setSubmitting(true);
    try {
      await CoordinationFeeService.updateFee(fee.id, {
        coordinatorId: selectedCoordinatorId,
        ticketCount: numPax,
        feePerPax: numRate,
        notes: notes.trim(),
      });
      toast.success('Kewajiban uang koordinasi lapangan berhasil diperbarui!');
      onOpenChange(false);
      onSuccess();
    } catch (err: any) {
      toast.error(
        err.response?.data?.message || 'Gagal memperbarui uang koordinasi.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md bg-background border border-border/70 rounded-2xl shadow-xl p-0 overflow-hidden">
        <DialogHeader className="p-5 pb-3 border-b border-border/50 bg-muted/20">
          <DialogTitle className="text-base font-bold flex items-center gap-2 text-foreground">
            <span className="p-1.5 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <Coins className="w-4 h-4" />
            </span>
            Sesuaikan Uang Koordinasi Lapangan
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Rute: <strong className="text-foreground">{fee?.origin} ➔ {fee?.destination}</strong>
            {fee?.spjLeg && (
              <span className="block text-[11px] text-muted-foreground mt-0.5">
                Leg: {fee.spjLeg.origin} ➔ {fee.spjLeg.destination}
              </span>
            )}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} onKeyDown={preventEnterSubmit} className="p-5 space-y-4">
          {/* Pilihan Koordinator Lapangan */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-amber-600" />
              Koordinator Lapangan Penerima <span className="text-destructive">*</span>
            </Label>
            <Select
              value={selectedCoordinatorId}
              onValueChange={setSelectedCoordinatorId}
            >
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder="Pilih Koordinator Wilayah..." />
              </SelectTrigger>
              <SelectContent>
                {coordinatorsList.map((c) => (
                  <SelectItem key={c.id} value={c.id} className="text-xs">
                    <span className="font-semibold font-mono text-[11px]">[{c.code}]</span>{' '}
                    <span>{c.name}</span>
                    {c.organizationName && (
                      <span className="text-muted-foreground text-[10px]"> — {c.organizationName}</span>
                    )}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selectedCoordinatorId && (
              <div className="text-[11px] text-muted-foreground font-mono bg-muted/30 p-2 rounded-md border border-border/50">
                {(() => {
                  const curr = coordinatorsList.find((c) => c.id === selectedCoordinatorId);
                  if (!curr) return null;
                  return (
                    <div className="space-y-0.5">
                      <div>Wilayah: <span className="text-foreground font-medium">{curr.area || '-'}</span></div>
                      {curr.bankName && (
                        <div>Rekening: <span className="text-foreground font-medium">{curr.bankName} - {curr.bankAccountNumber} ({curr.bankAccountHolder})</span></div>
                      )}
                    </div>
                  );
                })()}
              </div>
            )}
          </div>

          {/* Grid Tarif & Pax */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                Jumlah Tiket Terhitung (Pax)
              </Label>
              <Input
                type="number"
                min="0"
                value={ticketCount}
                onChange={(e) => setTicketCount(e.target.value)}
                className="h-9 text-xs font-mono font-semibold"
                placeholder="0"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                Tarif Koordinasi / Pax (Rp)
              </Label>
              <Input
                type="text"
                value={feePerPax}
                onChange={(e) => setFeePerPax(formatNumberWithDots(cleanDots(e.target.value)))}
                className="h-9 text-xs font-mono font-semibold"
                placeholder="10.000"
                required
              />
            </div>
          </div>

          {/* Total Beban Realtime Preview */}
          <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-amber-900 dark:text-amber-200 block">
                Total Beban Operasional (Akun 52105):
              </span>
              <span className="text-[11px] text-muted-foreground font-mono">
                {numPax} Pax × {formatRupiah(numRate)}
              </span>
            </div>
            <Badge variant="outline" className="font-mono text-sm font-bold bg-background text-amber-700 dark:text-amber-300 border-amber-500/30">
              {formatRupiah(calculatedTotal)}
            </Badge>
          </div>

          {/* Catatan Operasional */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">
              Catatan Penyesuaian (Opsional)
            </Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Contoh: Penyesuaian koordinator kepulangan jalur timur..."
              className="text-xs min-h-[60px] resize-none"
            />
          </div>

          <DialogFooter className="pt-2 flex items-center justify-end gap-2 border-t border-border/40">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
              className="h-8 text-xs"
            >
              Batal
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={submitting}
              className="h-8 text-xs bg-amber-600 hover:bg-amber-700 text-white font-medium gap-1.5"
            >
              {submitting ? 'Menyimpan...' : 'Simpan Perubahan'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
