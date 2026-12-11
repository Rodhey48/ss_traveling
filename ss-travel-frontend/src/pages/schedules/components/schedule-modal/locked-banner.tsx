import type { TripSchedule } from '@/types';
import { ShieldAlert } from 'lucide-react';
import React from 'react';

interface LockedBannerProps {
  isLocked: boolean;
  hasSpj: boolean;
  schedule?: TripSchedule | null;
}

export const LockedBanner: React.FC<LockedBannerProps> = ({
  isLocked,
  hasSpj,
  schedule,
}) => {
  if (!isLocked) return null;

  return (
    <div className="p-3.5 rounded-xl border border-amber-200/80 bg-amber-50/70 dark:border-amber-900/40 dark:bg-amber-950/20 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-2.5 shadow-2xs">
      <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
      <div className="space-y-1">
        <p className="font-bold text-xs flex items-center gap-2 flex-wrap">
          <span>Jadwal Terkunci (Mode Tinjau / Read-Only)</span>
          {hasSpj && (
            <span className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
              • SPJ Resmi Telah Diterbitkan
            </span>
          )}
        </p>
        <p className="text-[11px] leading-relaxed">
          {hasSpj
            ? `Jadwal ini telah menerbitkan dokumen SPJ resmi (${schedule?.spj?.spjNo || 'SPJ Aktif'}) dengan status operasional ${schedule?.status}. Rincian waktu keberangkatan, armada bus, dan personil kru terkunci secara permanen untuk menjaga kepatuhan audit operasional.`
            : `Jadwal ini berstatus ${schedule?.status} dan data perencanaan telah terkunci sehingga tidak dapat diubah lagi.`}
        </p>
      </div>
    </div>
  );
};
