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
import { DatePicker } from '@/components/ui/date-picker';
import { Label } from '@/components/ui/label';
import { CashBankService } from '@/services/cash-bank.service';
import { CashierService } from '@/services/cashier.service';
import { SpjService } from '@/services/spj.service';
import type {
  CashAccount,
  CreateSettlementFormData,
  SettlementSummary,
} from '@/types';
import {
  AlertCircle,
  AlertTriangle,
  Building2,
  Calendar,
  Check,
  Coins,
  Info,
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
  const [selectedCashAccountId, setSelectedCashAccountId] = useState<string>('');
  const [journalDate, setJournalDate] = useState<string>('');

  // Input pengembalian fisik sisa UJ (Kantong 1)
  const [ujReturnAmount, setUjReturnAmount] = useState<number>(0);

  // Input setoran tunai baru kru jika belum disetor (Kantong 2)
  const [depositorCrewId, setDepositorCrewId] = useState<string>('');
  const [remittanceAmount, setRemittanceAmount] = useState<number>(0);
  const [remittanceNotes, setRemittanceNotes] = useState<string>('');
  const [cashPaidToCrew, setCashPaidToCrew] = useState<boolean>(false);
  const [notes, setNotes] = useState<string>('');

  // Mode Musyawarah Kru (Lapis 1)
  const [showMusyawarahHelper, setShowMusyawarahHelper] = useState(false);
  const [musyawarahAmount, setMusyawarahAmount] = useState<number>(0);

  // Mode Reopen SPJ ke Operasional dari Meja Kasir
  const [showReopenDialog, setShowReopenDialog] = useState(false);
  const [reopenReason, setReopenReason] = useState('');
  const [reopening, setReopening] = useState(false);

  // Modal Konfirmasi Penyelesaian Kasir (BKM)
  const [showConfirmSettlementDialog, setShowConfirmSettlementDialog] = useState(false);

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

  const fetchSummary = async () => {
    try {
      const [resSummary, resCash] = await Promise.all([
        CashierService.getSettlementSummary(spjId),
        CashBankService.findAllCashAccounts(),
      ]);
      setSummary(resSummary);
      const accounts = resCash.data || [];
      setCashAccounts(accounts);

      // Auto-select Kas Pool sesuai Divisi SPJ
      if (accounts.length > 0) {
        const isWisata = resSummary.spj?.serviceType === 'WISATA';
        const defaultAcc = isWisata
          ? accounts.find((c) => c.code === 'CASH-OPS-WISATA' || c.name.toLowerCase().includes('wisata')) || accounts[0]
          : accounts.find((c) => c.code === 'CASH-OPS-AKAP' || c.name.toLowerCase().includes('akap')) || accounts[0];
        setSelectedCashAccountId(defaultAcc.id);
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

  // Lapis 1: Musyawarah Kru - Kru menutup kekurangan tunai di meja kasir
  const handleApplyMusyawarah = () => {
    if (!summary) return;
    const revBalance = summary.kantong2Revenue.balance;
    if (revBalance <= 0) {
      toast.info('Setoran kas penerimaan sudah genap, tidak ada kekurangan.');
      return;
    }
    setRemittanceAmount((prev) => prev + (musyawarahAmount || revBalance));
    setShowMusyawarahHelper(false);
    toast.success('Patungan fisik musyawarah kru ditambahkan ke setoran kas.');
  };

  const handleProcessSettlement = async () => {
    if (!selectedCashAccountId) {
      toast.error('Pilih rekening kas pool penerima terlebih dahulu.');
      return;
    }

    try {
      setSubmitting(true);

      const payload: CreateSettlementFormData = {
        spjId,
        cashAccountId: selectedCashAccountId,
        notes: notes.trim() || undefined,
        cashPaidToCrew,
        ujReturnAmount: ujReturnAmount > 0 ? ujReturnAmount : undefined,
        journalDate: journalDate || undefined,
      };

      // Jika ada setoran baru yang diinput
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
            cashAccountId: selectedCashAccountId,
            notes: remittanceNotes || 'Setoran kas kru di meja kasir',
            allocations,
          },
        ];
      }

      await CashierService.processSettlement(payload);
      toast.success('Rekonsiliasi Meja Kasir Pool berhasil diselesaikan!');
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

  // Live balance calculations reflecting current user inputs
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

  const liveTotalCashReceived =
    summary.cashDesk.totalCashReceived + ujReturnAmount + remittanceAmount;
  const liveNetCashPosition =
    liveTotalCashReceived - (cashPaidToCrew ? summary.cashDesk.totalCrewCompensationPayable : 0);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-5xl max-h-[92vh] overflow-y-auto bg-slate-50 text-slate-900 border-none shadow-2xl p-6">
        <DialogHeader className="border-b pb-4">
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-xl font-bold flex items-center gap-2 text-slate-800">
                <Receipt className="h-5 w-5 text-emerald-600" />
                Meja Kasir Pool: Rekonsiliasi SPJ {summary.spj.spjNo}
              </DialogTitle>
              <p className="text-xs text-slate-500 mt-1">
                Armada: <span className="font-semibold text-slate-700">{summary.spj.vehicle?.code} ({summary.spj.vehicle?.plateNumber})</span> |
                Status: <span className="font-semibold text-slate-700">{summary.spj.financialStatus}</span> |
                Ops: <Badge variant="outline" className={`ml-1 font-mono text-[10px] ${isOperationalCompleted ? 'bg-emerald-50 text-emerald-800 border-emerald-300' : 'bg-amber-50 text-amber-800 border-amber-300'}`}>{summary.spj.operationalStatus}</Badge>
              </p>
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

        <div className="space-y-6 pt-2">
          {/* PEMILIHAN KAS OPERASIONAL POOL & TANGGAL PEMBUKUAN (MATCHING PRINCIPLE) */}
          <div className="p-3.5 bg-slate-100/80 border border-slate-200 rounded-xl grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1">
              <Label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-emerald-600" />
                Laci Kasir / Kas Operasional Penerima <span className="text-red-500">*</span>
              </Label>
              <select
                className="w-full h-8 px-2.5 rounded-lg border border-slate-300 bg-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
                value={selectedCashAccountId}
                onChange={(e) => setSelectedCashAccountId(e.target.value)}
              >
                {cashAccounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.code} - {acc.name}
                  </option>
                ))}
              </select>
              <p className="text-[10px] text-muted-foreground leading-tight">
                Rekening kas pool yang menampung fisik uang masuk BKM atau mengeluarkan BKK.
              </p>
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-blue-600" />
                Tanggal Pembukuan Akuntansi (Matching Date) <span className="text-red-500">*</span>
              </Label>
              <DatePicker
                value={journalDate}
                onChange={setJournalDate}
                className="h-8"
                required
              />
              <p className="text-[10px] text-slate-500 leading-tight">
                Default: Tanggal operasional SPJ. Seluruh omzet &amp; beban diakui pada tanggal ini untuk penandingan Laba Rugi yang presisi.
              </p>
            </div>
          </div>

          {/* VISUALISASI DUA KANTONG KAS KRU (ANTI-NETTING) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* KANTONG 1: UANG JALAN (UJ) */}
            <Card className="border border-slate-200 bg-white shadow-sm overflow-hidden">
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
              <CardContent className="p-4 space-y-3 text-xs">
                <div className="flex justify-between items-center py-1 border-b border-slate-100">
                  <span className="text-slate-500">Plafon UJ Dicairkan:</span>
                  <span className="font-mono font-bold text-slate-800">
                    {formatRupiah(summary.kantong1Uj.totalDisbursed)}
                  </span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-100">
                  <span className="text-slate-500">Nota Pengeluaran Riil (BBM, Tol, Parkir, Lodging, dll):</span>
                  <span className="font-mono font-medium text-slate-700">
                    - {formatRupiah(summary.kantong1Uj.totalSpent)}
                  </span>
                </div>
                {/* JIKA ADA ROLLOVER SISA UJ KE BUS PENGGANTI (SKENARIO 3) */}
                {Number(summary.kantong1Uj.totalRolloverReturned || 0) > 0 && (
                  <div className="flex justify-between items-center py-1.5 border-b border-slate-100 text-indigo-700 bg-indigo-50/60 px-2 rounded-md">
                    <span className="flex items-center gap-1 font-medium">
                      <span>⇄</span> Estafet Rollover ke Bus Pengganti:
                    </span>
                    <span className="font-mono font-bold">
                      - {formatRupiah(summary.kantong1Uj.totalRolloverReturned)}
                    </span>
                  </div>
                )}
                {/* SISA FISIK UJ YANG DIKEMBALIKAN KE LACI KASIR POOL */}
                <div className="flex justify-between items-center py-1 border-b border-slate-100">
                  <span className="text-slate-500">
                    {Number(summary.kantong1Uj.totalRolloverReturned || 0) > 0
                      ? 'Sisa Fisik UJ Masuk Laci Kasir:'
                      : 'Sisa Fisik UJ Diserahkan Supir:'}
                  </span>
                  <span className="font-mono font-bold text-blue-700">
                    - {formatRupiah((summary.kantong1Uj.totalCashReturned || 0) + ujReturnAmount)}
                  </span>
                </div>
                <div className="flex justify-between items-center pt-2 font-bold text-sm">
                  <span className="text-slate-700">Saldo Sisa UJ:</span>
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

                {/* Input Formulir Pengembalian Fisik UJ */}
                {summary.kantong1Uj.balance > 0 && (
                  <div className="pt-2 p-2.5 bg-blue-50/70 border border-blue-200 rounded-lg space-y-1.5">
                    <Label className="text-[11px] font-bold text-blue-950 flex items-center justify-between">
                      <span>Fisik Sisa UJ Diserahkan Supir (Rp):</span>
                      <span className="font-mono text-blue-700">Target: {formatRupiah(summary.kantong1Uj.balance)}</span>
                    </Label>
                    <div className="flex gap-2">
                      <Input
                        type="number"
                        value={ujReturnAmount}
                        onChange={(e) => setUjReturnAmount(Number(e.target.value))}
                        className="h-8 text-xs font-mono font-bold bg-white"
                        placeholder="Contoh: 900000"
                      />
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
                )}

                {liveUjBalance !== 0 && (
                  <div className="rounded bg-rose-50 border border-rose-200 p-2 text-rose-800 text-[11px] flex gap-2 items-start mt-2">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
                    <div>
                      <p className="font-bold">Ada Selisih Uang Jalan Rp {liveUjBalance.toLocaleString('id-ID')}</p>
                      <p className="text-[10px] text-rose-600 mt-0.5">
                        Kru belum menyerahkan nota sah atau uang fisik untuk menutup selisih ini.
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* KANTONG 2: PENERIMAAN BRUTO PERUSAHAAN */}
            <Card className="border border-slate-200 bg-white shadow-sm overflow-hidden">
              <div className="bg-emerald-700 px-4 py-2.5 text-white flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Coins className="h-4 w-4" />
                  <span className="font-bold text-xs uppercase tracking-wide">
                    Kantong 2: Setoran Kas Tiket &amp; Kargo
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
              <CardContent className="p-4 space-y-3 text-xs">
                <div className="flex justify-between items-center py-1 border-b border-slate-100">
                  <span className="text-slate-500">Target Bruto Manifes Kru:</span>
                  <span className="font-mono font-bold text-slate-800">
                    {formatRupiah(summary.kantong2Revenue.totalExpected)}
                  </span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-100">
                  <span className="text-slate-500">Setoran Fisik Tercatat:</span>
                  <span className="font-mono font-medium text-slate-700">
                    {formatRupiah(summary.kantong2Revenue.totalRemitted + remittanceAmount)}
                  </span>
                </div>
                <div className="flex justify-between items-center pt-2 font-bold text-sm">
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

                {liveRevenueBalance > 0 && (
                  <div className="pt-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="w-full text-xs text-amber-800 border-amber-300 bg-amber-50 hover:bg-amber-100"
                      onClick={() => setShowMusyawarahHelper(!showMusyawarahHelper)}
                    >
                      <Users className="h-3.5 w-3.5 mr-1" />
                      Lapis 1: Musyawarah Kru di Meja Kasir (Tutup Kekurangan)
                    </Button>

                    {showMusyawarahHelper && (
                      <div className="mt-2 p-2.5 bg-amber-100/70 rounded-lg border border-amber-300 text-[11px] space-y-2">
                        <p className="font-semibold text-amber-900">
                          Kru patungan tunai di meja kasir untuk menggenapkan kekurangan setoran Rp {liveRevenueBalance.toLocaleString('id-ID')}:
                        </p>
                        <div className="flex gap-2">
                          <Input
                            type="number"
                            value={musyawarahAmount || liveRevenueBalance}
                            onChange={(e) => setMusyawarahAmount(Number(e.target.value))}
                            className="h-7 text-xs bg-white"
                          />
                          <Button size="sm" className="h-7 text-xs bg-amber-700 text-white" onClick={handleApplyMusyawarah}>
                            Genapkan
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* INPUT FORM SETORAN KAS AKTUAL DI MEJA KASIR */}
          {summary.kantong2Revenue.balance > 0 && (
            <Card className="border border-emerald-200 bg-emerald-50/40 p-4 rounded-xl">
              <h4 className="text-xs font-bold text-emerald-900 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                <Coins className="h-4 w-4 text-emerald-700" /> Penerimaan Uang Fisik Setoran Baru dari Kru
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
                <div>
                  <Label className="text-[11px] text-slate-600">Kas Akun Pool Kasir</Label>
                  <select
                    className="w-full mt-1 border border-slate-300 rounded px-2 py-1.5 bg-white text-xs"
                    value={selectedCashAccountId}
                    onChange={(e) => setSelectedCashAccountId(e.target.value)}
                  >
                    {cashAccounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.code} - {acc.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label className="text-[11px] text-slate-600">Kru Penyetor</Label>
                  <select
                    className="w-full mt-1 border border-slate-300 rounded px-2 py-1.5 bg-white text-xs"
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
                <div>
                  <Label className="text-[11px] text-slate-600">Nominal Fisik Disetor (Rp)</Label>
                  <Input
                    type="number"
                    value={remittanceAmount}
                    onChange={(e) => setRemittanceAmount(Number(e.target.value))}
                    className="mt-1 bg-white text-xs font-mono font-bold"
                  />
                </div>
                <div>
                  <Label className="text-[11px] text-slate-600">Catatan Setoran</Label>
                  <Input
                    value={remittanceNotes}
                    onChange={(e) => setRemittanceNotes(e.target.value)}
                    placeholder="Misal: Uang fisik tiket tunai & kargo disetor penuh"
                    className="mt-1 bg-white text-xs"
                  />
                </div>
              </div>
            </Card>
          )}

          {/* RINGKASAN POSISI KAS MEJA KASIR & PEMBAYARAN KRU */}
          <Card className="border border-slate-200 bg-white p-4 rounded-xl space-y-3">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <Receipt className="h-4 w-4 text-slate-600" /> Ringkasan Fisik Laci Kasir Pool (BKM &amp; BKK)
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <span className="text-slate-500 block text-[11px]">Total Fisik Masuk (BKM):</span>
                <span className="font-mono font-bold text-emerald-700 text-base">
                  {formatRupiah(liveTotalCashReceived)}
                </span>
                <span className="text-[10px] text-slate-500 block mt-0.5 leading-snug">
                  Sisa UJ Fisik ({formatRupiah((summary.kantong1Uj.totalCashReturned || 0) + ujReturnAmount)}) + Setoran Kas ({formatRupiah(summary.kantong2Revenue.totalRemitted + remittanceAmount)})
                  {Number(summary.kantong1Uj.totalRolloverReturned || 0) > 0 && (
                    <span className="block text-indigo-600 font-medium mt-0.5">
                      ⇄ Rollover ke Bus Pengganti: {formatRupiah(summary.kantong1Uj.totalRolloverReturned)} (Dialihkan Non-Kas)
                    </span>
                  )}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <span className="text-slate-500 block text-[11px]">Hak Kru Dibayar Tunai (BKK):</span>
                <span className="font-mono font-bold text-amber-700 text-base">
                  {cashPaidToCrew ? formatRupiah(summary.cashDesk.totalCrewCompensationPayable) : 'Rp 0'}
                </span>
                <span className="text-[10px] text-slate-400 block mt-0.5">Premi, Perpal &amp; Komisi Kargo</span>
              </div>
              <div className="p-3 rounded-lg bg-emerald-50/70 border border-emerald-200">
                <span className="text-emerald-800 block text-[11px] font-semibold">Net Kas Bertambah di Pool:</span>
                <span className="font-mono font-bold text-emerald-900 text-base">
                  {formatRupiah(liveNetCashPosition)}
                </span>
                <span className="text-[10px] text-emerald-700 block mt-0.5">Fisik bersih masuk laci kasir</span>
              </div>
            </div>

            {/* KETERANGAN KEBIJAKAN PEMBAYARAN HAK KRU */}
            {summary.cashDesk.pendingMealPayments.length > 0 && (
              <div className="p-3 rounded-lg border border-slate-200 bg-slate-50 text-xs space-y-2.5">
                <div className="flex items-start gap-2">
                  <Info className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-semibold text-slate-800">
                      Kebijakan Penyaluran Hak Kompensasi Kru ({formatRupiah(summary.cashDesk.totalCrewCompensationPayable)}):
                    </p>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      • <strong>Standar SOP (Default: Tidak Dicentang):</strong> Hak kru (premi ritase, perpal, komisi kargo) ditampung sebagai kewajiban dan <em>akan ditransfer via Bank Transfer</em> oleh tim Finance kantor pusat. Kasir pool hanya menerima kas masuk bruto (BKM) tanpa mengeluarkan uang garasi.
                    </p>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      • <strong>Pengecualian Tunai (Jika Dicentang):</strong> Kasir pool membayarkan uang tunai fisik langsung dari laci kasir pool ke kru saat kedatangan bus melalui voucher BKK resmi.
                    </p>
                  </div>
                </div>

                {/* Checkbox Opsi Tunai */}
                <div className="pt-2 flex items-center gap-2 border-t border-slate-200">
                  <input
                    type="checkbox"
                    id="cashPaid"
                    checked={cashPaidToCrew}
                    onChange={(e) => setCashPaidToCrew(e.target.checked)}
                    className="h-4 w-4 rounded text-amber-600 focus:ring-amber-500 border-slate-300 cursor-pointer"
                  />
                  <Label htmlFor="cashPaid" className="text-xs font-semibold text-slate-800 cursor-pointer select-none">
                    Bayarkan hak kru tunai langsung dari laci kasir pool sekarang (Voucher BKK)
                  </Label>
                </div>

                {/* Konfirmasi Pembayaran Tunai Muncul jika Dicentang */}
                {cashPaidToCrew && (
                  <div className="p-2.5 rounded-md bg-amber-50 border border-amber-300 text-[11px] text-amber-900 flex items-start gap-2 animate-in fade-in duration-200">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <strong className="font-semibold">Konfirmasi Pengeluaran Kas Fisik:</strong> Anda akan mengeluarkan uang tunai fisik sebesar{' '}
                      <strong className="underline">{formatRupiah(summary.cashDesk.totalCrewCompensationPayable)}</strong> dari laci kasir pool kepada kru. Voucher BKK resmi akan terbit dan hak kru berstatus Lunas (PAID) tanpa proses transfer bank Finance kantor pusat.
                    </div>
                  </div>
                )}
              </div>
            )}

            <div>
              <Label className="text-[11px] text-slate-600">Catatan Proses Settlement (Opsional)</Label>
              <Input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Misal: Seluruh kas tiket fisik dan pengembalian UJ telah diterima kasir pool..."
                className="text-xs bg-slate-50 mt-1"
              />
            </div>
          </Card>

          {/* TEMUAN SELISIH YANG TERCATAT JIKA ADA */}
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
              {summary.discrepancies[0].resolutionStatus === 'RESOLVED' && (
                <div className="text-[11px] text-emerald-800 bg-emerald-100/60 p-2 rounded">
                  ✅ <strong>Keputusan FM:</strong> {summary.discrepancies[0].resolutionDecision} ({summary.discrepancies[0].investigationNotes})
                </div>
              )}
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
                title="Kembalikan status SPJ ke IN_PROGRESS jika supir/agen membawa tiket atau nota susulan yang belum tercatat"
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
              onClick={() => setShowConfirmSettlementDialog(true)}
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

            <div className="space-y-3.5 py-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex justify-between items-center text-slate-700">
                  <span className="font-semibold">Dokumen SPJ:</span>
                  <span className="font-mono font-bold text-slate-900">{summary.spj.spjNo} ({summary.spj.vehicle?.code})</span>
                </div>
                <div className="flex justify-between items-center text-slate-700">
                  <span className="font-semibold">Status Operasional:</span>
                  <Badge variant="outline" className="bg-emerald-50 text-emerald-800 border-emerald-300 font-bold">
                    COMPLETED (Tiba di Pool) ✅
                  </Badge>
                </div>
                <div className="flex justify-between items-center text-slate-700">
                  <span className="font-semibold">Tanggal Pembukuan GL:</span>
                  <span className="font-mono font-bold text-blue-800">{journalDate || 'Default Tanggal SPJ'}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-2.5 rounded-lg border border-blue-200 bg-blue-50/60">
                  <span className="text-[11px] text-blue-900 block font-semibold">Kantong 1 (Uang Jalan):</span>
                  <span className="font-mono font-bold text-blue-700 block text-xs mt-0.5">
                    BALANCED ✅
                  </span>
                  <span className="text-[10px] text-slate-500 block mt-0.5">
                    {Number(summary.kantong1Uj.totalRolloverReturned || 0) > 0 ? (
                      <>
                        Rollover ke Bus Pengganti: {formatRupiah(summary.kantong1Uj.totalRolloverReturned)}
                        {((summary.kantong1Uj.totalCashReturned || 0) + ujReturnAmount) > 0 &&
                          ` • Fisik Kasir: ${formatRupiah((summary.kantong1Uj.totalCashReturned || 0) + ujReturnAmount)}`}
                      </>
                    ) : (
                      `Sisa UJ Fisik: ${formatRupiah(summary.kantong1Uj.totalReturned + ujReturnAmount)}`
                    )}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg border border-emerald-200 bg-emerald-50/60">
                  <span className="text-[11px] text-emerald-900 block font-semibold">Kantong 2 (Setoran Kas):</span>
                  <span className="font-mono font-bold text-emerald-700 block text-xs mt-0.5">
                    MATCHED ✅
                  </span>
                  <span className="text-[10px] text-slate-500 block mt-0.5">
                    Fisik Disetor: {formatRupiah(summary.kantong2Revenue.totalRemitted + remittanceAmount)}
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-100/80 border border-slate-200 space-y-1.5 font-mono text-[11px]">
                <div className="flex justify-between text-slate-700">
                  <span>Total Fisik Masuk (BKM):</span>
                  <span className="font-bold text-emerald-700">
                    {formatRupiah(liveTotalCashReceived)}
                    {liveTotalCashReceived === 0 && (
                      <span className="text-[10px] text-slate-500 font-sans font-normal ml-1">
                        (Nihil - Sisa UJ Dialihkan via Rollover)
                      </span>
                    )}
                  </span>
                </div>
                <div className="flex justify-between text-slate-700">
                  <span>Hak Kru Dibayar Tunai (BKK):</span>
                  <span className="font-bold text-amber-700">
                    {cashPaidToCrew ? formatRupiah(summary.cashDesk.totalCrewCompensationPayable) : 'Rp 0 (Transfer Bank)'}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-300 pt-1 text-xs font-bold text-slate-900">
                  <span>Net Kas Fisik Masuk Laci:</span>
                  <span className="text-emerald-800">{formatRupiah(liveNetCashPosition)}</span>
                </div>
              </div>

              <p className="text-[11px] text-slate-500 leading-relaxed">
                ⚠️ <strong>Perhatian:</strong> Dengan mengklik tombol di bawah, status SPJ akan resmi dikunci menjadi <strong>SETTLED</strong>, voucher bukti kas (BKM) akan diterbitkan, dan jurnal GL atomik akan langsung diposting ke Buku Besar.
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
