import { Button } from '@/components/ui/button';
import type { TripSchedule } from '@/types';
import { Lock, ShieldAlert } from 'lucide-react';
import React from 'react';

interface LockedBannerProps {
  isLocked: boolean;
  hasSpj: boolean;
  schedule?: TripSchedule | null;
  onReopenSchedule?: () => void;
}

export const LockedBanner: React.FC<LockedBannerProps> = ({
  isLocked,
  hasSpj,
  schedule,
  onReopenSchedule,
}) => {
  if (!isLocked) return null;

  const isConfirmedWithoutSpj = schedule?.status === 'CONFIRMED' && !hasSpj;

  return (
    <div
      className={`p-3.5 rounded-xl border text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-2xs ${
        hasSpj
          ? 'border-indigo-200/80 bg-indigo-50/70 dark:border-indigo-900/40 dark:bg-indigo-950/20 text-indigo-950 dark:text-indigo-200'
          : isConfirmedWithoutSpj
            ? 'border-amber-200/80 bg-amber-50/70 dark:border-amber-900/40 dark:bg-amber-950/20 text-amber-950 dark:text-amber-200'
            : 'border-slate-200/80 bg-slate-50/70 dark:border-zinc-800 dark:bg-zinc-900/30 text-slate-800 dark:text-zinc-200'
      }`}
    >
      <div className="flex items-start gap-2.5">
        <ShieldAlert
          className={`w-4 h-4 shrink-0 mt-0.5 ${
            hasSpj
              ? 'text-indigo-600 dark:text-indigo-400'
              : isConfirmedWithoutSpj
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-slate-500'
          }`}
        />
        <div className="space-y-1">
          <p className="font-bold text-xs flex items-center gap-2 flex-wrap">
            <span>
              {hasSpj
                ? 'Jadwal Terkunci Mutlak (SPJ Telah Terbit)'
                : isConfirmedWithoutSpj
                  ? 'Jadwal Terkonfirmasi (Terkunci Sementara)'
                  : 'Jadwal Terkunci (Mode Tinjau / Read-Only)'}
            </span>
            {hasSpj && (
              <span className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                • {schedule?.spj?.spjNo || 'SPJ Aktif'}
              </span>
            )}
          </p>
          <p className="text-[11px] leading-relaxed">
            {hasSpj
              ? `Jadwal ini telah menerbitkan dokumen SPJ resmi (${schedule?.spj?.spjNo || 'SPJ Aktif'}) dengan status operasional ${schedule?.status}. Seluruh data perencanaan terkunci permanen demi kepatuhan audit operasional.`
              : isConfirmedWithoutSpj
                ? `Jadwal ini telah dikonfirmasi dan terkunci. Jika ada perubahan armada bus, supir, rute, atau jam keberangkatan, Anda dapat membuka kunci kembali ke status DRAFT menggunakan tombol di samping sebelum SPJ resmi dirilis.`
                : `Jadwal ini berstatus ${schedule?.status} sehingga data perencanaan tidak dapat diubah lagi.`}
          </p>
        </div>
      </div>

      {isConfirmedWithoutSpj && onReopenSchedule && (
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={onReopenSchedule}
          className="text-xs h-8 shrink-0 bg-white dark:bg-zinc-900 text-amber-800 border-amber-300 hover:bg-amber-100 dark:text-amber-300 dark:border-amber-700 font-semibold gap-1.5 shadow-2xs self-end sm:self-center cursor-pointer"
        >
          <Lock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
          Buka Kunci (Draf)
        </Button>
      )}
    </div>
  );
};

