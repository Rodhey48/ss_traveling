import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { DatePicker, isoToDisplayDate } from '@/components/ui/date-picker';
import { Label } from '@/components/ui/label';
import { CashBankService } from '@/services/cash-bank.service';
import { CashierService } from '@/services/cashier.service';
import { SpjService } from '@/services/spj.service';
import type {
  CashAccount,
  BankAccount,
  CreateSettlementFormData,
  SettlementSummary,
} from '@/types';
import {
  AlertCircle,
  AlertTriangle,
  Calendar,
  Check,
  Coins,
  Info,
  Landmark,
  Loader2,
  Receipt,
  RotateCcw,
  Users,
  Wallet,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

interface CashierSettlementModalProps {
  isOpen: boolean;
  onClose: () => void;
  spjId: string;
  onSuccess: () => void;
  onOpenDiscrepancyModal: (summary: SettlementSummary) => void;
}

export const CashierSettlementModal: React.FC<CashierSettlementModalProps> = ({
  isOpen,
  onClose,
  spjId,
  onSuccess,
  onOpenDiscrepancyModal,
}) => {
  const [submitting, setSubmitting] = useState(false);
  const [summary, setSummary] = useState<SettlementSummary | null>(null);
  const [cashAccounts, setCashAccounts] = useState<CashAccount[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [journalDate, setJournalDate] = useState<string>('');

  // -------------------------------------------------------------
  // KANTONG 1: Pertanggungjawaban Uang Jalan (UJ)
  // -------------------------------------------------------------
  const [ujPaymentMethod, setUjPaymentMethod] = useState<'CASH' | 'BANK_TRANSFER'>('CASH');
  const [ujCashAccountId, setUjCashAccountId] = useState<string>('');
  const [ujBankAccountId, setUjBankAccountId] = useState<string>('');
  const [ujTransferReference, setUjTransferReference] = useState<string>('');
  const [ujReturnAmount, setUjReturnAmount] = useState<number>(0);

  // -------------------------------------------------------------
  // KANTONG 2: Penerimaan Setoran Tiket & Kargo Kru (Anti-Netting)
  // -------------------------------------------------------------
  const [revenuePaymentMethod, setRevenuePaymentMethod] = useState<'CASH' | 'BANK_TRANSFER'>('CASH');
  const [revenueCashAccountId, setRevenueCashAccountId] = useState<string>('');
  const [revenueBankAccountId, setRevenueBankAccountId] = useState<string>('');
  const [revenueTransferReference, setRevenueTransferReference] = useState<string>('');
  const [depositorCrewId, setDepositorCrewId] = useState<string>('');
  const [remittanceAmount, setRemittanceAmount] = useState<number>(0);
  const [remittanceNotes, setRemittanceNotes] = useState<string>('');

  // Mode Musyawarah Kru (Lapis 1 - Patungan Tutup Kekurangan)
  const [showMusyawarahHelper, setShowMusyawarahHelper] = useState(false);
  const [musyawarahAmount, setMusyawarahAmount] = useState<number>(0);

  // -------------------------------------------------------------
  // Ringkasan Kas Kasir & Pembayaran Hak Kru
  // -------------------------------------------------------------
  const [cashPaidToCrew, setCashPaidToCrew] = useState<boolean>(false);
  const [notes, setNotes] = useState<string>('');

  // Mode Reopen SPJ ke Operasional dari Meja Kasir
  const [showReopenDialog, setShowReopenDialog] = useState(false);
  const [reopenReason, setReopenReason] = useState('');
  const [reopening, setReopening] = useState(false);

  // Modal Konfirmasi Penyelesaian Kasir (BKM)
  const [showConfirmSettlementDialog, setShowConfirmSettlementDialog] = useState(false);

  const fetchSummary = async () => {
    try {
      const [resSummary, resCash, resBank] = await Promise.all([
        CashierService.getSettlementSummary(spjId),
        CashBankService.findAllCashAccounts(),
        CashBankService.findAllBankAccounts(),
      ]);
      setSummary(resSummary);

      const accounts = resCash.data || [];
      setCashAccounts(accounts);
      const banks = resBank.data || [];
      setBankAccounts(banks);

      // Auto-select Kas Pool sesuai Divisi SPJ
      if (accounts.length > 0) {
        const isWisata = resSummary.spj?.serviceType === 'WISATA';
        const defaultAcc = isWisata
          ? accounts.find((c) => c.code === 'CASH-OPS-WISATA' || c.name.toLowerCase().includes('wisata')) || accounts[0]
          : accounts.find((c) => c.code === 'CASH-OPS-AKAP' || c.name.toLowerCase().includes('akap')) || accounts[0];
        setUjCashAccountId(defaultAcc.id);
        setRevenueCashAccountId(defaultAcc.id);
      }

      // Auto-select Rekening Bank Perusahaan sesuai Divisi SPJ
      if (banks.length > 0) {
        const isWisata = resSummary.spj?.serviceType === 'WISATA';
        const defaultBank = isWisata
          ? banks.find((b) => b.code?.includes('WIS') || b.accountName?.toLowerCase().includes('wisata')) || banks[0]
          : banks.find((b) => b.code?.includes('AKAP') || b.accountName?.toLowerCase().includes('akap')) || banks[0];
        setUjBankAccountId(defaultBank.id);
        setRevenueBankAccountId(defaultBank.id);
      }

      // Default depositor: Driver 1
      if (resSummary.spj.crewAssignments && resSummary.spj.crewAssignments.length > 0) {
        setDepositorCrewId(resSummary.spj.crewAssignments[0].crewId);
      }

      // Auto-fill sisa fisik UJ jika ada saldo UJ yang perlu dikembalikan
      if (resSummary.kantong1Uj.balance > 0) {
        setUjReturnAmount(resSummary.kantong1Uj.balance);
      }

      // Auto-fill remittance amount jika setoran masih kurang
      if (resSummary.kantong2Revenue.balance > 0) {
        setRemittanceAmount(resSummary.kantong2Revenue.balance);
      }

      // Default tanggal pembukuan akuntansi: tanggal selesai operasional SPJ atau tanggal issued atau hari ini
      const defaultDate = resSummary.spj.operationallyCompletedAt
        ? new Date(resSummary.spj.operationallyCompletedAt).toISOString().split('T')[0]
        : resSummary.spj.issuedAt
          ? new Date(resSummary.spj.issuedAt).toISOString().split('T')[0]
          : new Date().toISOString().split('T')[0];
      setJournalDate(defaultDate);
    } catch (err: any) {
      toast.error('Gagal memuat ringkasan meja kasir: ' + (err.response?.data?.message || err.message));
    }
  };

  useEffect(() => {
    if (isOpen && spjId) {
      fetchSummary();
    }
  }, [isOpen, spjId]);

  const formatRupiah = (val: number | string | undefined) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(Number(val || 0));
  };

  const handleApplyMusyawarah = () => {
    if (!summary) return;
    const revBalance = summary.kantong2Revenue.balance;
    if (revBalance <= 0) {
      toast.info('Setoran kas penerimaan sudah genap, tidak ada kekurangan.');
      return;
    }
    setRemittanceAmount((prev) => prev + (musyawarahAmount || revBalance));
    setShowMusyawarahHelper(false);
    toast.success('Patungan fisik musyawarah kru ditambahkan ke setoran.');
  };

  const handleReopenSpj = async () => {
    if (!reopenReason.trim()) {
      toast.error('Alasan pembukaan kembali SPJ wajib diisi untuk audit trail.');
      return;
    }

    try {
      setReopening(true);
      await SpjService.reopenSpj(spjId, reopenReason.trim());
      toast.success(`SPJ ${summary?.spj.spjNo} berhasil dikembalikan ke status IN_PROGRESS!`);
      setShowReopenDialog(false);
      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error('Gagal membuka kembali SPJ: ' + (err.response?.data?.message || err.message));
    } finally {
      setReopening(false);
    }
  };

  const handleProcessSettlement = async () => {
    // Validasi Kantong 1 jika ada pengembalian UJ
    if (ujReturnAmount > 0) {
      if (ujPaymentMethod === 'CASH' && !ujCashAccountId) {
        toast.error('Pilih akun kas pool penerima sisa UJ (Kantong 1).');
        return;
      }
      if (ujPaymentMethod === 'BANK_TRANSFER') {
        if (!ujBankAccountId) {
          toast.error('Pilih rekening bank perusahaan penerima transfer sisa UJ (Kantong 1).');
          return;
        }
        if (!ujTransferReference.trim()) {
          toast.error('Nomor referensi / bukti transfer sisa UJ supir (Kantong 1) wajib diisi.');
          return;
        }
      }
    }

    // Validasi Kantong 2 jika ada setoran baru kru
    if (remittanceAmount > 0) {
      if (revenuePaymentMethod === 'CASH' && !revenueCashAccountId) {
        toast.error('Pilih akun kas pool penerima setoran tiket (Kantong 2).');
        return;
      }
      if (revenuePaymentMethod === 'BANK_TRANSFER') {
        if (!revenueBankAccountId) {
          toast.error('Pilih rekening bank perusahaan penerima transfer setoran tiket (Kantong 2).');
          return;
        }
        if (!revenueTransferReference.trim()) {
          toast.error('Nomor referensi / bukti transfer setoran tiket kru (Kantong 2) wajib diisi.');
          return;
        }
      }
    }

    try {
      setSubmitting(true);

      const payload: CreateSettlementFormData = {
        spjId,
        paymentMethod: ujPaymentMethod,
        cashAccountId: ujPaymentMethod === 'CASH' ? ujCashAccountId : revenueCashAccountId || undefined,
        bankAccountId: ujPaymentMethod === 'BANK_TRANSFER' ? ujBankAccountId : revenueBankAccountId || undefined,
        transferReference: ujPaymentMethod === 'BANK_TRANSFER' ? ujTransferReference.trim() : undefined,
        notes: notes.trim() || undefined,
        cashPaidToCrew,
        ujReturnAmount: ujReturnAmount > 0 ? ujReturnAmount : undefined,
        journalDate: journalDate || undefined,
      };

      // Jika ada setoran tiket & kargo kru yang diinput
      if (remittanceAmount > 0 && depositorCrewId) {
        const allocations: any[] = [];
        let remaining = remittanceAmount;

        if (summary?.kantong2Revenue.breakdownDeclarations) {
          for (const decl of summary.kantong2Revenue.breakdownDeclarations) {
            const needed = decl.amount - (decl.allocatedAmount || 0);
            if (needed > 0 && remaining > 0) {
              const alloc = Math.min(needed, remaining);
              allocations.push({
                revenueDeclarationId: decl.id,
                allocatedAmount: alloc,
                notes: 'Alokasi setoran meja kasir pool',
              });
              remaining -= alloc;
            }
          }
        }

        payload.remittances = [
          {
            spjId,
            depositorCrewId,
            amount: remittanceAmount,
            paymentMethod: revenuePaymentMethod,
            cashAccountId: revenuePaymentMethod === 'CASH' ? revenueCashAccountId : undefined,
            bankAccountId: revenuePaymentMethod === 'BANK_TRANSFER' ? revenueBankAccountId : undefined,
            transferReference:
              revenuePaymentMethod === 'BANK_TRANSFER' ? revenueTransferReference.trim() : undefined,
            notes:
              remittanceNotes ||
              (revenuePaymentMethod === 'BANK_TRANSFER'
                ? `Setoran via transfer bank (Ref: ${revenueTransferReference.trim()})`
                : 'Setoran kas kru di meja kasir'),
            allocations,
          },
        ];
      }

      await CashierService.processSettlement(payload);
      toast.success('Rekonsiliasi Meja Kasir Pool berhasil diselesaikan & BKM diterbitkan!');
      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error('Gagal memproses settlement: ' + (err.response?.data?.message || err.message));
    } finally {
      setSubmitting(false);
    }
  };

  if (!summary) {
    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-2xl bg-white p-8 text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-emerald-600 mb-2" />
          <p className="text-sm text-slate-600">Menghitung kalkulasi Dua Kantong Kas Kru...</p>
        </DialogContent>
      </Dialog>
    );
  }

  // Perhitungan saldo live berdasarkan input saat ini
  const liveUjBalance = summary.kantong1Uj.balance - ujReturnAmount;
  const isUjBalanced =
    summary.kantong1Uj.status === 'BALANCED' ||
    (summary.kantong1Uj.balance > 0 && ujReturnAmount === summary.kantong1Uj.balance);

  const liveRevenueBalance = summary.kantong2Revenue.balance - remittanceAmount;
  const isRevenueMatched =
    summary.kantong2Revenue.status === 'MATCHED' ||
    remittanceAmount === summary.kantong2Revenue.balance;

  const isOperationalCompleted = summary.spj.operationalStatus === 'COMPLETED';
  const canSettleImmediately =
    isUjBalanced && (isRevenueMatched || summary.discrepancies.length > 0);
  const canSubmitSettlement = canSettleImmediately && isOperationalCompleted;

  // Pemilahan Fisik Laci Kas vs Rekening Bank
  const liveCashIn =
    (ujPaymentMethod === 'CASH' ? ujReturnAmount : 0) +
    (revenuePaymentMethod === 'CASH' ? remittanceAmount : 0) +
    (summary.kantong1Uj.totalCashReturned || 0);

  const liveBankIn =
    (ujPaymentMethod === 'BANK_TRANSFER' ? ujReturnAmount : 0) +
    (revenuePaymentMethod === 'BANK_TRANSFER' ? remittanceAmount : 0);

  const liveTotalReceived = liveCashIn + liveBankIn;
  const liveNetCashDrawer =
    liveCashIn - (cashPaidToCrew ? summary.cashDesk.totalCrewCompensationPayable : 0);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-5xl max-h-[92vh] overflow-y-auto bg-slate-50 text-slate-900 border-none shadow-2xl p-6">
        {/* HEADER MODAL */}
        <DialogHeader className="border-b pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <DialogTitle className="text-xl font-bold flex items-center gap-2 text-slate-800">
                <Receipt className="h-5 w-5 text-emerald-600" />
                Meja Kasir Pool: Rekonsiliasi SPJ {summary.spj.spjNo}
              </DialogTitle>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1">
                <span>
                  Armada:{' '}
                  <strong className="text-slate-800">
                    {summary.spj.vehicle?.code} ({summary.spj.vehicle?.plateNumber})
                  </strong>
                </span>
                <span>•</span>
                <span>
                  Status:{' '}
                  <strong className="text-slate-800">{summary.spj.financialStatus}</strong>
                </span>
                <span>•</span>
                <Badge
                  variant="outline"
                  className={`font-mono text-[10px] ${
                    isOperationalCompleted
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                      : 'bg-amber-50 text-amber-800 border-amber-300'
                  }`}
                >
                  Ops: {summary.spj.operationalStatus}
                </Badge>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200">
                Anti-Netting Active
              </Badge>
            </div>
          </div>
        </DialogHeader>

        {/* Peringatan Guard Operasional jika Armada Belum Tiba */}
        {!isOperationalCompleted && (
          <div className="mt-3 p-3 bg-amber-50 border border-amber-300 rounded-xl text-amber-900 text-xs flex items-center gap-2.5 shadow-2xs">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
            <div>
              <p className="font-bold">Armada Bus Masih Bertugas di Rute (Status: {summary.spj.operationalStatus})</p>
              <p className="text-[11px] text-amber-800 mt-0.5 leading-relaxed">
                Sesuai SOP akuntansi bus, penyelesaian kasir pool dan penerbitan bukti kas BKM/BKK baru dapat difinalisasi setelah bus tiba di pool dan berstatus selesai operasional (COMPLETED).
              </p>
            </div>
          </div>
        )}

        <div className="space-y-5 pt-3">
          {/* VISUALISASI DUA KANTONG KAS KRU (SIDE-BY-SIDE & MANDIRI) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
            {/* ------------------------------------------------------------- */}
            {/* KANTONG 1: UANG JALAN (UJ) */}
            {/* ------------------------------------------------------------- */}
            <Card className="border border-blue-200 bg-white shadow-sm overflow-hidden flex flex-col h-full">
              <div className="bg-blue-600 px-4 py-2.5 text-white flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Wallet className="h-4 w-4" />
                  <span className="font-bold text-xs uppercase tracking-wide">
                    Kantong 1: Pertanggungjawaban UJ
                  </span>
                </div>
                <Badge
                  className={
                    isUjBalanced
                      ? 'bg-emerald-500 text-white'
                      : 'bg-rose-500 text-white'
                  }
                >
                  {isUjBalanced ? 'BALANCED ✅' : 'DISCREPANCY ⚠️'}
                </Badge>
              </div>

              <CardContent className="p-4 space-y-3 text-xs flex-1 flex flex-col">
                {/* Rincian Finansial UJ */}
                <div className="space-y-1.5 pb-2 border-b border-slate-100 min-h-[96px] flex flex-col justify-between">
                  <div className="flex justify-between items-center py-1 border-b border-slate-100">
                    <span className="text-slate-500">Plafon UJ Dicairkan:</span>
                    <span className="font-mono font-bold text-slate-800">
                      {formatRupiah(summary.kantong1Uj.totalDisbursed)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-1 border-b border-slate-100">
                    <span className="text-slate-500">Nota Riil (BBM, Tol, dll):</span>
                    <span className="font-mono font-medium text-slate-700">
                      - {formatRupiah(summary.kantong1Uj.totalSpent)}
                    </span>
                  </div>
                  {Number(summary.kantong1Uj.totalRolloverReturned || 0) > 0 && (
                    <div className="flex justify-between items-center py-1 border-b border-slate-100 text-indigo-700 bg-indigo-50/60 px-2 rounded-md">
                      <span>⇄ Estafet Rollover Bus Pengganti:</span>
                      <span className="font-mono font-bold">
                        - {formatRupiah(summary.kantong1Uj.totalRolloverReturned)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between items-center pt-1 font-bold text-sm">
                    <span className="text-slate-700">Sisa UJ Belum Kembali:</span>
                    <span
                      className={
                        liveUjBalance === 0
                          ? 'font-mono text-emerald-600'
                          : 'font-mono text-rose-600'
                      }
                    >
                      {formatRupiah(liveUjBalance)}
                    </span>
                  </div>
                </div>

                {/* FORM PENGEMBALIAN SISA UJ (LANGSUNG DI DALAM KANTONG 1) */}
                {summary.kantong1Uj.balance > 0 ? (
                  <div className="p-3 bg-blue-50/80 border border-blue-200 rounded-xl space-y-3 flex-1 flex flex-col justify-between">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <Label className="text-[11px] font-bold text-blue-950 uppercase tracking-wide">
                          Pengembalian Sisa UJ Supir
                        </Label>
                        {/* Toggle Metode Penerimaan Kantong 1 */}
                        <div className="flex items-center gap-1 bg-white p-0.5 rounded-lg border border-blue-200 shadow-2xs">
                          <button
                            type="button"
                            onClick={() => setUjPaymentMethod('CASH')}
                            className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors ${
                              ujPaymentMethod === 'CASH'
                                ? 'bg-blue-600 text-white shadow-2xs'
                                : 'text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            💵 Tunai
                          </button>
                          <button
                            type="button"
                            onClick={() => setUjPaymentMethod('BANK_TRANSFER')}
                            className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors ${
                              ujPaymentMethod === 'BANK_TRANSFER'
                                ? 'bg-blue-600 text-white shadow-2xs'
                                : 'text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            🏦 Transfer
                          </button>
                        </div>
                      </div>

                      {/* Akun Penerima Sisa UJ */}
                      {ujPaymentMethod === 'CASH' ? (
                        <div>
                          <Label className="text-[10px] text-slate-600 font-medium">
                            Kas Pool Penerima Fisik Sisa UJ:
                          </Label>
                          <select
                            className="w-full mt-1 border border-slate-300 rounded px-2 py-1 bg-white text-xs font-medium"
                            value={ujCashAccountId}
                            onChange={(e) => setUjCashAccountId(e.target.value)}
                          >
                            {cashAccounts.map((acc) => (
                              <option key={acc.id} value={acc.id}>
                                {acc.code} - {acc.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div>
                            <Label className="text-[10px] text-slate-600 font-medium">
                              Rekening Bank Perusahaan Penerima:
                            </Label>
                            <select
                              className="w-full mt-1 border border-slate-300 rounded px-2 py-1 bg-white text-xs font-medium"
                              value={ujBankAccountId}
                              onChange={(e) => setUjBankAccountId(e.target.value)}
                            >
                              {bankAccounts.map((b) => (
                                <option key={b.id} value={b.id}>
                                  {b.bankName} - {b.accountName || b.code}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <Label className="text-[10px] text-slate-600 font-medium">
                              No. Referensi / Bukti Transfer Supir <span className="text-rose-500">*</span>
                            </Label>
                            <Input
                              className="h-7 text-xs bg-white font-mono mt-0.5"
                              placeholder="Contoh: TRF-BCA-098231 atau No. Transaksi"
                              value={ujTransferReference}
                              onChange={(e) => setUjTransferReference(e.target.value)}
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Input Nominal Pengembalian */}
                    <div className="pt-2">
                      <Label className="text-[10px] font-bold text-blue-950 flex justify-between">
                        <span>Nominal Sisa UJ Diserahkan:</span>
                        <span className="font-mono text-blue-700">Target: {formatRupiah(summary.kantong1Uj.balance)}</span>
                      </Label>
                      <div className="flex gap-2 mt-1">
                        <div className="relative flex-1">
                          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] font-bold text-slate-400 pointer-events-none">
                            Rp
                          </span>
                          <Input
                            type="text"
                            inputMode="numeric"
                            placeholder="0"
                            value={ujReturnAmount > 0 ? ujReturnAmount.toLocaleString('id-ID') : ''}
                            onChange={(e) => {
                              const raw = e.target.value.replace(/\D/g, '');
                              setUjReturnAmount(raw ? parseInt(raw, 10) : 0);
                            }}
                            className="h-8 pl-8 text-xs font-mono font-bold bg-white"
                          />
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="h-8 text-xs font-semibold text-blue-800 border-blue-300 bg-white hover:bg-blue-100"
                          onClick={() => setUjReturnAmount(summary.kantong1Uj.balance)}
                        >
                          Pas
                        </Button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-[11px] flex items-center gap-2 flex-1">
                    <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>Uang Jalan telah seimbang (seluruh UJ telah terpakai/dikembalikan).</span>
                  </div>
                )}

                {liveUjBalance !== 0 && (
                  <div className="rounded-lg bg-rose-50 border border-rose-200 p-2.5 text-rose-800 text-[11px] flex gap-2 items-start">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
                    <div>
                      <p className="font-bold">Ada Selisih Uang Jalan Rp {liveUjBalance.toLocaleString('id-ID')}</p>
                      <p className="text-[10px] text-rose-600 mt-0.5">
                        Kru belum menyerahkan nota sah atau pengembalian dana untuk menutup selisih ini.
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* ------------------------------------------------------------- */}
            {/* KANTONG 2: SETORAN KAS TIKET & KARGO */}
            {/* ------------------------------------------------------------- */}
            <Card className="border border-emerald-200 bg-white shadow-sm overflow-hidden flex flex-col h-full">
              <div className="bg-emerald-700 px-4 py-2.5 text-white flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Coins className="h-4 w-4" />
                  <span className="font-bold text-xs uppercase tracking-wide">
                    Kantong 2: Setoran Tiket &amp; Kargo
                  </span>
                </div>
                <Badge
                  className={
                    isRevenueMatched
                      ? 'bg-emerald-500 text-white'
                      : 'bg-amber-500 text-white'
                  }
                >
                  {isRevenueMatched ? 'MATCHED ✅' : 'PENDING SETORAN ⚠️'}
                </Badge>
              </div>

              <CardContent className="p-4 space-y-3 text-xs flex-1 flex flex-col">
                {/* Rincian Finansial Kantong 2 */}
                <div className="space-y-1.5 pb-2 border-b border-slate-100 min-h-[96px] flex flex-col justify-between">
                  <div className="flex justify-between items-center py-1 border-b border-slate-100">
                    <span className="text-slate-500">Target Bruto Manifes Kru:</span>
                    <span className="font-mono font-bold text-slate-800">
                      {formatRupiah(summary.kantong2Revenue.totalExpected)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-1 border-b border-slate-100">
                    <span className="text-slate-500">Setoran Tercatat:</span>
                    <span className="font-mono font-medium text-slate-700">
                      {formatRupiah(summary.kantong2Revenue.totalRemitted + remittanceAmount)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center pt-1 font-bold text-sm">
                    <span className="text-slate-700">Kekurangan Setoran:</span>
                    <span
                      className={
                        liveRevenueBalance === 0
                          ? 'font-mono text-emerald-600'
                          : 'font-mono text-amber-600'
                      }
                    >
                      {formatRupiah(liveRevenueBalance)}
                    </span>
                  </div>
                </div>

                {/* FORM PENERIMAAN SETORAN KRU (LANGSUNG DI DALAM KANTONG 2) */}
                {summary.kantong2Revenue.balance > 0 ? (
                  <div className="p-3 bg-emerald-50/80 border border-emerald-200 rounded-xl space-y-3 flex-1 flex flex-col justify-between">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <Label className="text-[11px] font-bold text-emerald-950 uppercase tracking-wide">
                          Penerimaan Setoran Baru Kru
                        </Label>
                        {/* Toggle Metode Penerimaan Kantong 2 */}
                        <div className="flex items-center gap-1 bg-white p-0.5 rounded-lg border border-emerald-200 shadow-2xs">
                          <button
                            type="button"
                            onClick={() => setRevenuePaymentMethod('CASH')}
                            className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors ${
                              revenuePaymentMethod === 'CASH'
                                ? 'bg-emerald-600 text-white shadow-2xs'
                                : 'text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            💵 Tunai
                          </button>
                          <button
                            type="button"
                            onClick={() => setRevenuePaymentMethod('BANK_TRANSFER')}
                            className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors ${
                              revenuePaymentMethod === 'BANK_TRANSFER'
                                ? 'bg-emerald-600 text-white shadow-2xs'
                                : 'text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            🏦 Transfer
                          </button>
                        </div>
                      </div>

                      {/* Kru Penyetor */}
                      <div>
                        <Label className="text-[10px] text-slate-600 font-medium">Kru Penyetor:</Label>
                        <select
                          className="w-full mt-1 border border-slate-300 rounded px-2 py-1 bg-white text-xs font-medium"
                          value={depositorCrewId}
                          onChange={(e) => setDepositorCrewId(e.target.value)}
                        >
                          {summary.spj.crewAssignments?.map((ca) => (
                            <option key={ca.crewId} value={ca.crewId}>
                              {ca.crew?.name} ({ca.role})
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Akun Penerima Setoran Tiket */}
                      {revenuePaymentMethod === 'CASH' ? (
                        <div>
                          <Label className="text-[10px] text-slate-600 font-medium">
                            Kas Pool Penerima Fisik Setoran:
                          </Label>
                          <select
                            className="w-full mt-1 border border-slate-300 rounded px-2 py-1 bg-white text-xs font-medium"
                            value={revenueCashAccountId}
                            onChange={(e) => setRevenueCashAccountId(e.target.value)}
                          >
                            {cashAccounts.map((acc) => (
                              <option key={acc.id} value={acc.id}>
                                {acc.code} - {acc.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div>
                            <Label className="text-[10px] text-slate-600 font-medium">
                              Rekening Bank Perusahaan Penerima:
                            </Label>
                            <select
                              className="w-full mt-1 border border-slate-300 rounded px-2 py-1 bg-white text-xs font-medium"
                              value={revenueBankAccountId}
                              onChange={(e) => setRevenueBankAccountId(e.target.value)}
                            >
                              {bankAccounts.map((b) => (
                                <option key={b.id} value={b.id}>
                                  {b.bankName} - {b.accountName || b.code}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <Label className="text-[10px] text-slate-600 font-medium">
                              No. Referensi / Bukti Transfer Tiket <span className="text-rose-500">*</span>
                            </Label>
                            <Input
                              className="h-7 text-xs bg-white font-mono mt-0.5"
                              placeholder="Contoh: TRF-BCA-98124 atau No. Transaksi"
                              value={revenueTransferReference}
                              onChange={(e) => setRevenueTransferReference(e.target.value)}
                            />
                          </div>
                        </div>
                      )}

                      {/* Catatan Setoran */}
                      <div>
                        <Input
                          value={remittanceNotes}
                          onChange={(e) => setRemittanceNotes(e.target.value)}
                          placeholder="Catatan setoran (opsional)..."
                          className="h-7 text-xs bg-white"
                        />
                      </div>
                    </div>

                    {/* Input Nominal Setoran & Musyawarah di Bawah */}
                    <div className="space-y-2 pt-2">
                      <div>
                        <Label className="text-[10px] font-bold text-emerald-950 flex justify-between">
                          <span>Nominal Disetor:</span>
                          <span className="font-mono text-emerald-700">Target: {formatRupiah(summary.kantong2Revenue.balance)}</span>
                        </Label>
                        <div className="flex gap-2 mt-1">
                          <div className="relative flex-1">
                            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] font-bold text-slate-400 pointer-events-none">
                              Rp
                            </span>
                            <Input
                              type="text"
                              inputMode="numeric"
                              placeholder="0"
                              value={remittanceAmount > 0 ? remittanceAmount.toLocaleString('id-ID') : ''}
                              onChange={(e) => {
                                const raw = e.target.value.replace(/\D/g, '');
                                setRemittanceAmount(raw ? parseInt(raw, 10) : 0);
                              }}
                              className="h-8 pl-8 text-xs font-mono font-bold bg-white"
                            />
                          </div>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-8 text-xs font-semibold text-emerald-800 border-emerald-300 bg-white hover:bg-emerald-100"
                            onClick={() => setRemittanceAmount(summary.kantong2Revenue.balance)}
                          >
                            Pas
                          </Button>
                        </div>
                      </div>

                      {/* Tombol Musyawarah Kru jika masih kurang */}
                      {liveRevenueBalance > 0 && (
                        <div>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="w-full text-xs text-amber-800 border-amber-300 bg-amber-50 hover:bg-amber-100"
                            onClick={() => setShowMusyawarahHelper(!showMusyawarahHelper)}
                          >
                            <Users className="h-3.5 w-3.5 mr-1" />
                            Lapis 1: Patungan Kru Meja Kasir (Tutup Kekurangan)
                          </Button>

                          {showMusyawarahHelper && (
                            <div className="mt-2 p-2 bg-amber-100/70 rounded-lg border border-amber-300 text-[11px] space-y-1.5">
                              <p className="font-semibold text-amber-900">
                                Kru patungan tunai di kasir menggenapkan kekurangan Rp {liveRevenueBalance.toLocaleString('id-ID')}:
                              </p>
                              <div className="flex gap-2">
                                <div className="relative flex-1">
                                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] font-bold text-slate-400 pointer-events-none">
                                    Rp
                                  </span>
                                  <Input
                                    type="text"
                                    inputMode="numeric"
                                    placeholder="0"
                                    value={
                                      musyawarahAmount > 0
                                        ? musyawarahAmount.toLocaleString('id-ID')
                                        : liveRevenueBalance > 0
                                          ? liveRevenueBalance.toLocaleString('id-ID')
                                          : ''
                                    }
                                    onChange={(e) => {
                                      const raw = e.target.value.replace(/\D/g, '');
                                      setMusyawarahAmount(raw ? parseInt(raw, 10) : 0);
                                    }}
                                    className="h-7 pl-8 text-xs bg-white font-mono font-bold"
                                  />
                                </div>
                                <Button size="sm" className="h-7 text-xs bg-amber-700 text-white" onClick={handleApplyMusyawarah}>
                                  Genapkan
                                </Button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-[11px] flex items-center gap-2 flex-1">
                    <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>Seluruh penerimaan tiket &amp; kargo kru telah disetorkan penuh.</span>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* ------------------------------------------------------------- */}
          {/* RINGKASAN MEJA KASIR POOL (BKM & BKK) */}
          {/* ------------------------------------------------------------- */}
          <Card className="border border-slate-200 bg-white p-4 rounded-xl space-y-3.5">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <Receipt className="h-4 w-4 text-slate-600" /> Ringkasan Fisik Laci Kasir Pool &amp; Bank (BKM / BKK)
            </h4>

            {/* Grid 3 Kotak Statistik Penerimaan Kasir */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-emerald-50/60 border border-emerald-200">
                <span className="text-emerald-800 block text-[11px] font-semibold flex items-center gap-1">
                  <Coins className="h-3.5 w-3.5" /> 💵 Kas Fisik Masuk Laci:
                </span>
                <span className="font-mono font-bold text-emerald-900 text-base mt-0.5 block">
                  {formatRupiah(liveCashIn)}
                </span>
                <span className="text-[10px] text-emerald-700 block mt-0.5">
                  Uang tunai kertas riil diterima kasir pool
                </span>
              </div>

              <div className="p-3 rounded-lg bg-blue-50/60 border border-blue-200">
                <span className="text-blue-800 block text-[11px] font-semibold flex items-center gap-1">
                  <Landmark className="h-3.5 w-3.5" /> 🏦 Transfer Masuk Rekening Bank:
                </span>
                <span className="font-mono font-bold text-blue-900 text-base mt-0.5 block">
                  {formatRupiah(liveBankIn)}
                </span>
                <span className="text-[10px] text-blue-700 block mt-0.5">
                  Mutasi non-tunai m-Banking kru ke rekening korporat
                </span>
              </div>

              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <span className="text-slate-600 block text-[11px] font-semibold flex items-center gap-1">
                  <Receipt className="h-3.5 w-3.5" /> Total Diterima Kasir (BKM):
                </span>
                <span className="font-mono font-bold text-slate-900 text-base mt-0.5 block">
                  {formatRupiah(liveTotalReceived)}
                </span>
                <span className="text-[10px] text-slate-500 block mt-0.5">
                  Total sah penerimaan kasir pool
                </span>
              </div>
            </div>

            {/* Kebijakan Penyaluran Hak Kru */}
            {summary.cashDesk.pendingMealPayments.length > 0 && (
              <div className="p-3 rounded-lg border border-slate-200 bg-slate-50 text-xs space-y-2">
                <div className="flex items-start gap-2">
                  <Info className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-semibold text-slate-800">
                      Penyaluran Hak Kompensasi Kru ({formatRupiah(summary.cashDesk.totalCrewCompensationPayable)}):
                    </p>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      • <strong>Standar SOP (Default: Tidak Dicentang):</strong> Ditransfer via bank oleh Finance kantor pusat. Kasir pool tidak mengeluarkan uang tunai.
                    </p>
                  </div>
                </div>

                <div className="pt-1.5 flex items-center gap-2 border-t border-slate-200">
                  <input
                    type="checkbox"
                    id="cashPaid"
                    checked={cashPaidToCrew}
                    onChange={(e) => setCashPaidToCrew(e.target.checked)}
                    className="h-4 w-4 rounded text-amber-600 focus:ring-amber-500 border-slate-300 cursor-pointer"
                  />
                  <Label htmlFor="cashPaid" className="text-xs font-semibold text-slate-800 cursor-pointer select-none">
                    Bayarkan tunai langsung dari laci kasir pool sekarang (Voucher BKK: {formatRupiah(summary.cashDesk.totalCrewCompensationPayable)})
                  </Label>
                </div>
              </div>
            )}

            {/* Saldo Kas Fisik Bersih di Laci Kasir */}
            <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-100 border border-slate-200 text-xs">
              <span className="font-semibold text-slate-700">
                Kas Fisik Bersih Bertambah di Laci Pool:
              </span>
              <span className="font-mono font-bold text-sm text-slate-900">
                {formatRupiah(liveNetCashDrawer)}
              </span>
            </div>

            {/* TANGGAL PEMBUKUAN AKUNTANSI & CATATAN KASIR (HIGHLIGHTED & JELAS LABA RUGI) */}
            <div className="p-4 bg-gradient-to-r from-blue-50/90 via-indigo-50/50 to-blue-50/90 border-2 border-blue-200/90 rounded-xl space-y-3 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-blue-600 text-white rounded-lg shadow-2xs">
                      <Calendar className="w-4 h-4" />
                    </div>
                    <div>
                      <Label className="text-xs font-bold text-blue-950 flex items-center gap-1.5">
                        Tanggal Pembukuan Akuntansi &amp; Pengakuan Laba Rugi <span className="text-rose-500">*</span>
                      </Label>
                      <span className="text-[10px] font-semibold text-blue-700 bg-blue-100/80 px-2 py-0.5 rounded-full inline-block mt-0.5">
                        Matching Principle • General Ledger
                      </span>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-600 leading-relaxed pl-8">
                    Tanggal ini menjadi acuan pembukuan resmi di Buku Besar (GL) untuk <strong>seluruh Pendapatan</strong> (Tiket Kru &amp; Agen) serta <strong>Beban Operasional</strong> (BBM Solar, Tol, Servis Makan, &amp; Uang Koordinasi) pada Laporan Laba Rugi.
                  </p>
                  <p className="text-[10px] text-slate-500 italic pl-8">
                    💡 <em>Default: Otomatis diisi tanggal jalan/selesai armada agar laba rugi ritase tercatat pada hari operasional yang tepat.</em>
                  </p>
                </div>

                <div className="w-full sm:w-52 shrink-0 sm:pt-1">
                  <div className="bg-white p-1 rounded-lg border border-blue-200 shadow-2xs">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block px-1.5 pt-0.5">
                      Pilih Tanggal (DD/MM/YYYY):
                    </span>
                    <DatePicker
                      value={journalDate}
                      onChange={setJournalDate}
                      className="h-8 bg-transparent"
                      placeholder="DD/MM/YYYY"
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-blue-200/70">
                <Label className="text-[11px] font-semibold text-slate-700">Catatan Settlement Kasir (Opsional):</Label>
                <Input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Misal: Seluruh setoran tiket agen & pengembalian UJ telah diperiksa dan cocok..."
                  className="text-xs bg-white mt-1 border-blue-200 focus-visible:ring-blue-500"
                />
              </div>
            </div>
          </Card>

          {/* TEMUAN SELISIH SISTEMIK */}
          {summary.discrepancies.length > 0 && (
            <div className="p-3.5 bg-rose-50 rounded-xl border border-rose-200 text-xs text-rose-900 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold flex items-center gap-1.5">
                  <AlertTriangle className="h-4 w-4 text-rose-600" />
                  Ada {summary.discrepancies.length} Temuan Selisih Kas Sistemik Tercatat
                </span>
                <Badge variant="outline" className="border-rose-300 text-rose-800">
                  {summary.discrepancies[0].resolutionStatus}
                </Badge>
              </div>
              <p className="text-[11px] text-rose-800">
                Alasan Kasir: {summary.discrepancies[0].reason} (Nominal: {formatRupiah(summary.discrepancies[0].differenceAmount)})
              </p>
            </div>
          )}
        </div>

        {/* FOOTER ACTIONS */}
        <div className="flex items-center justify-between border-t pt-4 mt-4">
          <div className="flex items-center gap-2">
            {!canSettleImmediately && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-xs text-rose-700 border-rose-300 bg-rose-50 hover:bg-rose-100"
                onClick={() => onOpenDiscrepancyModal(summary)}
              >
                <AlertCircle className="h-4 w-4 mr-1 text-rose-600" />
                Lapis 2: Catat Selisih Kasir (Jalur Sistemik FM)
              </Button>
            )}

            {isOperationalCompleted && summary.spj.financialStatus !== 'SETTLED' && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-xs text-amber-800 border-amber-300 bg-amber-50 hover:bg-amber-100 font-semibold"
                onClick={() => setShowReopenDialog(true)}
              >
                <RotateCcw className="h-3.5 w-3.5 mr-1 text-amber-600" />
                Kembalikan ke Operasional (Reopen SPJ)
              </Button>
            )}
          </div>

          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={onClose} disabled={submitting}>
              Batal
            </Button>
            <Button
              size="sm"
              disabled={submitting || !canSubmitSettlement}
              onClick={() => {
                if (ujReturnAmount > 0 && ujPaymentMethod === 'BANK_TRANSFER' && !ujTransferReference.trim()) {
                  toast.error('Harap masukkan nomor referensi transfer bank untuk sisa UJ (Kantong 1).');
                  return;
                }
                if (remittanceAmount > 0 && revenuePaymentMethod === 'BANK_TRANSFER' && !revenueTransferReference.trim()) {
                  toast.error('Harap masukkan nomor referensi transfer bank untuk setoran tiket (Kantong 2).');
                  return;
                }
                setShowConfirmSettlementDialog(true);
              }}
              title={
                !isOperationalCompleted
                  ? 'Armada bus belum tiba di garasi (status belum COMPLETED)'
                  : !canSettleImmediately
                    ? 'Pastikan UJ Balanced dan Setoran Kas Matched'
                    : 'Konfirmasi dan terbitkan BKM kasir pool'
              }
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Check className="mr-1.5 h-4 w-4" /> Selesaikan &amp; Terbitkan BKM
            </Button>
          </div>
        </div>

        {/* MODAL KONFIRMASI FINAL REKONSILIASI KASIR & PENERBITAN BKM */}
        <Dialog open={showConfirmSettlementDialog} onOpenChange={setShowConfirmSettlementDialog}>
          <DialogContent className="max-w-lg bg-white text-slate-900 border-none shadow-2xl p-6">
            <DialogHeader className="border-b pb-3">
              <DialogTitle className="text-base font-bold flex items-center gap-2 text-emerald-700">
                <Check className="h-5 w-5 text-emerald-600" /> Konfirmasi Rekonsiliasi Kasir &amp; Terbitkan BKM
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-3 py-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="flex justify-between items-center text-slate-700">
                  <span className="font-semibold">Dokumen SPJ:</span>
                  <span className="font-mono font-bold text-slate-900">{summary.spj.spjNo} ({summary.spj.vehicle?.code})</span>
                </div>
                <div className="flex justify-between items-center text-slate-700">
                  <span className="font-semibold">Tanggal Pembukuan GL:</span>
                  <span className="font-mono font-bold text-blue-800">{isoToDisplayDate(journalDate) || 'Default Tanggal SPJ'}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-2.5 rounded-lg border border-blue-200 bg-blue-50/60 space-y-1">
                  <span className="text-[11px] text-blue-900 block font-semibold">Kantong 1 (Uang Jalan):</span>
                  <span className="font-mono font-bold text-blue-700 block text-xs">
                    BALANCED ✅
                  </span>
                  <span className="text-[10px] text-slate-600 block">
                    Metode: {ujReturnAmount > 0 ? (ujPaymentMethod === 'BANK_TRANSFER' ? '🏦 Transfer Bank' : '💵 Tunai') : 'Nihil'}
                  </span>
                  {ujPaymentMethod === 'BANK_TRANSFER' && ujTransferReference && (
                    <span className="text-[10px] text-blue-800 font-mono block">Ref: {ujTransferReference}</span>
                  )}
                </div>

                <div className="p-2.5 rounded-lg border border-emerald-200 bg-emerald-50/60 space-y-1">
                  <span className="text-[11px] text-emerald-900 block font-semibold">Kantong 2 (Setoran Kas):</span>
                  <span className="font-mono font-bold text-emerald-700 block text-xs">
                    MATCHED ✅
                  </span>
                  <span className="text-[10px] text-slate-600 block">
                    Metode: {remittanceAmount > 0 ? (revenuePaymentMethod === 'BANK_TRANSFER' ? '🏦 Transfer Bank' : '💵 Tunai') : 'Nihil'}
                  </span>
                  {revenuePaymentMethod === 'BANK_TRANSFER' && revenueTransferReference && (
                    <span className="text-[10px] text-emerald-800 font-mono block">Ref: {revenueTransferReference}</span>
                  )}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-100/80 border border-slate-200 space-y-1.5 font-mono text-[11px]">
                <div className="flex justify-between text-slate-700">
                  <span>💵 Total Fisik Masuk Laci Kasir:</span>
                  <span className="font-bold text-emerald-700">{formatRupiah(liveCashIn)}</span>
                </div>
                <div className="flex justify-between text-slate-700">
                  <span>🏦 Total Mutasi Masuk Bank:</span>
                  <span className="font-bold text-blue-700">{formatRupiah(liveBankIn)}</span>
                </div>
                <div className="flex justify-between text-slate-700">
                  <span>Hak Kru Dibayar Tunai (BKK):</span>
                  <span className="font-bold text-amber-700">
                    {cashPaidToCrew ? formatRupiah(summary.cashDesk.totalCrewCompensationPayable) : 'Rp 0'}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-300 pt-1 text-xs font-bold text-slate-900">
                  <span>Net Fisik Kas Masuk Laci:</span>
                  <span className="text-emerald-800">{formatRupiah(liveNetCashDrawer)}</span>
                </div>
              </div>

              <p className="text-[11px] text-slate-500 leading-relaxed">
                ⚠️ Status SPJ akan dikunci menjadi <strong>SETTLED</strong>, voucher kasir (BKM) akan terbit, dan jurnal GL akan langsung diposting ke Buku Besar.
              </p>
            </div>

            <div className="flex justify-end gap-2 border-t pt-3 mt-1">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowConfirmSettlementDialog(false)}
                disabled={submitting}
              >
                Tinjau Kembali
              </Button>
              <Button
                size="sm"
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                disabled={submitting}
                onClick={async () => {
                  setShowConfirmSettlementDialog(false);
                  await handleProcessSettlement();
                }}
              >
                {submitting ? (
                  <>
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> Memproses...
                  </>
                ) : (
                  <>
                    <Check className="mr-1.5 h-3.5 w-3.5" /> Ya, Selesaikan &amp; Terbitkan BKM
                  </>
                )}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* MODAL DIALOG KONFIRMASI REOPEN SPJ */}
        <Dialog open={showReopenDialog} onOpenChange={setShowReopenDialog}>
          <DialogContent className="max-w-md bg-white text-slate-900 border-none shadow-xl p-5">
            <DialogHeader className="border-b pb-3">
              <DialogTitle className="text-base font-bold flex items-center gap-2 text-amber-700">
                <RotateCcw className="h-5 w-5" /> Kembalikan SPJ ke Operasional (Reopen)
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-3 py-2 text-xs">
              <p className="text-slate-600 leading-relaxed">
                Anda akan mengembalikan status SPJ <strong>{summary.spj.spjNo}</strong> dari <code>COMPLETED</code> kembali ke <strong><code>IN_PROGRESS</code></strong>. Tombol input tiket agen dan pengeluaran operasional akan aktif kembali di sistem.
              </p>
              <div>
                <Label className="text-[11px] font-bold text-slate-700">
                  Alasan Pembukaan Kembali (Audit Trail) <span className="text-rose-500">*</span>
                </Label>
                <textarea
                  value={reopenReason}
                  onChange={(e) => setReopenReason(e.target.value)}
                  placeholder="Contoh: Penambahan tiket agen transfer bank susulan / nota biaya yang belum dicatat operasional"
                  className="w-full mt-1.5 p-2 text-xs border border-slate-300 rounded-md focus:ring-1 focus:ring-amber-500 focus:outline-none min-h-18.75"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t pt-3 mt-1">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowReopenDialog(false)}
                disabled={reopening}
              >
                Batal
              </Button>
              <Button
                size="sm"
                className="bg-amber-600 hover:bg-amber-700 text-white font-semibold"
                disabled={reopening || !reopenReason.trim()}
                onClick={handleReopenSpj}
              >
                {reopening ? (
                  <>
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> Membuka Kembali...
                  </>
                ) : (
                  <>
                    <RotateCcw className="mr-1.5 h-3.5 w-3.5" /> Konfirmasi Buka Kembali
                  </>
                )}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </DialogContent>
    </Dialog>
  );
};
