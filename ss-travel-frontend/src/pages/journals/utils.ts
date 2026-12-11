import type { JournalSourceType } from '@/types';

// Helper: Hitung rentang tanggal bulan & tahun berjalan
export const getCurrentMonthRange = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);

  const format = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  return {
    start: format(firstDay),
    end: format(lastDay),
    label: now.toLocaleString('id-ID', { month: 'long', year: 'numeric' }),
  };
};

// Helper: Penjelasan rute pembatalan/koreksi untuk jurnal non-manual (operasional)
export const getNonManualReversalInfo = (
  sourceType: JournalSourceType,
): string => {
  switch (sourceType) {
    case 'SPJ':
      return 'Jurnal otomatis perjalanan armada bus: Pembatalan atau koreksi nominal wajib diproses melalui menu Penyelesaian SPJ di Meja Kasir Pool agar status operasional bus tetap sinkron.';
    case 'AR_INVOICE':
      return 'Jurnal otomatis piutang/sewa: Pembatalan atau revisi tagihan wajib dilakukan melalui menu Tagihan Piutang Sewa (AR Invoices).';
    case 'AP_INVOICE':
      return 'Jurnal otomatis utang vendor/bengkel: Pembatalan faktur wajib dilakukan melalui menu Tagihan Vendor (AP Invoices).';
    case 'CASH_TRANSACTION':
    case 'BANK_TRANSACTION':
      return 'Jurnal otomatis mutasi kas/bank: Pembatalan wajib diproses melalui menu transaksi Kas/Bank terkait.';
    case 'SETTLEMENT':
      return 'Jurnal penyelesaian kasir pool: Pembatalan wajib dilakukan melalui menu Rekonsiliasi Kasir Pool.';
    case 'PERIOD_CLOSING':
      return 'Jurnal penutupan fiskal: Hanya dapat dibatalkan melalui prosedur Pembukaan Kembali Periode Fiskal (Reopen Period).';
    default:
      return 'Jurnal otomatis sistem: Pembatalan atau revisi harus diproses dari dokumen operasional sumbernya.';
  }
};

export const formatRupiah = (val: string | number) => {
  const num = Number(val) || 0;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(num);
};

export const getSourceBadgeColor = (sourceType: JournalSourceType) => {
  switch (sourceType) {
    case 'MANUAL':
      return 'bg-slate-100 text-slate-800 dark:bg-white/10 dark:text-slate-300 border-slate-200 dark:border-white/10';
    case 'SPJ':
      return 'bg-purple-100 text-purple-800 dark:bg-purple-950/40 dark:text-purple-300 border-purple-200 dark:border-purple-800/60';
    case 'AR_INVOICE':
      return 'bg-blue-100 text-blue-800 dark:bg-blue-950/40 dark:text-blue-300 border-blue-200 dark:border-blue-800/60';
    case 'AP_INVOICE':
      return 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 border-amber-200 dark:border-amber-800/60';
    case 'CASH_TRANSACTION':
    case 'BANK_TRANSACTION':
      return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60';
    case 'SETTLEMENT':
      return 'bg-cyan-100 text-cyan-800 dark:bg-cyan-950/40 dark:text-cyan-300 border-cyan-200 dark:border-cyan-800/60';
    default:
      return 'bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-300 border-slate-200 dark:border-white/10';
  }
};
