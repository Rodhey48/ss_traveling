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
import type { SpjRevenueDeclarationType } from '@/types';
import { Coins } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { preventEnterSubmit } from '@/lib/utils';
import { cleanDots, formatNumberWithDots, formatRupiah } from '../../utils';

interface RevenueFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  spjId?: string;
  isWisata?: boolean;
  crewAssignments?: any[];
  legs?: any[];
  editingDeclaration?: any | null;
  onSuccess: () => void;
}

export default function RevenueFormModal({
  open,
  onOpenChange,
  spjId,
  isWisata = false,
  crewAssignments = [],
  legs = [],
  editingDeclaration,
  onSuccess,
}: RevenueFormModalProps) {
  const [revType, setRevType] = useState<SpjRevenueDeclarationType>(
    isWisata ? 'CHARTER_CASH' : 'CARGO_MOTORCYCLE',
  );
  const [revLegId, setRevLegId] = useState('');
  const [revTicketCount, setRevTicketCount] = useState<number | string>(1);
  const [revTicketPrice, setRevTicketPrice] = useState('250.000');
  const [revAmount, setRevAmount] = useState('');
  const [revRef, setRevRef] = useState('');
  const [revCargoCommissionPct, setRevCargoCommissionPct] = useState('20.00');
  const [revCargoCommissionAmount, setRevCargoCommissionAmount] = useState('70000');
  const [revRecipientCrewAssignmentId, setRevRecipientCrewAssignmentId] = useState('');
  const [revSenderName, setRevSenderName] = useState('');
  const [revSenderPhone, setRevSenderPhone] = useState('');
  const [revReceiverName, setRevReceiverName] = useState('');
  const [revReceiverPhone, setRevReceiverPhone] = useState('');
  const [revItemDesc, setRevItemDesc] = useState('');
  const [revNotes, setRevNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      if (editingDeclaration) {
        setRevType(editingDeclaration.declarationType);
        setRevLegId(editingDeclaration.spjLegId || (legs && legs.length > 0 ? legs[0].id : ''));
        setRevTicketCount(editingDeclaration.ticketCount || 1);
        setRevTicketPrice(formatNumberWithDots(String(editingDeclaration.ticketPrice || '250000')));
        setRevAmount(formatNumberWithDots(String(editingDeclaration.amount || '0')));
        setRevRef(editingDeclaration.sourceReference || '');
        setRevCargoCommissionPct(editingDeclaration.crewCommissionPercentage || '20.00');
        setRevCargoCommissionAmount(formatNumberWithDots(String(editingDeclaration.crewCommissionAmount || '0')));
        setRevRecipientCrewAssignmentId(editingDeclaration.recipientCrewAssignmentId || '');
        setRevSenderName(editingDeclaration.cargoSenderName || '');
        setRevSenderPhone(editingDeclaration.cargoSenderPhone || '');
        setRevReceiverName(editingDeclaration.cargoReceiverName || '');
        setRevReceiverPhone(editingDeclaration.cargoReceiverPhone || '');
        setRevItemDesc(editingDeclaration.cargoItemDescription || '');
        setRevNotes(editingDeclaration.notes || '');
      } else {
        resetForm();
      }
    }
  }, [open, editingDeclaration, isWisata, crewAssignments, legs]);

  const resetForm = () => {
    setRevAmount('');
    setRevRef('');
    setRevSenderName('');
    setRevSenderPhone('');
    setRevReceiverName('');
    setRevReceiverPhone('');
    setRevItemDesc('');
    setRevNotes('');
    setRevCargoCommissionPct('20.00');
    setRevCargoCommissionAmount('70000');
    setRevTicketCount(1);
    setRevTicketPrice('250.000');
    setRevType(isWisata ? 'CHARTER_CASH' : 'CARGO_MOTORCYCLE');
    if (legs && legs.length > 0) {
      setRevLegId(legs[0].id);
    }
    if (crewAssignments && crewAssignments.length > 0) {
      const defaultDriver = crewAssignments.find((c) => c.role === 'DRIVER') || crewAssignments[0];
      if (defaultDriver) {
        setRevRecipientCrewAssignmentId(defaultDriver.id);
      }
    }
  };

  const handleTypeChange = (type: SpjRevenueDeclarationType) => {
    setRevType(type);
    if (type === 'TICKET_CASH') {
      const cnt = Number(revTicketCount) || 1;
      const prc = Number(cleanDots(revTicketPrice)) || 250000;
      setRevAmount(formatNumberWithDots(String(cnt * prc)));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!spjId) return;
    setSubmitting(true);
    try {
      const isCargo = revType === 'CARGO_MOTORCYCLE' || revType === 'CARGO_BOX';
      const isTicketCash = revType === 'TICKET_CASH';

      const payload = {
        declarationType: revType,
        amount: cleanDots(revAmount),
        sourceReference: revRef,
        crewCommissionPercentage: isCargo ? revCargoCommissionPct : '0.00',
        crewCommissionAmount: isCargo ? cleanDots(revCargoCommissionAmount) : '0.00',
        recipientCrewAssignmentId: isCargo && revRecipientCrewAssignmentId ? revRecipientCrewAssignmentId : undefined,
        cargoSenderName: isCargo ? revSenderName : undefined,
        cargoSenderPhone: isCargo ? revSenderPhone : undefined,
        cargoReceiverName: isCargo ? revReceiverName : undefined,
        cargoReceiverPhone: isCargo ? revReceiverPhone : undefined,
        cargoItemDescription: isCargo ? revItemDesc : undefined,
        spjLegId: isTicketCash ? (revLegId || legs?.[0]?.id) : undefined,
        ticketCount: isTicketCash ? Number(revTicketCount) || 1 : undefined,
        ticketPrice: isTicketCash ? cleanDots(revTicketPrice) : undefined,
        notes: revNotes,
      };

      if (editingDeclaration) {
        await SpjFinanceService.updateRevenue(editingDeclaration.id, payload);
        toast.success('Draf penerimaan kas kru berhasil diperbarui!');
      } else {
        await SpjFinanceService.createRevenue(spjId, payload);
        toast.success('Deklarasi penerimaan kas kru berhasil dicatat!');
      }

      onOpenChange(false);
      resetForm();
      onSuccess();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gagal mencatat deklarasi penerimaan.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg bg-background border border-border/70 rounded-xl shadow-lg">
        <DialogHeader className="pb-2 border-b border-border/50">
          <DialogTitle className="text-base font-semibold flex items-center gap-2 text-foreground">
            <Coins className="w-4 h-4 text-primary" />{' '}
            {isWisata ? 'Input Pelunasan Sewa Wisata di Lapangan' : 'Input Penerimaan Kas Langsung & Kargo'}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {isWisata
              ? 'Penerimaan fisik sisa sewa dari penyewa rombongan di lapangan (Anti-Netting).'
              : 'Tiket langsung naik pool/jalan atau kargo motor/kardus di bagasi bus (Anti-Netting).'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} onKeyDown={preventEnterSubmit} className="space-y-3.5 pt-2">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Jenis Penerimaan</Label>
              <Select value={revType} onValueChange={(val: any) => handleTypeChange(val)}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="TICKET_CASH" disabled={isWisata}>
                    Tiket Tunai Langsung Naik {isWisata ? '(Khusus AKAP)' : ''}
                  </SelectItem>
                  <SelectItem value="CARGO_MOTORCYCLE" disabled={isWisata}>
                    Kargo Sepeda Motor (Bagasi) {isWisata ? '(Khusus AKAP)' : ''}
                  </SelectItem>
                  <SelectItem value="CARGO_BOX" disabled={isWisata}>
                    Kargo Kardus / Oleh-oleh {isWisata ? '(Khusus AKAP)' : ''}
                  </SelectItem>
                  <SelectItem value="CHARTER_CASH">
                    Pelunasan Sewa Wisata di Lapangan (Charter)
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Nomor Resi / Tiket</Label>
              <Input
                value={revRef}
                onChange={(e) => setRevRef(e.target.value)}
                placeholder="Misal: RESI-MTR-001"
                className="h-9 text-xs"
              />
            </div>
          </div>

          {/* Khusus Tiket Tunai Langsung: Pilihan Leg & Input Pax Manifes */}
          {revType === 'TICKET_CASH' && (
            <div className="space-y-3 p-3 bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200/80 dark:border-indigo-900/40 rounded-xl">
              {legs && legs.length > 0 && (
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-foreground">Leg Perjalanan (Arah) *</Label>
                  <Select value={revLegId || legs[0]?.id} onValueChange={setRevLegId}>
                    <SelectTrigger className="h-9 text-xs bg-background">
                      <SelectValue placeholder="Pilih Leg Perjalanan" />
                    </SelectTrigger>
                    <SelectContent>
                      {legs.map((leg) => (
                        <SelectItem key={leg.id} value={leg.id}>
                          Leg {leg.sequenceNo}: {leg.origin} ➔ {leg.destination} ({leg.direction})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-foreground">Jumlah Penumpang (Pax) *</Label>
                  <Input
                    type="number"
                    min="1"
                    max="100"
                    value={revTicketCount}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === '') {
                        setRevTicketCount('');
                        setRevAmount('');
                        return;
                      }
                      const cnt = parseInt(val, 10);
                      setRevTicketCount(isNaN(cnt) ? '' : cnt);
                      const prc = Number(cleanDots(revTicketPrice)) || 0;
                      setRevAmount(formatNumberWithDots(String((isNaN(cnt) ? 0 : cnt) * prc)));
                    }}
                    onBlur={() => {
                      if (!revTicketCount || Number(revTicketCount) < 1) {
                        setRevTicketCount(1);
                        const prc = Number(cleanDots(revTicketPrice)) || 0;
                        setRevAmount(formatNumberWithDots(String(1 * prc)));
                      }
                    }}
                    className="h-9 text-xs font-semibold bg-background"
                    required
                  />
                  <p className="text-[10px] text-muted-foreground">Otomatis masuk ke manifes bus</p>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-foreground">Tarif per Orang (Rp) *</Label>
                  <Input
                    type="text"
                    value={revTicketPrice}
                    onChange={(e) => {
                      const cleanPrc = cleanDots(e.target.value);
                      setRevTicketPrice(formatNumberWithDots(cleanPrc));
                      const prc = Number(cleanPrc) || 0;
                      const cnt = Number(revTicketCount) || 1;
                      setRevAmount(formatNumberWithDots(String(cnt * prc)));
                    }}
                    className="h-9 text-xs font-semibold bg-background"
                    placeholder="250.000"
                    required
                  />
                  <p className="text-[10px] text-muted-foreground">Harga tiket per penumpang</p>
                </div>
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-foreground">Nominal Bruto Kas Diterima (Rp) *</Label>
            <div className="relative">
              <span className="absolute left-3 top-2.5 text-xs font-semibold text-muted-foreground select-none">Rp</span>
              <Input
                type="text"
                inputMode="numeric"
                value={revAmount}
                onChange={(e) => {
                  const raw = e.target.value;
                  setRevAmount(formatNumberWithDots(raw));
                  const gross = Number(cleanDots(raw)) || 0;
                  const comm = (gross * (Number(revCargoCommissionPct) || 0)) / 100;
                  setRevCargoCommissionAmount(String(Math.round(comm)));
                }}
                placeholder="0"
                className="pl-9 h-9 text-xs font-mono font-semibold"
                required
              />
            </div>
          </div>


          {(revType === 'CARGO_MOTORCYCLE' || revType === 'CARGO_BOX') && (
            <div className="p-3.5 bg-slate-50 dark:bg-zinc-900/40 border border-slate-200/80 dark:border-white/10 rounded-xl space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-foreground flex items-center gap-1.5">
                  <Coins className="w-3.5 h-3.5 text-amber-600" />
                  Pengaturan Hak Komisi Kru Kargo:
                </span>
                <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                  {formatRupiah(cleanDots(revCargoCommissionAmount))} ({Number(revCargoCommissionPct || 0).toFixed(2)}%)
                </span>
              </div>

              {/* Dropdown Pemilihan Personil Kru Penerima Komisi */}
              <div className="space-y-1">
                <Label className="text-[11px] font-semibold text-foreground">
                  Personil Kru Penerima Hak Komisi <span className="text-destructive">*</span>
                </Label>
                <Select
                  value={revRecipientCrewAssignmentId}
                  onValueChange={setRevRecipientCrewAssignmentId}
                >
                  <SelectTrigger className="h-8 text-xs font-normal">
                    <SelectValue placeholder="Pilih Personil Kru Penerima Komisi" />
                  </SelectTrigger>
                  <SelectContent>
                    {crewAssignments && crewAssignments.length > 0 ? (
                      crewAssignments.map((c) => (
                        <SelectItem key={c.id} value={c.id} className="text-xs font-normal">
                          👤 {c.crew?.name || 'Kru'} ({c.role})
                        </SelectItem>
                      ))
                    ) : (
                      <SelectItem value="none" disabled className="text-xs font-normal">
                        Belum ada kru di SPJ ini
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>

              {/* Preset Chips Cepat */}
              <div className="space-y-1">
                <span className="text-[10px] text-muted-foreground font-medium">Pilihan Cepat Persentase:</span>
                <div className="flex items-center gap-1.5">
                  {['10.00', '15.00', '20.00', '25.00', '30.00'].map((pct) => (
                    <Button
                      key={pct}
                      type="button"
                      size="sm"
                      variant={Number(revCargoCommissionPct).toFixed(2) === pct ? 'default' : 'outline'}
                      onClick={() => {
                        setRevCargoCommissionPct(pct);
                        const gross = Number(cleanDots(revAmount)) || 0;
                        const comm = (gross * Number(pct)) / 100;
                        setRevCargoCommissionAmount(String(Math.round(comm)));
                      }}
                      className={`h-6 text-[11px] font-mono flex-1 px-1.5 ${Number(revCargoCommissionPct).toFixed(2) === pct
                        ? 'bg-amber-600 hover:bg-amber-700 text-white font-bold'
                        : 'border-slate-300 dark:border-zinc-700'
                        }`}
                    >
                      {Number(pct)}%
                    </Button>
                  ))}
                </div>
              </div>

              {/* Dua Input Dua Arah yang Fleksibel (Persen & Rupiah) */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="space-y-1">
                  <Label className="text-[11px] font-semibold text-foreground">
                    Kustom Persentase (%)
                  </Label>
                  <div className="relative">
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      max="100"
                      value={revCargoCommissionPct}
                      onChange={(e) => {
                        const pct = e.target.value;
                        setRevCargoCommissionPct(pct);
                        const gross = Number(cleanDots(revAmount)) || 0;
                        const comm = (gross * (Number(pct) || 0)) / 100;
                        setRevCargoCommissionAmount(String(Math.round(comm)));
                      }}
                      placeholder="20.00"
                      className="h-8 text-xs font-mono font-bold pr-7"
                    />
                    <span className="absolute right-2.5 top-2 text-xs font-bold text-muted-foreground select-none">%</span>
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="text-[11px] font-semibold text-foreground">
                    Atau Nominal Rupiah Langsung (Rp)
                  </Label>
                  <div className="relative">
                    <span className="absolute left-2.5 top-2 text-xs font-semibold text-muted-foreground select-none">Rp</span>
                    <Input
                      type="text"
                      inputMode="numeric"
                      value={formatNumberWithDots(revCargoCommissionAmount)}
                      onChange={(e) => {
                        const rawNominal = cleanDots(e.target.value);
                        setRevCargoCommissionAmount(rawNominal);
                        const gross = Number(cleanDots(revAmount)) || 0;
                        if (gross > 0) {
                          const calculatedPct = ((Number(rawNominal) || 0) / gross) * 100;
                          setRevCargoCommissionPct(calculatedPct.toFixed(2));
                        }
                      }}
                      placeholder="0"
                      className="pl-8 h-8 text-xs font-mono font-bold text-amber-600 dark:text-amber-400"
                    />
                  </div>
                </div>
              </div>

              {/* Rincian Bersih Setoran ke Kasir Pool */}
              <div className="flex items-center justify-between p-2 bg-muted/40 rounded-lg text-[11px] border border-border/50">
                <span className="text-muted-foreground">Net Setoran Bersih ke Kantor (Kantong 2):</span>
                <span className="font-mono font-bold text-foreground">
                  {formatRupiah((Number(cleanDots(revAmount)) || 0) - (Number(cleanDots(revCargoCommissionAmount)) || 0))}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                <div className="space-y-1">
                  <Label className="text-[11px] font-medium text-muted-foreground">Nama Pengirim</Label>
                  <Input value={revSenderName} onChange={(e) => setRevSenderName(e.target.value)} placeholder="Pak Ahmad" className="h-8 text-xs font-normal" />
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px] font-medium text-muted-foreground">Nama Penerima</Label>
                  <Input value={revReceiverName} onChange={(e) => setRevReceiverName(e.target.value)} placeholder="Mas Wahyu" className="h-8 text-xs font-normal" />
                </div>
              </div>

              <div className="space-y-1 text-xs">
                <Label className="text-[11px] font-medium text-muted-foreground">Keterangan Barang</Label>
                <Input value={revItemDesc} onChange={(e) => setRevItemDesc(e.target.value)} placeholder="Contoh: Honda Vario 125cc" className="h-8 text-xs font-normal" />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-foreground">Catatan</Label>
            <Textarea
              value={revNotes}
              onChange={(e) => setRevNotes(e.target.value)}
              placeholder="Catatan tambahan penerimaan kas..."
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
              className="font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              {submitting ? 'Menyimpan...' : 'Simpan Deklarasi'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
