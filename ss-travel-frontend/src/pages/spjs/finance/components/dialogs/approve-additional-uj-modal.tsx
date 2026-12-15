import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Building2, Wallet, CheckCircle2 } from 'lucide-react';
import type { BankAccount, CashAccount, SpjPaymentMethod, SpjUjAdditionalRequest } from '@/types';
import { formatRupiah } from '../../utils';
import { toast } from 'sonner';
import { preventEnterSubmit } from '@/lib/utils';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  request: SpjUjAdditionalRequest | null;
  bankAccounts: BankAccount[];
  cashAccounts: CashAccount[];
  isSubmitting: boolean;
  onConfirm: (payload: {
    paymentMethod: SpjPaymentMethod;
    bankAccountId?: string;
    cashAccountId?: string;
    receiptRef?: string;
  }) => void;
}

export default function ApproveAdditionalUjModal({
  open,
  onOpenChange,
  request,
  bankAccounts,
  cashAccounts,
  isSubmitting,
  onConfirm,
}: Props) {
  const [paymentMethod, setPaymentMethod] = useState<SpjPaymentMethod>('BANK_TRANSFER');
  const [selectedBankId, setSelectedBankId] = useState<string>('');
  const [selectedCashId, setSelectedCashId] = useState<string>('');
  const [receiptRef, setReceiptRef] = useState<string>('');

  useEffect(() => {
    if (open) {
      setPaymentMethod('BANK_TRANSFER');
      setSelectedBankId('');
      setSelectedCashId('');
      setReceiptRef('');
    }
  }, [open]);

  if (!request) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (paymentMethod === 'BANK_TRANSFER' && !selectedBankId) {
      toast.error('Pilih rekening bank sumber dana transfer.');
      return;
    }
    if (paymentMethod === 'CASH' && !selectedCashId) {
      toast.error('Pilih kas operasional sumber pencairan tunai.');
      return;
    }

    onConfirm({
      paymentMethod,
      bankAccountId: paymentMethod === 'BANK_TRANSFER' ? selectedBankId : undefined,
      cashAccountId: paymentMethod === 'CASH' ? selectedCashId : undefined,
      receiptRef: receiptRef.trim() || undefined,
    });
  };

  const isSubmitDisabled =
    isSubmitting ||
    (paymentMethod === 'BANK_TRANSFER' && !selectedBankId) ||
    (paymentMethod === 'CASH' && !selectedCashId);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md w-full p-6">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-bold text-foreground">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            Persetujuan &amp; Sumber Dana Tambahan UJ
          </DialogTitle>
          <p className="text-xs text-muted-foreground">
            Pilih secara sadar rekening bank atau kas operasional yang digunakan untuk mencairkan dana tambahan.
          </p>
        </DialogHeader>

        <form onSubmit={handleSubmit} onKeyDown={preventEnterSubmit} className="space-y-4 pt-2">
          {/* Ringkasan Pengajuan */}
          <div className="p-3 bg-muted/40 rounded-xl border border-border/60 space-y-1.5 text-xs">
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Nominal Pengajuan:</span>
              <span className="text-sm font-mono font-bold text-emerald-700 dark:text-emerald-400">
                {formatRupiah(request.amount)}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground">Alasan:</span>{' '}
              <span className="font-medium text-foreground">{request.reason}</span>
            </div>
          </div>

          {/* Pemilihan Metode Pencairan */}
          <div>
            <Label className="text-xs font-semibold text-foreground">Metode Pencairan</Label>
            <div className="grid grid-cols-2 gap-2 mt-1.5">
              <button
                type="button"
                onClick={() => setPaymentMethod('BANK_TRANSFER')}
                className={`p-2.5 rounded-xl border text-left flex items-center gap-2 transition-all ${
                  paymentMethod === 'BANK_TRANSFER'
                    ? 'border-indigo-600 bg-indigo-50/70 text-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-200 ring-2 ring-indigo-500/20'
                    : 'border-border bg-background text-muted-foreground hover:bg-muted/50'
                }`}
              >
                <Building2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <div>
                  <div className="text-xs font-bold">Transfer Bank</div>
                  <div className="text-[10px] text-muted-foreground">Rekening Korporat</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('CASH')}
                className={`p-2.5 rounded-xl border text-left flex items-center gap-2 transition-all ${
                  paymentMethod === 'CASH'
                    ? 'border-indigo-600 bg-indigo-50/70 text-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-200 ring-2 ring-indigo-500/20'
                    : 'border-border bg-background text-muted-foreground hover:bg-muted/50'
                }`}
              >
                <Wallet className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <div>
                  <div className="text-xs font-bold">Kas Tunai Pool</div>
                  <div className="text-[10px] text-muted-foreground">Laci Kasir</div>
                </div>
              </button>
            </div>
          </div>

          {/* Dropdown Akun Sumber */}
          {paymentMethod === 'BANK_TRANSFER' ? (
            <div>
              <Label className="text-xs font-semibold text-foreground">
                Rekening Bank Sumber Dana <span className="text-red-500">*</span>
              </Label>
              <select
                className="mt-1 w-full h-9 px-3 rounded-lg border border-border bg-background text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                value={selectedBankId}
                onChange={(e) => setSelectedBankId(e.target.value)}
                required
              >
                <option value="">-- Pilih Rekening Bank Sumber Dana --</option>
                {bankAccounts.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.bankName} - {b.accountNumberMasked} ({b.accountName})
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <Label className="text-xs font-semibold text-foreground">
                Kas Operasional Sumber Dana <span className="text-red-500">*</span>
              </Label>
              <select
                className="mt-1 w-full h-9 px-3 rounded-lg border border-border bg-background text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                value={selectedCashId}
                onChange={(e) => setSelectedCashId(e.target.value)}
                required
              >
                <option value="">-- Pilih Kas Operasional Sumber Dana --</option>
                {cashAccounts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} - {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <Label className="text-xs font-semibold text-foreground">No. Referensi / Bukti Transfer</Label>
            <Input
              placeholder="Contoh: TRF-BCA-UJ-002 / Ref Bank"
              value={receiptRef}
              onChange={(e) => setReceiptRef(e.target.value)}
              className="mt-1 h-9 bg-background text-xs"
            />
          </div>

          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Batal
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isSubmitDisabled}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs"
            >
              {isSubmitting ? 'Memproses...' : 'Setujui & Cairkan Tambahan UJ'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
