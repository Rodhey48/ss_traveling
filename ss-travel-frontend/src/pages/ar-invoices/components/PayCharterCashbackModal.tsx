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
import { DatePicker } from '@/components/ui/date-picker';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Gift, Building2, Landmark, CheckCircle2, AlertCircle } from 'lucide-react';
import { ArService } from '@/services/ar.service';
import { CashBankService } from '@/services/cash-bank.service';
import type { BankAccount, Spj } from '@/types';
import { toast } from 'sonner';
import { preventEnterSubmit } from '@/lib/utils';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  spj: Spj;
  defaultRecipientName?: string;
  defaultAmount?: number;
}

export function PayCharterCashbackModal({
  open,
  onOpenChange,
  onSuccess,
  spj,
  defaultRecipientName,
  defaultAmount,
}: Props) {
  const [recipientName, setRecipientName] = useState<string>('');
  const [recipientBankName, setRecipientBankName] = useState<string>('BCA');
  const [recipientAccountNumber, setRecipientAccountNumber] = useState<string>('');
  const [amount, setAmount] = useState<number>(defaultAmount || 500000);
  const [paymentDate, setPaymentDate] = useState<string>(
    new Date().toISOString().split('T')[0],
  );
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [selectedBankId, setSelectedBankId] = useState<string>('');
  const [referenceNo, setReferenceNo] = useState<string>('');
  const [adminFee, setAdminFee] = useState<number>(0);
  const [notes, setNotes] = useState<string>('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      const fallbackName =
        defaultRecipientName ||
        spj.tripSchedule?.customer?.institutionName ||
        spj.tripSchedule?.customer?.picName ||
        spj.tripSchedule?.picName ||
        'Biro Travel / Panitia Rombongan';

      setRecipientName(fallbackName);
      setAmount(defaultAmount || 500000);
      setAdminFee(0);
      setRecipientBankName('BCA');
      setRecipientAccountNumber('');
      setReferenceNo(`TRF-CASHBACK-${spj.spjNo.replace(/[^A-Za-z0-9]/g, '')}`);
      setNotes(`Komisi/cashback kemitraan sewa pariwisata bus ${spj.vehicle?.code || 'SS-02'} (${spj.spjNo})`);
      setPaymentDate(new Date().toISOString().split('T')[0]);

      CashBankService.findAllBankAccounts().then((res) => {
        const active = (res.data || []).filter((acc) => acc.isActive);
        setBankAccounts(active);
        // Biarkan kosong agar user memilih rekening bank sumber secara sadar
        setSelectedBankId('');
      });
    }
  }, [open, spj, defaultRecipientName, defaultAmount]);

  const maxContractPrice = Number(spj.tripSchedule?.totalPackagePrice || 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!recipientName.trim()) {
      toast.error('Nama pihak penerima cashback wajib diisi.');
      return;
    }

    if (!recipientBankName.trim()) {
      toast.error('Nama bank tujuan transfer penerima wajib diisi.');
      return;
    }

    if (!recipientAccountNumber.trim()) {
      toast.error('Nomor rekening tujuan transfer penerima wajib diisi.');
      return;
    }

    if (amount <= 0) {
      toast.error('Nominal cashback harus lebih besar dari 0.');
      return;
    }

    if (amount < 1000) {
      toast.error('Nominal cashback minimal Rp 1.000.');
      return;
    }

    if (maxContractPrice > 0 && amount > maxContractPrice) {
      toast.error(
        `Nominal cashback (Rp ${amount.toLocaleString('id-ID')}) melebihi total nilai kontrak (Rp ${maxContractPrice.toLocaleString('id-ID')}).`,
      );
      return;
    }

    if (!paymentDate) {
      toast.error('Tanggal transfer bank wajib diisi.');
      return;
    }

    if (!selectedBankId) {
      toast.error('Pilih rekening bank sumber kantor untuk transfer dana.');
      return;
    }

    try {
      setSaving(true);
      const res = await ArService.createCharterCashback({
        tripId: spj.id,
        recipientName: recipientName.trim(),
        recipientBankName: recipientBankName.trim() || undefined,
        recipientAccountNumber: recipientAccountNumber.trim() || undefined,
        amount,
        adminFee: adminFee > 0 ? adminFee : undefined,
        paymentDate,
        bankAccountId: selectedBankId,
        referenceNo: referenceNo.trim() || undefined,
        notes: notes.trim() || undefined,
      });

      toast.success(
        `Komisi/cashback Rp ${amount.toLocaleString('id-ID')} ke ${recipientName} berhasil dibukukan (${res.journalNo})`,
      );
      onOpenChange(false);
      onSuccess();
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message || 'Gagal membukukan pembayaran cashback rekanan.',
      );
    } finally {
      setSaving(false);
    }
  };

  const selectedBank = bankAccounts.find((b) => b.id === selectedBankId);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto p-6 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-xl border border-slate-200/80 dark:border-white/10 shadow-2xl">
        <DialogHeader className="pb-3 border-b border-slate-100 dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400">
              <Gift className="w-5 h-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold text-foreground">
                Bayar Komisi / Cashback Rekanan B2B
              </DialogTitle>
              <p className="text-xs text-muted-foreground mt-0.5">
                Pencatatan transfer bank reward rekanan sewa wisata • Akun Beban 54103
              </p>
            </div>
          </div>
        </DialogHeader>

        {/* INFO KONTRAK SPJ */}
        <div className="p-3.5 rounded-xl border border-purple-200/70 dark:border-purple-900/30 bg-purple-50/40 dark:bg-purple-950/20 text-xs space-y-1.5">
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground">Dokumen SPJ Wisata:</span>
            <span className="font-mono font-bold text-foreground">{spj.spjNo}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground">Armada Penugasan:</span>
            <span className="font-semibold text-foreground">
              {spj.vehicle?.code || 'ARMADA'} ({spj.vehicle?.plateNumber || '-'})
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground">Klien Pemesan:</span>
            <span className="font-semibold text-purple-700 dark:text-purple-300">
              {spj.tripSchedule?.customer?.institutionName ||
                spj.tripSchedule?.customer?.picName ||
                spj.tripSchedule?.picName ||
                'Pelanggan B2B'}
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} onKeyDown={preventEnterSubmit} className="space-y-4 pt-2">
          {/* NAMA PENERIMA CASHBACK */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">
              Nama Penerima / Panitia / Biro Rekanan <span className="text-rose-500">*</span>
            </Label>
            <div className="relative">
              <Building2 className="w-4 h-4 text-muted-foreground absolute left-3 top-3" />
              <Input
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="misal: PT Mitra Sejahtera / Bpk. Aris Setiawan"
                className="pl-9 text-xs h-10 border-slate-300 dark:border-zinc-700"
                required
              />
            </div>
          </div>

          {/* DETAIL REKENING TUJUAN KLIEN */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                Bank Tujuan Penerima <span className="text-rose-500">*</span>
              </Label>
              <Input
                value={recipientBankName}
                onChange={(e) => setRecipientBankName(e.target.value)}
                placeholder="misal: BCA / Mandiri / BRI"
                className="text-xs h-10 border-slate-300 dark:border-zinc-700 uppercase"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                Nomor Rekening Tujuan <span className="text-rose-500">*</span>
              </Label>
              <Input
                value={recipientAccountNumber}
                onChange={(e) => setRecipientAccountNumber(e.target.value)}
                placeholder="Nomor rekening penerima"
                className="text-xs h-10 font-mono border-slate-300 dark:border-zinc-700"
                required
              />
            </div>
          </div>

          {/* NOMINAL & TANGGAL */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold text-foreground">
                  Nominal Cashback (Rp) <span className="text-rose-500">*</span>
                </Label>
                {maxContractPrice > 0 && (
                  <span className="text-[10px] text-muted-foreground font-mono">
                    Maks: Rp {maxContractPrice.toLocaleString('id-ID')}
                  </span>
                )}
              </div>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground pointer-events-none">
                  Rp
                </span>
                <Input
                  type="text"
                  inputMode="numeric"
                  placeholder="500.000"
                  value={amount > 0 ? amount.toLocaleString('id-ID') : ''}
                  onChange={(e) => {
                    const raw = e.target.value.replace(/\D/g, '');
                    setAmount(raw ? parseInt(raw, 10) : 0);
                  }}
                  className={`pl-9 text-sm font-bold font-mono h-10 border-slate-300 dark:border-zinc-700 text-purple-700 dark:text-purple-300 ${
                    maxContractPrice > 0 && amount > maxContractPrice
                      ? 'border-rose-500 focus-visible:ring-rose-500'
                      : ''
                  }`}
                  required
                />
              </div>

              {/* Preset Cepat Nominal */}
              <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                {[250000, 500000, 750000, 1000000, 1500000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setAmount(preset)}
                    className={`text-[10px] font-mono px-2 py-0.5 rounded border transition-colors ${
                      amount === preset
                        ? 'bg-purple-100 text-purple-800 border-purple-300 dark:bg-purple-950 dark:text-purple-300 font-bold'
                        : 'bg-slate-50 text-muted-foreground border-slate-200 hover:bg-slate-100 dark:bg-zinc-800 dark:border-zinc-700'
                    }`}
                  >
                    Rp {(preset / 1000).toLocaleString('id-ID')}rb
                  </button>
                ))}
              </div>

              {maxContractPrice > 0 && amount > maxContractPrice && (
                <p className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">
                  ⚠ Melebihi total kontrak sewa (Rp {maxContractPrice.toLocaleString('id-ID')})
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                Tanggal Transfer Bank <span className="text-rose-500">*</span>
              </Label>
              <DatePicker
                value={paymentDate}
                onChange={setPaymentDate}
                className="h-10"
                required
              />
            </div>
          </div>

          {/* REKENING SUMBER KANTOR */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">
              Rekening Bank Kantor (Sumber Dana) <span className="text-rose-500">*</span>
            </Label>
            <div className="relative">
              <Landmark className="w-4 h-4 text-muted-foreground absolute left-3 top-3 pointer-events-none" />
              <select
                value={selectedBankId}
                onChange={(e) => setSelectedBankId(e.target.value)}
                className="w-full text-xs h-10 pl-9 pr-3 rounded-md border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-foreground focus:outline-none focus:ring-2 focus:ring-purple-500"
                required
              >
                <option value="" disabled>
                  -- Pilih Rekening Bank Operasional --
                </option>
                {bankAccounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.accountName || acc.bankName} - {acc.accountNumberMasked}
                  </option>
                ))}
              </select>
            </div>
            {selectedBank && (
              <p className="text-[11px] text-purple-600 dark:text-purple-400 font-mono">
                Akun GL Kredit: {selectedBank.account?.code || '11122'} ({selectedBank.account?.name || 'Bank BCA Operasional Wisata'})
              </p>
            )}
          </div>

          {/* BIAYA ADMIN TRANSFER BANK */}
          <div className="p-3 rounded-xl bg-purple-50/70 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800 space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-semibold text-purple-950 dark:text-purple-100">
                Biaya Admin Transfer Bank <span className="text-[10px] text-muted-foreground font-normal">(Opsional)</span>
              </Label>
              <span className="text-[10px] font-semibold text-purple-700 bg-purple-100/80 dark:bg-purple-900/60 dark:text-purple-300 px-2 py-0.5 rounded-full">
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
                  Rp {(amount + adminFee).toLocaleString('id-ID')}
                </span>
              </div>
            )}
          </div>

          {/* REFERENSI & KETERANGAN */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">
              No. Bukti Transfer / Ref M-Banking
            </Label>
            <Input
              value={referenceNo}
              onChange={(e) => setReferenceNo(e.target.value)}
              placeholder="misal: TRF-BCA-CASHBACK-001"
              className="text-xs h-10 font-mono border-slate-300 dark:border-zinc-700"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">
              Catatan / Keperluan
            </Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Uraian komisi / cashback kemitraan..."
              className="text-xs min-h-[60px] border-slate-300 dark:border-zinc-700 resize-none"
            />
          </div>

          {/* EDUKASI AKUNTANSI */}
          <div className="p-3 rounded-lg border border-slate-200 dark:border-white/5 bg-slate-50 dark:bg-white/5 text-[11px] text-muted-foreground space-y-1">
            <div className="font-semibold text-foreground flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 text-purple-600" />
              Dampak Otomatis Pembukuan Akuntansi:
            </div>
            <p>
              • <strong>(D) 54103</strong> Beban Komisi / Cashback Agen Rekanan Wisata: Rp {amount.toLocaleString('id-ID')}
            </p>
            {adminFee > 0 && (
              <p>
                • <strong>(D) 59103</strong> Beban Administrasi Transfer Bank: Rp {adminFee.toLocaleString('id-ID')}
              </p>
            )}
            <p>
              • <strong>(K) {selectedBank?.account?.code || '11122'}</strong> {selectedBank?.accountName || 'Bank BCA Wisata'}: Rp {(amount + adminFee).toLocaleString('id-ID')}
            </p>
            <p className="italic text-[10px] text-purple-700 dark:text-purple-300">
              * Beban terikat ke SPJ ini dan langsung terserap ke Laporan Profitabilitas Trip sebagai pengurang margin bersih.
            </p>
          </div>

          <DialogFooter className="pt-2 border-t border-slate-100 dark:border-white/10 gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={saving}
              className="text-xs"
            >
              Batal
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={saving}
              className="text-xs font-semibold gap-1.5 bg-purple-600 hover:bg-purple-700 text-white shadow-sm"
            >
              <CheckCircle2 className={`w-4 h-4 ${saving ? 'animate-spin' : ''}`} />
              {saving ? 'Memproses Transfer...' : 'Eksekusi Transfer Cashback'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
