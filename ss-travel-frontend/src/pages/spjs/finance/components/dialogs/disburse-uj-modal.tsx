import ConfirmDialog from '@/components/shared/confirm-dialog';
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
import { CheckCircle2, Info, PlusCircle } from 'lucide-react';
import React, { useState } from 'react';
import { toast } from 'sonner';
import { preventEnterSubmit } from '@/lib/utils';
import { cleanDots, formatNumberWithDots } from '../../utils';

interface DisburseUjModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  spjId?: string;
  spjNo?: string;
  cashAccounts: CashAccount[];
  bankAccounts: BankAccount[];
  onSuccess: () => void;
}

export default function DisburseUjModal({
  open,
  onOpenChange,
  spjId,
  spjNo,
  cashAccounts,
  bankAccounts,
  onSuccess,
}: DisburseUjModalProps) {
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<SpjPaymentMethod>('CASH');
  const [cashAccountId, setCashAccountId] = useState('');
  const [bankAccountId, setBankAccountId] = useState('');
  const [adminFee, setAdminFee] = useState<number>(0);
  const [receiptRef, setReceiptRef] = useState('');
  const [notes, setNotes] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!spjId) return;
    const cleanAmount = cleanDots(amount);
    if (!cleanAmount || Number(cleanAmount) <= 0) {
      toast.error('Masukkan nominal pencairan UJ yang valid.');
      return;
    }
    if (paymentMethod === 'CASH' && !cashAccountId) {
      toast.error('Pilih akun kas sumber pencairan.');
      return;
    }
    if (paymentMethod === 'BANK_TRANSFER' && !bankAccountId) {
      toast.error('Pilih rekening bank sumber pencairan.');
      return;
    }
    setConfirmOpen(true);
  };

  const executeDisburse = async () => {
    if (!spjId) return;
    setLoading(true);
    try {
      await SpjFinanceService.disburseUj(spjId, {
        amount: cleanDots(amount),
        paymentMethod,
        cashAccountId: paymentMethod === 'CASH' ? cashAccountId : undefined,
        bankAccountId: paymentMethod === 'BANK_TRANSFER' ? bankAccountId : undefined,
        adminFee: paymentMethod === 'BANK_TRANSFER' && adminFee > 0 ? adminFee : undefined,
        receiptRef,
        notes,
      });
      toast.success('Pencairan dana UJ berhasil dicatat & jurnal GL telah terposting!');
      setConfirmOpen(false);
      onOpenChange(false);
      setAmount('');
      setAdminFee(0);
      setReceiptRef('');
      setNotes('');
      onSuccess();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gagal mencairkan UJ.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-md bg-background border border-border/70 rounded-xl shadow-lg">
          <DialogHeader className="pb-2 border-b border-border/50">
            <DialogTitle className="text-base font-semibold flex items-center gap-2 text-foreground">
              <PlusCircle className="w-4 h-4 text-primary" /> Pencairan Dana Uang Jalan (UJ)
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Mencatat pengeluaran uang tunai pool atau transfer bank untuk modal perjalanan supir.
            </DialogDescription>
          </DialogHeader>

          {/* Informational Banner */}
          <div className="p-3 mx-1 mt-1 rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50/60 dark:bg-blue-950/20 text-xs text-blue-900 dark:text-blue-200 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5 leading-relaxed">
              <span className="font-bold">Informasi Finansial &amp; Akuntansi:</span>
              <p className="text-[11px] text-blue-800 dark:text-blue-300">
                Pencairan dana UJ ini akan <strong>langsung memotong saldo kas/bank</strong> sumber dan membukukan mutasi Debit ke akun <strong>13101 (Uang Jalan Kru)</strong> di Buku Besar GL.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} onKeyDown={preventEnterSubmit} className="space-y-3.5 pt-2">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-medium text-foreground">Nominal Pencairan</Label>
                <div className="flex items-center gap-1">
                  {[1000000, 2000000, 3000000, 3500000, 5000000].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setAmount(formatNumberWithDots(preset))}
                      className="px-1.5 py-0.5 text-[10px] rounded bg-muted/60 hover:bg-emerald-50 hover:text-emerald-700 dark:hover:bg-emerald-950 dark:hover:text-emerald-300 transition-colors font-mono font-medium border border-border/50"
                    >
                      {preset >= 1000000 ? `${preset / 1000000}Jt` : `${preset / 1000}Rb`}
                    </button>
                  ))}
                </div>
              </div>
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
              <Label className="text-xs font-medium text-foreground">Metode Pembayaran</Label>
              <Select value={paymentMethod} onValueChange={(val: any) => setPaymentMethod(val)}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="CASH">Kas Tunai Pool (Kasir)</SelectItem>
                  <SelectItem value="BANK_TRANSFER">Transfer Rekening Bank</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {paymentMethod === 'CASH' ? (
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">Akun Kas Sumber</Label>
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
              <>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-foreground">Rekening Bank Sumber</Label>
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

                {/* Biaya Admin Transfer Bank (Opsional) */}
                <div className="p-3 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold text-blue-950 dark:text-blue-100 flex items-center gap-1.5">
                      Biaya Admin Transfer Bank <span className="text-[10px] text-muted-foreground font-normal">(Opsional)</span>
                    </Label>
                    <span className="text-[10px] font-semibold text-blue-700 bg-blue-100/80 px-2 py-0.5 rounded-full">
                      COA 59103 • Beban Admin
                    </span>
                  </div>
                  <div className="flex gap-2 items-center">
                    <div className="relative flex-1">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground">
                        Rp
                      </span>
                      <Input
                        type="text"
                        inputMode="numeric"
                        placeholder="0 (Contoh: 2.500)"
                        value={adminFee > 0 ? adminFee.toLocaleString('id-ID') : ''}
                        onChange={(e) => {
                          const raw = e.target.value.replace(/\D/g, '');
                          setAdminFee(raw ? parseInt(raw, 10) : 0);
                        }}
                        className="pl-9 h-9 text-xs font-mono font-bold bg-white dark:bg-zinc-900"
                      />
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-9 text-xs font-mono"
                      onClick={() => setAdminFee(2500)}
                    >
                      BI-Fast (2.500)
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-9 text-xs font-mono"
                      onClick={() => setAdminFee(6500)}
                    >
                      Online (6.500)
                    </Button>
                  </div>
                </div>
              </>
            )}

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Nomor Bukti Kas Keluar (BKK) / Ref</Label>
              <Input
                value={receiptRef}
                onChange={(e) => setReceiptRef(e.target.value)}
                placeholder="Misal: BKK/2611/0001"
                className="h-9 text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Catatan</Label>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Catatan pencairan UJ..."
                className="text-xs resize-none h-16"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-border/50">
              <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
                Batal
              </Button>
              <Button type="submit" size="sm" className="font-semibold bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" /> Lanjut Konfirmasi Pencairan
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ConfirmDialog for UJ Disbursement */}
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Konfirmasi Pencairan Uang Jalan (UJ)"
        description={`Anda akan mencairkan modal UJ sebesar Rp ${amount} untuk ${spjNo || 'SPJ'} melalui ${paymentMethod === 'BANK_TRANSFER'
            ? 'Transfer ' + (bankAccounts.find((b) => b.id === bankAccountId)?.bankName || 'Bank') + ' No. Rek ' + (bankAccounts.find((b) => b.id === bankAccountId)?.accountNumber || '') + ' (' + (bankAccounts.find((b) => b.id === bankAccountId)?.accountName || '') + ')'
            : 'Kas Tunai ' + (cashAccounts.find((c) => c.id === cashAccountId)?.name || 'Pool')
          }. Tindakan ini akan LANGSUNG MEMOTONG saldo kas/bank terkait dan membukukan mutasi Debit ke akun 13101 (Uang Jalan Kru) di Buku Besar GL.`}
        variant="primary"
        confirmText="Ya, Cairkan & Posting Jurnal"
        cancelText="Periksa Kembali"
        isLoading={loading}
        onConfirm={executeDisburse}
      />
    </>
  );
}
