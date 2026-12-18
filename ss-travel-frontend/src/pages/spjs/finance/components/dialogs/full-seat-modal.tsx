import { Badge } from '@/components/ui/badge';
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
import { Textarea } from '@/components/ui/textarea';
import { SpjFinanceService } from '@/services/spj-finance.service';
import type { Spj, SpjLeg } from '@/types';
import { Check, CheckCircle2, Lock, Sparkles } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { preventEnterSubmit } from '@/lib/utils';
import { cleanDots, formatNumberWithDots, formatRupiah } from '../../utils';

interface FullSeatModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  spjId?: string;
  vehicleCapacity?: number;
  crewAssignments?: Spj['crewAssignments'];
  legs?: SpjLeg[];
  totalTicketsSold?: number;
  totalManifestPax?: number;
  onSuccess: () => void;
}

export default function FullSeatModal({
  open,
  onOpenChange,
  spjId,
  vehicleCapacity = 24,
  crewAssignments,
  legs,
  onSuccess,
}: FullSeatModalProps) {
  const [fullSeatBonusRate, setFullSeatBonusRate] = useState('150.000');
  const [fullSeatSelectedCrew, setFullSeatSelectedCrew] = useState<string[]>([]);
  const [fullSeatNotes, setFullSeatNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Evaluasi Okupansi Full Seat Per-Leg (Sesuai Blueprint Addendum v1.9)
  const eligibleLegs = (legs || []).filter(
    (l) => vehicleCapacity > 0 && (l.passengerCount || 0) >= vehicleCapacity,
  );
  const isEligible = eligibleLegs.length > 0;

  useEffect(() => {
    if (open && crewAssignments && crewAssignments.length > 0) {
      setFullSeatSelectedCrew(crewAssignments.map((c) => c.id));
    }
  }, [open, crewAssignments]);

  const toggleCrew = (assignmentId: string) => {
    setFullSeatSelectedCrew((prev) =>
      prev.includes(assignmentId)
        ? prev.filter((id) => id !== assignmentId)
        : [...prev, assignmentId],
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!spjId) return;

    if (!isEligible) {
      toast.error(`Klaim bonus full seat ditolak: Belum ada leg perjalanan yang mencapai 100% kapasitas kursi (${vehicleCapacity} kursi).`);
      return;
    }

    if (fullSeatSelectedCrew.length === 0) {
      toast.error('Pilih minimal satu personil kru yang menerima bonus full seat.');
      return;
    }

    const legSummary = eligibleLegs
      .map((l, i) => `Leg #${l.sequenceNo || i + 1} (${l.origin} ➔ ${l.destination}): ${l.passengerCount}/${vehicleCapacity}`)
      .join(', ');
    const finalNotes = fullSeatNotes
      ? `${fullSeatNotes} [Klaim Full Seat: ${legSummary}]`
      : `Bonus Full Seat: ${legSummary}`;

    setSubmitting(true);
    try {
      await SpjFinanceService.claimFullSeatBonus(spjId, {
        crewAssignmentIds: fullSeatSelectedCrew,
        bonusAmountPerPerson: cleanDots(fullSeatBonusRate),
        notes: finalNotes,
      });
      toast.success('Bonus full seat kru berhasil dicatat!');
      onOpenChange(false);
      setFullSeatNotes('');
      onSuccess();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gagal mencatat bonus full seat.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg bg-background border border-border/70 rounded-2xl shadow-xl p-0 overflow-hidden">
        <DialogHeader className="p-5 pb-3 border-b border-border/50 bg-emerald-50/50 dark:bg-emerald-950/20">
          <DialogTitle className="text-base font-bold flex items-center gap-2 text-foreground">
            <Sparkles className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            Klaim Bonus Full Seat Kru (Okupansi 100%)
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Apresiasi bonus pencapaian load factor penuh 100% kapasitas kursi penumpang yang dinilai per-leg perjalanan (Blueprint Addendum v1.9).
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} onKeyDown={preventEnterSubmit} className="p-5 space-y-4">
          {/* Status Okupansi Live Per Leg */}
          <div className="p-3.5 bg-muted/20 border border-border/60 rounded-xl space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Kapasitas Kursi Armada:</span>
              <span className="font-mono font-bold text-foreground">
                {vehicleCapacity} Kursi / Leg
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Status Pencapaian 100%:</span>
              <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                {eligibleLegs.length} dari {legs?.length || 1} Leg Memenuhi 100%
              </span>
            </div>

            <div className="space-y-1.5 pt-1">
              {(legs || []).map((leg, idx) => {
                const pax = leg.passengerCount || 0;
                const isLegFull = vehicleCapacity > 0 && pax >= vehicleCapacity;
                const pct = vehicleCapacity > 0 ? Math.round((pax / vehicleCapacity) * 100) : 0;
                return (
                  <div
                    key={leg.id || idx}
                    className={`p-2.5 rounded-lg border flex items-center justify-between text-xs ${
                      isLegFull
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800'
                        : 'bg-background border-border/60'
                    }`}
                  >
                    <div>
                      <span className="font-semibold text-foreground block">
                        Leg #{leg.sequenceNo || idx + 1}: {leg.origin} ➔ {leg.destination}
                      </span>
                      <span className="text-[11px] text-muted-foreground font-mono">
                        {pax} / {vehicleCapacity} Kursi ({pct}%)
                      </span>
                    </div>
                    <div>
                      {isLegFull ? (
                        <Badge variant="default" className="text-[10px] bg-emerald-600 font-semibold gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Full Seat 100%
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-[10px] text-muted-foreground">
                          Belum 100%
                        </Badge>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {!isEligible && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-xl flex items-start gap-2.5 text-xs text-rose-900 dark:text-rose-200">
              <Lock className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <p>
                <strong>Klaim Bonus Full Seat Terkunci:</strong> Berdasarkan kebijakan operasional (Blueprint Bab 2 &amp; Addendum v1.9), bonus full seat hanya dapat diklaim jika terdapat leg perjalanan yang kursi penumpangnya terisi penuh 100% ({vehicleCapacity} seat). Saat ini belum ada leg yang mencapai {vehicleCapacity} kursi.
              </p>
            </div>
          )}

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">
              Nominal Bonus per Kru (Rp) <span className="text-destructive">*</span>
            </Label>
            <div className="relative">
              <span className="absolute left-3 top-2.5 text-xs font-semibold text-muted-foreground select-none">Rp</span>
              <Input
                type="text"
                inputMode="numeric"
                value={formatNumberWithDots(fullSeatBonusRate)}
                onChange={(e) => setFullSeatBonusRate(formatNumberWithDots(e.target.value))}
                placeholder="150.000"
                className="pl-9 h-9 text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400"
                required
              />
            </div>
            <p className="text-[11px] text-muted-foreground">
              Standar bonus full seat: Rp 150.000 s/d Rp 200.000 per orang sesuai master data tarif.
            </p>
          </div>

          {/* Checklist Personil Kru Penerima Bonus */}
          <div className="space-y-2">
            <Label className="text-xs font-semibold text-foreground">
              Pilih Personil Kru Penerima Bonus Full Seat:
            </Label>
            <div className="space-y-2 p-3 bg-muted/20 border border-border/60 rounded-xl">
              {!crewAssignments || crewAssignments.length === 0 ? (
                <p className="text-xs text-muted-foreground">Tidak ada kru terdaftar di SPJ ini.</p>
              ) : (
                crewAssignments.map((crewAss) => {
                  const isChecked = fullSeatSelectedCrew.includes(crewAss.id);
                  return (
                    <div
                      key={crewAss.id}
                      onClick={() => toggleCrew(crewAss.id)}
                      className={`flex items-center justify-between p-2.5 rounded-lg border cursor-pointer transition-colors text-xs select-none ${
                        isChecked
                          ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800 font-semibold'
                          : 'bg-background border-border/50 text-muted-foreground hover:bg-muted/30'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-4 h-4 rounded flex items-center justify-center border transition-colors ${
                            isChecked
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'border-slate-300 dark:border-zinc-700 bg-background'
                          }`}
                        >
                          {isChecked && <Check className="w-3 h-3 stroke-3" />}
                        </div>
                        <span>
                          👤 {crewAss.crew?.name || 'Kru'} ({crewAss.role})
                        </span>
                      </div>
                      <span className="font-mono text-emerald-700 dark:text-emerald-300 font-bold">
                        {formatRupiah(cleanDots(fullSeatBonusRate))}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">Catatan Klaim</Label>
            <Textarea
              value={fullSeatNotes}
              onChange={(e) => setFullSeatNotes(e.target.value)}
              placeholder="Contoh: Bonus full seat rute Yogyakarta - Jakarta okupansi 100%..."
              className="text-xs resize-none h-16 font-normal"
            />
          </div>

          {/* Total Ringkasan Bonus */}
          <div className="p-3 bg-emerald-500/10 border border-emerald-200 dark:border-emerald-800/40 rounded-xl flex items-center justify-between text-xs">
            <span className="text-muted-foreground font-medium">
              Total Bonus Full Seat ({fullSeatSelectedCrew.length} Personil):
            </span>
            <span className="font-mono font-bold text-sm text-emerald-700 dark:text-emerald-300">
              {formatRupiah(
                fullSeatSelectedCrew.length * (Number(cleanDots(fullSeatBonusRate)) || 0),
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
              disabled={!isEligible || submitting}
              className={`font-semibold shadow-2xs gap-1.5 ${
                !isEligible
                  ? 'border border-slate-200 dark:border-zinc-800 bg-slate-100 text-slate-400 dark:bg-zinc-800 dark:text-zinc-500 cursor-not-allowed opacity-60'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white'
              }`}
            >
              {!isEligible ? (
                <>
                  <Lock className="w-3.5 h-3.5" /> Bonus Terkunci (Belum 100%)
                </>
              ) : submitting ? (
                'Menyimpan...'
              ) : (
                <>
                  <Check className="w-3.5 h-3.5" /> Konfirmasi Bonus Full Seat
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
