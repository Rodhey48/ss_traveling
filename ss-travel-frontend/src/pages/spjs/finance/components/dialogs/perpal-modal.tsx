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
import { Check, Hotel } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { preventEnterSubmit } from '@/lib/utils';
import { cleanDots, formatNumberWithDots, formatRupiah } from '../../utils';

interface PerpalModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  spjId?: string;
  crewAssignments?: Spj['crewAssignments'];
  onSuccess: () => void;
}

export default function PerpalModal({
  open,
  onOpenChange,
  spjId,
  crewAssignments,
  onSuccess,
}: PerpalModalProps) {
  const [perpalTerminal, setPerpalTerminal] = useState('Terminal Giwangan Yogyakarta');
  const [perpalDays, setPerpalDays] = useState<number | string>(1);
  const [perpalRatePerDay, setPerpalRatePerDay] = useState('100.000');
  const [perpalTiming, setPerpalTiming] = useState<'AT_SETTLEMENT' | 'EARLY_DISBURSEMENT'>('AT_SETTLEMENT');
  const [perpalSelectedCrew, setPerpalSelectedCrew] = useState<string[]>([]);
  const [perpalNotes, setPerpalNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open && crewAssignments && crewAssignments.length > 0) {
      setPerpalSelectedCrew(crewAssignments.map((c) => c.id));
    }
  }, [open, crewAssignments]);

  const toggleCrew = (assignmentId: string) => {
    setPerpalSelectedCrew((prev) =>
      prev.includes(assignmentId)
        ? prev.filter((id) => id !== assignmentId)
        : [...prev, assignmentId],
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!spjId) return;
    if (perpalSelectedCrew.length === 0) {
      toast.error('Pilih minimal satu personil kru yang menerima uang perpal.');
      return;
    }

    setSubmitting(true);
    try {
      await SpjFinanceService.addPerpalPayment(spjId, {
        crewAssignmentIds: perpalSelectedCrew,
        terminalLocation: perpalTerminal,
        daysCount: Number(perpalDays) || 1,
        amountPerPersonPerDay: cleanDots(perpalRatePerDay),
        payoutTiming: perpalTiming,
        notes: perpalNotes,
      });
      toast.success('Uang perpal kru berhasil dicatat!');
      onOpenChange(false);
      setPerpalNotes('');
      onSuccess();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gagal mencatat uang perpal.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg bg-background border border-border/70 rounded-2xl shadow-xl p-0 overflow-hidden">
        <DialogHeader className="p-5 pb-3 border-b border-border/50 bg-indigo-50/50 dark:bg-indigo-950/20">
          <DialogTitle className="text-base font-bold flex items-center gap-2 text-foreground">
            <Hotel className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            Tambah Uang Perpal Kru (Menginap di Terminal)
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Kompensasi tambahan uang makan &amp; biaya tunggu saat armada bus tidak langsung jalan PP melainkan menginap/stand by di terminal atau luar kota.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} onKeyDown={preventEnterSubmit} className="p-5 space-y-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">
              Lokasi Terminal / Kota Tempat Perpal <span className="text-destructive">*</span>
            </Label>
            <Input
              value={perpalTerminal}
              onChange={(e) => setPerpalTerminal(e.target.value)}
              placeholder="Contoh: Terminal Giwangan Yogyakarta / Terminal Jombor"
              className="h-9 text-xs"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                Jumlah Hari Perpal (Hari) <span className="text-destructive">*</span>
              </Label>
              <Input
                type="number"
                min="1"
                max="14"
                value={perpalDays}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === '') {
                    setPerpalDays('');
                    return;
                  }
                  const num = parseInt(val, 10);
                  setPerpalDays(isNaN(num) ? '' : num);
                }}
                onBlur={() => {
                  if (!perpalDays || Number(perpalDays) < 1) {
                    setPerpalDays(1);
                  }
                }}
                className="h-9 text-xs font-mono font-bold"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                Nominal per Hari per Orang (Rp) <span className="text-destructive">*</span>
              </Label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-xs font-semibold text-muted-foreground select-none">Rp</span>
                <Input
                  type="text"
                  inputMode="numeric"
                  value={formatNumberWithDots(perpalRatePerDay)}
                  onChange={(e) => setPerpalRatePerDay(formatNumberWithDots(e.target.value))}
                  placeholder="100.000"
                  className="pl-9 h-9 text-xs font-mono font-bold"
                  required
                />
              </div>
            </div>
          </div>

          {/* Checklist Personil Kru yang Ikut Menginap */}
          <div className="space-y-2">
            <Label className="text-xs font-semibold text-foreground">
              Pilih Personil Kru yang Berhak Menerima Uang Perpal:
            </Label>
            <div className="space-y-2 p-3 bg-muted/20 border border-border/60 rounded-xl">
              {!crewAssignments || crewAssignments.length === 0 ? (
                <p className="text-xs text-muted-foreground">Tidak ada kru terdaftar di SPJ ini.</p>
              ) : (
                crewAssignments.map((crewAss) => {
                  const isChecked = perpalSelectedCrew.includes(crewAss.id);
                  return (
                    <div
                      key={crewAss.id}
                      onClick={() => toggleCrew(crewAss.id)}
                      className={`flex items-center justify-between p-2.5 rounded-lg border cursor-pointer transition-colors text-xs select-none ${isChecked
                        ? 'bg-indigo-50/70 dark:bg-indigo-950/30 border-indigo-300 dark:border-indigo-800 font-semibold'
                        : 'bg-background border-border/50 text-muted-foreground hover:bg-muted/30'
                        }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-4 h-4 rounded flex items-center justify-center border transition-colors ${isChecked
                            ? 'bg-indigo-600 border-indigo-600 text-white'
                            : 'border-slate-300 dark:border-zinc-700 bg-background'
                            }`}
                        >
                          {isChecked && <Check className="w-3 h-3 stroke-3" />}
                        </div>
                        <span>
                          👤 {crewAss.crew?.name || 'Kru'} ({crewAss.role})
                        </span>
                      </div>
                      <span className="font-mono text-indigo-700 dark:text-indigo-300 font-bold">
                        {formatRupiah((Number(perpalDays) || 1) * (Number(cleanDots(perpalRatePerDay)) || 0))}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Pilihan Waktu Pencairan */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">Jadwal Pencairan Uang Perpal</Label>
            <Select
              value={perpalTiming}
              onValueChange={(val: any) => setPerpalTiming(val)}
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
            <Label className="text-xs font-semibold text-foreground">Catatan Tambahan Alasan Perpal</Label>
            <Textarea
              value={perpalNotes}
              onChange={(e) => setPerpalNotes(e.target.value)}
              placeholder="Contoh: Menginap menunggu arus balik penumpang hari Minggu sore..."
              className="text-xs resize-none h-16 font-normal"
            />
          </div>

          {/* Total Ringkasan Perpal */}
          <div className="p-3 bg-indigo-500/10 border border-indigo-200 dark:border-indigo-800/40 rounded-xl flex items-center justify-between text-xs">
            <span className="text-muted-foreground font-medium">
              Total Kompensasi Perpal ({perpalSelectedCrew.length} Personil x {perpalDays} Hari):
            </span>
            <span className="font-mono font-bold text-sm text-indigo-700 dark:text-indigo-300">
              {formatRupiah(
                perpalSelectedCrew.length *
                (Number(perpalDays) || 1) *
                (Number(cleanDots(perpalRatePerDay)) || 0),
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
              className="font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-2xs"
            >
              {submitting ? 'Menyimpan...' : 'Simpan Uang Perpal'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
