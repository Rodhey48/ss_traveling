import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { Spj } from '@/types';
import {
  ArrowLeft,
  CheckCircle2,
  Info,
  RefreshCw,
  Wallet,
} from 'lucide-react';

interface FinanceHeaderBannersProps {
  spj: Spj;
  refreshing: boolean;
  canDisburseUj: boolean;
  onRefresh: () => void;
  onBack: () => void;
  onCompleteSpj?: () => void;
}

export default function FinanceHeaderBanners({
  spj,
  refreshing,
  canDisburseUj,
  onRefresh,
  onBack,
  onCompleteSpj,
}: FinanceHeaderBannersProps) {
  const isIssued = spj.operationalStatus === 'ISSUED';
  const isTripInProgress = spj.operationalStatus === 'IN_PROGRESS';
  const isTripCompleted = spj.operationalStatus === 'COMPLETED';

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
        <div className="flex items-center gap-2 self-stretch sm:self-auto">
          {isTripInProgress && onCompleteSpj && (
            <Button
              size="sm"
              onClick={onCompleteSpj}
              className="h-9 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white gap-1.5 shadow-xs"
            >
              <CheckCircle2 className="w-3.5 h-3.5" /> Konfirmasi Tiba di Pool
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
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-bold text-xs">Status Operasional SPJ: ISSUED (Armada Menunggu Berangkat di Pool)</span>
              <Badge variant="outline" className="text-[10px] h-4 bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200 border-amber-300">
                Garasi / Pool Asal
              </Badge>
            </div>
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              Dokumen SPJ telah resmi terbit. Silakan <strong>cairkan modal Uang Jalan (UJ)</strong> supir di kasir pool sebelum bus keluar garasi. Tombol pencatatan pengeluaran di jalan (BBM &amp; tol), kupon servis makan, dan klaim kru akan <strong>aktif otomatis saat bus diberangkatkan (IN_PROGRESS)</strong> melalui tombol <em>"Berangkatkan Bus"</em> pada menu Jadwal &amp; Operasional.
            </p>
          </div>
        </div>
      )}

      {/* Banner Status Operasional SPJ: COMPLETED (Bus Telah Tiba Kembali) */}
      {isTripCompleted && (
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
      )}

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
