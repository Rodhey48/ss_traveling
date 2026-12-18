import { Button } from '@/components/ui/button';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import React from 'react';

interface JournalSopBannerProps {
  showGuide: boolean;
  setShowGuide: (v: boolean) => void;
}

export const JournalSopBanner: React.FC<JournalSopBannerProps> = ({
  showGuide,
  setShowGuide,
}) => {
  return (
    <div className="bg-linear-to-r from-amber-50/90 via-amber-50/60 to-white dark:from-amber-950/30 dark:via-amber-950/20 dark:to-zinc-900/40 border border-amber-200/90 dark:border-amber-900/40 rounded-xl p-3.5 text-xs text-amber-950 dark:text-amber-200 shadow-xs space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300 rounded-lg">
            <AlertTriangle className="h-4 w-4" />
          </div>
          <div>
            <span className="font-bold text-amber-900 dark:text-amber-200 text-sm">
              SOP Penggunaan Jurnal (Layar CCTV &amp; Audit Keuangan)
            </span>
            <span className="text-[11px] text-amber-700 dark:text-amber-300/80 ml-2 hidden sm:inline">
              Pahami batasan entri memorial agar tidak terjadi duplikasi
              pembukuan
            </span>
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShowGuide(!showGuide)}
          className="h-7 text-xs text-amber-800 dark:text-amber-300 hover:text-amber-950 hover:bg-amber-100/60 dark:hover:bg-amber-900/40 px-2 cursor-pointer"
        >
          {showGuide ? (
            <>
              Sembunyikan <ChevronUp className="h-3.5 w-3.5 ml-1" />
            </>
          ) : (
            <>
              Buka Panduan <ChevronDown className="h-3.5 w-3.5 ml-1" />
            </>
          )}
        </Button>
      </div>

      {showGuide && (
        <div className="pt-2 border-t border-amber-200/60 dark:border-amber-900/40 grid grid-cols-1 md:grid-cols-2 gap-3 text-slate-700 dark:text-slate-300 leading-relaxed">
          <div className="space-y-1 bg-white/80 dark:bg-zinc-900/80 p-2.5 rounded-lg border border-amber-100 dark:border-amber-900/30">
            <div className="font-bold text-emerald-800 dark:text-emerald-400 flex items-center gap-1.5 text-xs">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              1. 95% Jurnal Dibuat Otomatis oleh Sistem
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">
              Seluruh biaya operasional bus (
              <strong>
                BBM Solar, Tol Trans Jawa, Uang Jalan Kru, Servis Restoran,
                Setoran Tiket Loket
              </strong>
              , dan <strong>Pelunasan Sewa Wisata</strong>) otomatis tercatat saat
              Kasir Garasi menyelesaikan SPJ atau saat Admin memproses invoice
              sewa.
            </p>
          </div>

          <div className="space-y-1 bg-white/80 dark:bg-zinc-900/80 p-2.5 rounded-lg border border-amber-100 dark:border-amber-900/30">
            <div className="font-bold text-rose-800 dark:text-rose-400 flex items-center gap-1.5 text-xs">
              <AlertTriangle className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
              2. Dilarang Input Biaya Bus via Jurnal Manual
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">
              Tombol{' '}
              <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                [+ Entri Jurnal Memorial]
              </span>{' '}
              <strong>HANYA</strong> untuk transaksi non-bus:
              <strong>
                {' '}
                Setoran Modal Pemilik, Biaya Administrasi Bank Bulanan (BCA),
                atau Penyesuaian Saldo Akhir Tahun
              </strong>
              . Menginput biaya bus di sini akan menyebabkan{' '}
              <em className="text-rose-700 dark:text-rose-400 font-semibold">
                pencatatan ganda
              </em>
              .
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
