import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { TripServiceType } from '@/types';
import { AlertCircle, Clock } from 'lucide-react';
import React from 'react';

interface TimingSectionProps {
  serviceType: TripServiceType;
  onServiceTypeChange: (st: TripServiceType) => void;
  departureDate: string;
  setDepartureDate: (d: string) => void;
  departureTime: string;
  setDepartureTime: (t: string) => void;
  returnDate: string;
  setReturnDate: (d: string) => void;
  returnTime: string;
  setReturnTime: (t: string) => void;
  isLocked: boolean;
  loading: boolean;
  isTimeInvalid: boolean;
  daysCount: number;
  nightsCount: number;
  diffHours: number;
  onDurationPreset: (days: number) => void;
  onResetConflict: () => void;
}

export const TimingSection: React.FC<TimingSectionProps> = ({
  serviceType,
  onServiceTypeChange,
  departureDate,
  setDepartureDate,
  departureTime,
  setDepartureTime,
  returnDate,
  setReturnDate,
  returnTime,
  setReturnTime,
  isLocked,
  loading,
  isTimeInvalid,
  daysCount,
  nightsCount,
  diffHours,
  onDurationPreset,
  onResetConflict,
}) => {
  return (
    <div className="p-4 rounded-xl border bg-muted/30 space-y-3">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
        {/* 1. Layanan (3 Kolom) */}
        <div className="md:col-span-3">
          <div className="h-5 flex items-center">
            <Label className="text-xs font-semibold">Jenis Layanan *</Label>
          </div>
          <Select
            value={serviceType}
            onValueChange={(val) => onServiceTypeChange(val as TripServiceType)}
            disabled={isLocked || loading}
          >
            <SelectTrigger className="mt-1.5 h-10 text-xs">
              <SelectValue placeholder="Pilih Layanan" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="AKAP">AKAP Reguler (Trayek PP)</SelectItem>
              <SelectItem value="WISATA">Pariwisata / Charter Wisata</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* 2. Waktu Berangkat (4.5 Kolom) */}
        <div className="md:col-span-4 lg:col-span-4">
          <div className="h-5 flex items-center justify-between">
            <Label className="text-xs font-semibold">
              Tanggal & Jam Berangkat *
            </Label>
            <span className="text-[10px] text-muted-foreground">Format 24 Jam</span>
          </div>
          <div className="flex items-center gap-2 mt-1.5">
            <Input
              type="date"
              value={departureDate}
              onChange={(e) => {
                setDepartureDate(e.target.value);
                onResetConflict();
              }}
              className="h-10 text-xs flex-1 px-3 [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:mr-1"
              required
              disabled={isLocked || loading}
            />
            <Input
              type="time"
              value={departureTime}
              onChange={(e) => {
                setDepartureTime(e.target.value);
                onResetConflict();
              }}
              className="h-10 text-xs w-28.75 shrink-0 font-medium px-3 [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:mr-1"
              required
              disabled={isLocked || loading}
            />
          </div>
        </div>

        {/* 3. Waktu Kembali (4.5 Kolom) */}
        <div className="md:col-span-5 lg:col-span-5">
          <div className="h-5 flex items-center justify-between">
            <Label className="text-xs font-semibold">
              Tanggal & Jam Kembali / Selesai *
            </Label>
            <span className="text-[10px] text-muted-foreground">Format 24 Jam</span>
          </div>
          <div className="flex items-center gap-2 mt-1.5">
            <Input
              type="date"
              min={departureDate}
              value={returnDate}
              onChange={(e) => {
                setReturnDate(e.target.value);
                onResetConflict();
              }}
              className="h-10 text-xs flex-1 px-3 [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:mr-1"
              required
              disabled={isLocked || loading}
            />
            <Input
              type="time"
              value={returnTime}
              onChange={(e) => {
                setReturnTime(e.target.value);
                onResetConflict();
              }}
              className="h-10 text-xs w-28.75 shrink-0 font-medium px-3 [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:mr-1"
              required
              disabled={isLocked || loading}
            />
          </div>
        </div>
      </div>

      {/* Baris Validasi & Kalkulasi Total Hari & Malam */}
      {isTimeInvalid ? (
        <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-900 dark:bg-red-950/40 dark:border-red-900 dark:text-red-200 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          <span>
            <strong>Waktu Tidak Valid:</strong> Waktu kepulangan (
            {returnDate || '-'} {returnTime || '-'}) harus lebih lama daripada
            waktu keberangkatan ({departureDate || '-'} {departureTime || '-'}).
          </span>
        </div>
      ) : (
        <div className="p-2.5 rounded-lg bg-background border border-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 shadow-2xs">
          <div className="flex items-center gap-2.5">
            <div className="p-1 rounded-md bg-muted text-primary shrink-0">
              <Clock className="w-4 h-4" />
            </div>
            <div className="text-xs">
              <span className="text-muted-foreground mr-1.5">
                Total Pemakaian Bus:
              </span>
              <strong className="text-foreground font-bold">
                {daysCount} Hari{' '}
                {nightsCount > 0
                  ? `${nightsCount} Malam`
                  : '(PP Hari yang Sama)'}
              </strong>
              <span className="text-muted-foreground ml-1.5 font-normal">
                (±{diffHours} Jam Operasi)
              </span>
            </div>
          </div>

          {serviceType === 'WISATA' && (
            <div className="flex items-center gap-1.5 self-end sm:self-auto flex-wrap">
              <span className="text-[10px] text-muted-foreground font-medium">
                Preset Cepat:
              </span>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => onDurationPreset(1)}
                disabled={isLocked || loading}
                className="h-6 text-[10px] px-2 text-foreground font-medium"
              >
                1 Hari (PP)
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => onDurationPreset(2)}
                disabled={isLocked || loading}
                className="h-6 text-[10px] px-2 text-foreground font-medium"
              >
                2D1N
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => onDurationPreset(3)}
                disabled={isLocked || loading}
                className="h-6 text-[10px] px-2 text-foreground font-medium"
              >
                3D2N
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => onDurationPreset(5)}
                disabled={isLocked || loading}
                className="h-6 text-[10px] px-2 text-foreground font-medium"
              >
                5D4N
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
