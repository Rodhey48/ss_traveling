import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { getVehicleColorStyles } from '@/lib/fleet-colors';
import type { Vehicle } from '@/types';
import { Bus, Calendar, ChevronDown, ChevronUp, FileText, Info, ShieldCheck } from 'lucide-react';
import React, { useState } from 'react';

interface ScheduleColorLegendProps {
  vehicles?: Vehicle[];
}

export const ScheduleColorLegend: React.FC<ScheduleColorLegendProps> = ({ vehicles = [] }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-zinc-900/60 backdrop-blur-md shadow-2xs overflow-hidden transition-all">
      <div className="px-3.5 py-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap text-xs">
          <div className="flex items-center gap-1.5 font-bold text-foreground">
            <Info className="w-3.5 h-3.5 text-primary shrink-0" />
            <span>Panduan Warna &amp; Visual:</span>
          </div>

          {/* Quick Preview Chips (Always visible) */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold border-2 border-dashed border-amber-400 bg-amber-50/70 text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
              Draft (Tentatif)
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold border-2 border-solid border-blue-500 bg-blue-50/70 text-blue-900 dark:bg-blue-950/30 dark:text-blue-200">
              Terkonfirmasi
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold border-2 border-solid border-emerald-500 bg-emerald-50/70 text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Sedang Dinas
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-amber-500 text-white animate-pulse">
              Menunggu SPJ
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-indigo-600 text-white">
              SPJ Terbit
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
              Sabtu
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
              Minggu
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-300 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-800">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-600 animate-pulse" />
              Tanggal Merah
            </span>
          </div>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setIsOpen(!isOpen)}
          className="h-6 px-2 text-[11px] text-muted-foreground hover:text-foreground gap-1"
        >
          {isOpen ? (
            <>
              Tutup Legenda <ChevronUp className="w-3.5 h-3.5" />
            </>
          ) : (
            <>
              Detail Warna Bus &amp; Status <ChevronDown className="w-3.5 h-3.5" />
            </>
          )}
        </Button>
      </div>

      {/* Expanded Details */}
      {isOpen && (
        <div className="p-3.5 border-t border-slate-200/60 dark:border-white/10 bg-slate-50/50 dark:bg-zinc-950/40 space-y-3 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Bagian 1: Status Jadwal */}
            <div className="space-y-1.5">
              <div className="font-bold text-[11px] uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-blue-500" /> Status Jadwal Bus
              </div>
              <ul className="space-y-1 text-[11px]">
                <li className="flex items-center gap-2">
                  <span className="w-20 px-1.5 py-0.5 rounded border-2 border-dashed border-amber-400 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 font-semibold text-center text-[10px]">
                    DRAFT
                  </span>
                  <span className="text-muted-foreground">Rencana tentatif, armada &amp; kru belum terkunci.</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-20 px-1.5 py-0.5 rounded border-2 border-solid border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300 font-semibold text-center text-[10px]">
                    CONFIRMED
                  </span>
                  <span className="text-muted-foreground">Terkunci resmi, siap rilis dokumen SPJ operasional.</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-20 px-1.5 py-0.5 rounded border-2 border-solid border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 font-semibold text-center text-[10px]">
                    IN PROGRESS
                  </span>
                  <span className="text-muted-foreground">Bus sedang aktif bertugas di jalan raya.</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-20 px-1.5 py-0.5 rounded border border-solid border-slate-300 bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 font-medium text-center text-[10px]">
                    COMPLETED
                  </span>
                  <span className="text-muted-foreground">Dinas tuntas dan armada telah kembali.</span>
                </li>
              </ul>
            </div>

            {/* Bagian 2: Status SPJ */}
            <div className="space-y-1.5">
              <div className="font-bold text-[11px] uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                <FileText className="w-3.5 h-3.5 text-indigo-500" /> Status Dokumen SPJ
              </div>
              <ul className="space-y-1 text-[11px]">
                <li className="flex items-center gap-2">
                  <Badge className="bg-amber-500 text-white text-[10px] w-24 justify-center animate-pulse">
                    Menunggu SPJ
                  </Badge>
                  <span className="text-muted-foreground">Jadwal siap tapi belum rilis SPJ (klik 1x untuk terbitkan).</span>
                </li>
                <li className="flex items-center gap-2">
                  <Badge className="bg-indigo-600 text-white text-[10px] w-24 justify-center">
                    SPJ Terbit
                  </Badge>
                  <span className="text-muted-foreground">Surat jalan resmi terbit, supir siap bawa bus.</span>
                </li>
                <li className="flex items-center gap-2">
                  <Badge className="bg-emerald-600 text-white text-[10px] w-24 justify-center">
                    SPJ Dinas
                  </Badge>
                  <span className="text-muted-foreground">SPJ aktif berjalan di rute.</span>
                </li>
                <li className="flex items-center gap-2">
                  <Badge className="bg-teal-700 text-white text-[10px] w-24 justify-center">
                    SPJ Selesai
                  </Badge>
                  <span className="text-muted-foreground">Bus tiba pool, lanjut ke rekonsiliasi kasir.</span>
                </li>
              </ul>
            </div>

            {/* Bagian 3: Akhir Pekan & Tanggal Merah (Holiday & Peak) */}
            <div className="space-y-1.5">
              <div className="font-bold text-[11px] uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-rose-500" /> Weekend &amp; Tanggal Merah
              </div>
              <p className="text-[11px] text-muted-foreground">
                Kolom tanggal dan jadwal keberangkatan akhir pekan dan hari libur nasional:
              </p>
              <ul className="space-y-1 text-[11px] pt-0.5">
                <li className="flex items-center gap-2">
                  <span className="w-20 px-1.5 py-0.5 rounded border border-amber-200 bg-amber-50/80 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 font-bold text-center text-[10px]">
                    SABTU
                  </span>
                  <span className="text-muted-foreground">Kolom kuning-amber lembut (keberangkatan libur).</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-20 px-1.5 py-0.5 rounded border border-rose-200 bg-rose-50/80 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 font-bold text-center text-[10px]">
                    MINGGU
                  </span>
                  <span className="text-muted-foreground">Kolom merah-rose (puncak arus mudik/balik).</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-20 px-1.5 py-0.5 rounded border border-rose-300 bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-200 font-extrabold text-center text-[10px]">
                    TANGGAL MERAH
                  </span>
                  <span className="text-muted-foreground">Libur nasional resmi &amp; cuti bersama (rose tint + tooltip nama hari libur).</span>
                </li>
              </ul>
            </div>

            {/* Bagian 4: Warna Armada Bus Database */}
            <div className="space-y-1.5">
              <div className="font-bold text-[11px] uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                <Bus className="w-3.5 h-3.5 text-primary" /> Warna Armada Bus (Database)
              </div>
              <p className="text-[11px] text-muted-foreground">
                Setiap armada memiliki warna identitas yang tersimpan di master data armada:
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {vehicles.length === 0 ? (
                  <span className="text-muted-foreground italic text-[11px]">Memuat armada...</span>
                ) : (
                  vehicles.map((v) => {
                    const visual = getVehicleColorStyles(v.color, v.code);
                    return (
                      <span
                        key={v.id}
                        style={visual.styleBadge}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold border"
                        title={`${v.code} (${v.plateNumber}) - ${v.nickname || ''}`}
                      >
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: visual.hex }}
                        />
                        {v.code}
                      </span>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
