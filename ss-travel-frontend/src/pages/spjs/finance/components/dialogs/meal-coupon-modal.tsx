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
import { RestaurantSettlementService } from '@/services/restaurant-settlement.service';
import type { Restaurant, SpjLeg, SpjMealRecord } from '@/types';
import { UtensilsCrossed } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { preventEnterSubmit } from '@/lib/utils';
import { cleanDots, formatNumberWithDots, formatRupiah } from '../../utils';

interface MealCouponModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  spjId?: string;
  leg: SpjLeg | null;
  existingRecord?: SpjMealRecord | null;
  restaurantsList: Restaurant[];
  onSuccess: () => void;
}

export default function MealCouponModal({
  open,
  onOpenChange,
  spjId,
  leg,
  existingRecord,
  restaurantsList,
  onSuccess,
}: MealCouponModalProps) {
  const [selectedMealRestaurantId, setSelectedMealRestaurantId] = useState('');
  const [inputMealPaxCount, setInputMealPaxCount] = useState<number | string>(0);
  const [inputMealRatePerPax, setInputMealRatePerPax] = useState('25.000');
  const [inputMealDiscrepancyNotes, setInputMealDiscrepancyNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open && leg) {
      if (existingRecord) {
        setSelectedMealRestaurantId(existingRecord.restaurantId || '');
        setInputMealPaxCount(existingRecord.actualPax);
        setInputMealRatePerPax(formatNumberWithDots(existingRecord.ratePerPax || 25000));
        setInputMealDiscrepancyNotes(existingRecord.discrepancyNotes || '');
      } else {
        setInputMealPaxCount(leg.passengerCount || 0);
        setInputMealDiscrepancyNotes('');
        if (restaurantsList.length > 0) {
          const first = restaurantsList[0];
          setSelectedMealRestaurantId(first.id);
          setInputMealRatePerPax(formatNumberWithDots(first.ratePerPax || 25000));
        }
      }
    }
  }, [open, leg, existingRecord, restaurantsList]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!spjId || !leg) return;

    if (!selectedMealRestaurantId) {
      toast.error('Pilih Rumah Makan Mitra tempat bus singgah.');
      return;
    }

    setSubmitting(true);
    try {
      await RestaurantSettlementService.recordSpjMeal(spjId, {
        restaurantId: selectedMealRestaurantId,
        spjLegId: leg.id,
        actualPax: Number(inputMealPaxCount),
        ratePerPax: cleanDots(inputMealRatePerPax),
        discrepancyNotes: inputMealDiscrepancyNotes,
      });
      toast.success(
        existingRecord
          ? 'Perubahan kupon servis makan berhasil disimpan!'
          : 'Kupon servis makan penumpang & akrual beban 51102 berhasil dicatat!',
      );
      onOpenChange(false);
      onSuccess();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gagal menyimpan kupon servis makan.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md bg-background border border-border/70 rounded-2xl shadow-xl p-0 overflow-hidden">
        <DialogHeader className="p-5 pb-3 border-b border-border/50 bg-muted/20">
          <DialogTitle className="text-base font-bold flex items-center gap-2 text-foreground">
            <UtensilsCrossed className="w-5 h-5 text-amber-600" />
            {existingRecord ? 'Edit Kupon Makan Penumpang' : 'Catat Kupon Makan Penumpang'}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {leg?.origin} ➔ {leg?.destination} (Manifes: {leg?.passengerCount || 0} Pax)
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} onKeyDown={preventEnterSubmit} className="p-5 space-y-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">
              Rumah Makan Mitra Singgah <span className="text-destructive">*</span>
            </Label>
            <Select
              value={selectedMealRestaurantId}
              onValueChange={(val) => {
                setSelectedMealRestaurantId(val);
                const found = restaurantsList.find((r) => r.id === val);
                if (found) {
                  setInputMealRatePerPax(formatNumberWithDots(found.ratePerPax || 25000));
                }
              }}
              required
            >
              <SelectTrigger className="h-9 text-xs font-normal">
                <SelectValue placeholder="Pilih Rumah Makan Mitra" />
              </SelectTrigger>
              <SelectContent>
                {restaurantsList.map((rm) => (
                  <SelectItem key={rm.id} value={rm.id} className="text-xs font-normal">
                    🍽️ {rm.name} ({rm.city}) - @ Rp {Number(rm.ratePerPax).toLocaleString('id-ID')}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                Jumlah Kupon Riil (Pax) <span className="text-destructive">*</span>
              </Label>
              <Input
                type="number"
                min="0"
                value={inputMealPaxCount}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === '') {
                    setInputMealPaxCount('');
                    return;
                  }
                  const num = parseInt(val, 10);
                  setInputMealPaxCount(isNaN(num) ? '' : num);
                }}
                onBlur={() => {
                  if (inputMealPaxCount === '' || isNaN(Number(inputMealPaxCount))) {
                    setInputMealPaxCount(0);
                  }
                }}
                className="h-9 text-xs font-mono font-bold"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                Tarif per Kupon (Rp) <span className="text-destructive">*</span>
              </Label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-xs font-semibold text-muted-foreground select-none">Rp</span>
                <Input
                  type="text"
                  inputMode="numeric"
                  value={inputMealRatePerPax}
                  onChange={(e) => setInputMealRatePerPax(formatNumberWithDots(e.target.value))}
                  placeholder="25.000"
                  className="pl-9 h-9 text-xs font-mono font-bold"
                  required
                />
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">
              Catatan Selisih Kupon (Jika Ada Penumpang Tidur / Puasa)
            </Label>
            <Textarea
              value={inputMealDiscrepancyNotes}
              onChange={(e) => setInputMealDiscrepancyNotes(e.target.value)}
              placeholder="Contoh: 2 penumpang tidur dan tidak turun menukar kupon makan..."
              className="text-xs resize-none h-20"
            />
          </div>

          <div className="p-3 bg-muted/30 border border-border/60 rounded-xl text-xs space-y-1">
            <div className="flex justify-between">
              <span className="text-muted-foreground font-medium">Estimasi Tagihan Restoran:</span>
              <span className="font-mono font-bold text-sm text-foreground">
                {formatRupiah(
                  (Number(inputMealPaxCount) || 0) * (Number(cleanDots(inputMealRatePerPax)) || 0),
                )}
              </span>
            </div>
            <div className="text-[11px] text-muted-foreground">
              Tarif otomatis ter-snapshot dari master restoran, namun bisa diedit manual menyesuaikan porsi khusus perjalanan.
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-border/50">
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              Batal
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={submitting}
              className="font-semibold bg-amber-600 hover:bg-amber-700 text-white shadow-2xs"
            >
              {submitting ? 'Menyimpan...' : 'Simpan Kupon Makan'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
