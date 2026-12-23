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
import { CoordinationFeeService } from '@/services/coordination-fee.service';
import type {
  BankAccount,
  CashAccount,
  Coordinator,
  SpjCoordinationFee,
} from '@/types';
import {
  Check,
  CheckCircle2,
  Copy,
  Info,
  Landmark,
  Phone,
  RefreshCw,
  Send,
} from 'lucide-react';
import React, { useState } from 'react';
import { toast } from 'sonner';
import { formatRupiah } from '../utils';
import { preventEnterSubmit } from '@/lib/utils';

interface BulkTransferModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedFees: SpjCoordinationFee[];
  selectedFeeIds: string[];
  targetCoordinator?: Coordinator;
  selectedTotalAmount: number;
  selectedTotalTickets: number;
  bankAccounts: BankAccount[];
  cashAccounts: CashAccount[];
  batchBankAccountId: string;
  setBatchBankAccountId: (id: string) => void;
  onSuccess: () => void;
}

export const BulkTransferModal: React.FC<BulkTransferModalProps> = ({
  open,
  onOpenChange,
  selectedFees,
  selectedFeeIds,
  targetCoordinator,
  selectedTotalAmount,
  selectedTotalTickets,
  bankAccounts,
  cashAccounts,
  batchBankAccountId,
  setBatchBankAccountId,
  onSuccess,
}) => {
  const [batchPaymentDate, setBatchPaymentDate] = useState(
    new Date().toISOString().split('T')[0],
  );
  const [batchRefNumber, setBatchRefNumber] = useState('');
  const [batchAdminFee, setBatchAdminFee] = useState<number>(0);
  const [batchNotes, setBatchNotes] = useState('');
  const [batchSubmitting, setBatchSubmitting] = useState(false);
  const [copiedAccNumber, setCopiedAccNumber] = useState(false);
  const [copiedAmount, setCopiedAmount] = useState(false);

  const handleCopy = (text: string, type: 'acc' | 'amount') => {
    navigator.clipboard.writeText(text);
    if (type === 'acc') {
      setCopiedAccNumber(true);
      toast.success(`Nomor rekening ${text} berhasil disalin!`);
      setTimeout(() => setCopiedAccNumber(false), 2500);
    } else {
      setCopiedAmount(true);
      toast.success(
        `Nominal transfer Rp ${Number(text).toLocaleString('id-ID')} berhasil disalin!`,
      );
      setTimeout(() => setCopiedAmount(false), 2500);
    }
  };

  const handleExecuteBulkPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedFeeIds.length === 0) {
      toast.error('Pilih minimal satu SPJ untuk dibayar gelondongan.');
      return;
    }

    const distinctCoordinators = Array.from(
      new Set(selectedFees.map((f) => f.coordinatorId).filter(Boolean)),
    );
    if (distinctCoordinators.length > 1) {
      toast.error(
        'Seluruh SPJ yang dipilih harus berasal dari koordinator lapangan yang sama.',
      );
      return;
    }

    if (!batchBankAccountId) {
      toast.error('Pilih rekening bank kantor sumber pembayaran.');
      return;
    }

    setBatchSubmitting(true);
    try {
      const firstFee = selectedFees[0];
      const origin = firstFee ? firstFee.origin : 'ALL';
      const destination = firstFee ? firstFee.destination : 'ALL';

      const res = await CoordinationFeeService.createBatch({
        origin,
        destination,
        coordinatorId: targetCoordinator?.id,
        spjCoordinationFeeIds: selectedFeeIds,
        paymentDate: batchPaymentDate,
        bankAccountId: batchBankAccountId,
        referenceNumber: batchRefNumber,
        notes: batchNotes,
        adminFee: batchAdminFee > 0 ? batchAdminFee : undefined,
      });

      toast.success(
        `Pembayaran gelondongan ${res.batchNo} berhasil dieksekusi via Bank! Jurnal pelunasan utang 22102 otomatis terposting.`,
      );
      onOpenChange(false);
      setBatchRefNumber('');
      setBatchNotes('');
      setBatchAdminFee(0);
      onSuccess();
    } catch (err: any) {
      const msg = err.response?.data?.message || '';
      if (msg.includes('sudah pernah diposting')) {
        toast.info(
          'Transaksi telah tercatat di pembukuan. Memperbarui status tagihan...',
        );
        onOpenChange(false);
        onSuccess();
      } else {
        toast.error(msg || 'Gagal memproses pembayaran gelondongan.');
      }
    } finally {
      setBatchSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl bg-background border border-border/70 rounded-2xl shadow-xl p-0 overflow-hidden max-h-[90vh] flex flex-col">
        <DialogHeader className="p-5 pb-3 border-b border-border/50 bg-amber-50/50 dark:bg-amber-950/20">
          <DialogTitle className="text-base font-bold flex items-center gap-2 text-foreground">
            <Send className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            Pembayaran Gelondongan Uang Koordinasi via Bank
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Eksekusi pelunasan utang koordinasi ({selectedFeeIds.length} SPJ
            terpilih) melalui mutasi transfer bank kantor pusat.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleExecuteBulkPayment}
          onKeyDown={preventEnterSubmit}
          className="p-5 space-y-4 overflow-y-auto flex-1"
        >
          {/* CALLOUT INFO: DATA REKENING PENERIMA */}
          {targetCoordinator ? (
            <div className="p-4 bg-linear-to-br from-amber-500/10 via-amber-500/5 to-transparent border-2 border-amber-500/30 rounded-2xl space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Landmark className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                    Tujuan Transfer (Rekening Koordinator Lapangan)
                  </span>
                </div>
                <Badge
                  variant="outline"
                  className="text-[10px] font-mono border-amber-500/40 text-amber-700 bg-amber-50"
                >
                  {targetCoordinator.bankName}
                </Badge>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1">
                <div>
                  <span className="text-muted-foreground block text-[11px]">
                    Nama Penerima / Paguyuban:
                  </span>
                  <span className="font-bold text-foreground block text-sm">
                    {targetCoordinator.name}
                  </span>
                  {targetCoordinator.organizationName && (
                    <span className="text-[11px] text-muted-foreground block">
                      {targetCoordinator.organizationName}
                    </span>
                  )}
                </div>

                <div>
                  <span className="text-muted-foreground block text-[11px]">
                    Nomor WhatsApp:
                  </span>
                  <a
                    href={`https://wa.me/${targetCoordinator.phone.replace(/^0/, '62').replace(/\D/g, '')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="font-mono font-semibold text-emerald-600 dark:text-emerald-400 hover:underline inline-flex items-center gap-1"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    {targetCoordinator.phone}
                  </a>
                </div>
              </div>

              <div className="p-3 bg-white dark:bg-zinc-900 rounded-xl border border-amber-500/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] text-muted-foreground block font-medium">
                    Nomor Rekening Tujuan:
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-base font-black font-mono tracking-wider text-foreground">
                      {targetCoordinator.bankAccountNumber}
                    </span>
                    <span className="text-xs font-semibold text-muted-foreground">
                      (A.N. {targetCoordinator.bankAccountHolder})
                    </span>
                  </div>
                </div>

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    handleCopy(targetCoordinator.bankAccountNumber, 'acc')
                  }
                  className="h-7 text-xs font-semibold border-amber-500/40 text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/30 gap-1.5"
                >
                  {copiedAccNumber ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  {copiedAccNumber ? 'Tersalin!' : 'Salin No. Rek'}
                </Button>
              </div>
            </div>
          ) : (
            <div className="p-3 bg-muted/20 border border-border/60 rounded-xl text-xs text-muted-foreground">
              ℹ️ Rute perjalanan ini belum terikat pada Master Koordinator spesifik. Anda tetap dapat melanjutkan transfer bank gelondongan.
            </div>
          )}

          {/* Box Ringkasan Nilai Transfer & Tombol Salin Nominal */}
          <div className="p-3.5 bg-amber-500/10 border border-amber-200 dark:border-amber-800/40 rounded-xl space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground font-medium">
                Volume Perjalanan Terpilih:
              </span>
              <span className="font-mono font-bold text-foreground">
                {selectedFeeIds.length} SPJ ({selectedTotalTickets} Tiket
                Penumpang)
              </span>
            </div>
            <div className="flex items-center justify-between text-xs pt-1 border-t border-amber-200/50">
              <div>
                <span className="text-foreground font-semibold block">
                  Total Nominal Ditransfer:
                </span>
                <span className="font-mono font-extrabold text-lg text-amber-700 dark:text-amber-300">
                  {formatRupiah(selectedTotalAmount)}
                </span>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => handleCopy(String(selectedTotalAmount), 'amount')}
                className="h-7 text-xs font-semibold border-amber-500/40 text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/30 gap-1.5"
              >
                {copiedAmount ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copiedAmount ? 'Tersalin!' : 'Salin Nominal'}
              </Button>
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
                placeholder="Contoh: TRF-BCA-202611-091"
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
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-200 dark:border-amber-800/40 space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                Biaya Admin Transfer Bank <span className="text-[10px] text-muted-foreground font-normal">(Opsional)</span>
              </Label>
              <span className="text-[10px] font-semibold text-amber-700 bg-amber-100/80 dark:bg-amber-950/60 dark:text-amber-300 px-2 py-0.5 rounded-full">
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
              <div className="flex justify-between items-center text-xs font-semibold text-foreground pt-1 border-t border-amber-200/50">
                <span>Total Penarikan Rekening Bank:</span>
                <span className="font-mono font-bold text-sm text-amber-700 dark:text-amber-300">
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
              placeholder="Contoh: Transfer gelondongan uang koordinasi wilayah Barat minggu ke-1 November..."
              className="text-xs resize-none h-16 font-normal"
            />
          </div>

          {/* Info Akuntansi Otomatis */}
          <div className="p-3 bg-muted/20 border border-border/60 rounded-xl flex items-start gap-2.5 text-xs text-muted-foreground leading-relaxed">
            <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <div>
              <strong className="text-foreground">Dampak Jurnal Akuntansi:</strong>{' '}
              Transaksi ini akan mendebit akun{' '}
              <code className="font-mono text-foreground font-semibold">
                22102 — Utang Jasa Koordinator
              </code>{' '}
              dan mengkredit rekening bank terpilih. Seluruh{' '}
              {selectedFeeIds.length} SPJ akan langsung berstatus{' '}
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
