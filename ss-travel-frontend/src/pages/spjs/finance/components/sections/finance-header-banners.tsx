import { useNavigate } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { Spj, SpjUj } from '@/types';
import {
  ArrowLeft,
  CheckCircle2,
  Info,
  Lock,
  Play,
  RefreshCw,
  Unlock,
  Wallet,
  Wrench,
} from 'lucide-react';

interface FinanceHeaderBannersProps {
  spj: Spj;
  uj?: SpjUj | null;
  refreshing: boolean;
  canDisburseUj: boolean;
  onRefresh: () => void;
  onBack: () => void;
  onCompleteSpj?: () => void;
  onStartSpj?: () => void;
  onLockFinance?: () => void;
  onUnlockFinance?: () => void;
}

export default function FinanceHeaderBanners({
  spj,
  uj,
  refreshing,
  canDisburseUj,
  onRefresh,
  onBack,
  onCompleteSpj,
  onStartSpj,
  onLockFinance,
  onUnlockFinance,
}: FinanceHeaderBannersProps) {
  const navigate = useNavigate();
  const isIssued = spj.operationalStatus === 'ISSUED';
  const isTripInProgress = spj.operationalStatus === 'IN_PROGRESS';
  const isTripCompleted = spj.operationalStatus === 'COMPLETED';
  const isUjDisbursed = Number(uj?.totalDisbursed || 0) > 0;

  const driver1 =
    spj.crewAssignments?.find((c) => c.role === 'DRIVER')?.crew?.name ||
    spj.crewAssignments?.[0]?.crew?.name ||
    'Supir 1';
  const driver2 =
    spj.crewAssignments?.find((c) => c.role === 'CO_DRIVER')?.crew?.name;
  const conductor =
    spj.crewAssignments?.find((c) => c.role === 'CONDUCTOR' || c.role === 'STEWARDESS')?.crew?.name;

  return (
    <>
      {/* ========================================================= */}
      {/* HEADER UTAMA: BREADCRUMB, SPJ INFO, STATUS, & QUICK ACTIONS */}
      {/* ========================================================= */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={onBack}
              className="h-8 px-2.5 text-xs font-medium text-muted-foreground hover:text-foreground gap-1.5 border-slate-300 dark:border-zinc-700 shadow-2xs"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Kembali ke Daftar SPJ
            </Button>
            <Badge variant="outline" className="text-xs font-mono font-semibold">
              {spj.serviceType}
            </Badge>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
              <Wallet className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
              Keuangan Operasional SPJ: {spj.spjNo}
            </h1>
            <div className="flex items-center gap-1.5">
              <Badge
                variant={
                  spj.operationalStatus === 'COMPLETED'
                    ? 'default'
                    : spj.operationalStatus === 'IN_PROGRESS'
                      ? 'secondary'
                      : 'outline'
                }
                className="font-mono text-xs px-2.5 py-0.5"
              >
                Ops: {spj.operationalStatus}
              </Badge>
              <Badge
                variant={
                  spj.financialStatus === 'SETTLED'
                    ? 'default'
                    : spj.financialStatus === 'DISCREPANCY'
                      ? 'destructive'
                      : 'secondary'
                }
                className="font-mono text-xs px-2.5 py-0.5 font-bold"
              >
                Fin: {spj.financialStatus}
              </Badge>
            </div>
          </div>

          <p className="text-xs text-muted-foreground flex flex-wrap items-center gap-2">
            <span>
              Armada: <strong>{spj.vehicle?.code}</strong> ({spj.vehicle?.plateNumber})
            </span>
            <span>•</span>
            <span>
              Driver 1: <strong className="text-foreground">{driver1}</strong>
            </span>
            {driver2 && (
              <>
                <span>•</span>
                <span>Driver 2: <strong className="text-foreground">{driver2}</strong></span>
              </>
            )}
            {conductor && (
              <>
                <span>•</span>
                <span>Kondektur: <strong className="text-foreground">{conductor}</strong></span>
              </>
            )}
            <span>•</span>
            <span>
              Rute: {spj.legs?.[0]?.origin || 'Jakarta'} ➔ {spj.legs?.[0]?.destination || 'Yogyakarta'}
            </span>
          </p>
        </div>

        {/* Top Header Actions */}
        <div className="flex items-center gap-2 self-stretch sm:self-auto flex-wrap sm:flex-nowrap">
          {isTripInProgress && onCompleteSpj && (
            <Button
              size="sm"
              onClick={onCompleteSpj}
              className="h-9 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white gap-1.5 shadow-xs"
              title="Konfirmasi kedatangan fisik armada di pool garasi (Status Ops -> COMPLETED)"
            >
              <CheckCircle2 className="w-3.5 h-3.5" /> Konfirmasi Tiba di Pool
            </Button>
          )}

          {/* Tombol Kunci Keuangan: Muncul saat PENDING_SETTLEMENT */}
          {spj.financialStatus === 'PENDING_SETTLEMENT' && onLockFinance && canDisburseUj && (
            <Button
              size="sm"
              onClick={onLockFinance}
              className="h-9 text-xs font-semibold bg-purple-600 hover:bg-purple-700 text-white gap-1.5 shadow-xs"
              title="Kunci seluruh pengeluaran/pendapatan SPJ ini dan ajukan ke Meja Kasir Pool untuk dihitung & direkonsiliasi"
            >
              <Lock className="w-3.5 h-3.5" /> Kunci Keuangan &amp; Siapkan Kasir
            </Button>
          )}

          {/* Tombol Buka Kunci: Muncul saat UNDER_REVIEW / DISCREPANCY */}
          {(spj.financialStatus === 'UNDER_REVIEW' || spj.financialStatus === 'DISCREPANCY') && onUnlockFinance && canDisburseUj && (
            <Button
              size="sm"
              variant="outline"
              onClick={onUnlockFinance}
              className="h-9 text-xs font-semibold border-amber-300 text-amber-800 bg-amber-50 hover:bg-amber-100 dark:border-amber-800 dark:text-amber-300 dark:bg-amber-950/40 gap-1.5 shadow-xs"
              title="Buka kembali kunci keuangan agar admin dapat mengoreksi atau menambah nota pengeluaran/tiket"
            >
              <Unlock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" /> Buka Kunci (Revisi Admin)
            </Button>
          )}

          <Button
            size="sm"
            variant="outline"
            onClick={onRefresh}
            disabled={refreshing}
            className="h-9 text-xs font-medium px-3.5 gap-1.5 border-slate-300 dark:border-zinc-700 shadow-2xs hover:bg-slate-100 dark:hover:bg-zinc-800"
          >
            <RefreshCw className={refreshing ? 'w-3.5 h-3.5 animate-spin' : 'w-3.5 h-3.5 text-muted-foreground'} />
            Sinkronkan Data
          </Button>
        </div>
      </div>

      {/* Banner Status Operasional SPJ: ISSUED (Bus Masih di Pool) */}
      {isIssued && (
        <div className="p-3.5 rounded-xl border border-amber-200/80 bg-amber-50/60 dark:border-amber-900/40 dark:bg-amber-950/20 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-3 shadow-2xs">
          <Info className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1.5 flex-1">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <span className="font-bold text-xs">Status Operasional SPJ: ISSUED (Armada Menunggu Berangkat di Pool)</span>
                <Badge variant="outline" className="text-[10px] h-4 bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200 border-amber-300">
                  Garasi / Pool Asal
                </Badge>
              </div>
              {onStartSpj && (
                <Button
                  size="sm"
                  onClick={onStartSpj}
                  className="h-7 text-xs font-semibold gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs"
                >
                  <Play className="w-3.5 h-3.5" />
                  Berangkatkan Bus (IN_PROGRESS) 🚀
                </Button>
              )}
            </div>
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              {isUjDisbursed ? (
                <>
                  Dokumen SPJ telah resmi terbit dan modal UJ telah dicairkan kasir pool (
                  <strong className="text-foreground">
                    Rp {Number(uj?.totalDisbursed).toLocaleString('id-ID')}
                  </strong>
                  ). Klik tombol <strong>"Berangkatkan Bus (IN_PROGRESS)"</strong> saat armada resmi keluar garasi untuk mengaktifkan pencatatan nota operasional di jalan (BBM, Tol, dll).
                </>
              ) : (
                <>
                  Dokumen SPJ telah resmi terbit (Armada Standby di Garasi). Silakan kasir pool mencairkan amplop modal Uang Jalan (UJ) pada <strong>Bagian 1: Modal Uang Jalan</strong> di bawah ini sebelum memberangkatkan bus.
                </>
              )}
            </p>
          </div>
        </div>
      )}

      {/* Banner Status Finansial: UNDER_REVIEW (Keuangan Terkunci untuk Meja Kasir) */}
      {spj.financialStatus === 'UNDER_REVIEW' && (
        <div className="p-3.5 rounded-xl border border-purple-200/80 bg-purple-50/60 dark:border-purple-900/40 dark:bg-purple-950/20 text-xs text-purple-950 dark:text-purple-200 flex items-start gap-3 shadow-2xs">
          <Lock className="w-5 h-5 text-purple-600 dark:text-purple-400 shrink-0 mt-0.5" />
          <div className="space-y-1 flex-1">
            <div className="flex items-center gap-2 flex-wrap justify-between">
              <div className="flex items-center gap-2">
                <span className="font-bold text-xs text-purple-900 dark:text-purple-200">
                  Status Finansial: UNDER_REVIEW (Keuangan Terkunci di Meja Kasir Pool)
                </span>
                <Badge variant="outline" className="text-[10px] h-4 bg-purple-100 text-purple-800 dark:bg-purple-900/60 dark:text-purple-200 border-purple-300 font-bold">
                  🔒 Siap Rekonsiliasi Kasir
                </Badge>
              </div>
              <div className="flex items-center gap-1.5">
                {onUnlockFinance && canDisburseUj && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={onUnlockFinance}
                    className="h-6 text-[11px] gap-1 px-2 border-purple-300 text-purple-700 bg-white/60 hover:bg-purple-100 dark:border-purple-800 dark:bg-purple-900/40 dark:text-purple-300"
                  >
                    <Unlock className="w-3 h-3" />
                    <span>Buka Kunci untuk Koreksi</span>
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => navigate('/cashier')}
                  className="h-6 text-[11px] gap-1 px-2 border-purple-300 text-purple-700 bg-white/60 hover:bg-purple-100 dark:border-purple-800 dark:bg-purple-900/40 dark:text-purple-300"
                >
                  <span>Meja Kasir Pool ➔</span>
                </Button>
              </div>
            </div>
            <p className="text-[11px] leading-relaxed text-purple-900/80 dark:text-purple-300/80">
              Seluruh pengeluaran dan pendapatan saat ini terkunci demi keamanan perhitungan fisik di Meja Kasir Pool. Jika ada nota atau tiket susulan yang perlu disesuaikan staf finance/admin, klik <strong>[Buka Kunci untuk Koreksi]</strong>.
            </p>
          </div>
        </div>
      )}

      {/* Banner Status Operasional SPJ: COMPLETED vs Status Finansial: SETTLED */}
      {spj.financialStatus === 'SETTLED' ? (
        <div className="p-3.5 rounded-xl border border-emerald-300/80 bg-emerald-50/70 dark:border-emerald-900/50 dark:bg-emerald-950/30 text-xs text-emerald-950 dark:text-emerald-200 flex items-start gap-3 shadow-2xs">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
          <div className="space-y-1 flex-1">
            <div className="flex items-center gap-2 flex-wrap justify-between">
              <div className="flex items-center gap-2">
                <span className="font-bold text-xs text-emerald-900 dark:text-emerald-200">
                  Status Finansial: SETTLED (Settlement Selesai &amp; Tutup Buku)
                </span>
                <Badge variant="outline" className="text-[10px] h-4 bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200 border-emerald-300 font-bold">
                  ✓ Rekonsiliasi Kasir Tuntas
                </Badge>
                <Badge variant="secondary" className="text-[10px] h-4 font-mono font-semibold">
                  Mode Hanya-Baca (Read-Only)
                </Badge>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => navigate('/cashier?tab=settled')}
                className="h-6 text-[11px] gap-1 px-2 border-emerald-300 text-emerald-800 bg-white/60 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300"
              >
                <span>Meja Kasir (Riwayat BKM) ➔</span>
              </Button>
            </div>
            <p className="text-[11px] leading-relaxed text-emerald-800/90 dark:text-emerald-300/90">
              Pertanggungjawaban sisa UJ (Kantong 1) dan setoran penerimaan tiket/kargo (Kantong 2) telah selesai direkonsiliasi di meja kasir pool. Seluruh voucher kas (BKM) dan jurnal GL atomik telah resmi diposting ke Buku Besar. Seluruh kontrol transaksi operasional pada SPJ ini telah dikunci untuk menjaga integritas akuntansi.
            </p>
          </div>
        </div>
      ) : isTripCompleted ? (
        spj.notes?.includes('Breakdown') || (spj.replacementSpjs && spj.replacementSpjs.length > 0) ? (
          <div className="p-3.5 rounded-xl border border-amber-200/80 bg-amber-50/60 dark:border-amber-900/40 dark:bg-amber-950/20 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-3 shadow-2xs">
            <Wrench className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-xs">Status Operasional: DITUTUP (Breakdown di Tol)</span>
                <Badge variant="outline" className="text-[10px] h-4 bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200 border-amber-300">
                  Dialihkan ke Armada Pengganti
                </Badge>
              </div>
              <p className="text-[11px] leading-relaxed text-amber-800 dark:text-amber-300">
                Operasional bus {spj.vehicle?.code} ditutup di lokasi insiden kerusakan teknis dan seluruh muatan penumpang telah dialihkan ke armada pengganti. Sisa modal UJ fisik di tangan supir (Rp 2.000.000) dapat diestafetkan ke SPJ pengganti menggunakan tombol <strong>[⇄ Estafet Rollover]</strong> di Bagian 1 Amplop Uang Jalan di bawah.
              </p>
            </div>
          </div>
        ) : (
          <div className="p-3.5 rounded-xl border border-blue-200/80 bg-blue-50/60 dark:border-blue-900/40 dark:bg-blue-950/20 text-xs text-blue-950 dark:text-blue-200 flex items-start gap-3 shadow-2xs">
            <CheckCircle2 className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-xs">Status Operasional: COMPLETED (Perjalanan Selesai)</span>
                <Badge variant="outline" className="text-[10px] h-4 bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 border-blue-300">
                  Siap Rekonsiliasi Kasir
                </Badge>
              </div>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                Armada bus telah tiba kembali di pool. Silakan supir melakukan <strong>pengembalian fisik sisa UJ</strong> ke kasir pool, dan kasir dapat memproses rekonsiliasi kasir pool di menu <em>Meja Kasir Pool</em>.
              </p>
            </div>
          </div>
        )
      ) : null}

      {/* Banner Mode Pemantauan Operasional (Separation of Duties / SoD) */}
      {!canDisburseUj && (
        <div className="p-3.5 rounded-xl border border-indigo-200/80 bg-indigo-50/60 dark:border-indigo-900/40 dark:bg-indigo-950/20 text-xs text-indigo-950 dark:text-indigo-200 flex items-start gap-3 shadow-2xs">
          <Info className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-bold text-xs">Mode Pemantauan Operasional (Read-Only)</span>
              <Badge variant="outline" className="text-[10px] h-4 bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200 border-indigo-300">
                Separation of Duties (SoD)
              </Badge>
            </div>
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              Berdasarkan tata kelola pemisahan wewenang operasional &amp; keuangan, hak pencairan fisik UJ, penginputan nota biaya, setoran kas kru, dan settlement rekonsiliasi kasir hanya dapat dilakukan oleh Kasir Pool atau Bagian Keuangan. Anda memiliki akses penuh untuk memantau seluruh rincian keuangan perjalanan ini secara transparan.
            </p>
          </div>
        </div>
      )}
    </>
  );
}
