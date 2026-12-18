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
import type { BankAccount, CashAccount, SpjPaymentMethod } from '@/types';
import { RotateCcw } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { preventEnterSubmit } from '@/lib/utils';
import { cleanDots, formatNumberWithDots } from '../../utils';

interface ReturnUjModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  spjId?: string;
  defaultAmount?: string | number;
  cashAccounts: CashAccount[];
  bankAccounts: BankAccount[];
  onSuccess: () => void;
}

export default function ReturnUjModal({
  open,
  onOpenChange,
  spjId,
  defaultAmount,
  cashAccounts,
  bankAccounts,
  onSuccess,
}: ReturnUjModalProps) {
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<SpjPaymentMethod>('CASH');
  const [cashAccountId, setCashAccountId] = useState('');
  const [bankAccountId, setBankAccountId] = useState('');
  const [receiptRef, setReceiptRef] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setAmount(formatNumberWithDots(defaultAmount ?? '0'));
    }
  }, [open, defaultAmount]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!spjId) return;

    setLoading(true);
    try {
      await SpjFinanceService.returnUj(spjId, {
        amount: cleanDots(amount),
        paymentMethod,
        cashAccountId: paymentMethod === 'CASH' ? cashAccountId : undefined,
        bankAccountId: paymentMethod === 'BANK_TRANSFER' ? bankAccountId : undefined,
        receiptRef,
        notes,
      });
      toast.success('Pengembalian sisa UJ berhasil dicatat!');
      onOpenChange(false);
      setAmount('');
      setReceiptRef('');
      setNotes('');
      onSuccess();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gagal mencatat pengembalian.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md bg-background border border-border/70 rounded-xl shadow-lg">
        <DialogHeader className="pb-2 border-b border-border/50">
          <DialogTitle className="text-base font-semibold flex items-center gap-2 text-foreground">
            <RotateCcw className="w-4 h-4 text-primary" /> Pengembalian Fisik Sisa UJ ke Kasir
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Sopir menyerahkan sisa uang jalan tunai saat bus tiba kembali di pool.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} onKeyDown={preventEnterSubmit} className="space-y-3.5 pt-2">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-foreground">Nominal Sisa UJ Dikembalikan</Label>
            <div className="relative">
              <span className="absolute left-3 top-2.5 text-xs font-semibold text-muted-foreground select-none">Rp</span>
              <Input
                type="text"
                inputMode="numeric"
                value={amount}
                onChange={(e) => setAmount(formatNumberWithDots(e.target.value))}
                placeholder="0"
                className="pl-9 h-9 text-xs font-mono font-semibold"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-foreground">Metode Penyetoran</Label>
            <Select value={paymentMethod} onValueChange={(val: any) => setPaymentMethod(val)}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="CASH">Tunai ke Kasir Pool</SelectItem>
                <SelectItem value="BANK_TRANSFER">Transfer ke Rekening Perusahaan</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {paymentMethod === 'CASH' ? (
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Akun Kas Penerima</Label>
              <Select value={cashAccountId} onValueChange={setCashAccountId}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue placeholder="Pilih Akun Kas" />
                </SelectTrigger>
                <SelectContent>
                  {cashAccounts.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name} ({c.code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : (
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Rekening Bank Penerima</Label>
              <Select value={bankAccountId} onValueChange={setBankAccountId}>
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
            <Label className="text-xs font-medium text-foreground">Nomor Bukti Kas Masuk (BKM)</Label>
            <Input
              value={receiptRef}
              onChange={(e) => setReceiptRef(e.target.value)}
              placeholder="Misal: BKM/2611/0001"
              className="h-9 text-xs"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-foreground">Catatan</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Keterangan pengembalian sisa UJ..."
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
              disabled={loading}
              className="font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              {loading ? 'Menyimpan...' : 'Catat Pengembalian'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
