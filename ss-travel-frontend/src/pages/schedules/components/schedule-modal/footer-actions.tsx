import { Button } from '@/components/ui/button';
import { DialogFooter } from '@/components/ui/dialog';
import type { TripSchedule } from '@/types';
import { Bus, CheckCircle2, FileText, Lock, Trash2 } from 'lucide-react';
import React from 'react';
import { useNavigate } from 'react-router-dom';

interface FooterActionsProps {
  schedule?: TripSchedule | null;
  hasSpj: boolean;
  isLocked: boolean;
  loading: boolean;
  isTimeInvalid: boolean;
  vehicleId: string;
  onConfirmCurrentSchedule: () => void;
  onReopenSchedule?: () => void;
  onGenerateSpj?: (schedule: TripSchedule) => void;
  onDeleteSchedule?: (id: string, no: string) => void;
  onClose: () => void;
}

export const FooterActions: React.FC<FooterActionsProps> = ({
  schedule,
  hasSpj,
  isLocked,
  loading,
  isTimeInvalid,
  vehicleId,
  onConfirmCurrentSchedule,
  onReopenSchedule,
  onGenerateSpj,
  onDeleteSchedule,
  onClose,
}) => {
  const navigate = useNavigate();

  return (
    <DialogFooter className="pt-4 border-t flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
      <div className="flex items-center gap-2 flex-wrap">
        {/* Tombol Aksi Langsung ke Dokumen SPJ */}
        {hasSpj && (
          <>
            <Button
              type="button"
              onClick={() => {
                onClose();
                navigate(
                  `/spjs/${schedule?.spjId || schedule?.spj?.id}/finance`,
                );
              }}
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs h-9 font-semibold gap-1.5 shadow-xs"
            >
              <FileText className="w-4 h-4" /> Buka Keuangan SPJ (
              {schedule?.spj?.spjNo || 'SPJ'})
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                onClose();
                navigate('/spjs');
              }}
              className="text-xs h-9 font-medium gap-1.5"
            >
              <Bus className="w-4 h-4" /> Ke Daftar SPJ
            </Button>
          </>
        )}

        {/* Tombol Kunci Jadwal jika masih DRAFT */}
        {!isLocked && schedule && schedule.status === 'DRAFT' && (
          <Button
            type="button"
            variant="outline"
            onClick={onConfirmCurrentSchedule}
            disabled={loading || isTimeInvalid || !vehicleId}
            className="text-blue-700 border-blue-200 hover:bg-blue-50 dark:text-blue-300 dark:border-blue-800 text-xs h-9 w-full sm:w-auto font-semibold"
          >
            <CheckCircle2 className="w-4 h-4 mr-1.5" /> Kunci Jadwal
            (Konfirmasi)
          </Button>
        )}

        {/* Tombol Buka Kunci (Kembalikan ke DRAFT) jika CONFIRMED tanpa SPJ */}
        {schedule &&
          schedule.status === 'CONFIRMED' &&
          !hasSpj &&
          onReopenSchedule && (
            <Button
              type="button"
              variant="outline"
              onClick={onReopenSchedule}
              disabled={loading}
              className="text-amber-700 border-amber-300 hover:bg-amber-50 hover:text-amber-800 dark:text-amber-300 dark:border-amber-800 text-xs h-9 w-full sm:w-auto font-semibold gap-1.5"
            >
              <Lock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              Buka Kunci (Draf)
            </Button>
          )}

        {/* Tombol Review & Terbitkan SPJ jika CONFIRMED tanpa SPJ */}
        {schedule &&
          schedule.status === 'CONFIRMED' &&
          !hasSpj &&
          onGenerateSpj && (
            <Button
              type="button"
              onClick={() => {
                onClose();
                onGenerateSpj(schedule);
              }}
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs h-9 w-full sm:w-auto font-semibold shadow-xs"
            >
              <CheckCircle2 className="w-4 h-4 mr-1.5" /> Review &amp; Terbitkan
              SPJ
            </Button>
          )}

        {/* Tombol Hapus Jadwal (hanya jika DRAFT atau CANCELLED dan belum terbit SPJ) */}
        {schedule &&
          (schedule.status === 'DRAFT' || schedule.status === 'CANCELLED') &&
          !hasSpj &&
          onDeleteSchedule && (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                onClose();
                onDeleteSchedule(schedule.id, schedule.scheduleNo);
              }}
              className="text-rose-600 border-rose-200 hover:bg-rose-50 hover:text-rose-700 dark:border-rose-900/50 dark:hover:bg-rose-950/30 text-xs h-9 w-full sm:w-auto font-semibold gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-600" />
              {schedule.status === 'DRAFT' ? 'Hapus Draf' : 'Hapus Jadwal Batal'}
            </Button>
          )}
      </div>

      <div className="flex items-center justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          disabled={loading}
          className="text-xs h-9"
        >
          {isLocked ? 'Tutup' : 'Batal'}
        </Button>
        {!isLocked && (
          <Button
            type="submit"
            disabled={loading || isTimeInvalid}
            className="bg-indigo-600 hover:bg-indigo-700 text-white min-w-32.5 text-xs h-9 font-semibold"
          >
            {loading
              ? 'Menyimpan...'
              : schedule
                ? 'Simpan Perubahan'
                : 'Buat Rencana Jadwal'}
          </Button>
        )}
      </div>
    </DialogFooter>
  );
};
