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
import type { SpjExpensePaymentSource, SpjExpenseType } from '@/types';
import { Info, Receipt } from 'lucide-react';
import React, { useState } from 'react';
import { toast } from 'sonner';
import { preventEnterSubmit } from '@/lib/utils';
import { cleanDots, formatNumberWithDots } from '../../utils';

interface ExpenseFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  spjId?: string;
  onSuccess: () => void;
}

export default function ExpenseFormModal({
  open,
  onOpenChange,
  spjId,
  onSuccess,
}: ExpenseFormModalProps) {
  const [expType, setExpType] = useState<SpjExpenseType>('FUEL');
  const [expAmount, setExpAmount] = useState('');
  const [expSource, setExpSource] = useState<SpjExpensePaymentSource>('UJ');
  const [expFuelLiters, setExpFuelLiters] = useState('');
  const [expOdometer, setExpOdometer] = useState('');
  const [expFuelStation, setExpFuelStation] = useState('');
  const [expReceiptNo, setExpReceiptNo] = useState('');
  const [expNotes, setExpNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const resetForm = () => {
    setExpAmount('');
    setExpReceiptNo('');
    setExpNotes('');
    setExpFuelLiters('');
    setExpOdometer('');
    setExpFuelStation('');
    setExpType('FUEL');
    setExpSource('UJ');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!spjId) return;
    setSubmitting(true);
    try {
      await SpjFinanceService.createExpense(spjId, {
        expenseType: expType,
        amount: cleanDots(expAmount),
        paymentSource: expSource,
        fuelLiters: expType === 'FUEL' ? expFuelLiters : undefined,
        odometerKm: expType === 'FUEL' && expOdometer ? Number(expOdometer) : undefined,
        fuelStation: expType === 'FUEL' ? expFuelStation : undefined,
        receiptNumber: expReceiptNo,
        notes: expNotes,
      });
      toast.success('Pengeluaran SPJ berhasil dicatat!');
      onOpenChange(false);
      resetForm();
      onSuccess();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gagal mencatat pengeluaran SPJ.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg bg-background border border-border/70 rounded-xl shadow-lg">
        <DialogHeader className="pb-2 border-b border-border/50">
          <DialogTitle className="text-base font-semibold flex items-center gap-2 text-foreground">
            <Receipt className="w-4 h-4 text-amber-600 dark:text-amber-400" /> Input Pengeluaran Operasional SPJ
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Nota fisik BBM, tol, parkir, retribusi terminal, servis makan, maupun biaya darurat.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} onKeyDown={preventEnterSubmit} className="space-y-3.5 pt-2">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Jenis Beban</Label>
              <Select value={expType} onValueChange={(val: any) => setExpType(val)}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="FUEL">BBM (Solar)</SelectItem>
                  <SelectItem value="TOLL">Tol / E-Toll</SelectItem>
                  <SelectItem value="PARKING">Parkir</SelectItem>
                  <SelectItem value="RETRIBUTION">Retribusi / TPR</SelectItem>
                  <SelectItem value="RESTAURANT_MEAL_SERVICE">Servis Makan Penumpang</SelectItem>
                  <SelectItem value="CREW_LODGING">Penginapan Kru (Wisata)</SelectItem>
                  <SelectItem value="EMERGENCY_REPAIR">Perbaikan Darurat / Ban</SelectItem>
                  <SelectItem value="TOWING">Biaya Derek Resmi Tol</SelectItem>
                  <SelectItem value="OTHER">Lain-Lain</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Sumber Dana</Label>
              <Select value={expSource} onValueChange={(val: any) => setExpSource(val)}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="UJ">Uang Jalan Kru (UJ)</SelectItem>
                  <SelectItem value="OFFICE_BANK">Transfer Bank Kantor</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Banner Informasi Konsekuensi Sumber Dana */}
          {expSource === 'OFFICE_BANK' && (
            <div className="p-3 bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/60 rounded-xl text-xs text-blue-950 dark:text-blue-200 flex items-start gap-2.5 shadow-2xs">
              <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
              <div className="space-y-1 text-[11px] leading-relaxed">
                <p className="font-semibold text-blue-950 dark:text-blue-100">
                  Pembayaran Langsung Ditransfer Kantor Pusat:
                </p>
                <p className="text-blue-800 dark:text-blue-300">
                  • <strong>Saldo UJ Kru Tidak Berkurang:</strong> Uang jalan modal supir di Kantong 1 tetap utuh karena tidak dibayar dari amplop supir.
                </p>
                <p className="text-blue-800 dark:text-blue-300">
                  • <strong>Tugas Finance:</strong> Pengeluaran kas riil wajib dicatat manual oleh tim Finance melalui menu <strong>Kas &amp; Bank</strong> (Voucher BKK) untuk memotong saldo rekening bank perusahaan.
                </p>
              </div>
            </div>
          )}

          {expSource === 'UJ' && (
            <p className="text-[10px] text-muted-foreground flex items-center gap-1.5 px-0.5">
              <span>💡</span> Biaya dibayar supir dari uang jalan modal. Otomatis memotong saldo tanggung jawab UJ supir di Kantong 1.
            </p>
          )}

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-foreground">Nominal Pengeluaran</Label>
            <div className="relative">
              <span className="absolute left-3 top-2.5 text-xs font-semibold text-muted-foreground select-none">Rp</span>
              <Input
                type="text"
                inputMode="numeric"
                value={expAmount}
                onChange={(e) => setExpAmount(formatNumberWithDots(e.target.value))}
                placeholder="0"
                className="pl-9 h-9 text-xs font-mono font-semibold"
                required
              />
            </div>
          </div>

          {expType === 'FUEL' && (
            <div className="grid grid-cols-3 gap-2.5 p-3 bg-muted/25 border border-border/60 rounded-lg">
              <div className="space-y-1">
                <Label className="text-[11px] font-medium text-muted-foreground">Volume (Liter)</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={expFuelLiters}
                  onChange={(e) => setExpFuelLiters(e.target.value)}
                  placeholder="264.70"
                  className="h-8 text-xs font-mono"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[11px] font-medium text-muted-foreground">Odometer (KM)</Label>
                <Input
                  type="number"
                  value={expOdometer}
                  onChange={(e) => setExpOdometer(e.target.value)}
                  placeholder="125430"
                  className="h-8 text-xs font-mono"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[11px] font-medium text-muted-foreground">SPBU / Rest Area</Label>
                <Input
                  value={expFuelStation}
                  onChange={(e) => setExpFuelStation(e.target.value)}
                  placeholder="KM 207A Palikanci"
                  className="h-8 text-xs"
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-foreground">Nomor Struk / Nota Fisik</Label>
            <Input
              value={expReceiptNo}
              onChange={(e) => setExpReceiptNo(e.target.value)}
              placeholder="Misal: BBM-207-001"
              className="h-9 text-xs"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-foreground">Keterangan Biaya</Label>
            <Textarea
              value={expNotes}
              onChange={(e) => setExpNotes(e.target.value)}
              placeholder="Catatan rincian biaya..."
              className="text-xs resize-none h-16"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-border/50">
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              Batal
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={submitting}
              className="font-semibold bg-amber-600 hover:bg-amber-700 text-white"
            >
              {submitting ? 'Menyimpan...' : 'Simpan Nota Pengeluaran'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
