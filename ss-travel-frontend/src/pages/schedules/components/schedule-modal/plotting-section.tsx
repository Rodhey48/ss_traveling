import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { getVehicleColorStyles } from '@/lib/fleet-colors';
import type { ConflictCheckResult, User, Vehicle } from '@/types';
import { AlertCircle, CheckCircle2, ShieldAlert, X } from 'lucide-react';
import React from 'react';

interface PlottingSectionProps {
  isLocked: boolean;
  loading: boolean;
  checkingConflict: boolean;
  isTimeInvalid: boolean;
  onCheckConflict: () => void;
  vehicleId: string;
  onVehicleChange: (val: string) => void;
  vehicles: Vehicle[];
  plannedDriver1Id: string;
  onDriver1Change: (val: string) => void;
  plannedDriver2Id: string;
  onDriver2Change: (val: string) => void;
  plannedConductorId: string;
  onConductorChange: (val: string) => void;
  drivers: User[];
  conductors: User[];
  conflictResult: ConflictCheckResult | null;
}

export const PlottingSection: React.FC<PlottingSectionProps> = ({
  isLocked,
  loading,
  checkingConflict,
  isTimeInvalid,
  onCheckConflict,
  vehicleId,
  onVehicleChange,
  vehicles,
  plannedDriver1Id,
  onDriver1Change,
  plannedDriver2Id,
  onDriver2Change,
  plannedConductorId,
  onConductorChange,
  drivers,
  conductors,
  conflictResult,
}) => {
  return (
    <div className="space-y-4 p-4 rounded-xl border bg-muted/30">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b pb-3">
        <div>
          <span className="font-bold text-sm text-foreground">
            Plotting Armada Bus & Tim Kru Terjadwal
          </span>
          <p className="text-[11px] text-muted-foreground">
            Tugaskan unit bus yang tersedia beserta kru pengemudi dan kondektur
            dinas.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onCheckConflict}
          disabled={isLocked || checkingConflict || isTimeInvalid}
          className="text-xs h-8 text-indigo-700 border-indigo-200 hover:bg-indigo-50 dark:text-indigo-300 dark:border-indigo-800 shrink-0"
        >
          {checkingConflict ? 'Memeriksa...' : '⚡ Cek Bentrok & Buffer Rest'}
        </Button>
      </div>

      {/* Grid Simetris: Kolom Kiri Armada (1 bagian), Kolom Kanan 3 Kru (3 bagian) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* 1. Pilihan Armada Bus (col-span-4) */}
        <div className="lg:col-span-4 p-3 rounded-lg border bg-background/60 space-y-2">
          <div className="h-5 flex items-center justify-between">
            <Label className="text-xs font-semibold">
              Armada Bus Ditugaskan *
            </Label>
            {vehicleId && !isLocked && (
              <button
                type="button"
                onClick={() => onVehicleChange('NONE')}
                className="text-[11px] text-muted-foreground hover:text-red-600 flex items-center gap-0.5 cursor-pointer"
                title="Kosongkan pilihan bus"
              >
                <X className="w-3 h-3" /> Reset
              </button>
            )}
          </div>
          <Select
            value={vehicleId || 'NONE'}
            onValueChange={onVehicleChange}
            disabled={isLocked || loading}
          >
            <SelectTrigger className="h-10 text-xs">
              <SelectValue placeholder="Pilih Armada Bus..." />
            </SelectTrigger>
            <SelectContent>
              <SelectItem
                value="NONE"
                className="text-muted-foreground italic font-normal"
              >
                -- Belum Dipilih / Kosongkan --
              </SelectItem>
              {vehicles.map((v) => {
                const vVisual = getVehicleColorStyles(v.color, v.code);
                return (
                  <SelectItem key={v.id} value={v.id}>
                    <span className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: vVisual.hex }}
                      />
                      <span className="font-mono font-bold">{v.code}</span>
                      <span>({v.plateNumber})</span>
                      <span className="text-muted-foreground text-[10px]">
                        • {v.capacity} Seat
                      </span>
                    </span>
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
          <div className="text-[11px] text-muted-foreground truncate flex items-center gap-1.5">
            {vehicleId && vehicleId !== 'NONE' ? (
              (() => {
                const matchedBus = vehicles.find((v) => v.id === vehicleId);
                if (!matchedBus) return 'Bus terpilih';
                const vVisual = getVehicleColorStyles(matchedBus.color, matchedBus.code);
                return (
                  <span className="flex items-center gap-1.5 font-medium text-foreground">
                    <span
                      style={vVisual.styleBadge}
                      className="px-1.5 py-0.2 rounded text-[10px] font-mono font-bold border"
                    >
                      {matchedBus.code}
                    </span>
                    <span>{matchedBus.nickname || matchedBus.plateNumber}</span>
                    <span className="text-muted-foreground">({matchedBus.capacity} Kursi)</span>
                  </span>
                );
              })()
            ) : (
              'Wajib dipilih sebelum dikonfirmasi'
            )}
          </div>
        </div>


        {/* 2. Tim Kru Lapangan (col-span-8) */}
        <div className="lg:col-span-8 p-3 rounded-lg border bg-background/60 space-y-2">
          <div className="h-5 flex items-center">
            <Label className="text-xs font-semibold">
              Personel Kru Bertugas *
            </Label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Supir 1 */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] text-muted-foreground">
                  Driver 1 (Utama) *
                </span>
                {plannedDriver1Id && !isLocked && (
                  <button
                    type="button"
                    onClick={() => onDriver1Change('NONE')}
                    className="text-[10px] text-muted-foreground hover:text-red-600 flex items-center gap-0.5 cursor-pointer"
                    title="Kosongkan Driver 1"
                  >
                    <X className="w-2.5 h-2.5" /> Lepas
                  </button>
                )}
              </div>
              <Select
                value={plannedDriver1Id || 'NONE'}
                onValueChange={onDriver1Change}
                disabled={isLocked || loading}
              >
                <SelectTrigger className="h-10 text-xs">
                  <SelectValue placeholder="Pilih Driver 1..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem
                    value="NONE"
                    className="text-muted-foreground italic font-normal"
                  >
                    -- Belum Ditugaskan --
                  </SelectItem>
                  {drivers.map((d) => (
                    <SelectItem key={d.id} value={d.id}>
                      {d.name} ({d.nip || 'Driver'})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Supir 2 */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] text-muted-foreground">
                  Driver 2 (Cadangan)
                </span>
                {plannedDriver2Id && !isLocked && (
                  <button
                    type="button"
                    onClick={() => onDriver2Change('NONE')}
                    className="text-[10px] text-muted-foreground hover:text-red-600 flex items-center gap-0.5 cursor-pointer"
                    title="Kosongkan Driver 2"
                  >
                    <X className="w-2.5 h-2.5" /> Lepas
                  </button>
                )}
              </div>
              <Select
                value={plannedDriver2Id || 'NONE'}
                onValueChange={onDriver2Change}
                disabled={isLocked || loading}
              >
                <SelectTrigger className="h-10 text-xs">
                  <SelectValue placeholder="Pilih Driver 2..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem
                    value="NONE"
                    className="text-muted-foreground italic font-normal"
                  >
                    -- Tanpa Driver 2 (1 Supir) --
                  </SelectItem>
                  {drivers
                    .filter((d) => d.id !== plannedDriver1Id)
                    .map((d) => (
                      <SelectItem key={d.id} value={d.id}>
                        {d.name} ({d.nip || 'Driver'})
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            {/* Kondektur */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] text-muted-foreground">
                  Kondektur / Helper
                </span>
                {plannedConductorId && !isLocked && (
                  <button
                    type="button"
                    onClick={() => onConductorChange('NONE')}
                    className="text-[10px] text-muted-foreground hover:text-red-600 flex items-center gap-0.5 cursor-pointer"
                    title="Kosongkan Kondektur"
                  >
                    <X className="w-2.5 h-2.5" /> Lepas
                  </button>
                )}
              </div>
              <Select
                value={plannedConductorId || 'NONE'}
                onValueChange={onConductorChange}
                disabled={isLocked || loading}
              >
                <SelectTrigger className="h-10 text-xs">
                  <SelectValue placeholder="Pilih Kondektur..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem
                    value="NONE"
                    className="text-muted-foreground italic font-normal"
                  >
                    -- Tanpa Kondektur --
                  </SelectItem>
                  {conductors.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name} ({c.nip || 'Kondektur'})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <p className="text-[11px] text-muted-foreground">
            Minimal 1 pengemudi (Driver 1) wajib ditugaskan sebelum menerbitkan
            SPJ.
          </p>
        </div>
      </div>

      {/* Conflict & Buffer Feedback Widget */}
      {conflictResult && (
        <div className="space-y-2 pt-1">
          {conflictResult.hasConflict ? (
            <div className="p-3.5 rounded-xl bg-red-50/40 border border-red-200/70 text-red-950 dark:bg-red-950/20 dark:border-red-900/40 dark:text-red-100 space-y-2 shadow-2xs">
              <div className="flex items-center gap-2">
                <div className="p-1 rounded-md bg-red-500/10 text-red-600 dark:text-red-400 shrink-0">
                  <AlertCircle className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-bold text-xs text-red-900 dark:text-red-200">
                    Jadwal Bentrok ({conflictResult.conflictDetails.length}{' '}
                    Konflik Terdeteksi)
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Ganti personel kru atau armada di atas untuk menjadwalkan
                    ulang:
                  </p>
                </div>
              </div>

              <div className="space-y-1 pt-0.5">
                {conflictResult.conflictDetails.map((det, idx) => (
                  <div
                    key={idx}
                    className="p-2 rounded-lg bg-background border border-border/80 text-foreground text-xs flex items-start gap-2 shadow-2xs"
                  >
                    <span className="text-red-500 font-bold mt-0.5">•</span>
                    <span className="leading-relaxed">{det}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-emerald-50/50 border border-emerald-200/70 text-emerald-950 dark:bg-emerald-950/20 dark:border-emerald-900/40 dark:text-emerald-200 text-xs flex items-center gap-2.5">
              <div className="p-1 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <span className="font-medium">
                Jadwal Bebas Bentrok: Armada dan seluruh kru siap ditugaskan
                tanpa benturan jadwal.
              </span>
            </div>
          )}

          {conflictResult.warnings && conflictResult.warnings.length > 0 && (
            <div className="p-3.5 rounded-xl bg-amber-50/40 border border-amber-200/70 text-amber-950 dark:bg-amber-950/20 dark:border-amber-900/40 dark:text-amber-100 space-y-2 shadow-2xs">
              <div className="flex items-center gap-2">
                <div className="p-1 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 shrink-0">
                  <ShieldAlert className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-bold text-xs text-amber-900 dark:text-amber-200">
                    Peringatan Buffer Waktu Istirahat (Standar Minimal 3 Jam)
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Jeda waktu setelah tugas sebelumnya kurang dari 180 menit.
                  </p>
                </div>
              </div>

              <div className="space-y-1 pt-0.5">
                {conflictResult.warnings.map((w, idx) => (
                  <div
                    key={idx}
                    className="p-2 rounded-lg bg-background border border-border/80 text-foreground text-xs flex items-start gap-2 shadow-2xs"
                  >
                    <span className="text-amber-500 font-bold mt-0.5">•</span>
                    <span className="leading-relaxed">{w.message}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
