import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { DatePicker } from '@/components/ui/date-picker';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import type { BankAccount, CashAccount, Restaurant } from '@/types';
import { CheckCircle2, Info, RefreshCw, Send } from 'lucide-react';
import React from 'react';
import { formatRupiah } from '../utils';
import { preventEnterSubmit } from '@/lib/utils';

interface BulkTransferModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedRecordCount: number;
  selectedTotalCoupons: number;
  selectedTotalAmount: number;
  targetRestaurant?: Restaurant;
  batchPaymentDate: string;
  setBatchPaymentDate: (d: string) => void;
  batchBankAccountId: string;
  setBatchBankAccountId: (id: string) => void;
  batchAdminFee: number;
  setBatchAdminFee: (fee: number) => void;
  batchRefNumber: string;
  setBatchRefNumber: (r: string) => void;
  batchNotes: string;
  setBatchNotes: (n: string) => void;
  batchSubmitting: boolean;
  bankAccounts: BankAccount[];
  cashAccounts: CashAccount[];
  onSubmit: (e: React.FormEvent) => void;
}

export const BulkTransferModal: React.FC<BulkTransferModalProps> = ({
  open,
  onOpenChange,
  selectedRecordCount,
  selectedTotalCoupons,
  selectedTotalAmount,
  targetRestaurant,
  batchPaymentDate,
  setBatchPaymentDate,
  batchBankAccountId,
  setBatchBankAccountId,
  batchAdminFee,
  setBatchAdminFee,
  batchRefNumber,
  setBatchRefNumber,
  batchNotes,
  setBatchNotes,
  batchSubmitting,
  bankAccounts,
  cashAccounts,
  onSubmit,
}) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl bg-background border border-border/70 rounded-2xl shadow-xl p-0 overflow-hidden max-h-[90vh] flex flex-col">
        <DialogHeader className="p-5 pb-3 border-b border-border/50 bg-amber-50/50 dark:bg-amber-950/20">
          <DialogTitle className="text-base font-bold flex items-center gap-2 text-foreground">
            <Send className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            Pembayaran Gelondongan Servis Makan Restoran Mitra via Bank
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Pelunasan utang servis prasmanan penumpang ({selectedRecordCount}{' '}
            SPJ terpilih) melalui mutasi transfer bank kantor pusat.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={onSubmit}
          onKeyDown={preventEnterSubmit}
          className="p-5 space-y-4 overflow-y-auto flex-1"
        >
          {/* Box Info Penerima Restoran */}
          {targetRestaurant && (
            <div className="p-3.5 bg-amber-500/10 border border-amber-500/20 rounded-xl space-y-2 text-xs">
              <div className="flex items-center justify-between font-bold">
                <span className="text-amber-800 dark:text-amber-300">
                  Penerima Transfer: {targetRestaurant.name}
                </span>
                <Badge
                  variant="outline"
                  className="border-amber-400 font-mono text-[10px]"
                >
                  {targetRestaurant.code}
                </Badge>
              </div>
              {targetRestaurant.bankName && (
                <div className="p-2.5 bg-white dark:bg-zinc-900 rounded-lg border border-amber-500/20 flex items-center justify-between">
                  <div>
                    <span className="text-[11px] text-muted-foreground block">
                      Rekening Bank Tujuan:
                    </span>
                    <span className="font-mono font-bold text-foreground">
                      {targetRestaurant.bankName} -{' '}
                      {targetRestaurant.bankAccountNumber}
                    </span>{' '}
                    <span className="text-muted-foreground">
                      (A.N.{' '}
                      {targetRestaurant.bankAccountName ||
                        targetRestaurant.name}
                      )
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Box Ringkasan Nilai Transfer */}
          <div className="p-3.5 bg-amber-500/10 border border-amber-200 dark:border-amber-800/40 rounded-xl space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground font-medium">
                Volume Kupon Terpilih:
              </span>
              <span className="font-mono font-bold text-foreground">
                {selectedRecordCount} SPJ ({selectedTotalCoupons} Kupon Makan)
              </span>
            </div>
            <div className="flex items-center justify-between text-xs pt-1 border-t border-amber-200/50">
              <span className="text-foreground font-semibold">
                Total Nominal Ditransfer:
              </span>
              <span className="font-mono font-extrabold text-base text-amber-700 dark:text-amber-300">
                {formatRupiah(selectedTotalAmount)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                Tanggal Transfer Bank <span className="text-destructive">*</span>
              </Label>
              <DatePicker
                value={batchPaymentDate}
                onChange={setBatchPaymentDate}
                className="h-9"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                No. Referensi Transfer Bank
              </Label>
              <Input
                value={batchRefNumber}
                onChange={(e) => setBatchRefNumber(e.target.value)}
                placeholder="Contoh: TRF-RESTO-BCA-202611-01"
                className="h-9 text-xs font-mono"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">
              Rekening Bank Kantor Pembayar{' '}
              <span className="text-destructive">*</span>
            </Label>
            <Select
              value={batchBankAccountId}
              onValueChange={setBatchBankAccountId}
              required
            >
              <SelectTrigger className="h-9 text-xs font-normal">
                <SelectValue placeholder="Pilih Rekening Bank (BCA / Mandiri)" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectLabel className="text-[11px] font-bold text-muted-foreground bg-muted/40 py-1 px-2">
                    Rekening Bank Perusahaan
                  </SelectLabel>
                  {bankAccounts.map((b) => (
                    <SelectItem
                      key={b.id}
                      value={b.id}
                      className="text-xs font-normal"
                    >
                      🏦 {b.bankName} - {b.accountName} ({b.accountNumberMasked})
                    </SelectItem>
                  ))}
                </SelectGroup>
                {cashAccounts.length > 0 && (
                  <SelectGroup>
                    <SelectLabel className="text-[11px] font-bold text-muted-foreground bg-muted/40 py-1 px-2">
                      Kas Operasional Pool / Kantor
                    </SelectLabel>
                    {cashAccounts.map((c) => (
                      <SelectItem
                        key={c.id}
                        value={c.id}
                        className="text-xs font-normal"
                      >
                        💵 {c.name} ({c.code})
                      </SelectItem>
                    ))}
                  </SelectGroup>
                )}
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
                COA 59103 • Beban Admin Transfer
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
                  placeholder="0 (Contoh: 2.500 atau 6.500)"
                  value={batchAdminFee > 0 ? batchAdminFee.toLocaleString('id-ID') : ''}
                  onChange={(e) => {
                    const raw = e.target.value.replace(/\D/g, '');
                    setBatchAdminFee(raw ? parseInt(raw, 10) : 0);
                  }}
                  className="pl-9 h-9 text-xs font-mono font-bold bg-white dark:bg-zinc-900"
                />
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 text-xs font-mono"
                onClick={() => setBatchAdminFee(2500)}
              >
                BI-Fast (2.500)
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 text-xs font-mono"
                onClick={() => setBatchAdminFee(6500)}
              >
                Online (6.500)
              </Button>
            </div>
            {batchAdminFee > 0 && (
              <div className="flex justify-between items-center text-xs font-semibold text-blue-900 dark:text-blue-200 pt-1 border-t border-blue-200/50">
                <span>Total Penarikan Rekening Bank:</span>
                <span className="font-mono font-bold text-sm text-blue-950 dark:text-white">
                  {formatRupiah(selectedTotalAmount + batchAdminFee)}
                </span>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">
              Catatan Tambahan Transfer
            </Label>
            <Textarea
              value={batchNotes}
              onChange={(e) => setBatchNotes(e.target.value)}
              placeholder="Contoh: Pelunasan kupon makan minggu ke-1 November 2026..."
              className="text-xs resize-none h-16 font-normal"
            />
          </div>

          {/* Info Akuntansi Otomatis */}
          <div className="p-3 bg-muted/20 border border-border/60 rounded-xl flex items-start gap-2.5 text-xs text-muted-foreground leading-relaxed">
            <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <div>
              <strong className="text-foreground">
                Dampak Jurnal Akuntansi:
              </strong>{' '}
              Transaksi ini akan mendebit akun{' '}
              <code className="font-mono text-foreground font-semibold">
                21101 — Utang Usaha Vendor Restoran Mitra
              </code>{' '}
              dan mengkredit rekening bank. Seluruh {selectedRecordCount} SPJ
              akan langsung berstatus{' '}
              <strong className="text-emerald-600">LUNAS</strong>.
            </div>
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
              disabled={batchSubmitting}
              className="font-semibold bg-amber-600 hover:bg-amber-700 text-white shadow-2xs gap-1.5"
            >
              {batchSubmitting ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Memproses...
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" /> Eksekusi Transfer
                  Gelondongan
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
