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
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Building2,
  Wallet,
  Zap,
  CheckCircle2,
} from 'lucide-react';
import { ArService } from '@/services/ar.service';
import { CashBankService } from '@/services/cash-bank.service';
import { formatIndonesianDate } from '@/pages/spjs/finance/utils';
import type {
  Spj,
  BankAccount,
  CashAccount,
  FinancePaymentMethod,
  SettleCharterContractFormData,
} from '@/types';
import { toast } from 'sonner';
import { preventEnterSubmit } from '@/lib/utils';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  spj: Spj;
  totalPackagePrice: number;
  dpReceived: number;
  remainingBalance: number;
  customerName: string;
  customerId?: string;
}

export function SettleCharterContractModal({
  open,
  onOpenChange,
  onSuccess,
  spj,
  totalPackagePrice,
  dpReceived,
  remainingBalance,
  customerName,
  customerId,
}: Props) {
  const [paymentMethod, setPaymentMethod] = useState<FinancePaymentMethod>('BANK_TRANSFER');
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [cashAccounts, setCashAccounts] = useState<CashAccount[]>([]);
  const [selectedBankId, setSelectedBankId] = useState<string>('');
  const [selectedCashId, setSelectedCashId] = useState<string>('');

  const [paymentDate, setPaymentDate] = useState<string>(
    new Date().toISOString().split('T')[0],
  );
  const [amount, setAmount] = useState<number>(0);
  const [reference, setReference] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setAmount(remainingBalance > 0 ? remainingBalance : 0);
      setReference(`TRF-PELUNASAN-${spj.spjNo.replace(/\//g, '-')}`);
      setNotes(`Pelunasan sisa kontrak sewa bus wisata ${spj.spjNo} (${customerName})`);
      setPaymentDate(new Date().toISOString().split('T')[0]);

      CashBankService.findAllBankAccounts().then((res) => {
        const active = (res.data || []).filter((acc) => acc.isActive);
        setBankAccounts(active);
        // Biarkan kosong agar user memilih rekening bank tujuan secara sadar
        setSelectedBankId('');
      });

      CashBankService.findAllCashAccounts().then((res) => {
        const active = (res.data || []).filter((acc) => acc.isActive);
        setCashAccounts(active);
        // Biarkan kosong agar user memilih kas operasional secara sadar
        setSelectedCashId('');
      });
    }
  }, [open, remainingBalance, spj, customerName]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (amount < 0) {
      toast.error('Nominal pelunasan tidak valid.');
      return;
    }

    if (amount > 0) {
      if (paymentMethod === 'BANK_TRANSFER' && !selectedBankId) {
        toast.error('Pilih rekening bank tujuan penerimaan pelunasan.');
        return;
      }
      if (paymentMethod === 'CASH' && !selectedCashId) {
        toast.error('Pilih kas operasional penerima pelunasan.');
        return;
      }
    }

    try {
      setSaving(true);
      const payload: SettleCharterContractFormData = {
        tripId: spj.id,
        customerId: customerId || undefined,
        customerName,
        paymentDate,
        paymentMethod,
        bankAccountId: paymentMethod === 'BANK_TRANSFER' ? selectedBankId : undefined,
        cashAccountId: paymentMethod === 'CASH' ? selectedCashId : undefined,
        amount,
        reference: reference.trim() || undefined,
        notes: notes.trim() || undefined,
      };

      const res = await ArService.settleCharterContract(payload);
      toast.success(res.message || 'Pelunasan sisa kontrak berhasil dibukukan.');
      onSuccess();
      onOpenChange(false);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gagal memproses pelunasan kontrak');
    } finally {
      setSaving(false);
    }
  };

  const selectedBank = bankAccounts.find((b) => b.id === selectedBankId);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl sm:max-w-2xl w-full p-6 sm:p-7 max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl font-bold text-slate-800 dark:text-slate-100">
            <span className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <Zap className="h-5 w-5" />
            </span>
            Pelunasan Sisa Kontrak Sewa Wisata (1-Klik)
          </DialogTitle>
          <p className="text-xs text-muted-foreground">
            Otomasi transaksi atomik: Penerbitan faktur pelunasan resmi, pengakuan omzet sewa ke GL,
            dan mutasi pelunasan bank/kas dalam satu langkah mudah.
          </p>
        </DialogHeader>

        <form onSubmit={handleSubmit} onKeyDown={preventEnterSubmit} className="space-y-4">
          {/* KARTU RINGKASAN KONTRAK */}
          <div className="p-4 rounded-xl border border-indigo-200/80 dark:border-indigo-900/40 bg-gradient-to-br from-indigo-50/60 to-transparent dark:from-indigo-950/20 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-muted-foreground">Pelanggan / Klien B2B</div>
                <div className="text-sm font-bold text-foreground flex items-center gap-2 mt-0.5">
                  <Building2 className="w-4 h-4 text-indigo-600" />
                  {customerName}
                </div>
                <div className="text-[11px] text-muted-foreground mt-0.5">
                  SPJ: <span className="font-mono font-bold text-foreground">{spj.spjNo}</span> • Armada:{' '}
                  <span className="font-mono font-bold">{spj.vehicle?.code || '-'}</span> ({spj.vehicle?.plateNumber})
                </div>
              </div>
              <Badge className="bg-indigo-600/90 text-white font-mono text-[10px] font-bold">
                Charter Wisata
              </Badge>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-indigo-200/50 dark:border-white/5 text-center">
              <div className="p-2 rounded-lg bg-white/70 dark:bg-white/5">
                <div className="text-[10px] text-muted-foreground font-medium">Nilai Kontrak</div>
                <div className="text-xs sm:text-sm font-bold font-mono text-foreground mt-0.5">
                  Rp {totalPackagePrice.toLocaleString('id-ID')}
                </div>
              </div>
              <div className="p-2 rounded-lg bg-white/70 dark:bg-white/5">
                <div className="text-[10px] text-muted-foreground font-medium">DP Diterima (24101)</div>
                <div className="text-xs sm:text-sm font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-0.5">
                  Rp {dpReceived.toLocaleString('id-ID')}
                </div>
              </div>
              <div className="p-2 rounded-lg bg-indigo-100/60 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800">
                <div className="text-[10px] text-indigo-900 dark:text-indigo-200 font-bold">Sisa Pelunasan</div>
                <div className="text-xs sm:text-sm font-bold font-mono text-indigo-700 dark:text-indigo-300 mt-0.5">
                  Rp {remainingBalance.toLocaleString('id-ID')}
                </div>
              </div>
            </div>
          </div>

          {/* METODE PENERIMAAN DANA */}
          <div>
            <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Metode Penyetoran Dana Pelunasan
            </Label>
            <div className="grid grid-cols-2 gap-3 mt-1.5">
              <button
                type="button"
                onClick={() => setPaymentMethod('BANK_TRANSFER')}
                className={`p-3 rounded-xl border text-left flex items-center gap-2.5 transition-all cursor-pointer ${
                  paymentMethod === 'BANK_TRANSFER'
                    ? 'border-indigo-600 bg-indigo-50/80 text-indigo-950 dark:bg-indigo-950/40 dark:text-indigo-200 ring-2 ring-indigo-500/20'
                    : 'border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-slate-600 dark:text-zinc-400 hover:bg-slate-50'
                }`}
              >
                <Building2 className="h-5 w-5 text-indigo-600 shrink-0" />
                <div>
                  <div className="text-xs font-bold">Transfer Bank</div>
                  <div className="text-[10px] text-muted-foreground">Rekening Kantor Wisata</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('CASH')}
                className={`p-3 rounded-xl border text-left flex items-center gap-2.5 transition-all cursor-pointer ${
                  paymentMethod === 'CASH'
                    ? 'border-indigo-600 bg-indigo-50/80 text-indigo-950 dark:bg-indigo-950/40 dark:text-indigo-200 ring-2 ring-indigo-500/20'
                    : 'border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-slate-600 dark:text-zinc-400 hover:bg-slate-50'
                }`}
              >
                <Wallet className="h-5 w-5 text-indigo-600 shrink-0" />
                <div>
                  <div className="text-xs font-bold">Kas Tunai Pool</div>
                  <div className="text-[10px] text-muted-foreground">Laci Kasir Garasi</div>
                </div>
              </button>
            </div>
          </div>

          {/* AKUN REKENING SUMBER */}
          {paymentMethod === 'BANK_TRANSFER' ? (
            <div>
              <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Rekening Bank Tujuan Masuk <span className="text-red-500">*</span>
              </Label>
              <select
                className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
                value={selectedBankId}
                onChange={(e) => setSelectedBankId(e.target.value)}
                required
              >
                <option value="">-- Pilih Rekening Bank Kantor --</option>
                {bankAccounts.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.bankName} - {b.accountNumberMasked} ({b.accountName})
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Kas Operasional Penerima <span className="text-red-500">*</span>
              </Label>
              <select
                className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
                value={selectedCashId}
                onChange={(e) => setSelectedCashId(e.target.value)}
                required
              >
                <option value="">-- Pilih Kas Operasional Penerima --</option>
                {cashAccounts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} - {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* NOMINAL & TANGGAL */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Nominal Pelunasan Masuk (Rp) <span className="text-red-500">*</span>
              </Label>
              <div className="relative mt-1">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 pointer-events-none">
                  Rp
                </span>
                <Input
                  type="text"
                  inputMode="numeric"
                  placeholder="0"
                  value={amount > 0 ? amount.toLocaleString('id-ID') : ''}
                  onChange={(e) => {
                    const raw = e.target.value.replace(/\D/g, '');
                    setAmount(raw ? parseInt(raw, 10) : 0);
                  }}
                  className="pl-9 text-base font-bold font-mono text-indigo-900 dark:text-indigo-200 bg-white dark:bg-zinc-900"
                  required
                />
              </div>
            </div>

            <div>
              <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Tanggal Pembayaran <span className="text-red-500">*</span>
              </Label>
              <Input
                type="date"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                className="mt-1 bg-white dark:bg-zinc-900 text-xs"
                required
              />
              <span className="text-[10px] text-muted-foreground mt-1 block font-medium">
                📅 {formatIndonesianDate(paymentDate)}
              </span>
            </div>
          </div>

          <div>
            <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              No. Referensi / Bukti M-Banking
            </Label>
            <Input
              placeholder="Contoh: TRF-PELUNASAN-01"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              className="mt-1 bg-white dark:bg-zinc-900 text-xs font-mono"
            />
          </div>

          <div>
            <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Catatan Internal
            </Label>
            <Textarea
              placeholder="Catatan verifikasi pelunasan..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mt-1 bg-white dark:bg-zinc-900 h-16 text-xs"
            />
          </div>

          {/* BOX EDUKASI AKUNTANSI ATOMIK */}
          <div className="p-3.5 rounded-xl border border-emerald-200/80 dark:border-emerald-900/40 bg-emerald-50/50 dark:bg-emerald-950/20 text-xs space-y-1.5">
            <div className="font-bold text-emerald-900 dark:text-emerald-300 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              Otomasi Penjurnalan GL Akuntansi (Double-Entry Seimbang):
            </div>
            <ul className="list-disc list-inside space-y-0.5 text-[11px] text-emerald-800 dark:text-emerald-200">
              <li>
                <strong>Pengakuan Pendapatan:</strong> Debet Piutang 12101 (Rp {amount.toLocaleString('id-ID')}) + Debet Pembebasan DP 24101 (Rp {dpReceived.toLocaleString('id-ID')}) vs Kredit Pendapatan Sewa Wisata 42101 (Rp {totalPackagePrice.toLocaleString('id-ID')}).
              </li>
              <li>
                <strong>Penerimaan Pembayaran:</strong> Debet {selectedBank?.bankName || 'Bank BCA'} vs Kredit Piutang Sewa 12101 (Rp {amount.toLocaleString('id-ID')}).
              </li>
            </ul>
          </div>

          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={saving}
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={
                saving ||
                (amount > 0 && paymentMethod === 'BANK_TRANSFER' && !selectedBankId) ||
                (amount > 0 && paymentMethod === 'CASH' && !selectedCashId)
              }
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold gap-1.5 shadow-xs"
            >
              <Zap className={`w-4 h-4 ${saving ? 'animate-spin' : ''}`} />
              {saving ? 'Memproses Pelunasan...' : '⚡ Eksekusi Pelunasan 1-Klik'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
