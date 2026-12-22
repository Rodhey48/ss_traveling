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
import type { BankAccount, CrewMealPayment, SpjPaymentMethod } from '@/types';
import { CreditCard } from 'lucide-react';
import React, { useState } from 'react';
import { toast } from 'sonner';
import { preventEnterSubmit } from '@/lib/utils';
import { formatRupiah, formatCrewPaymentNotes } from '../../utils';

interface EarlyPayoutModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  payment: CrewMealPayment | null;
  bankAccounts: BankAccount[];
  onSuccess: () => void;
}

export default function EarlyPayoutModal({
  open,
  onOpenChange,
  payment,
  bankAccounts,
  onSuccess,
}: EarlyPayoutModalProps) {
  const [earlyPayoutMethod, setEarlyPayoutMethod] = useState<SpjPaymentMethod>('BANK_TRANSFER');
  const [earlyPayoutBankAcc, setEarlyPayoutBankAcc] = useState('');
  const [earlyPayoutRef, setEarlyPayoutRef] = useState('');
  const [earlyPayoutNotes, setEarlyPayoutNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const resetForm = () => {
    setEarlyPayoutMethod('BANK_TRANSFER');
    setEarlyPayoutBankAcc('');
    setEarlyPayoutRef('');
    setEarlyPayoutNotes('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payment) return;
    setSubmitting(true);
    try {
      await SpjFinanceService.disburseEarlyPayment(payment.id, {
        paymentMethod: earlyPayoutMethod,
        bankAccountId: earlyPayoutMethod === 'BANK_TRANSFER' ? earlyPayoutBankAcc : undefined,
        receiptRef: earlyPayoutRef,
        notes: earlyPayoutNotes,
      });
      toast.success('Pencairan kompensasi di muka (Early Payout) berhasil dicatat!');
      onOpenChange(false);
      resetForm();
      onSuccess();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gagal mencairkan kompensasi di muka.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md bg-background border border-border/70 rounded-xl shadow-lg">
        <DialogHeader className="pb-2 border-b border-border/50">
          <DialogTitle className="text-base font-semibold flex items-center gap-2 text-foreground">
            <CreditCard className="w-4 h-4 text-primary" /> Transfer Kompensasi di Muka (Early Payout)
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Mencairkan hak kompensasi kru via transfer bank langsung ke rekening supir/keluarga di perjalanan.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} onKeyDown={preventEnterSubmit} className="space-y-3.5 pt-2">
          <div className="p-3 bg-muted/25 rounded-lg space-y-1 text-xs border border-border/50">
            <div>
              <strong className="text-foreground">Penerima:</strong>{' '}
              <span className="text-muted-foreground">{payment?.crew?.name}</span>
            </div>
            <div>
              <strong className="text-foreground">Kategori:</strong>{' '}
              <span className="text-muted-foreground">{payment?.paymentCategory}</span>
            </div>
            {payment?.notes && (
              <div>
                <strong className="text-foreground">Keterangan:</strong>{' '}
                <span className="text-muted-foreground">{formatCrewPaymentNotes(payment.notes)}</span>
              </div>
            )}
            <div className="font-mono font-bold text-sm text-foreground pt-0.5">
              Nominal: {formatRupiah(payment?.amount)}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-foreground">Metode Pencairan</Label>
            <Select value={earlyPayoutMethod} onValueChange={(val: any) => setEarlyPayoutMethod(val)}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="BANK_TRANSFER">Transfer Bank</SelectItem>
                <SelectItem value="CASH">Tunai Kas Kantor</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {earlyPayoutMethod === 'BANK_TRANSFER' && (
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Rekening Bank Sumber Perusahaan</Label>
              <Select value={earlyPayoutBankAcc} onValueChange={setEarlyPayoutBankAcc}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue placeholder="Pilih Rekening Bank" />
                </SelectTrigger>
                <SelectContent>
                  {bankAccounts.map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.bankName} - {b.accountNumber} ({b.accountName})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-foreground">Nomor Referensi Transfer Bank</Label>
            <Input
              value={earlyPayoutRef}
              onChange={(e) => setEarlyPayoutRef(e.target.value)}
              placeholder="Misal: TRF-BCA-88772"
              className="h-9 text-xs font-mono"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-foreground">Catatan</Label>
            <Textarea
              value={earlyPayoutNotes}
              onChange={(e) => setEarlyPayoutNotes(e.target.value)}
              placeholder="Contoh: Transfer uang nafkah keluarga driver di jalan..."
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
              disabled={submitting}
              className="font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              {submitting ? 'Menyimpan...' : 'Konfirmasi Transfer'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
