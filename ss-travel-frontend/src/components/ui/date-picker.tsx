import * as React from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';

export interface DatePickerProps {
  value: string; // Format ISO: "YYYY-MM-DD"
  onChange: (value: string) => void;
  min?: string; // Format ISO: "YYYY-MM-DD"
  max?: string; // Format ISO: "YYYY-MM-DD"
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  inputClassName?: string;
  required?: boolean;
  id?: string;
  name?: string;
}

/**
 * Format string "YYYY-MM-DD" ke "DD/MM/YYYY" untuk tampilan UI
 */
export function isoToDisplayDate(iso: string): string {
  if (!iso || !iso.includes('-')) return '';
  const parts = iso.split('-');
  if (parts.length < 3) return '';
  const [yyyy, mm, dd] = parts;
  return `${dd.padStart(2, '0')}/${mm.padStart(2, '0')}/${yyyy}`;
}

/**
 * Parse string "DD/MM/YYYY" ke "YYYY-MM-DD" untuk internal state & database
 */
export function displayDateToIso(display: string): string | null {
  if (!display) return null;
  const cleaned = display.trim().replace(/-/g, '/');
  const parts = cleaned.split('/');
  if (parts.length !== 3) return null;
  const [dd, mm, yyyy] = parts;
  const d = parseInt(dd, 10);
  const m = parseInt(mm, 10);
  const y = parseInt(yyyy, 10);

  if (isNaN(d) || isNaN(m) || isNaN(y)) return null;
  if (m < 1 || m > 12) return null;
  if (d < 1 || d > 31) return null;
  if (y < 1900 || y > 2100) return null;

  const daysInMonth = new Date(y, m, 0).getDate();
  if (d > daysInMonth) return null;

  return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

const WEEKDAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const MONTH_NAMES = [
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

export const DatePicker: React.FC<DatePickerProps> = ({
  value,
  onChange,
  min,
  max,
  placeholder = 'DD/MM/YYYY',
  disabled = false,
  className,
  inputClassName,
  required = false,
  id,
  name,
}) => {
  const [open, setOpen] = React.useState(false);
  const [text, setText] = React.useState(() => isoToDisplayDate(value));

  // Inisialisasi tampilan bulan/tahun kalender berdasarkan value atau hari ini
  const initialDate = React.useMemo(() => {
    if (value && value.includes('-')) {
      const [y, m, d] = value.split('-').map(Number);
      return new Date(y, m - 1, d || 1);
    }
    return new Date();
  }, [value]);

  const [viewYear, setViewYear] = React.useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = React.useState(initialDate.getMonth());

  // Sinkronisasi teks ketika value dari parent berubah (misal: tombol preset atau fetch DB)
  React.useEffect(() => {
    setText(isoToDisplayDate(value));
    if (value && value.includes('-')) {
      const [y, m] = value.split('-').map(Number);
      if (!isNaN(y) && !isNaN(m)) {
        setViewYear(y);
        setViewMonth(m - 1);
      }
    }
  }, [value]);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = e.target.value.replace(/[^\d/]/g, '');

    // Auto slash formatting saat mengetik angka
    if (val.length === 2 && !val.includes('/')) {
      val = `${val}/`;
    } else if (val.length === 5 && val.split('/').length === 2) {
      val = `${val}/`;
    }

    if (val.length > 10) {
      val = val.slice(0, 10);
    }

    setText(val);

    if (val.length === 10) {
      const iso = displayDateToIso(val);
      if (iso) {
        onChange(iso);
      }
    } else if (val.length === 0) {
      onChange('');
    }
  };

  const handleBlur = () => {
    if (!text.trim()) {
      onChange('');
      return;
    }
    const iso = displayDateToIso(text);
    if (iso) {
      onChange(iso);
      setText(isoToDisplayDate(iso));
    } else {
      // Jika format tidak valid saat keluar input, kembalikan ke nilai sebelumnya
      setText(isoToDisplayDate(value));
    }
  };

  const handleSelectDay = (day: number) => {
    const yyyy = String(viewYear).padStart(4, '0');
    const mm = String(viewMonth + 1).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    const iso = `${yyyy}-${mm}-${dd}`;
    onChange(iso);
    setText(`${dd}/${mm}/${yyyy}`);
    setOpen(false);
  };

  const handleSelectToday = () => {
    const today = new Date();
    const yyyy = String(today.getFullYear()).padStart(4, '0');
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    const iso = `${yyyy}-${mm}-${dd}`;
    setViewYear(today.getFullYear());
    setViewMonth(today.getMonth());
    onChange(iso);
    setText(`${dd}/${mm}/${yyyy}`);
    setOpen(false);
  };

  // Kalkulasi grid kalender (Senin - Minggu)
  const firstDayRaw = new Date(viewYear, viewMonth, 1).getDay();
  const startOffset = (firstDayRaw + 6) % 7;
  const daysInCurrentMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

  const prevMonthDays: number[] = [];
  for (let i = startOffset - 1; i >= 0; i--) {
    prevMonthDays.push(daysInPrevMonth - i);
  }

  const currentMonthDays: number[] = [];
  for (let d = 1; d <= daysInCurrentMonth; d++) {
    currentMonthDays.push(d);
  }

  const totalCells = prevMonthDays.length + currentMonthDays.length;
  const nextMonthDaysCount = totalCells % 7 === 0 ? 0 : 7 - (totalCells % 7);
  const nextMonthDays: number[] = [];
  for (let d = 1; d <= nextMonthDaysCount; d++) {
    nextMonthDays.push(d);
  }

  const today = new Date();
  const todayY = today.getFullYear();
  const todayM = today.getMonth();
  const todayD = today.getDate();

  const hasCustomHeight =
    /(^|\s)h-\S+/.test(className || '') ||
    /(^|\s)h-\S+/.test(inputClassName || '');

  return (
    <div className={cn('relative flex items-center', className)}>
      <Input
        id={id}
        name={name}
        type="text"
        inputMode="numeric"
        placeholder={placeholder}
        value={text}
        onChange={handleInputChange}
        onBlur={handleBlur}
        disabled={disabled}
        required={required}
        className={cn(
          hasCustomHeight ? 'h-full' : 'h-10',
          'text-xs flex-1 pr-8 font-medium tracking-wide',
          inputClassName,
        )}
      />

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            disabled={disabled}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground disabled:opacity-50 disabled:pointer-events-none p-1 rounded hover:bg-muted/60 transition-colors"
            title="Buka Kalender"
          >
            <CalendarIcon className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          sideOffset={6}
          className="w-72 p-3 bg-popover text-popover-foreground rounded-xl border shadow-xl z-50"
        >
          {/* Header Kalender: Bulan/Tahun & Navigasi */}
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-border/60">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handlePrevMonth}
              className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <div className="text-xs font-bold text-foreground">
              {MONTH_NAMES[viewMonth]} {viewYear}
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleNextMonth}
              className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>

          {/* Hari dalam seminggu */}
          <div className="grid grid-cols-7 gap-1 text-center mb-1">
            {WEEKDAYS.map((w, idx) => (
              <span
                key={w}
                className={cn(
                  'text-[10px] font-semibold py-1',
                  idx >= 5 ? 'text-amber-600 dark:text-amber-400' : 'text-muted-foreground',
                )}
              >
                {w}
              </span>
            ))}
          </div>

          {/* Grid Tanggal */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {/* Hari Bulan Sebelumnya */}
            {prevMonthDays.map((d) => (
              <span
                key={`prev-${d}`}
                className="h-7 flex items-center justify-center text-[11px] text-muted-foreground/35 select-none"
              >
                {d}
              </span>
            ))}

            {/* Hari Bulan Ini */}
            {currentMonthDays.map((d) => {
              const yyyy = String(viewYear).padStart(4, '0');
              const mm = String(viewMonth + 1).padStart(2, '0');
              const dd = String(d).padStart(2, '0');
              const currentIso = `${yyyy}-${mm}-${dd}`;

              const isSelected = value === currentIso;
              const isToday =
                viewYear === todayY && viewMonth === todayM && d === todayD;
              const isDisabled = Boolean(
                (min && currentIso < min) || (max && currentIso > max),
              );

              return (
                <button
                  key={`curr-${d}`}
                  type="button"
                  disabled={isDisabled}
                  onClick={() => handleSelectDay(d)}
                  className={cn(
                    'h-7 w-7 mx-auto rounded-md text-xs font-medium transition-colors flex items-center justify-center cursor-pointer',
                    isSelected &&
                      'bg-indigo-600 text-white font-bold hover:bg-indigo-700 shadow-xs',
                    !isSelected &&
                      isToday &&
                      'border border-indigo-500/60 font-bold text-indigo-600 dark:text-indigo-400',
                    !isSelected &&
                      !isToday &&
                      'hover:bg-muted text-foreground',
                    isDisabled &&
                      'opacity-30 pointer-events-none text-muted-foreground hover:bg-transparent',
                  )}
                >
                  {d}
                </button>
              );
            })}

            {/* Hari Bulan Berikutnya */}
            {nextMonthDays.map((d) => (
              <span
                key={`next-${d}`}
                className="h-7 flex items-center justify-center text-[11px] text-muted-foreground/35 select-none"
              >
                {d}
              </span>
            ))}
          </div>

          {/* Footer Shortcut */}
          <div className="flex items-center justify-between pt-2.5 mt-2 border-t border-border/60">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleSelectToday}
              className="h-6.5 text-[11px] px-2 text-indigo-600 dark:text-indigo-400 border-indigo-200 hover:bg-indigo-50 dark:border-indigo-800"
            >
              Hari Ini
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setOpen(false)}
              className="h-6.5 text-[11px] px-2 text-muted-foreground hover:text-foreground"
            >
              Tutup
            </Button>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
};
