import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { DatePicker } from '@/components/ui/date-picker';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { BankAccount, CashAccount } from '@/types';
import { AlertCircle, CreditCard, Info, User } from 'lucide-react';
import React from 'react';
import { formatRupiah } from '../utils';

interface CrewPaymentModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedIds: string[];
  selectedCrewCount: number;
  selectedTotalAmount: number;
  selectedCrewBreakdown: {
    crewId: string;
    crewName: string;
    totalAmount: number;
    itemCount: number;
    categories: string[];
  }[];
  bankAccounts: BankAccount[];
  cashAccounts: CashAccount[];
  selectedBankId: string;
  setSelectedBankId: (id: string) => void;
  adminFee: number;
  setAdminFee: (fee: number) => void;
  paymentDate: string;
  setPaymentDate: (d: string) => void;
  referenceNumber: string;
  setReferenceNumber: (r: string) => void;
  paymentNotes: string;
  setPaymentNotes: (n: string) => void;
  submitting: boolean;
  onExecutePayment: () => void;
}

export const CrewPaymentModal: React.FC<CrewPaymentModalProps> = ({
  open,
  onOpenChange,
  selectedIds,
  selectedCrewCount,
  selectedTotalAmount,
  selectedCrewBreakdown,
  bankAccounts,
  cashAccounts,
  selectedBankId,
  setSelectedBankId,
  adminFee,
  setAdminFee,
  paymentDate,
  setPaymentDate,
  referenceNumber,
  setReferenceNumber,
  paymentNotes,
  setPaymentNotes,
  submitting,
  onExecutePayment,
}) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto p-6">
        <DialogHeader className="border-b pb-3">
          <DialogTitle className="text-lg font-bold flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-purple-600" />
            <span>Eksekusi Transfer Bank Kompensasi Kru</span>
          </DialogTitle>
          <p className="text-xs text-muted-foreground">
            Membayarkan hak kru terpilih via Transfer Bank Operasional dan
            memposting Jurnal GL secara otomatis.
          </p>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* RINGKASAN POS YANG AKAN DIBAYAR */}
          <div className="p-3.5 rounded-xl bg-purple-50/70 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-purple-900 dark:text-purple-200">
              <span>Ringkasan Item Terpilih:</span>
              <span className="font-mono">
                {selectedIds.length} Pos dari {selectedCrewCount} Personil Kru
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-purple-200/60 dark:border-purple-800/60 pt-2">
              <span className="text-xs font-bold text-purple-950 dark:text-purple-100">
                Total Dana Yang Ditransfer:
              </span>
              <span className="text-lg font-black font-mono text-purple-700 dark:text-purple-300">
                {formatRupiah(selectedTotalAmount)}
              </span>
            </div>
          </div>

          {/* RINCIAN NOMINAL PER PERSONIL KRU */}
          {selectedCrewBreakdown.length > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-semibold text-muted-foreground uppercase tracking-wider px-1">
                <span>
                  Rincian Nominal per Kru ({selectedCrewBreakdown.length}{' '}
                  Personil)
                </span>
                <span>Nominal Transfer</span>
              </div>
              <div className="rounded-xl border border-purple-200/80 dark:border-purple-800/60 overflow-hidden bg-white dark:bg-zinc-950 shadow-2xs max-h-48 overflow-y-auto divide-y divide-purple-100 dark:divide-purple-900/30">
                {selectedCrewBreakdown.map((crew) => (
                  <div
                    key={crew.crewId}
                    className="p-2.5 flex items-center justify-between hover:bg-purple-50/40 dark:hover:bg-purple-950/30 transition-colors"
                  >
                    <div className="space-y-0.5">
                      <div className="font-bold text-xs text-foreground flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                        <span>{crew.crewName}</span>
                      </div>
                      <div className="text-[11px] text-muted-foreground flex items-center gap-1">
                        <span className="font-semibold text-purple-700 dark:text-purple-300 bg-purple-100/60 dark:bg-purple-900/50 px-1.5 py-0.5 rounded font-mono text-[10px]">
                          {crew.itemCount} pos
                        </span>
                        <span>•</span>
                        <span className="truncate max-w-[260px]">
                          {crew.categories.join(', ')}
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="font-mono font-bold text-xs text-purple-700 dark:text-purple-300">
                        {formatRupiah(crew.totalAmount)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* FORM INPUT DANA & BANK */}
          <div className="space-y-3 text-xs">
            <div>
              <label className="font-semibold text-foreground block mb-1">
                Rekening Bank / Kas Sumber Pembayaran{' '}
                <span className="text-red-500">*</span>
              </label>
              <Select value={selectedBankId} onValueChange={setSelectedBankId}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue placeholder="-- Pilih Rekening Sumber Dana (Wajib Dipilih) --" />
                </SelectTrigger>
                <SelectContent>
                  {bankAccounts.map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      🏦 Bank {b.bankName} - {b.accountName} (
                      {b.accountNumberMasked || b.accountNumber}){' '}
                      {b.account?.code ? `[COA ${b.account.code}]` : ''}
                    </SelectItem>
                  ))}
                  {cashAccounts.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      💵 Kas {c.name} ({c.code}){' '}
                      {c.account?.code ? `[COA ${c.account.code}]` : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {selectedBankId ? (
                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground mt-1.5 bg-purple-50/50 dark:bg-purple-950/30 p-2 rounded-lg border border-purple-200/60 dark:border-purple-800/60">
                  <Info className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                  <span>
                    Jurnal GL otomatis mengkredit Rekening Pengirim:{' '}
                    <strong className="text-foreground">
                      {bankAccounts.find((b) => b.id === selectedBankId)
                        ? `${bankAccounts.find((b) => b.id === selectedBankId)?.bankName} (COA ${bankAccounts.find((b) => b.id === selectedBankId)?.account?.code || '-'})`
                        : cashAccounts.find((c) => c.id === selectedBankId)
                          ? `${cashAccounts.find((c) => c.id === selectedBankId)?.name} (Kas ${cashAccounts.find((c) => c.id === selectedBankId)?.account?.code || '-'})`
                          : 'Bank/Kas Operasional'}
                    </strong>
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 text-[11px] text-amber-700 dark:text-amber-400 mt-1.5 bg-amber-50 dark:bg-amber-950/30 p-2 rounded-lg border border-amber-200 dark:border-amber-800">
                  <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>
                    Silakan pilih rekening bank/kas sumber dana pembayaran
                    (misal BCA Wisata 11122 untuk charter wisata, BCA AKAP 11121
                    untuk AKAP).
                  </span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-foreground block mb-1">
                  Tanggal Pembayaran / Transfer{' '}
                  <span className="text-red-500">*</span>
                </label>
                <DatePicker
                  value={paymentDate}
                  onChange={setPaymentDate}
                  className="h-9 text-xs font-mono"
                  required
                />
              </div>
              <div>
                <label className="font-semibold text-foreground block mb-1">
                  No. Referensi Mutasi Bank (Opsional)
                </label>
                <Input
                  placeholder="Contoh: TRF-BCA-98721"
                  value={referenceNumber}
                  onChange={(e) => setReferenceNumber(e.target.value)}
                  className="h-9 text-xs font-mono uppercase"
                />
              </div>
            </div>

            {/* Biaya Admin Transfer Bank (Opsional) */}
            <div className="p-3 rounded-xl bg-purple-50/70 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-purple-950 dark:text-purple-100 flex items-center gap-1.5">
                  Biaya Admin Transfer Bank <span className="text-[10px] text-muted-foreground font-normal">(Opsional)</span>
                </label>
                <span className="text-[10px] font-semibold text-purple-700 bg-purple-100/80 px-2 py-0.5 rounded-full">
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
              {adminFee > 0 && (
                <div className="flex justify-between items-center text-xs font-semibold text-purple-900 dark:text-purple-200 pt-1 border-t border-purple-200/50">
                  <span>Total Penarikan Rekening Bank:</span>
                  <span className="font-mono font-bold text-sm text-purple-950 dark:text-white">
                    {formatRupiah(selectedTotalAmount + adminFee)}
                  </span>
                </div>
              )}
            </div>

            <div>
              <label className="font-semibold text-foreground block mb-1">
                Catatan Transfer (Opsional)
              </label>
              <Input
                placeholder="Contoh: Pelunasan hak ritase dan perpal kru..."
                value={paymentNotes}
                onChange={(e) => setPaymentNotes(e.target.value)}
                className="h-9 text-xs"
              />
            </div>
          </div>
        </div>

        <DialogFooter className="border-t pt-3 flex items-center justify-between">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            disabled={submitting}
            className="text-xs"
          >
            Batal
          </Button>
          <Button
            size="sm"
            onClick={onExecutePayment}
            disabled={submitting || !selectedBankId}
            className="text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting
              ? 'Memproses Transfer...'
              : 'Konfirmasi & Eksekusi Pembayaran'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
