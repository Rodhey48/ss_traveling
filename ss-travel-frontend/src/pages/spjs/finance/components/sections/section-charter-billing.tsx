import { useState, useEffect, useCallback } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ArService } from '@/services/ar.service';
import { useAuth } from '@/hooks/use-auth';
import { usePermission } from '@/hooks/use-permission';
import type { Spj, CharterContractStatus } from '@/types';
import {
  Building2,
  DollarSign,
  FileCheck2,
  CheckCircle2,
  Clock,
  Receipt,
  RotateCcw,
  Sparkles,
  Gift,
  Zap,
  X,
} from 'lucide-react';
import { formatRupiah } from '../../utils';
import { CreateDownPaymentModal } from '@/pages/ar-invoices/components/CreateDownPaymentModal';
import { CreateCharterPelunasanModal } from '@/pages/ar-invoices/components/CreateCharterPelunasanModal';
import { PayCharterCashbackModal } from '@/pages/ar-invoices/components/PayCharterCashbackModal';
import { SettleCharterContractModal } from '@/pages/ar-invoices/components/SettleCharterContractModal';
import { useNavigate } from 'react-router-dom';

interface SectionCharterBillingProps {
  spj: Spj;
  canDisburseUj?: boolean;
  onRefreshSpj: () => void;
}

export default function SectionCharterBilling({
  spj,
  onRefreshSpj,
}: SectionCharterBillingProps) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isCreate: canCreateAr, isRead: canReadAr } = usePermission('/ar-invoices');

  const isSuperAdmin =
    user?.role === 'SUPER_ADMIN' ||
    user?.role?.toUpperCase() === 'SUPER_ADMIN' ||
    Boolean(
      user?.roles?.some(
        (r: any) => r.name === 'SUPER_ADMIN' || r.name?.toUpperCase() === 'SUPER_ADMIN',
      ),
    );

  const isFinanceRole =
    user?.role === 'FINANCE_MANAGER' ||
    user?.role === 'ACCOUNTANT' ||
    user?.role === 'FINANCE_AR_AP' ||
    Boolean(
      user?.roles?.some((r: any) =>
        ['FINANCE_MANAGER', 'ACCOUNTANT', 'FINANCE_AR_AP'].includes(r.name),
      ),
    );

  // Kontrol Akses Segregation of Duties (SOD): Hanya tim Keuangan/AR yang berhak memposting DP & Pelunasan
  const canManageCharterAr = isSuperAdmin || isFinanceRole || canCreateAr;
  const canViewArModule = isSuperAdmin || isFinanceRole || canReadAr;

  const [charterStatus, setCharterStatus] = useState<CharterContractStatus | null>(null);
  const [loading, setLoading] = useState(false);

  // Modals state
  const [isDpModalOpen, setIsDpModalOpen] = useState(false);
  const [isPelunasanModalOpen, setIsPelunasanModalOpen] = useState(false);
  const [isCashbackModalOpen, setIsCashbackModalOpen] = useState(false);
  const [isSettleModalOpen, setIsSettleModalOpen] = useState(false);

  // State untuk show/hide kartu cashback kondisional
  const [showCashbackCard, setShowCashbackCard] = useState(false);

  const customerName =
    spj.tripSchedule?.customer?.institutionName ||
    spj.tripSchedule?.customer?.picName ||
    spj.tripSchedule?.picName ||
    'Pelanggan Sewa Wisata';

  const customerId = spj.tripSchedule?.customerId;
  const totalPackagePrice = Number(spj.tripSchedule?.totalPackagePrice || 0);

  const fetchCharterStatus = useCallback(async () => {
    if (!spj.id) return;
    try {
      setLoading(true);
      const res = await ArService.getCharterStatus(spj.id);
      setCharterStatus(res);
    } catch {
      // Ignored
    } finally {
      setLoading(false);
    }
  }, [spj.id]);

  useEffect(() => {
    fetchCharterStatus();
  }, [fetchCharterStatus]);

  const handleSuccess = () => {
    fetchCharterStatus();
    onRefreshSpj();
  };

  const dpReceived = Number(charterStatus?.downPaymentReceived || 0);
  const hasDp = dpReceived > 0;
  const invoiced = Number(charterStatus?.totalInvoiced || 0);
  const hasInvoice = invoiced > 0;
  const isFullyPaid = Boolean(charterStatus?.isFullyPaid);
  const remaining = Number(charterStatus?.remainingBalance || 0);

  // Perhitungan Dinamis Termin Kontrak
  const isPaidUpfront = dpReceived >= totalPackagePrice && totalPackagePrice > 0;
  const dpPercentage = totalPackagePrice > 0 ? Math.round((dpReceived / totalPackagePrice) * 100) : 30;
  const pelunasanPercentage = Math.max(0, 100 - dpPercentage);
  const unbilledRemaining = Math.max(0, totalPackagePrice - dpReceived);
  const expectedDp = hasDp ? dpReceived : Math.round(totalPackagePrice * 0.3);
  const expectedPelunasan = hasInvoice ? invoiced : unbilledRemaining;
  const remainingToSettle = hasInvoice ? remaining : unbilledRemaining;

  // Data Cashback Rekanan B2B
  const cashbackItems = charterStatus?.cashback?.items || [];
  const paidCashbackItems = cashbackItems.filter((i) => i.status === 'PAID');
  const pendingApItems = cashbackItems.filter((i) => i.source === 'AP_INVOICE' && i.status !== 'PAID');
  const totalCashbackPaid = charterStatus?.cashback?.totalAmount || 0;
  const hasCashbackPaid = Boolean(charterStatus?.cashback?.isPaid) && totalCashbackPaid > 0;
  const hasPendingAp = pendingApItems.length > 0;
  const totalPendingAp = pendingApItems.reduce((acc, curr) => acc + (curr.amount || 0), 0);
  const firstCashbackItem = paidCashbackItems[0];
  const firstPendingApItem = pendingApItems[0];

  // Cashback Card hanya ditampilkan jika sudah pernah ada transaksi cashback ATAU pengguna mengaktifkannya
  const isCashbackVisible = hasCashbackPaid || hasPendingAp || showCashbackCard;

  // Grid layout dinamis sesuai kondisi termin & cashback
  const gridColsClass = isPaidUpfront
    ? isCashbackVisible
      ? 'grid-cols-1 md:grid-cols-2'
      : 'grid-cols-1'
    : isCashbackVisible
      ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
      : 'grid-cols-1 md:grid-cols-2';

  return (
    <div className="space-y-4 pt-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-bold text-foreground flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                <Receipt className="w-4 h-4" />
              </span>
              3. Kontrak Sewa Wisata &amp; Penagihan (Charter Billing)
            </h3>

            {isPaidUpfront ? (
              <Badge className="bg-emerald-600 text-white font-mono text-[11px] font-bold gap-1">
                <CheckCircle2 className="w-3 h-3" /> Lunas 100% di Muka
              </Badge>
            ) : hasDp ? (
              <Badge className="bg-indigo-600/90 text-white font-mono text-[11px] font-bold">
                ✓ DP {dpPercentage}% Terbayar
              </Badge>
            ) : null}

            {!isPaidUpfront && hasInvoice && (
              <Badge
                variant="outline"
                className={`font-mono text-[11px] font-bold ${
                  isFullyPaid
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300'
                    : 'bg-amber-50 text-amber-700 border-amber-300 dark:bg-amber-950/40 dark:text-amber-300'
                }`}
              >
                {isFullyPaid ? '✓ Pelunasan Lunas' : `Sisa Tagihan: ${formatRupiah(remaining)}`}
              </Badge>
            )}

            {hasCashbackPaid && (
              <Badge className="bg-purple-600/90 text-white font-mono text-[11px] font-bold gap-1">
                <Gift className="w-3 h-3" /> Cashback {formatRupiah(totalCashbackPaid)}
              </Badge>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            {isPaidUpfront
              ? 'Kontrak ini telah dilunasi penuh 100% di muka oleh pelanggan. Tidak ada tagihan termin kedua.'
              : 'Kelola alur penerimaan uang muka (DP), penagihan pelunasan sisa kontrak, dan komisi/cashback rekanan B2B.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchCharterStatus}
            disabled={loading}
            className="h-8 text-xs gap-1.5 border-slate-300 dark:border-zinc-700"
            title="Segarkan status pembayaran"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh Status
          </Button>

          {canViewArModule && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/ar-invoices')}
              className="h-8 text-xs gap-1.5 border-slate-300 dark:border-zinc-700 text-indigo-600 dark:text-indigo-400 font-semibold"
            >
              Buka Modul AR ↗
            </Button>
          )}
        </div>
      </div>

      {/* CARD KONTRAK UTAMA WISATA */}
      <Card className="bg-white/90 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs overflow-hidden">
        <CardHeader className="p-4 sm:p-5 border-b border-slate-100 dark:border-white/5 bg-slate-50/50 dark:bg-white/5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-indigo-600" />
                <CardTitle className="text-base font-bold text-foreground">
                  {customerName}
                </CardTitle>
                <Badge variant="outline" className="text-[10px] font-mono">
                  {spj.tripSchedule?.customer?.code || 'B2B Client'}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                Rute Tour: <strong>{spj.tripSchedule?.origin || 'Pool'}</strong> ➔{' '}
                <strong>{spj.tripSchedule?.destination || 'Wisata'}</strong> • PIC:{' '}
                {spj.tripSchedule?.picName || '-'} ({spj.tripSchedule?.picPhone || '-'})
              </p>
            </div>

            <div className="text-left sm:text-right">
              <div className="text-xs text-muted-foreground font-medium">Total Nilai Kontrak Sewa Paket</div>
              <div className="text-xl font-bold font-mono text-indigo-600 dark:text-indigo-400">
                {formatRupiah(totalPackagePrice)}
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-4 sm:p-5 space-y-4">
          <div className={`grid ${gridColsClass} gap-4`}>
            {/* TERMIN 1: DP ATAU LUNAS 100% DI MUKA */}
            <div
              className={`p-4 rounded-xl border space-y-3 ${
                isPaidUpfront
                  ? 'border-emerald-300/80 dark:border-emerald-800/40 bg-gradient-to-br from-emerald-50/60 to-transparent dark:from-emerald-950/30'
                  : 'border-slate-200/90 dark:border-white/10 bg-gradient-to-br from-indigo-50/40 to-transparent dark:from-indigo-950/20'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div
                    className={`text-xs font-bold flex items-center gap-1.5 ${
                      isPaidUpfront
                        ? 'text-emerald-950 dark:text-emerald-200'
                        : 'text-indigo-950 dark:text-indigo-200'
                    }`}
                  >
                    <DollarSign className={`w-4 h-4 ${isPaidUpfront ? 'text-emerald-600' : 'text-indigo-600'}`} />
                    {isPaidUpfront ? 'Pembayaran Kontrak (Lunas 100% di Muka)' : `Termin 1: Uang Muka DP (${hasDp ? `${dpPercentage}%` : '30%'})`}
                  </div>
                  <div className="text-[11px] text-muted-foreground mt-0.5">
                    {isPaidUpfront
                      ? 'Lunas di awal • Akun Titipan Liabilitas 24101'
                      : `Target DP: ${formatRupiah(expectedDp)} • Akun Liabilitas 24101`}
                  </div>
                </div>

                {isPaidUpfront ? (
                  <Badge className="bg-emerald-600 text-white font-mono text-[10px] font-bold gap-1">
                    <CheckCircle2 className="w-3 h-3" /> LUNAS 100%
                  </Badge>
                ) : hasDp ? (
                  <Badge className="bg-emerald-600 text-white font-mono text-[10px] font-bold gap-1">
                    <CheckCircle2 className="w-3 h-3" /> LUNAS
                  </Badge>
                ) : (
                  <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-300 text-[10px] font-bold gap-1">
                    <Clock className="w-3 h-3" /> BELUM DIBAYAR
                  </Badge>
                )}
              </div>

              <div className="pt-1 border-t border-slate-200/60 dark:border-white/5 flex flex-wrap items-end justify-between gap-2">
                <div>
                  <div className="text-[10px] text-muted-foreground font-medium">
                    {isPaidUpfront ? 'Total Pembayaran Diterima:' : 'DP Yang Diterima:'}
                  </div>
                  <div className="text-lg font-bold font-mono text-foreground">
                    {formatRupiah(dpReceived)}
                  </div>
                </div>

                {!hasDp && canManageCharterAr ? (
                  <Button
                    size="sm"
                    onClick={() => setIsDpModalOpen(true)}
                    className="h-8 text-xs font-semibold gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white shadow-2xs"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    + Catat Pembayaran / DP
                  </Button>
                ) : isPaidUpfront && !hasInvoice && canManageCharterAr ? (
                  <Button
                    size="sm"
                    onClick={() => setIsSettleModalOpen(true)}
                    className="h-8 text-xs font-semibold gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs"
                    title="Akui omzet sewa ke GL dan rilis liabilitas DP 100%"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    ⚡ Akui Pendapatan Sewa (Rilis DP 100%)
                  </Button>
                ) : isPaidUpfront && hasInvoice ? (
                  <Badge variant="outline" className="text-[10px] font-mono text-emerald-700 dark:text-emerald-300 border-emerald-300 bg-emerald-50/50">
                    ✓ Pendapatan Diakui di GL (42101)
                  </Badge>
                ) : !hasDp ? (
                  <p className="text-[11px] text-muted-foreground italic flex items-center gap-1">
                    <Clock className="w-3 h-3 text-amber-500" />
                    Menunggu input Tim Keuangan (AR)
                  </p>
                ) : null}
              </div>
            </div>

            {/* TERMIN 2: TAGIHAN PELUNASAN (HANYA MUNCUL JIKA TIDAK LUNAS 100% DI MUKA) */}
            {!isPaidUpfront && (
              <div className="p-4 rounded-xl border border-slate-200/90 dark:border-white/10 bg-gradient-to-br from-slate-50/60 to-transparent dark:from-white/5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                      <FileCheck2 className="w-4 h-4 text-indigo-600" />
                      Termin 2: Tagihan Pelunasan ({pelunasanPercentage}%)
                    </div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">
                      Target Pelunasan: <strong>{formatRupiah(expectedPelunasan)}</strong> • Akun Piutang 12101
                    </div>
                  </div>

                  {hasInvoice ? (
                    isFullyPaid ? (
                      <Badge className="bg-emerald-600 text-white font-mono text-[10px] font-bold gap-1">
                        <CheckCircle2 className="w-3 h-3" /> LUNAS
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-300 text-[10px] font-bold gap-1">
                        <Clock className="w-3 h-3" /> SIAP TAGIH
                      </Badge>
                    )
                  ) : (
                    <Badge variant="outline" className="bg-slate-100 text-slate-600 border-slate-300 text-[10px] font-bold">
                      BELUM TERBIT
                    </Badge>
                  )}
                </div>

                <div className="pt-1 border-t border-slate-200/60 dark:border-white/5 flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <div className="text-[10px] text-muted-foreground font-medium">
                      {hasInvoice ? (isFullyPaid ? 'Faktur Lunas (100%):' : 'Sisa Piutang:') : 'Sisa Kontrak:'}
                    </div>
                    <div className={`text-lg font-bold font-mono ${hasInvoice && !isFullyPaid ? 'text-rose-600' : 'text-foreground'}`}>
                      {hasInvoice ? (isFullyPaid ? formatRupiah(invoiced) : formatRupiah(remaining)) : formatRupiah(unbilledRemaining)}
                    </div>
                  </div>

                  {/* KONTROL AKSI TERMIN 2 */}
                  {!hasInvoice && canManageCharterAr ? (
                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        onClick={() => setIsSettleModalOpen(true)}
                        className="h-8 text-xs font-semibold gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs"
                        title="Terbitkan faktur dan catat pelunasan bank/kas dalam 1 langkah"
                      >
                        <Zap className="w-3.5 h-3.5" />
                        ⚡ Pelunasan 1-Klik
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setIsPelunasanModalOpen(true)}
                        className="h-8 text-xs font-medium border-slate-300 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 hover:bg-slate-100"
                        title="Terbitkan faktur penagihan saja tanpa langsung mencatat pelunasan"
                      >
                        Tagihan Saja
                      </Button>
                    </div>
                  ) : hasInvoice && !isFullyPaid && canManageCharterAr ? (
                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        onClick={() => setIsSettleModalOpen(true)}
                        className="h-8 text-xs font-semibold gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs"
                        title="Catat pelunasan sisa kontrak via transfer bank atau kasir garasi"
                      >
                        <Zap className="w-3.5 h-3.5" />
                        ⚡ Catat Pelunasan 1-Klik
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => navigate('/ar-invoices')}
                        className="h-8 text-[11px] text-indigo-600 hover:text-indigo-700 px-2"
                        title="Lihat dokumen faktur di modul Piutang (AR)"
                      >
                        Modul AR ↗
                      </Button>
                    </div>
                  ) : !hasInvoice ? (
                    <p className="text-[11px] text-muted-foreground italic flex items-center gap-1">
                      <Clock className="w-3 h-3 text-amber-500" />
                      Menunggu input Tim Keuangan (AR)
                    </p>
                  ) : (
                    <Badge variant="outline" className="text-[10px] font-mono text-emerald-700 dark:text-emerald-300 border-emerald-300 bg-emerald-50/50">
                      ✓ Selesai &amp; Lunas
                    </Badge>
                  )}
                </div>
              </div>
            )}

            {/* TERMIN 3: KOMISI / CASHBACK REKANAN B2B (KONDISIONAL) */}
            {isCashbackVisible && (
              <div className="p-4 rounded-xl border border-purple-200/90 dark:border-purple-900/40 bg-gradient-to-br from-purple-50/40 to-transparent dark:from-purple-950/20 space-y-3 relative">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-purple-950 dark:text-purple-200 flex items-center gap-1.5">
                      <Gift className="w-4 h-4 text-purple-600" />
                      Termin 3: Cashback Rekanan B2B
                    </div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">
                      Komisi Biro / Panitia • Akun Beban 54103
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    {hasCashbackPaid ? (
                      <Badge className="bg-emerald-600 text-white font-mono text-[10px] font-bold gap-1">
                        <CheckCircle2 className="w-3 h-3" /> LUNAS DITRANSFER
                      </Badge>
                    ) : hasPendingAp ? (
                      <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-300 text-[10px] font-bold gap-1">
                        <Clock className="w-3 h-3" /> VIA TAGIHAN AP
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="bg-slate-100 text-slate-600 border-slate-300 text-[10px] font-bold">
                        BELUM DITRANSFER
                      </Badge>
                    )}

                    {!hasCashbackPaid && !hasPendingAp && showCashbackCard && (
                      <button
                        type="button"
                        onClick={() => setShowCashbackCard(false)}
                        className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 p-0.5 rounded cursor-pointer"
                        title="Sembunyikan kartu cashback"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="pt-1 border-t border-purple-200/50 dark:border-white/5 flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <div className="text-[10px] text-muted-foreground font-medium">
                      {hasCashbackPaid ? 'Cashback Terbayar:' : hasPendingAp ? 'Tagihan AP Terbuka:' : 'Status Cashback:'}
                    </div>
                    <div className={`text-lg font-bold font-mono ${hasCashbackPaid ? 'text-purple-700 dark:text-purple-300' : 'text-foreground'}`}>
                      {hasCashbackPaid ? formatRupiah(totalCashbackPaid) : hasPendingAp ? formatRupiah(totalPendingAp) : 'Rp 0'}
                    </div>
                    {firstCashbackItem?.journalNo && (
                      <div className="text-[10px] text-muted-foreground font-mono mt-0.5">
                        GL: {firstCashbackItem.journalNo}
                      </div>
                    )}
                    {firstPendingApItem?.billNo && (
                      <div className="text-[10px] text-amber-600 dark:text-amber-400 font-mono mt-0.5">
                        AP: {firstPendingApItem.billNo} ({firstPendingApItem.status})
                      </div>
                    )}
                  </div>

                  {!hasCashbackPaid && !hasPendingAp && canManageCharterAr ? (
                    <Button
                      size="sm"
                      onClick={() => setIsCashbackModalOpen(true)}
                      className="h-8 text-xs font-semibold gap-1.5 bg-purple-600 hover:bg-purple-700 text-white shadow-2xs"
                    >
                      <Gift className="w-3.5 h-3.5" />
                      + Bayar Cashback
                    </Button>
                  ) : !hasCashbackPaid && !hasPendingAp ? (
                    <p className="text-[11px] text-muted-foreground italic flex items-center gap-1">
                      <Clock className="w-3 h-3 text-amber-500" />
                      Menunggu input Tim Keuangan
                    </p>
                  ) : hasPendingAp ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => navigate('/ap-invoices')}
                      className="h-8 text-xs font-semibold gap-1.5 text-amber-700 border-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/30"
                    >
                      Bayar di AP ↗
                    </Button>
                  ) : (
                    <Badge variant="outline" className="text-[10px] font-mono text-emerald-700 dark:text-emerald-300 border-emerald-200">
                      ✓ Selesai
                    </Badge>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* TOMBOL OPSIONAL CASHBACK REKANAN (JIKA BELUM AKTIF / NON-AGEN) */}
          {!isCashbackVisible && canManageCharterAr && (
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setShowCashbackCard(true)}
                className="w-full py-2.5 px-4 rounded-xl border border-dashed border-slate-300 dark:border-white/10 hover:border-purple-400 bg-purple-50/20 hover:bg-purple-50/40 dark:hover:bg-purple-950/20 text-xs font-semibold text-purple-700 dark:text-purple-300 flex items-center justify-center gap-2 transition-all cursor-pointer shadow-2xs"
              >
                <Gift className="w-4 h-4 text-purple-600 shrink-0" />
                + Tambah Kesepakatan Komisi / Cashback Rekanan B2B (Opsional)
              </button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* MODALS TERINTEGRASI */}
      <CreateDownPaymentModal
        open={isDpModalOpen}
        onOpenChange={setIsDpModalOpen}
        onSuccess={handleSuccess}
        defaultSpjId={spj.id}
        defaultSpjNo={spj.spjNo}
        defaultVehicleInfo={spj.vehicle ? `${spj.vehicle.code} (${spj.vehicle.plateNumber})` : undefined}
        defaultAmount={expectedDp}
        defaultCustomerId={customerId}
        defaultCustomerName={customerName}
        totalPackagePrice={totalPackagePrice}
      />

      <CreateCharterPelunasanModal
        open={isPelunasanModalOpen}
        onOpenChange={setIsPelunasanModalOpen}
        onSuccess={handleSuccess}
        defaultSpjId={spj.id}
        defaultSpjNo={spj.spjNo}
        defaultVehicleInfo={spj.vehicle ? `${spj.vehicle.code} (${spj.vehicle.plateNumber})` : undefined}
        defaultAmount={expectedPelunasan}
        defaultCustomerId={customerId}
        defaultCustomerName={customerName}
      />

      <SettleCharterContractModal
        open={isSettleModalOpen}
        onOpenChange={setIsSettleModalOpen}
        onSuccess={handleSuccess}
        spj={spj}
        totalPackagePrice={totalPackagePrice}
        dpReceived={dpReceived}
        remainingBalance={remainingToSettle}
        customerName={customerName}
        customerId={customerId}
      />

      <PayCharterCashbackModal
        open={isCashbackModalOpen}
        onOpenChange={setIsCashbackModalOpen}
        onSuccess={handleSuccess}
        spj={spj}
        defaultRecipientName={customerName}
        defaultAmount={500000}
      />
    </div>
  );
}
