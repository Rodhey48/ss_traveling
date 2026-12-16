/**
 * Utilitas Pewarnaan Armada Bus Dinamis & Visual Status Operasional (Jadwal & SPJ)
 * PT SS Travelink Official ERP
 */

import type { Spj, TripScheduleStatus } from '@/types';

export interface FleetPresetColor {
  hex: string;
  name: string;
  category: string;
}

/**
 * 14 Palet Warna Standar Bus Pariwisata & AKAP
 * Disediakan sebagai shortcut cepat bagi user di form input armada
 */
export const FLEET_PRESET_COLORS: FleetPresetColor[] = [
  { hex: '#0284c7', name: 'Sky Cyan', category: 'Biru' },
  { hex: '#2563eb', name: 'Cobalt Blue', category: 'Biru' },
  { hex: '#4f46e5', name: 'Velvet Indigo', category: 'Biru' },
  { hex: '#7c3aed', name: 'Royal Violet', category: 'Ungu' },
  { hex: '#c026d3', name: 'Fuchsia Velvet', category: 'Ungu' },
  { hex: '#e11d48', name: 'Coral Rose', category: 'Merah' },
  { hex: '#dc2626', name: 'Ruby Crimson', category: 'Merah' },
  { hex: '#ea580c', name: 'Flame Orange', category: 'Oranye' },
  { hex: '#d97706', name: 'Warm Amber', category: 'Kuning' },
  { hex: '#059669', name: 'Emerald Forest', category: 'Hijau' },
  { hex: '#0d9488', name: 'Teal Lagoon', category: 'Hijau' },
  { hex: '#16a34a', name: 'Jade Green', category: 'Hijau' },
  { hex: '#0891b2', name: 'Ocean Cyan', category: 'Biru' },
  { hex: '#475569', name: 'Slate Steel', category: 'Netral' },
];

/**
 * Fallback deterministic color generator jika bus di database belum memiliki warna
 */
export function getDeterministicColor(identifier: string): string {
  let hash = 0;
  for (let i = 0; i < identifier.length; i++) {
    hash = identifier.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % FLEET_PRESET_COLORS.length;
  return FLEET_PRESET_COLORS[index].hex;
}

/**
 * Mengonversi hex color ke komponen RGB
 */
export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  let cleanHex = hex.replace('#', '').trim();
  if (cleanHex.length === 3) {
    cleanHex = cleanHex
      .split('')
      .map((c) => c + c)
      .join('');
  }
  const num = parseInt(cleanHex, 16);
  if (isNaN(num) || cleanHex.length !== 6) {
    return { r: 2, g: 132, b: 199 }; // Default Sky
  }
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

/**
 * Menghitung tingkat kecerahan (Relative Luminance WCAG)
 * Menentukan apakah teks di atas warna latar tersebut harus putih (#fff) atau gelap (#0f172a)
 */
export function getContrastTextColor(hex: string): '#ffffff' | '#0f172a' {
  const { r, g, b } = hexToRgb(hex);
  const yiq = (r * 299 + g * 587 + b * 114) / 1000;
  return yiq >= 150 ? '#0f172a' : '#ffffff';
}

export interface VehicleColorVisual {
  hex: string;
  textOnSolid: '#ffffff' | '#0f172a';
  bgSoft: string;
  bgMedium: string;
  borderColor: string;
  borderStrong: string;
  styleBadge: React.CSSProperties;
  styleBorderLeft: React.CSSProperties;
  styleTopStripe: React.CSSProperties;
}

/**
 * Mendapatkan paket style visual lengkap untuk armada bus berdasarkan warna database
 */
export function getVehicleColorStyles(color?: string, code?: string): VehicleColorVisual {
  const hex = color && color.trim().startsWith('#')
    ? color.trim()
    : getDeterministicColor(code || 'SS-01');

  const { r, g, b } = hexToRgb(hex);
  const textOnSolid = getContrastTextColor(hex);

  return {
    hex,
    textOnSolid,
    bgSoft: `rgba(${r}, ${g}, ${b}, 0.12)`,
    bgMedium: `rgba(${r}, ${g}, ${b}, 0.22)`,
    borderColor: `rgba(${r}, ${g}, ${b}, 0.35)`,
    borderStrong: `rgba(${r}, ${g}, ${b}, 0.8)`,
    styleBadge: {
      backgroundColor: `rgba(${r}, ${g}, ${b}, 0.15)`,
      borderColor: `rgba(${r}, ${g}, ${b}, 0.4)`,
      color: hex,
    },
    styleBorderLeft: {
      borderLeftWidth: '4px',
      borderLeftColor: hex,
    },
    styleTopStripe: {
      borderTopWidth: '3px',
      borderTopColor: hex,
    },
  };
}

/**
 * Visual metadata untuk Status Jadwal Operasional (TripScheduleStatus)
 */
export interface ScheduleStatusVisual {
  status: TripScheduleStatus;
  label: string;
  shortLabel: string;
  badgeClass: string;
  borderClass: string;
  containerBgClass: string;
  description: string;
  isTentative: boolean;
  isLocked: boolean;
}

export function getScheduleStatusVisual(status: TripScheduleStatus): ScheduleStatusVisual {
  switch (status) {
    case 'DRAFT':
      return {
        status: 'DRAFT',
        label: 'Draft Rencana Tentatif',
        shortLabel: 'DRAFT',
        badgeClass: 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
        borderClass: 'border-2 border-dashed border-amber-400/80 dark:border-amber-500/60',
        containerBgClass: 'bg-amber-50/50 dark:bg-amber-950/20 [background-image:repeating-linear-gradient(45deg,transparent,transparent_10px,rgba(217,119,6,0.05)_10px,rgba(217,119,6,0.05)_20px)]',
        description: 'Jadwal masih dalam tahap perencanaan, armada & kru belum terkunci mutlak.',
        isTentative: true,
        isLocked: false,
      };

    case 'CONFIRMED':
      return {
        status: 'CONFIRMED',
        label: 'Jadwal Terkonfirmasi & Terkunci',
        shortLabel: 'TERKONFIRMASI',
        badgeClass: 'bg-blue-600 text-white font-bold shadow-xs',
        borderClass: 'border-2 border-solid border-blue-500 dark:border-blue-400',
        containerBgClass: 'bg-blue-50/60 dark:bg-blue-950/30',
        description: 'Jadwal resmi terkunci. Armada & kru telah diamankan dan siap untuk penerbitan SPJ.',
        isTentative: false,
        isLocked: true,
      };

    case 'IN_PROGRESS':
      return {
        status: 'IN_PROGRESS',
        label: 'Sedang Berdinas di Rute',
        shortLabel: 'DINAS JALAN',
        badgeClass: 'bg-emerald-600 text-white font-bold shadow-xs animate-pulse',
        borderClass: 'border-2 border-solid border-emerald-500 shadow-md shadow-emerald-500/20',
        containerBgClass: 'bg-emerald-50/70 dark:bg-emerald-950/35',
        description: 'Armada bus sedang bertugas di jalan raya.',
        isTentative: false,
        isLocked: true,
      };

    case 'COMPLETED':
      return {
        status: 'COMPLETED',
        label: 'Dinas Selesai (Tuntas)',
        shortLabel: 'SELESAI',
        badgeClass: 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
        borderClass: 'border border-solid border-slate-300 dark:border-slate-800',
        containerBgClass: 'bg-slate-100/50 dark:bg-slate-900/30 opacity-85',
        description: 'Dinas telah selesai dilaksanakan.',
        isTentative: false,
        isLocked: true,
      };

    case 'CANCELLED':
      return {
        status: 'CANCELLED',
        label: 'Jadwal Batal Operasional',
        shortLabel: 'BATAL',
        badgeClass: 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300 border border-rose-300',
        borderClass: 'border border-solid border-rose-300 dark:border-rose-900',
        containerBgClass: 'bg-rose-50/40 dark:bg-rose-950/20 line-through opacity-70',
        description: 'Jadwal ini dibatalkan.',
        isTentative: false,
        isLocked: true,
      };

    default:
      return {
        status: 'DRAFT',
        label: status,
        shortLabel: status,
        badgeClass: 'bg-slate-100 text-slate-700',
        borderClass: 'border border-slate-200',
        containerBgClass: 'bg-background',
        description: '',
        isTentative: true,
        isLocked: false,
      };
  }
}

/**
 * Visual metadata terpadu untuk Dokumen SPJ yang menyertai Jadwal
 */
export interface SpjStatusVisual {
  hasSpj: boolean;
  spjNo?: string;
  label: string;
  badgeClass: string;
  isUrgentWarning: boolean;
  actionPrompt?: string;
}

export function getSpjStatusVisual(scheduleStatus: TripScheduleStatus, spj?: Spj): SpjStatusVisual {
  if (!spj) {
    if (scheduleStatus === 'CONFIRMED') {
      return {
        hasSpj: false,
        label: 'Menunggu Rilis SPJ',
        badgeClass: 'bg-amber-500 text-white font-bold shadow-xs animate-pulse',
        isUrgentWarning: true,
        actionPrompt: 'Terbitkan SPJ',
      };
    }
    if (scheduleStatus === 'DRAFT') {
      return {
        hasSpj: false,
        label: 'Belum Terbit SPJ',
        badgeClass: 'bg-slate-100 text-slate-600 border border-slate-300/80 dark:bg-slate-800 dark:text-slate-400',
        isUrgentWarning: false,
      };
    }
    return {
      hasSpj: false,
      label: 'Tanpa SPJ',
      badgeClass: 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400',
      isUrgentWarning: false,
    };
  }

  const opStatus = spj.operationalStatus;
  const spjNo = spj.spjNo;

  switch (opStatus) {
    case 'ISSUED':
      return {
        hasSpj: true,
        spjNo,
        label: `SPJ Terbit (${spjNo})`,
        badgeClass: 'bg-indigo-600 text-white font-semibold shadow-xs',
        isUrgentWarning: false,
      };

    case 'IN_PROGRESS':
      return {
        hasSpj: true,
        spjNo,
        label: `SPJ Berdinas (${spjNo})`,
        badgeClass: 'bg-emerald-600 text-white font-bold shadow-xs',
        isUrgentWarning: false,
      };

    case 'COMPLETED':
      return {
        hasSpj: true,
        spjNo,
        label: `SPJ Selesai (${spjNo})`,
        badgeClass: 'bg-teal-700 text-white font-medium',
        isUrgentWarning: false,
      };

    case 'CANCELLED':
      return {
        hasSpj: true,
        spjNo,
        label: `SPJ Batal (${spjNo})`,
        badgeClass: 'bg-rose-600 text-white font-medium',
        isUrgentWarning: false,
      };

    default:
      return {
        hasSpj: true,
        spjNo,
        label: `SPJ: ${spjNo}`,
        badgeClass: 'bg-slate-600 text-white',
        isUrgentWarning: false,
      };
  }
}
