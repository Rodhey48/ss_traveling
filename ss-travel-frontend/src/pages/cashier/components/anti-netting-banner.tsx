import { ChevronRight, Info } from 'lucide-react';
import React from 'react';

export const AntiNettingBanner: React.FC = () => {
  return (
    <details className="group rounded-xl border border-indigo-200/70 bg-indigo-50/50 text-xs text-indigo-950 shadow-2xs dark:border-indigo-900/40 dark:bg-indigo-950/20 dark:text-indigo-200">
      <summary className="flex cursor-pointer list-none items-center gap-3 p-3.5 [&::-webkit-details-marker]:hidden">
        <span className="rounded-md bg-indigo-500/10 p-1 text-indigo-600 dark:text-indigo-400">
          <Info className="h-4 w-4" />
        </span>
        <span className="flex-1 font-bold text-sm">
          Prinsip Dua Kantong Kas Kru (Anti-Netting)
        </span>
        <span className="text-[11px] text-indigo-700 dark:text-indigo-300">
          Lihat prinsip
        </span>
        <ChevronRight className="h-4 w-4 shrink-0 transition-transform group-open:rotate-90" />
      </summary>
      <div className="border-t border-indigo-200/70 px-4 pb-4 pt-3 leading-relaxed dark:border-indigo-900/40">
        Kasir dilarang memotong uang setoran tiket/kargo untuk menutup nota
        biaya solar/tol kru. <strong>Kantong 1 (Uang Jalan)</strong> wajib
        dipertanggungjawabkan dengan nota sah dan sisa fisik uang kembali.{' '}
        <strong>Kantong 2 (Setoran Kas)</strong> wajib disetor 100% bruto ke
        laci kasir pool sebelum komisi kargo dan hak kru dicairkan via voucher
        BKK resmi.
      </div>
    </details>
  );
};
