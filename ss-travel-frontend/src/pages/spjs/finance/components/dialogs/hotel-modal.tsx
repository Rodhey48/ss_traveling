import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { SpjFinanceService } from '@/services/spj-finance.service';
import type { Spj } from '@/types';
import { Check, Building2 } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { preventEnterSubmit } from '@/lib/utils';
import { cleanDots, formatNumberWithDots, formatRupiah } from '../../utils';

interface HotelModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  spjId?: string;
  crewAssignments?: Spj['crewAssignments'];
  onSuccess: () => void;
}

export default function HotelModal({
  open,
  onOpenChange,
  spjId,
  crewAssignments,
  onSuccess,
}: HotelModalProps) {
  const [hotelLocation, setHotelLocation] = useState('Hotel Grand Mercure Solo');
  const [hotelNights, setHotelNights] = useState<number | string>(1);
  const [hotelRatePerNight, setHotelRatePerNight] = useState('150.000');
  const [hotelTiming, setHotelTiming] = useState<'AT_SETTLEMENT' | 'EARLY_DISBURSEMENT'>('AT_SETTLEMENT');
  const [hotelSelectedCrew, setHotelSelectedCrew] = useState<string[]>([]);
  const [hotelNotes, setHotelNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open && crewAssignments && crewAssignments.length > 0) {
      setHotelSelectedCrew(crewAssignments.map((c) => c.id));
    }
  }, [open, crewAssignments]);

  const toggleCrew = (assignmentId: string) => {
    setHotelSelectedCrew((prev) =>
      prev.includes(assignmentId)
        ? prev.filter((id) => id !== assignmentId)
        : [...prev, assignmentId],
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!spjId) return;
    if (hotelSelectedCrew.length === 0) {
      toast.error('Pilih minimal satu personil kru yang menerima uang hotel.');
      return;
    }

    setSubmitting(true);
    try {
      await SpjFinanceService.addHotelPayment(spjId, {
        crewAssignmentIds: hotelSelectedCrew,
        hotelLocation,
        nightsCount: Number(hotelNights) || 1,
        amountPerPersonPerNight: cleanDots(hotelRatePerNight),
        payoutTiming: hotelTiming,
        notes: hotelNotes,
      });
      toast.success('Hak uang hotel kru pariwisata berhasil dicatat!');
      onOpenChange(false);
      setHotelNotes('');
      onSuccess();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gagal mencatat uang hotel.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg bg-background border border-border/70 rounded-2xl shadow-xl p-0 overflow-hidden">
        <DialogHeader className="p-5 pb-3 border-b border-border/50 bg-teal-50/50 dark:bg-teal-950/20">
          <DialogTitle className="text-base font-bold flex items-center gap-2 text-foreground">
            <Building2 className="w-5 h-5 text-teal-600 dark:text-teal-400" />
            Tambah Hak Uang Hotel Kru (Khusus Wisata)
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Kompensasi hak akomodasi menginap hotel bagi personil kru bus pariwisata. Dialokasikan secara otomatis ke akun COA <span className="font-semibold text-foreground">52106 (Beban Akomodasi &amp; Penginapan Kru Bus)</span>.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} onKeyDown={preventEnterSubmit} className="p-5 space-y-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">
              Nama Hotel / Kota Penginapan <span className="text-destructive">*</span>
            </Label>
            <Input
              value={hotelLocation}
              onChange={(e) => setHotelLocation(e.target.value)}
              placeholder="Contoh: Hotel Grand Mercure Solo / Kota Batu Malang"
              className="h-9 text-xs"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                Jumlah Malam Menginap <span className="text-destructive">*</span>
              </Label>
              <Input
                type="number"
                min="1"
                max="14"
                value={hotelNights}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === '') {
                    setHotelNights('');
                    return;
                  }
                  const num = parseInt(val, 10);
                  setHotelNights(isNaN(num) ? '' : num);
                }}
                onBlur={() => {
                  if (!hotelNights || Number(hotelNights) < 1) {
                    setHotelNights(1);
                  }
                }}
                className="h-9 text-xs font-mono font-bold"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                Nominal per Orang per Malam (Rp) <span className="text-destructive">*</span>
              </Label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-xs font-semibold text-muted-foreground select-none">Rp</span>
                <Input
                  type="text"
                  inputMode="numeric"
                  value={formatNumberWithDots(hotelRatePerNight)}
                  onChange={(e) => setHotelRatePerNight(formatNumberWithDots(e.target.value))}
                  placeholder="150.000"
                  className="pl-9 h-9 text-xs font-mono font-bold"
                  required
                />
              </div>
            </div>
          </div>

          {/* Checklist Personil Kru yang Berhak Menerima Uang Hotel */}
          <div className="space-y-2">
            <Label className="text-xs font-semibold text-foreground">
              Pilih Personil Kru yang Berhak Menerima Hak Uang Hotel:
            </Label>
            <div className="space-y-2 p-3 bg-muted/20 border border-border/60 rounded-xl">
              {!crewAssignments || crewAssignments.length === 0 ? (
                <p className="text-xs text-muted-foreground">Tidak ada kru terdaftar di SPJ ini.</p>
              ) : (
                crewAssignments.map((crewAss) => {
                  const isChecked = hotelSelectedCrew.includes(crewAss.id);
                  return (
                    <div
                      key={crewAss.id}
                      onClick={() => toggleCrew(crewAss.id)}
                      className={`flex items-center justify-between p-2.5 rounded-lg border cursor-pointer transition-colors text-xs select-none ${isChecked
                        ? 'bg-teal-50/70 dark:bg-teal-950/30 border-teal-300 dark:border-teal-800 font-semibold'
                        : 'bg-background border-border/50 text-muted-foreground hover:bg-muted/30'
                        }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-4 h-4 rounded flex items-center justify-center border transition-colors ${isChecked
                            ? 'bg-teal-600 border-teal-600 text-white'
                            : 'border-slate-300 dark:border-zinc-700 bg-background'
                            }`}
                        >
                          {isChecked && <Check className="w-3 h-3 stroke-3" />}
                        </div>
                        <span>
                          👤 {crewAss.crew?.name || 'Kru'} ({crewAss.role})
                        </span>
                      </div>
                      <span className="font-mono text-teal-700 dark:text-teal-300 font-bold">
                        {formatRupiah((Number(hotelNights) || 1) * (Number(cleanDots(hotelRatePerNight)) || 0))}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Pilihan Waktu Pencairan */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">Jadwal Pencairan Uang Hotel</Label>
            <Select
              value={hotelTiming}
              onValueChange={(val: any) => setHotelTiming(val)}
            >
              <SelectTrigger className="h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="AT_SETTLEMENT">
                  🏢 Saat Rekonsiliasi Kasir Garasi (Setelah Kembali)
                </SelectItem>
                <SelectItem value="EARLY_DISBURSEMENT">
                  💸 Ditransfer Segera di Jalan (Early Payout via Bank)
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">Catatan Tambahan Hotel</Label>
            <Textarea
              value={hotelNotes}
              onChange={(e) => setHotelNotes(e.target.value)}
              placeholder="Contoh: Kru menginap di hotel mitra dekat lokasi wisata Candi Prambanan..."
              className="text-xs resize-none h-16 font-normal"
            />
          </div>

          {/* Total Ringkasan Hotel */}
          <div className="p-3 bg-teal-500/10 border border-teal-200 dark:border-teal-800/40 rounded-xl flex items-center justify-between text-xs">
            <span className="text-muted-foreground font-medium">
              Total Uang Hotel ({hotelSelectedCrew.length} Personil x {hotelNights} Malam):
            </span>
            <span className="font-mono font-bold text-sm text-teal-700 dark:text-teal-300">
              {formatRupiah(
                hotelSelectedCrew.length *
                (Number(hotelNights) || 1) *
                (Number(cleanDots(hotelRatePerNight)) || 0),
              )}
            </span>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-border/50">
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              Batal
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={submitting}
              className="font-semibold bg-teal-600 hover:bg-teal-700 text-white shadow-2xs"
            >
              {submitting ? 'Menyimpan...' : 'Simpan Uang Hotel Kru'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
