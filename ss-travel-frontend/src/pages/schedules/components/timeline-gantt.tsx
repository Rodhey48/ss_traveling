import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import * as HoverCard from '@radix-ui/react-hover-card';
import {
  getScheduleStatusVisual,
  getSpjStatusVisual,
  getVehicleColorStyles,
} from '@/lib/fleet-colors';
import type { PublicHoliday, TripSchedule, Vehicle } from '@/types';
import {
  ChevronLeft as ArrowLeft,
  ChevronRight as ArrowRight,
  Bus,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileCheck,
  FileText,
  Sparkles,
} from 'lucide-react';
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ScheduleColorLegend } from './schedule-color-legend';

export type GanttViewMode = '7days' | '14days' | 'month';

interface TimelineGanttProps {
  vehicles: Vehicle[];
  schedules: TripSchedule[];
  startDate: Date;
  viewMode: GanttViewMode;
  onViewModeChange: (mode: GanttViewMode) => void;
  onNavigate: (newStartDate: Date) => void;
  onSelectSchedule: (schedule: TripSchedule) => void;
  onConfirmSchedule?: (scheduleId: string, scheduleNo: string) => void;
  onGenerateSpj: (schedule: TripSchedule) => void;
  vehicleFilter?: string;
  onVehicleFilterChange?: (vId: string) => void;
  publicHolidays?: PublicHoliday[];
  onManageHolidays?: () => void;
}

interface ScheduledBar {
  schedule: TripSchedule;
  leftPercent: number;
  widthPercent: number;
  startsBeforeView: boolean;
  endsAfterView: boolean;
  depTimeStr: string;
  retTimeStr: string;
  durationLabel: string;
  lane: number;
}

export default function TimelineGantt({
  vehicles,
  schedules,
  startDate,
  viewMode,
  onViewModeChange,
  onNavigate,
  onSelectSchedule,
  onConfirmSchedule,
  onGenerateSpj,
  vehicleFilter = 'ALL',
  onVehicleFilterChange,
  publicHolidays = [],
  onManageHolidays,
}: TimelineGanttProps) {
  const navigate = useNavigate();

  // Hitung jumlah hari kalender berdasarkan viewMode
  const daysCount = viewMode === '7days' ? 7 : viewMode === '14days' ? 14 : 30;

  // Map tanggal merah untuk pencarian cepat O(1)
  const holidayMap = useMemo(() => {
    const map = new Map<string, PublicHoliday>();
    if (publicHolidays && Array.isArray(publicHolidays)) {
      for (const h of publicHolidays) {
        if (h.isActive !== false) {
          map.set(h.holidayDate, h);
        }
      }
    }
    return map;
  }, [publicHolidays]);

  // Buat array Date untuk seluruh hari dalam rentang tampilan
  const days: Date[] = [];
  for (let i = 0; i < daysCount; i++) {
    const d = new Date(startDate);
    d.setDate(d.getDate() + i);
    days.push(d);
  }

  const viewStart = new Date(startDate);
  viewStart.setHours(0, 0, 0, 0);

  const viewEnd = new Date(days[daysCount - 1]);
  viewEnd.setHours(23, 59, 59, 999);

  const totalViewMs = viewEnd.getTime() - viewStart.getTime();

  // Navigasi Prev/Next/Today
  const handlePrev = () => {
    if (viewMode === 'month') {
      const prevMonth = new Date(startDate.getFullYear(), startDate.getMonth() - 1, 1);
      onNavigate(prevMonth);
    } else {
      const prev = new Date(startDate);
      prev.setDate(prev.getDate() - daysCount);
      onNavigate(prev);
    }
  };

  const handleNext = () => {
    if (viewMode === 'month') {
      const nextMonth = new Date(startDate.getFullYear(), startDate.getMonth() + 1, 1);
      onNavigate(nextMonth);
    } else {
      const next = new Date(startDate);
      next.setDate(next.getDate() + daysCount);
      onNavigate(next);
    }
  };

  const handleToday = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (viewMode === 'month') {
      onNavigate(new Date(today.getFullYear(), today.getMonth(), 1));
    } else {
      onNavigate(today);
    }
  };

  const handleMonthSelect = (monthIdxStr: string) => {
    const monthIdx = parseInt(monthIdxStr, 10);
    const newDate = new Date(startDate.getFullYear(), monthIdx, 1);
    onNavigate(newDate);
  };

  const handleYearSelect = (yearStr: string) => {
    const y = parseInt(yearStr, 10);
    const newDate = new Date(y, startDate.getMonth(), 1);
    onNavigate(newDate);
  };

  const formatDateLabel = (d: Date) => {
    const dayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
    const monthNames = [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'Mei',
      'Jun',
      'Jul',
      'Agu',
      'Sep',
      'Okt',
      'Nov',
      'Des',
    ];
    const dayOfWeek = d.getDay(); // 0: Minggu, 6: Sabtu
    const isSunday = dayOfWeek === 0;
    const isSaturday = dayOfWeek === 6;
    const isWeekend = isSunday || isSaturday;
    const isToday = new Date().toDateString() === d.toDateString();

    const pad = (n: number) => String(n).padStart(2, '0');
    const isoDate = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const holiday = holidayMap.get(isoDate);
    const isHoliday = Boolean(holiday);

    return {
      dayName: dayNames[dayOfWeek],
      dateNum: d.getDate(),
      month: monthNames[d.getMonth()],
      isToday,
      isWeekend,
      isSunday,
      isSaturday,
      dayOfWeek,
      isoDate,
      isHoliday,
      holiday,
    };
  };

  // Filter kendaraan jika ada filter spesifik
  const filteredVehicles =
    vehicleFilter === 'ALL'
      ? vehicles
      : vehicles.filter((v) => v.id === vehicleFilter);

  // Algoritma Penataan Bar Timeline Presisi Jam & Packing Jalur
  const packScheduleBars = (vehicleId: string): { bars: ScheduledBar[]; totalLanes: number } => {
    const busSchedules = schedules.filter((s) => {
      if (s.vehicleId !== vehicleId) return false;
      const dep = new Date(s.plannedDepartureAt).getTime();
      const ret = new Date(s.plannedReturnAt).getTime();
      return dep <= viewEnd.getTime() && ret >= viewStart.getTime();
    });

    if (busSchedules.length === 0) {
      return { bars: [], totalLanes: 1 };
    }

    // Urutkan jadwal berdasarkan jam keberangkatan
    const sorted = [...busSchedules].sort(
      (a, b) =>
        new Date(a.plannedDepartureAt).getTime() - new Date(b.plannedDepartureAt).getTime(),
    );

    const laneEnds: number[] = [];
    const bars: ScheduledBar[] = [];

    for (const s of sorted) {
      const dep = new Date(s.plannedDepartureAt);
      const ret = new Date(s.plannedReturnAt);
      const depTime = dep.getTime();
      const retTime = ret.getTime();

      const clampedStart = Math.max(viewStart.getTime(), depTime);
      const clampedEnd = Math.min(viewEnd.getTime(), retTime);

      // Hitung persentase offset horizontal kontinu (presisi jam)
      const leftPercent = ((clampedStart - viewStart.getTime()) / totalViewMs) * 100;
      const durationMs = Math.max(1000 * 60 * 60 * 2, clampedEnd - clampedStart);
      const widthPercent = Math.max(1.8, (durationMs / totalViewMs) * 100);

      const startsBeforeView = depTime < viewStart.getTime();
      const endsAfterView = retTime > viewEnd.getTime();

      // Greedy Interval Partitioning (Alokasi Jalur Bar Tumpuk)
      let assignedLane = -1;
      for (let l = 0; l < laneEnds.length; l++) {
        if (clampedStart >= laneEnds[l]) {
          assignedLane = l;
          laneEnds[l] = clampedEnd;
          break;
        }
      }
      if (assignedLane === -1) {
        assignedLane = laneEnds.length;
        laneEnds.push(clampedEnd);
      }

      // Hitung durasi hari kalender
      const depDay = new Date(dep.getFullYear(), dep.getMonth(), dep.getDate());
      const retDay = new Date(ret.getFullYear(), ret.getMonth(), ret.getDate());
      const totalDays = Math.max(
        1,
        Math.round((retDay.getTime() - depDay.getTime()) / (1000 * 60 * 60 * 24)) + 1,
      );
      const totalNights = Math.max(0, totalDays - 1);
      const durationLabel =
        totalDays === 1 ? '1D PP' : `${totalDays}D${totalNights > 0 ? `${totalNights}N` : ''}`;

      const pad = (n: number) => String(n).padStart(2, '0');
      const depTimeStr = `${pad(dep.getHours())}:${pad(dep.getMinutes())}`;
      const retTimeStr = `${pad(ret.getHours())}:${pad(ret.getMinutes())}`;

      bars.push({
        schedule: s,
        leftPercent,
        widthPercent,
        startsBeforeView,
        endsAfterView,
        depTimeStr,
        retTimeStr,
        durationLabel,
        lane: assignedLane,
      });
    }

    return {
      bars,
      totalLanes: Math.max(1, laneEnds.length),
    };
  };

  const monthNamesFull = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
  ];

  const currentYear = startDate.getFullYear();
  const currentMonthIdx = startDate.getMonth();

  // Tentukan lebar minimum grid agar nyaman dilihat
  const minGridWidthClass =
    viewMode === 'month'
      ? 'min-w-[1750px]'
      : viewMode === '14days'
      ? 'min-w-[1250px]'
      : 'min-w-[950px]';

  return (
    <div className="space-y-4">
      {/* Legenda Warna & Visual Status Interaktif */}
      <ScheduleColorLegend vehicles={vehicles} />

      <Card className="border shadow-xs overflow-hidden">
        {/* Header Toolbar Timeline */}
        <CardHeader className="p-4 sm:p-5 border-b bg-muted/30">
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3">
            <div>
              <CardTitle className="text-lg font-bold flex items-center gap-2">
                <Calendar className="w-5 h-5 text-indigo-600" />
                Gantt Chart Timeline Plotting Armada
              </CardTitle>
              <CardDescription className="text-xs">
                Visualisasi jadwal operasional dinas bus secara kontinu dengan warna armada dari database dan indikator dokumen SPJ.
              </CardDescription>
            </div>

            <div className="flex flex-wrap items-center gap-2 self-stretch lg:self-auto justify-between lg:justify-end">
              {/* Filter Armada Bus Spesifik */}
              {onVehicleFilterChange && (
                <Select value={vehicleFilter} onValueChange={onVehicleFilterChange}>
                  <SelectTrigger className="h-8 text-xs w-33.75 bg-background">
                    <SelectValue placeholder="Semua Bus" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">Semua Bus ({vehicles.length})</SelectItem>
                    {vehicles.map((v) => {
                      const vVisual = getVehicleColorStyles(v.color, v.code);
                      return (
                        <SelectItem key={v.id} value={v.id}>
                          <span className="flex items-center gap-1.5">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: vVisual.hex }}
                            />
                            {v.code} ({v.nickname || 'Bus'})
                          </span>
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              )}

              {/* Quick Month & Year Dropdown Picker saat mode 1 Bulan Penuh */}
              {viewMode === 'month' && (
                <div className="flex items-center gap-1">
                  <Select value={String(currentMonthIdx)} onValueChange={handleMonthSelect}>
                    <SelectTrigger className="h-8 text-xs w-27.5 bg-background">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {monthNamesFull.map((mName, idx) => (
                        <SelectItem key={idx} value={String(idx)}>
                          {mName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select value={String(currentYear)} onValueChange={handleYearSelect}>
                    <SelectTrigger className="h-8 text-xs w-20 bg-background">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {[currentYear - 1, currentYear, currentYear + 1].map((y) => (
                        <SelectItem key={y} value={String(y)}>
                          {y}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* Selector Mode Rentang Tampilan: 7 Hari, 14 Hari, 1 Bulan Penuh */}
              <div className="tabs-container-pill">
                <Button
                  variant={viewMode === '7days' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => onViewModeChange('7days')}
                  className="h-7 text-xs px-2.5 font-semibold"
                >
                  7 Hari
                </Button>
                <Button
                  variant={viewMode === '14days' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => onViewModeChange('14days')}
                  className="h-7 text-xs px-2.5 font-semibold"
                >
                  14 Hari
                </Button>
                <Button
                  variant={viewMode === 'month' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => onViewModeChange('month')}
                  className="h-7 text-xs px-2.5 font-semibold"
                >
                  1 Bulan Penuh
                </Button>
              </div>

              {/* Tombol Hari Ini */}
              <Button
                variant="outline"
                size="sm"
                onClick={handleToday}
                className="h-8 text-xs font-semibold px-2.5"
              >
                Hari Ini
              </Button>

              {/* Tombol Buka Kelola Tanggal Merah */}
              {onManageHolidays && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onManageHolidays}
                  className="h-8 text-xs font-semibold px-2.5 gap-1.5 border-rose-200 text-rose-700 hover:bg-rose-50 dark:border-rose-900/50 dark:text-rose-300 dark:hover:bg-rose-950/30"
                  title="Kelola master hari libur nasional & cuti bersama"
                >
                  <Calendar className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                  Tanggal Merah
                </Button>
              )}

              {/* Navigasi Prev/Next */}
              <div className="flex items-center gap-1 border rounded-lg bg-background p-0.5">
                <Button variant="ghost" size="icon" onClick={handlePrev} className="h-7 w-7">
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <span className="text-xs font-semibold px-2 min-w-32.5 text-center">
                  {days[0].toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })} –{' '}
                  {days[daysCount - 1].toLocaleDateString('id-ID', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
                <Button variant="ghost" size="icon" onClick={handleNext} className="h-7 w-7">
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0 overflow-x-auto">
          <div className={minGridWidthClass}>
            {/* Header Baris Hari (Sticky Kolom Bus di Kiri) */}
            <div className="flex border-b bg-muted/50 text-xs font-semibold">
              {/* Kolom Info Armada Bus (Sticky di Kiri) */}
              <div className="w-52 sm:w-60 p-3 border-r flex items-center justify-between text-foreground sticky left-0 z-30 bg-muted/95 backdrop-blur-sm shrink-0 shadow-2xs">
                <span className="flex items-center gap-1.5 font-bold">
                  <Bus className="w-4 h-4 text-primary" /> Armada ({filteredVehicles.length})
                </span>
                <span className="text-[10px] text-muted-foreground font-normal">Kapasitas</span>
              </div>

              {/* Kolom Tanggal Kalender */}
              <div
                className="flex-1 grid"
                style={{ gridTemplateColumns: `repeat(${daysCount}, minmax(0, 1fr))` }}
              >
                {days.map((d, i) => {
                  const {
                    dayName,
                    dateNum,
                    month,
                    isToday,
                    isWeekend,
                    isSunday,
                    isSaturday,
                    isHoliday,
                    holiday,
                  } = formatDateLabel(d);
                  return (
                    <div
                      key={i}
                      className={`p-1.5 text-center border-r last:border-r-0 transition-colors relative select-none ${
                        isToday
                          ? 'bg-primary/15 text-primary font-bold ring-1 ring-inset ring-primary/40'
                          : isHoliday || isSunday
                            ? 'bg-rose-50/85 dark:bg-rose-950/35 text-rose-700 dark:text-rose-400 font-bold border-rose-200/50 dark:border-rose-900/40'
                            : isSaturday
                              ? 'bg-amber-50/75 dark:bg-amber-950/30 text-amber-800 dark:text-amber-400 font-bold border-amber-200/50 dark:border-amber-900/40'
                              : 'text-foreground/80'
                      }`}
                      title={
                        isHoliday
                          ? `Tanggal Merah: ${holiday?.name} (${holiday?.isLeave ? 'Cuti Bersama' : 'Libur Nasional'})`
                          : undefined
                      }
                    >
                      <div
                        className={`text-[10px] uppercase tracking-wider flex items-center justify-center gap-1 font-bold ${
                          isHoliday || isSunday
                            ? 'text-rose-600 dark:text-rose-400'
                            : isSaturday
                              ? 'text-amber-600 dark:text-amber-400'
                              : ''
                        }`}
                      >
                        <span>{dayName}</span>
                        {(isWeekend || isHoliday) && (
                          <span
                            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                              isHoliday || isSunday ? 'bg-rose-500' : 'bg-amber-500'
                            }`}
                            title={
                              isHoliday
                                ? `Tanggal Merah: ${holiday?.name}`
                                : isSunday
                                  ? 'Hari Minggu (Weekend)'
                                  : 'Hari Sabtu (Weekend)'
                            }
                          />
                        )}
                      </div>
                      <div
                        className={`text-sm font-extrabold leading-tight my-0.5 ${
                          isToday
                            ? 'text-primary'
                            : isHoliday || isSunday
                              ? 'text-rose-600 dark:text-rose-400'
                              : isSaturday
                                ? 'text-amber-700 dark:text-amber-400'
                                : ''
                        }`}
                      >
                        {dateNum}
                      </div>
                      <div
                        className={`text-[9px] ${
                          isHoliday || isSunday
                            ? 'text-rose-500/80 dark:text-rose-400/80 font-semibold'
                            : isSaturday
                              ? 'text-amber-600/80 dark:text-amber-400/80 font-semibold'
                              : 'text-muted-foreground'
                        }`}
                      >
                        {month}
                      </div>

                      {/* Label Nama Hari Libur (Bila Ada) */}
                      {isHoliday && (
                        <div
                          className="text-[8px] leading-tight font-extrabold text-rose-600 dark:text-rose-400 truncate max-w-full px-0.5 mt-0.5"
                          title={holiday?.name}
                        >
                          {holiday?.name}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Baris per Armada Bus */}
            <div className="divide-y">
              {filteredVehicles.map((v) => {
                const busVisual = getVehicleColorStyles(v.color, v.code);
                const { bars, totalLanes } = packScheduleBars(v.id);
                // Tinggi baris dinamis menyesuaikan jumlah lane (minimal 72px)
                const rowHeight = Math.max(74, totalLanes * 50 + 18);

                return (
                  <div key={v.id} className="flex hover:bg-muted/10 transition-colors">
                    {/* Kolom Info Armada Bus (Sticky di Kiri dengan Border Warna Bus) */}
                    <div
                      style={busVisual.styleBorderLeft}
                      className="w-52 sm:w-60 p-3 border-r flex items-center justify-between bg-card sticky left-0 z-20 shrink-0 shadow-2xs"
                    >
                      <div>
                        <div className="font-bold text-sm text-foreground flex items-center gap-1.5">
                          <span
                            style={busVisual.styleBadge}
                            className="font-mono text-xs px-2 py-0.5 rounded border font-bold flex items-center gap-1.5 shadow-2xs"
                          >
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: busVisual.hex }}
                            />
                            {v.code}
                          </span>
                          <span className="text-xs font-normal text-muted-foreground">
                            ({v.plateNumber})
                          </span>
                        </div>
                        <div className="text-[11px] text-muted-foreground truncate max-w-36 mt-1 flex items-center gap-1">
                          <span className="truncate">{v.nickname || v.vehicleType}</span>
                        </div>
                      </div>
                      <Badge variant="outline" className="text-[10px] shrink-0 font-medium">
                        {v.capacity} Seat
                      </Badge>
                    </div>

                    {/* Kolom Grid Timeline Hari */}
                    <div className="flex-1 relative" style={{ height: `${rowHeight}px` }}>
                      {/* Layer 1: Background Columns Grid */}
                      <div
                        className="absolute inset-0 grid pointer-events-none"
                        style={{ gridTemplateColumns: `repeat(${daysCount}, minmax(0, 1fr))` }}
                      >
                        {days.map((dayDate, dayIdx) => {
                          const { isToday, isSunday, isSaturday, isHoliday } =
                            formatDateLabel(dayDate);
                          return (
                            <div
                              key={dayIdx}
                              className={`border-r last:border-r-0 h-full transition-colors ${
                                isToday
                                  ? 'bg-primary/10'
                                  : isHoliday || isSunday
                                    ? 'bg-rose-50/45 dark:bg-rose-950/20'
                                    : isSaturday
                                      ? 'bg-amber-50/35 dark:bg-amber-950/15'
                                      : ''
                              }`}
                            />
                          );
                        })}
                      </div>

                      {/* Layer 2: Continuous Precise Floating Schedule Bars */}
                      {bars.length === 0 ? (
                        <div className="relative z-0 h-full flex items-center justify-center text-[11px] text-muted-foreground/35 font-medium italic select-none">
                          Armada Standby
                        </div>
                      ) : (
                        <div className="absolute inset-0 z-10 p-1 pointer-events-none">
                          {bars.map((bar) => {
                            const s = bar.schedule;
                            const topOffset = bar.lane * 48 + 4;

                            const scheduleBus =
                              s.vehicle || vehicles.find((veh) => veh.id === s.vehicleId);
                            const schedBusVisual = getVehicleColorStyles(
                              scheduleBus?.color || v.color,
                              scheduleBus?.code || v.code,
                            );
                            const statusVisual = getScheduleStatusVisual(s.status);
                            const spjVisual = getSpjStatusVisual(s.status, s.spj);

                            return (
                              <div
                                key={s.id}
                                style={{
                                  left: `${bar.leftPercent}%`,
                                  width: `${bar.widthPercent}%`,
                                  top: `${topOffset}px`,
                                  height: '44px',
                                }}
                                className="absolute pointer-events-auto px-0.5"
                              >
                                  <HoverCard.Root openDelay={250} closeDelay={200}>
                                    <HoverCard.Trigger asChild>
                                      <div
                                        role="button"
                                        tabIndex={0}
                                        onClick={() => onSelectSchedule(s)}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter' || e.key === ' ') {
                                            e.preventDefault();
                                            onSelectSchedule(s);
                                          }
                                        }}
                                        style={{
                                          borderLeftWidth: '4px',
                                          borderLeftColor: schedBusVisual.hex,
                                        }}
                                        className={`h-full px-2 py-1 text-left cursor-pointer transition-all hover:brightness-105 hover:shadow-md shadow-2xs flex flex-col justify-between overflow-hidden ${
                                          statusVisual.borderClass
                                        } ${statusVisual.containerBgClass} ${
                                          bar.startsBeforeView ? 'rounded-l-none' : 'rounded-l-md'
                                        } ${bar.endsAfterView ? 'rounded-r-none' : 'rounded-r-md'}`}
                                      >
                                        {/* Baris Atas Bar: No Jadwal, Waktu Keberangkatan, Durasi & Dual Status */}
                                        <div className="flex items-center justify-between gap-1 leading-tight">
                                          <div className="flex items-center gap-1 truncate">
                                            {bar.startsBeforeView && (
                                              <ArrowLeft className="w-2.5 h-2.5 text-primary shrink-0" />
                                            )}
                                            <span
                                              style={schedBusVisual.styleBadge}
                                              className="font-mono text-[9px] px-1 py-0.2 rounded border font-bold shrink-0"
                                            >
                                              {scheduleBus?.code || v.code}
                                            </span>
                                            <span className="font-extrabold text-[11px] tracking-tight truncate text-foreground">
                                              {s.scheduleNo}
                                            </span>
                                            <span className="text-[9px] font-semibold text-muted-foreground/90 shrink-0">
                                              ({bar.depTimeStr} • {bar.durationLabel})
                                            </span>
                                          </div>

                                          {/* Dual Status Chips */}
                                          <div className="flex items-center gap-1 shrink-0">
                                            <span
                                              className={`text-[9px] px-1.5 py-0.2 rounded font-bold shrink-0 ${statusVisual.badgeClass}`}
                                            >
                                              {statusVisual.shortLabel}
                                            </span>

                                            {s.status === 'CONFIRMED' && !s.spjId ? (
                                              <span
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  onGenerateSpj(s);
                                                }}
                                                className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500 hover:bg-amber-600 text-white font-bold animate-pulse cursor-pointer shadow-xs flex items-center gap-0.5"
                                                title="Klik untuk menerbitkan SPJ"
                                              >
                                                <FileText className="w-2.5 h-2.5" /> + Rilis SPJ
                                              </span>
                                            ) : s.spj ? (
                                              <span
                                                className={`text-[9px] px-1.5 py-0.2 rounded font-semibold shrink-0 ${spjVisual.badgeClass}`}
                                              >
                                                SPJ: {s.spj.spjNo}
                                              </span>
                                            ) : null}

                                            {bar.endsAfterView && (
                                              <ArrowRight className="w-2.5 h-2.5 text-primary shrink-0" />
                                            )}
                                          </div>
                                        </div>

                                        {/* Baris Bawah Bar: Rute & Layanan & Kru Supir */}
                                        <div className="flex items-center justify-between gap-2 text-[10px] leading-tight">
                                          <div className="font-medium text-foreground truncate flex items-center gap-1">
                                            <span className="px-1 py-0.2 text-[8px] font-extrabold rounded bg-slate-200/80 dark:bg-white/10 text-slate-700 dark:text-slate-300">
                                              {s.serviceType}
                                            </span>
                                            <span className="text-muted-foreground truncate">
                                              {s.origin.split('/')[0].trim()}
                                            </span>
                                            <span className="text-muted-foreground text-[8px]">
                                              ➔
                                            </span>
                                            <span className="font-semibold truncate">
                                              {s.destination}
                                            </span>
                                          </div>

                                          {s.plannedDriver1 && (
                                            <div className="shrink-0 font-medium truncate text-foreground/80 flex items-center gap-1">
                                              <span>👤 {s.plannedDriver1.name.split(' ')[0]}</span>
                                            </div>
                                          )}
                                        </div>
                                      </div>
                                    </HoverCard.Trigger>

                                    <HoverCard.Portal>
                                    <HoverCard.Content
                                      side="top"
                                      align="start"
                                      sideOffset={8}
                                      collisionPadding={12}
                                      className="z-[100] w-85 max-w-[calc(100vw-24px)] max-h-[var(--radix-hover-card-content-available-height)] overflow-y-auto rounded-lg bg-popover text-popover-foreground border shadow-xl p-3.5 space-y-2"
                                    >
                                      <div className="flex items-center justify-between border-b pb-1.5">
                                        <div>
                                          <div className="flex items-center gap-1.5">
                                            <span
                                              style={schedBusVisual.styleBadge}
                                              className="font-mono text-[10px] px-1.5 py-0.2 rounded border font-bold"
                                            >
                                              {scheduleBus?.code || v.code}
                                            </span>
                                            <span className="font-bold text-xs">
                                              {s.scheduleNo}
                                            </span>
                                          </div>
                                          <span className="text-[10px] text-muted-foreground block font-medium mt-0.5">
                                            Durasi: {bar.durationLabel}
                                          </span>
                                        </div>
                                        <div className="flex items-center gap-1">
                                          <Badge
                                            variant="outline"
                                            className="text-[10px] font-semibold"
                                          >
                                            {s.serviceType}
                                          </Badge>
                                          <Badge
                                            className={`text-[10px] ${statusVisual.badgeClass}`}
                                          >
                                            {statusVisual.shortLabel}
                                          </Badge>
                                        </div>
                                      </div>

                                      <div className="text-xs space-y-1.5 text-foreground">
                                        <p className="flex items-center gap-1.5 flex-wrap">
                                          <strong>Rute:</strong>
                                          {s.route && (
                                            <Badge
                                              variant="outline"
                                              className="text-[10px] font-mono px-1.5 py-0 h-4 bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950 dark:text-indigo-300"
                                            >
                                              {s.route.code}
                                            </Badge>
                                          )}
                                          <span>
                                            {s.origin} ➔ {s.destination}
                                          </span>
                                        </p>
                                        {s.route?.via && (
                                          <p className="text-[11px] text-muted-foreground">
                                            Via: {s.route.via}
                                          </p>
                                        )}
                                        <div className="p-2 rounded-lg bg-muted/60 text-[11px] space-y-1">
                                          <p className="flex items-center gap-1.5 text-muted-foreground">
                                            <Clock className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                                            <strong>Keberangkatan:</strong>{' '}
                                            {new Date(s.plannedDepartureAt).toLocaleString(
                                              'id-ID',
                                              {
                                                day: 'numeric',
                                                month: 'short',
                                                year: 'numeric',
                                                hour: '2-digit',
                                                minute: '2-digit',
                                              },
                                            )}{' '}
                                            WIB
                                          </p>
                                          <p className="flex items-center gap-1.5 text-muted-foreground">
                                            <Clock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                            <strong>Kepulangan:</strong>{' '}
                                            {new Date(s.plannedReturnAt).toLocaleString('id-ID', {
                                              day: 'numeric',
                                              month: 'short',
                                              year: 'numeric',
                                              hour: '2-digit',
                                              minute: '2-digit',
                                            })}{' '}
                                            WIB
                                          </p>
                                          {(() => {
                                            const depD = new Date(s.plannedDepartureAt);
                                            const pad = (n: number) => String(n).padStart(2, '0');
                                            const depIso = `${depD.getFullYear()}-${pad(depD.getMonth() + 1)}-${pad(depD.getDate())}`;
                                            const depHoliday = holidayMap.get(depIso);
                                            if (depHoliday) {
                                              return (
                                                <p className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400 font-bold pt-0.5 border-t border-rose-200/50 dark:border-rose-900/50">
                                                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
                                                  <span>Tanggal Merah: {depHoliday.name}</span>
                                                </p>
                                              );
                                            }
                                            return null;
                                          })()}
                                        </div>

                                        {s.plannedDriver1 && (
                                          <p>
                                            <strong>Supir:</strong> {s.plannedDriver1.name}
                                            {s.plannedDriver2 ? ` & ${s.plannedDriver2.name}` : ''}
                                            {s.plannedConductor
                                              ? ` (Kondektur: ${s.plannedConductor.name})`
                                              : ''}
                                          </p>
                                        )}

                                        {s.customer && (
                                          <p className="text-amber-700 dark:text-amber-400 font-semibold flex items-center gap-1">
                                            <Sparkles className="w-3.5 h-3.5" />
                                            Klien:{' '}
                                            {s.customer.institutionName || s.customer.picName}
                                            {Number(s.totalPackagePrice) > 0 && (
                                              <span className="text-foreground ml-1">
                                                (Rp{' '}
                                                {Number(s.totalPackagePrice).toLocaleString(
                                                  'id-ID',
                                                )}
                                                )
                                              </span>
                                            )}
                                          </p>
                                        )}

                                        {/* Status SPJ Dokumen */}
                                        <div className="pt-1 flex items-center justify-between border-t text-[11px]">
                                          <span className="text-muted-foreground">
                                            Dokumen SPJ:
                                          </span>
                                          {s.spj ? (
                                            <span
                                              className={`font-semibold px-2 py-0.5 rounded ${spjVisual.badgeClass}`}
                                            >
                                              {spjVisual.label}
                                            </span>
                                          ) : (
                                            <span
                                              className={`font-semibold px-2 py-0.5 rounded ${spjVisual.badgeClass}`}
                                            >
                                              {spjVisual.label}
                                            </span>
                                          )}
                                        </div>
                                      </div>

                                      <div className="pt-2 space-y-1.5 border-t">
                                        {s.status === 'DRAFT' && onConfirmSchedule && (
                                          <Button
                                            size="sm"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              onConfirmSchedule(s.id, s.scheduleNo);
                                            }}
                                            className="w-full h-8 text-xs bg-blue-600 hover:bg-blue-700 text-white shadow-xs font-semibold"
                                          >
                                            <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" /> Kunci
                                            Jadwal (Konfirmasi)
                                          </Button>
                                        )}

                                        {s.status === 'CONFIRMED' && !s.spjId && (
                                          <Button
                                            size="sm"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              onGenerateSpj(s);
                                            }}
                                            className="w-full h-8 text-xs bg-amber-500 hover:bg-amber-600 text-white shadow-xs font-semibold animate-pulse"
                                          >
                                            <FileCheck className="w-3.5 h-3.5 mr-1.5" /> Terbitkan
                                            SPJ Resmi Sekarang
                                          </Button>
                                        )}

                                        {s.spj && (
                                          <Button
                                            size="sm"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              navigate(
                                                `/spjs/${s.spj?.id || s.spjId}/finance`,
                                              );
                                            }}
                                            className="w-full h-8 text-xs bg-indigo-600 hover:bg-indigo-700 text-white font-semibold shadow-xs"
                                          >
                                            <FileText className="w-3.5 h-3.5 mr-1.5" /> Buka
                                            Keuangan SPJ ({s.spj.spjNo})
                                          </Button>
                                        )}

                                        <Button
                                          size="sm"
                                          variant="outline"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            onSelectSchedule(s);
                                          }}
                                          className="w-full h-7 text-xs font-medium"
                                        >
                                          {s.status === 'DRAFT'
                                            ? 'Buka / Edit Jadwal'
                                            : 'Lihat Detail Jadwal (Terkunci)'}
                                        </Button>
                                      </div>
                                    </HoverCard.Content>
                                    </HoverCard.Portal>
                                  </HoverCard.Root>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
