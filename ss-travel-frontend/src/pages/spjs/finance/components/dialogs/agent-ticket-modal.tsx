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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { AgentService } from '@/services/agent.service';
import { FareService } from '@/services/fare.service';
import { SpjFinanceService } from '@/services/spj-finance.service';
import type {
  Agent,
  AgentSettlementType,
  BankAccount,
  SeatClass,
  Spj,
  SpjRevenueDeclarationType,
} from '@/types';
import {
  Building2,
  CheckCircle2,
  FileText,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { preventEnterSubmit } from '@/lib/utils';
import { cleanDots, formatNumberWithDots, formatRupiah } from '../../utils';

interface AgentTicketModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  spj: Spj | null;
  allAgents: Agent[];
  seatClasses: SeatClass[];
  bankAccounts: BankAccount[];
  editingDeclaration?: any | null;
  onSuccess: () => void;
}

export default function AgentTicketModal({
  open,
  onOpenChange,
  spj,
  allAgents,
  seatClasses,
  bankAccounts,
  editingDeclaration,
  onSuccess,
}: AgentTicketModalProps) {
  // Navigation between Dialog A (Form) and Dialog B (Journal Preview)
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  // Urutan legs terstandarisasi berbasis sequenceNo ASC
  const sortedLegs = useMemo(() => {
    return [...(spj?.legs || [])].sort(
      (a, b) => (a.sequenceNo || 0) - (b.sequenceNo || 0),
    );
  }, [spj?.legs]);

  // Sorting agen terstandarisasi: OTA di awal, diikuti urutan kota/wilayah & nama
  const sortAgents = (list: Agent[]) => {
    return [...list].sort((a, b) => {
      const isOtaA = a.agentType === 'ONLINE_OTA' ? 0 : 1;
      const isOtaB = b.agentType === 'ONLINE_OTA' ? 0 : 1;
      if (isOtaA !== isOtaB) return isOtaA - isOtaB;

      const cityA = (a.city || '').trim().toUpperCase();
      const cityB = (b.city || '').trim().toUpperCase();
      if (cityA !== cityB) return cityA.localeCompare(cityB);

      return (a.name || '').localeCompare(b.name || '');
    });
  };

  const sortedAllAgents = useMemo(() => sortAgents(allAgents), [allAgents]);

  // Form states
  const [agentSpjLegId, setAgentSpjLegId] = useState('');
  const [filterByLeg, setFilterByLeg] = useState(true);
  const [filteredAgents, setFilteredAgents] = useState<Agent[]>([]);
  const [agentId, setAgentId] = useState('');
  const [agentSeatClassId, setAgentSeatClassId] = useState('');
  const [agentTicketCount, setAgentTicketCount] = useState<number | string>(1);
  const [agentTicketPrice, setAgentTicketPrice] = useState<string>('250000');
  const [agentCommissionAmount, setAgentCommissionAmount] = useState<string>('20000');
  const [agentSettlementType, setAgentSettlementType] = useState<AgentSettlementType>('CASH_TO_CREW');
  const [agentBankAccId, setAgentBankAccId] = useState('');
  const [agentManifestRef, setAgentManifestRef] = useState('');
  const [agentNotes, setAgentNotes] = useState('');
  const [fareMatrixInfo, setFareMatrixInfo] = useState<{
    amount: number;
    seasonName: string;
    isSeasonal: boolean;
  } | null>(null);
  const [isFareLoading, setIsFareLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const filterAgentsByRoute = (selectedLeg: any, allList: Agent[], useLeg: boolean) => {
    if (!useLeg || !selectedLeg) {
      return sortAgents(allList);
    }

    const orig = (selectedLeg.origin || '').trim().toUpperCase();
    const isWestOrigin =
      orig.includes('JAKARTA') ||
      orig.includes('TANGERANG') ||
      orig.includes('CIPUTAT') ||
      orig.includes('REMPOA') ||
      orig.includes('BOGOR') ||
      orig.includes('BEKASI') ||
      orig.includes('DEPOK') ||
      orig.includes('BANTEN') ||
      orig.includes('SERANG') ||
      orig.includes('CILEGON') ||
      orig.includes('LEBAK BULUS') ||
      orig.includes('PULO GEBANG') ||
      orig.includes('PORIS');

    const isEastOrigin =
      orig.includes('YOGYAKARTA') ||
      orig.includes('JOGJA') ||
      orig.includes('SLEMAN') ||
      orig.includes('BANTUL') ||
      orig.includes('WATES') ||
      orig.includes('KULON PROGO') ||
      orig.includes('KLATEN') ||
      orig.includes('SOLO') ||
      orig.includes('SURAKARTA') ||
      orig.includes('SUKOHARJO') ||
      orig.includes('WONOGIRI') ||
      orig.includes('MAGELANG') ||
      orig.includes('MUNTILAN') ||
      orig.includes('SURABAYA') ||
      orig.includes('GIWANGAN') ||
      orig.includes('JOMBOR');

    const filtered = allList.filter((a) => {
      if (a.agentType === 'ONLINE_OTA' || a.city === 'ALL') return true;
      if (isWestOrigin) {
        return ['JAKARTA', 'TANGERANG', 'SOUTH TANGERANG', 'BOGOR', 'BEKASI', 'DEPOK', 'SERANG', 'CILEGON'].includes(a.city.toUpperCase());
      }
      if (isEastOrigin) {
        return ['YOGYAKARTA', 'SLEMAN', 'BANTUL', 'KULON PROGO', 'KLATEN', 'SOLO', 'SURAKARTA', 'MAGELANG', 'SUKOHARJO', 'WONOGIRI', 'SURABAYA'].includes(a.city.toUpperCase());
      }
      return true;
    });

    return sortAgents(filtered);
  };

  const calculateCommissionForAgent = async (
    targetAgentId: string,
    targetSeatClassId: string,
    count: number | string,
    ticketPriceNum: number,
  ) => {
    const selAgent = allAgents.find((a) => a.id === targetAgentId) || filteredAgents.find((a) => a.id === targetAgentId);
    if (selAgent?.settlementType) {
      setAgentSettlementType(selAgent.settlementType);
    }

    if (!targetAgentId) return;

    const numCount = typeof count === 'string' ? (Number(count) || 0) : count;

    try {
      const res = await AgentService.calculateCommission({
        agentId: targetAgentId,
        seatClassId: targetSeatClassId === 'ALL' ? undefined : targetSeatClassId,
        ticketPrice: ticketPriceNum,
      });

      if (res.data) {
        const commPerTicket = res.data.calculatedCommission || 20000;
        const totalComm = commPerTicket * (numCount || 1);
        setAgentCommissionAmount(String(totalComm));
      }
    } catch {
      const fallbackComm = 20000 * (numCount || 1);
      setAgentCommissionAmount(String(fallbackComm));
    }
  };

  const fetchFareRate = async (
    targetLegId?: string,
    targetSeatClassId?: string,
    currentAgentId?: string,
    count?: number | string,
  ) => {
    const activeLegId = targetLegId || agentSpjLegId;
    const activeSeatClassId = targetSeatClassId || agentSeatClassId;
    const activeAgentId = currentAgentId || agentId;
    const activeCount = count !== undefined ? count : agentTicketCount;

    if (!activeSeatClassId) return;

    const targetLeg = spj?.legs?.find((l) => l.id === activeLegId) || spj?.legs?.[0];
    const travelDate = targetLeg?.departureAt
      ? targetLeg.departureAt.split('T')[0]
      : (spj?.issuedAt ? spj.issuedAt.split('T')[0] : new Date().toISOString().split('T')[0]);

    setIsFareLoading(true);
    let resolvedPrice = Number(cleanDots(agentTicketPrice)) || 250000;

    try {
      const res = await FareService.calculateFare({
        routeId: spj?.routeId || spj?.tripSchedule?.routeId || spj?.tripSchedule?.route?.id,
        origin: spj?.tripSchedule?.route?.origin || targetLeg?.origin,
        destination: spj?.tripSchedule?.route?.destination || targetLeg?.destination,
        seatClassId: activeSeatClassId,
        travelDate,
      });

      if (res.data && res.data.amount > 0) {
        resolvedPrice = res.data.amount;
        setAgentTicketPrice(String(res.data.amount));
        setFareMatrixInfo({
          amount: res.data.amount,
          seasonName: res.data.seasonName,
          isSeasonal: res.data.isSeasonal,
        });
      } else {
        setFareMatrixInfo(null);
      }
    } catch {
      setFareMatrixInfo(null);
    } finally {
      setIsFareLoading(false);
    }

    if (activeAgentId) {
      await calculateCommissionForAgent(activeAgentId, activeSeatClassId, activeCount, resolvedPrice);
    }
  };

  useEffect(() => {
    if (open && spj) {
      setIsPreviewOpen(false);
      setFilterByLeg(true);
      setSubmitting(false);
      setFareMatrixInfo(null);

      if (editingDeclaration) {
        setAgentSpjLegId(editingDeclaration.spjLegId || spj.legs?.[0]?.id || '');
        setFilteredAgents(allAgents);
        setAgentId(editingDeclaration.agentId || '');
        setAgentSettlementType(editingDeclaration.settlementType || 'CASH_TO_CREW');
        setAgentBankAccId(editingDeclaration.bankAccountId || (bankAccounts.length > 0 ? bankAccounts[0].id : ''));
        setAgentSeatClassId(editingDeclaration.seatClassId || (seatClasses.length > 0 ? seatClasses[0].id : ''));
        setAgentTicketCount(editingDeclaration.ticketCount || 1);
        setAgentTicketPrice(String(editingDeclaration.ticketPrice || '250000'));
        setAgentCommissionAmount(String(editingDeclaration.agentCommissionAmount || '0'));
        setAgentManifestRef(editingDeclaration.sourceReference || '');
        setAgentNotes(editingDeclaration.notes || '');
      } else {
        setAgentManifestRef('');
        setAgentNotes('');

        const defaultLeg = spj.legs?.[0];
        const defaultLegId = defaultLeg?.id || '';
        setAgentSpjLegId(defaultLegId);

        const filtered = filterAgentsByRoute(defaultLeg, allAgents, true);
        setFilteredAgents(filtered);

        const initialAgent = filtered.length > 0 ? filtered[0] : (allAgents.length > 0 ? allAgents[0] : null);
        const initialAgentId = initialAgent?.id || '';
        setAgentId(initialAgentId);

        const initialSettlement = initialAgent?.settlementType || 'CASH_TO_CREW';
        setAgentSettlementType(initialSettlement);

        const defaultBankId = bankAccounts.length > 0 ? bankAccounts[0].id : '';
        setAgentBankAccId(defaultBankId);

        const initialSeatClassId = seatClasses.length > 0 ? seatClasses[0].id : '';
        setAgentSeatClassId(initialSeatClassId);

        const initialTicketCount = 1;
        setAgentTicketCount(initialTicketCount);

        if (initialSeatClassId) {
          fetchFareRate(defaultLegId, initialSeatClassId, initialAgentId, initialTicketCount);
        } else {
          setAgentTicketPrice('250000');
          setAgentCommissionAmount('20000');
        }
      }
    }
  }, [open, spj, editingDeclaration]);

  const handleLegChange = (legId: string) => {
    setAgentSpjLegId(legId);
    const targetLeg = spj?.legs?.find((l) => l.id === legId) || spj?.legs?.[0];
    const filtered = filterAgentsByRoute(targetLeg, allAgents, filterByLeg);
    setFilteredAgents(filtered);

    let nextAgentId = agentId;
    if (filtered.length > 0 && !filtered.some((a) => a.id === agentId)) {
      nextAgentId = filtered[0].id;
      setAgentId(nextAgentId);
    }

    fetchFareRate(legId, agentSeatClassId, nextAgentId, agentTicketCount);
  };

  const handleToggleFilterByLeg = (enabled: boolean) => {
    setFilterByLeg(enabled);
    const targetLeg = spj?.legs?.find((l) => l.id === agentSpjLegId) || spj?.legs?.[0];
    const filtered = filterAgentsByRoute(targetLeg, allAgents, enabled);
    setFilteredAgents(filtered);

    let nextAgentId = agentId;
    if (filtered.length > 0 && !filtered.some((a) => a.id === agentId)) {
      nextAgentId = filtered[0].id;
      setAgentId(nextAgentId);
    }

    fetchFareRate(agentSpjLegId, agentSeatClassId, nextAgentId, agentTicketCount);
  };

  const handleSeatClassChange = (newSeatClassId: string) => {
    setAgentSeatClassId(newSeatClassId);
    fetchFareRate(agentSpjLegId, newSeatClassId, agentId, agentTicketCount);
  };

  const handleAgentChange = (newAgentId: string) => {
    setAgentId(newAgentId);
    const currentPriceNum = Number(cleanDots(agentTicketPrice)) || 250000;
    calculateCommissionForAgent(newAgentId, agentSeatClassId, agentTicketCount, currentPriceNum);
  };

  const handleTicketCountChange = (count: number | string) => {
    setAgentTicketCount(count);
    const currentPriceNum = Number(cleanDots(agentTicketPrice)) || 250000;
    calculateCommissionForAgent(agentId, agentSeatClassId, count, currentPriceNum);
  };

  const handleTicketPriceChange = (priceStr: string) => {
    setAgentTicketPrice(priceStr);
    const cleanNum = Number(cleanDots(priceStr)) || 0;
    calculateCommissionForAgent(agentId, agentSeatClassId, agentTicketCount, cleanNum);
  };

  const handleExecuteSave = async () => {
    if (!spj?.id || !agentId) {
      toast.error('Harap pilih Mitra Agen Penjual Tiket.');
      return;
    }
    if (agentSettlementType === 'BANK_TRANSFER' && !agentBankAccId) {
      toast.error('Harap pilih Rekening Bank Tujuan Perusahaan untuk transfer agen.');
      return;
    }
    const cleanPrice = cleanDots(agentTicketPrice);
    const count = Number(agentTicketCount) || 1;
    const grossTotal = String(Number(cleanPrice) * count);

    setSubmitting(true);
    try {
      if (editingDeclaration) {
        await SpjFinanceService.updateRevenue(editingDeclaration.id, {
          amount: grossTotal,
          spjLegId: agentSpjLegId || undefined,
          agentId,
          seatClassId: agentSeatClassId || undefined,
          ticketCount: count,
          ticketPrice: cleanPrice,
          agentCommissionAmount: cleanDots(agentCommissionAmount),
          settlementType: agentSettlementType,
          bankAccountId: agentSettlementType === 'BANK_TRANSFER' ? agentBankAccId : undefined,
          sourceReference: agentManifestRef || `MNF-AGT-${count}PAX`,
          notes: agentNotes || `Penjualan ${count} tiket oleh agen`,
        });
        toast.success(`Draf tiket agen '${selectedAgentObj?.name || 'Mitra'}' berhasil diperbarui!`);
      } else {
        await SpjFinanceService.createRevenue(spj.id, {
          declarationType: 'TICKET_AGENT' as SpjRevenueDeclarationType,
          amount: grossTotal,
          spjLegId: agentSpjLegId || undefined,
          agentId,
          seatClassId: agentSeatClassId || undefined,
          ticketCount: count,
          ticketPrice: cleanPrice,
          agentCommissionAmount: cleanDots(agentCommissionAmount),
          settlementType: agentSettlementType,
          bankAccountId: agentSettlementType === 'BANK_TRANSFER' ? agentBankAccId : undefined,
          sourceReference: agentManifestRef || `MNF-AGT-${count}PAX`,
          notes: agentNotes || `Penjualan ${count} tiket oleh agen`,
        });
        toast.success(`Draf tiket agen '${selectedAgentObj?.name || 'Mitra'}' (${count} Pax) berhasil dicatat!`);
      }

      setIsPreviewOpen(false);
      onOpenChange(false);
      onSuccess();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gagal menyimpan penjualan tiket agen.');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedAgentObj = allAgents.find((a) => a.id === agentId) || filteredAgents.find((a) => a.id === agentId);
  const selectedSeatClassObj = seatClasses.find((s) => s.id === agentSeatClassId);
  const calculatedGrossTicketTotal = (Number(cleanDots(agentTicketPrice)) || 0) * (Number(agentTicketCount) || 1);
  const calculatedNetToPO = calculatedGrossTicketTotal - (Number(cleanDots(agentCommissionAmount)) || 0);

  return (
    <>
      {/* ========================================================= */}
      {/* DIALOG A: FORM INPUT PENJUALAN TIKET MITRA AGENT         */}
      {/* ========================================================= */}
      <Dialog
        open={open && !isPreviewOpen}
        onOpenChange={(v) => {
          if (!v) setIsPreviewOpen(false);
          onOpenChange(v);
        }}
      >
        <DialogContent className="max-w-4xl sm:max-w-4xl w-full max-h-[92vh] bg-background border border-border/70 rounded-2xl shadow-2xl p-0 flex flex-col overflow-hidden">
          <DialogHeader className="p-6 pb-4 border-b border-border/50 bg-muted/20 shrink-0">
            <DialogTitle className="text-xl font-bold flex items-center gap-2.5 text-foreground">
              <Building2 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              {editingDeclaration ? 'Edit Draf Penjualan Tiket Mitra Agen' : 'Input Penjualan Tiket Mitra Agen'}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground mt-1">
              {editingDeclaration
                ? 'Perbarui data draf penjualan tiket agen. Perubahan ini akan otomatis memperbarui kuota manifes penumpang pada Leg SPJ.'
                : 'Pencatatan manifes tiket agen terminal/loket fisik atau Online OTA dengan perhitungan komisi otomatis & kepatuhan pencatatan bruto.'}
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (agentSettlementType === 'BANK_TRANSFER' && !agentBankAccId) {
                toast.error('Harap pilih Rekening Bank Tujuan Perusahaan untuk transfer agen.');
                return;
              }
              setIsPreviewOpen(true);
            }}
            onKeyDown={preventEnterSubmit}
            className="p-6 overflow-y-auto space-y-4"
          >
            {/* 1. Pilihan Leg Rute Perjalanan */}
            {sortedLegs && sortedLegs.length > 0 && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-semibold text-foreground">
                    Pilih Leg Rute Perjalanan <span className="text-destructive">*</span>
                  </Label>
                  <span className="text-[11px] text-muted-foreground font-mono">
                    {sortedLegs.length} Leg Terjadwal
                  </span>
                </div>
                <Select value={agentSpjLegId} onValueChange={handleLegChange}>
                  <SelectTrigger className="h-10 text-xs font-normal w-full">
                    <SelectValue placeholder="Pilih Leg Perjalanan..." />
                  </SelectTrigger>
                  <SelectContent>
                    {sortedLegs.map((leg, idx) => (
                      <SelectItem key={leg.id} value={leg.id} className="text-xs py-2 font-normal">
                        Leg #{leg.sequenceNo || idx + 1}: {leg.origin} ➔ {leg.destination} ({leg.passengerCount || 0} Pax)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* 2. Pilihan Mitra Agen & Filter Toggle */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold text-foreground">
                  Mitra Agen Penjual <span className="text-destructive">*</span>
                </Label>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleToggleFilterByLeg(true)}
                    className={`text-[11px] px-3 py-1 rounded-full font-medium transition-colors ${filterByLeg
                      ? 'bg-emerald-600 text-white font-bold shadow-2xs'
                      : 'bg-muted text-muted-foreground hover:text-foreground'
                      }`}
                  >
                    🎯 Sesuai Leg ({filteredAgents.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleFilterByLeg(false)}
                    className={`text-[11px] px-3 py-1 rounded-full font-medium transition-colors ${!filterByLeg
                      ? 'bg-indigo-600 text-white font-bold shadow-2xs'
                      : 'bg-muted text-muted-foreground hover:text-foreground'
                      }`}
                  >
                    🌐 Semua Agen ({sortedAllAgents.length})
                  </button>
                </div>
              </div>
              <Select value={agentId} onValueChange={handleAgentChange} required>
                <SelectTrigger className="h-10 text-xs font-normal w-full">
                  <SelectValue placeholder="Pilih Mitra Agen..." />
                </SelectTrigger>
                <SelectContent>
                  {(filterByLeg ? filteredAgents : sortedAllAgents).map((a) => (
                    <SelectItem key={a.id} value={a.id} className="text-xs py-2 font-normal">
                      🏢 {a.name} ({a.city}) -{' '}
                      {a.agentType === 'ONLINE_OTA' ? '🌐 OTA' : '🏪 Loket'} [
                      {a.settlementType === 'CASH_TO_CREW' ? 'Titip Kru' : a.settlementType === 'BANK_TRANSFER' ? 'Transfer Bank' : 'Kasir Pool'}]
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* 3. Kelas Kursi & Volume (Pax) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-semibold text-foreground">
                    Kelas Kursi Armada <span className="text-destructive">*</span>
                  </Label>
                  {spj?.vehicle && (
                    <span className="text-[10px] font-mono font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
                      🚌 {spj.vehicle.code} ({spj.vehicle.plateNumber})
                    </span>
                  )}
                </div>
                <Select value={agentSeatClassId} onValueChange={handleSeatClassChange} required>
                  <SelectTrigger className="h-10 text-xs font-normal w-full">
                    <SelectValue placeholder="Pilih Kelas Kursi..." />
                  </SelectTrigger>
                  <SelectContent>
                    {seatClasses.map((sc) => (
                      <SelectItem key={sc.id} value={sc.id} className="text-xs py-2 font-normal">
                        💺 {sc.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-foreground">
                  Jumlah Tiket Terjual (Pax) <span className="text-destructive">*</span>
                </Label>
                <Input
                  type="number"
                  min="1"
                  max="100"
                  value={agentTicketCount}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === '') {
                      handleTicketCountChange('');
                      return;
                    }
                    const num = parseInt(val, 10);
                    handleTicketCountChange(isNaN(num) ? '' : num);
                  }}
                  onBlur={() => {
                    if (!agentTicketCount || Number(agentTicketCount) < 1) {
                      handleTicketCountChange(1);
                    }
                  }}
                  className="h-10 text-xs font-mono font-bold w-full"
                  required
                />
              </div>
            </div>

            {/* 4. Harga Tiket Satuan & Tarif Matriks Dinamis */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold text-foreground">
                  Harga Tiket Satuan Resmi (Rp) <span className="text-destructive">*</span>
                </Label>
                <div className="flex items-center gap-1.5">
                  {isFareLoading && (
                    <span className="text-[11px] text-muted-foreground flex items-center gap-1 font-mono">
                      <Loader2 className="w-3 h-3 animate-spin text-primary" />
                      Mengecek Matriks Tarif...
                    </span>
                  )}
                  {fareMatrixInfo && !isFareLoading && (
                    <Badge variant="outline" className="text-[10px] bg-primary/10 text-primary border-primary/30 flex items-center gap-1">
                      <Sparkles className="w-3 h-3" />
                      Matriks: {fareMatrixInfo.seasonName} {fareMatrixInfo.isSeasonal ? '(High Season)' : '(Reguler)'}
                    </Badge>
                  )}
                </div>
              </div>
              <div className="relative">
                <span className="absolute left-3.5 top-3 text-xs font-semibold text-muted-foreground select-none">
                  Rp
                </span>
                <Input
                  type="text"
                  inputMode="numeric"
                  value={formatNumberWithDots(agentTicketPrice)}
                  onChange={(e) => handleTicketPriceChange(formatNumberWithDots(e.target.value))}
                  placeholder="250.000"
                  className="pl-10 h-10 text-xs font-mono font-bold w-full"
                  required
                />
              </div>
            </div>

            {/* 5. Hak Komisi Agen */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold text-foreground">
                  Beban Komisi Agen ({agentTicketCount || 0} Pax x Komisi Satuan) (Rp) <span className="text-destructive">*</span>
                </Label>
                <span className="text-[11px] text-muted-foreground font-mono">
                  @ {formatRupiah(Math.round((Number(cleanDots(agentCommissionAmount)) || 0) / (Number(agentTicketCount) || 1)))} / Pax
                </span>
              </div>
              <div className="relative">
                <span className="absolute left-3.5 top-3 text-xs font-semibold text-amber-600 dark:text-amber-400 select-none">
                  Rp
                </span>
                <Input
                  type="text"
                  inputMode="numeric"
                  value={formatNumberWithDots(agentCommissionAmount)}
                  onChange={(e) => setAgentCommissionAmount(formatNumberWithDots(e.target.value))}
                  placeholder="100.000"
                  className="pl-10 h-10 text-xs font-mono font-bold text-amber-600 dark:text-amber-400 w-full"
                  required
                />
              </div>
            </div>

            {/* 6. Ringkasan Finansial Bruto vs Netto */}
            <div className="p-4 bg-muted/30 border border-border/60 rounded-xl space-y-2 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Total Omzet Bruto (Kotor):</span>
                <span className="font-mono font-bold text-foreground text-sm">
                  {formatRupiah(calculatedGrossTicketTotal)}
                </span>
              </div>
              <div className="flex justify-between items-center text-amber-600 dark:text-amber-400">
                <span>Dipotong Hak Komisi Agen:</span>
                <span className="font-mono font-bold">
                  - {formatRupiah(cleanDots(agentCommissionAmount))}
                </span>
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-border/60 font-semibold">
                <span className="text-foreground">Netto Kas Masuk ke Perusahaan (PO Bus):</span>
                <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 text-sm">
                  {formatRupiah(calculatedNetToPO)}
                </span>
              </div>
            </div>

            {/* 7. Metode Penyerahan Setoran */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                Metode Penyerahan Setoran ke PO Bus <span className="text-destructive">*</span>
              </Label>
              <Select
                value={agentSettlementType}
                onValueChange={(val: any) => setAgentSettlementType(val)}
                required
              >
                <SelectTrigger className="h-10 text-xs font-normal w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="CASH_TO_CREW" className="text-xs py-2 font-normal">
                    💵 Dititipkan Tunai ke Kru Bus (Disetor supir saat tiba di pool)
                  </SelectItem>
                  <SelectItem value="BANK_TRANSFER" className="text-xs py-2 font-normal">
                    🏦 Transfer ke Rekening Bank Perusahaan (Otomatis lunas di bank)
                  </SelectItem>
                  <SelectItem value="CASH_TO_OFFICE" className="text-xs py-2 font-normal">
                    🏢 Disetor Langsung ke Kasir Kantor / Pool oleh Agen
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* 8. Rekening Bank Tujuan Perusahaan (Hanya jika BANK_TRANSFER) */}
            {agentSettlementType === 'BANK_TRANSFER' && (
              <div className="space-y-1.5 p-3.5 rounded-xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200/80 dark:border-blue-900/40 text-xs">
                <Label className="text-xs font-semibold text-foreground flex items-center justify-between">
                  <span>Rekening Bank Tujuan Perusahaan (Rencana Setoran)</span>
                  <span className="text-[10px] text-blue-600 dark:text-blue-400 font-mono">Verifikasi Finance</span>
                </Label>
                <Select value={agentBankAccId} onValueChange={setAgentBankAccId}>
                  <SelectTrigger className="h-10 text-xs font-normal w-full bg-background">
                    <SelectValue placeholder="Pilih Rekening Bank Tujuan..." />
                  </SelectTrigger>
                  <SelectContent>
                    {bankAccounts.map((b) => (
                      <SelectItem key={b.id} value={b.id} className="text-xs py-2 font-normal">
                        {b.bankName} - {b.accountNumber} ({b.accountName})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-[11px] text-muted-foreground mt-1 leading-relaxed">
                  🔒 <strong>Pemisahan Tugas Finance:</strong> Saldo rekening bank belum akan bertambah sekarang. Setelah manifes tiket disimpan, Tim Finance akan memverifikasi mutasi bank riil sebelum mutasi pelunasan dibukukan.
                </p>
              </div>
            )}

            {/* 9. Nomor Resi / Manifes Loket */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                Nomor Resi / Manifes Loket
              </Label>
              <Input
                value={agentManifestRef}
                onChange={(e) => setAgentManifestRef(e.target.value)}
                placeholder="Misal: MNF-LBB-08"
                className="h-10 text-xs font-mono w-full"
              />
            </div>

            {/* 10. Catatan Operasional */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                Catatan Operasional (Opsional)
              </Label>
              <Input
                value={agentNotes}
                onChange={(e) => setAgentNotes(e.target.value)}
                placeholder="Misal: Rombongan keluarga, titik jemput khusus, dll. (Opsional)"
                className="h-10 text-xs w-full"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end gap-3 pt-4 border-t border-border/50 sticky bottom-0 bg-background/95 backdrop-blur-sm pb-1">
              <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
                Batal
              </Button>
              <Button type="submit" size="sm" className="font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-2xs px-5 h-9">
                Tinjau &amp; Simpan Jurnal
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ========================================================= */}
      {/* DIALOG B: PREVIEW JURNAL AKUNTANSI OTOMATIS (CONFIRMATION) */}
      {/* ========================================================= */}
      <Dialog open={open && isPreviewOpen} onOpenChange={(v) => { if (!v) setIsPreviewOpen(false); }}>
        <DialogContent className="max-w-4xl sm:max-w-4xl w-full max-h-[92vh] bg-background border border-border/70 rounded-2xl shadow-2xl p-0 flex flex-col overflow-hidden">
          <DialogHeader className="p-6 pb-4 border-b border-border/50 bg-muted/20 shrink-0">
            <div className="flex items-center gap-2 text-primary font-bold">
              <FileText className="w-5 h-5 text-indigo-600" />
              <DialogTitle className="text-xl font-bold text-foreground">
                Konfirmasi Penjualan &amp; Preview Jurnal Akuntansi
              </DialogTitle>
            </div>
            <DialogDescription className="text-xs text-muted-foreground mt-1">
              Verifikasi angka dan simulasi mutasi jurnal otomatis sebelum data disimpan permanen ke buku besar SPJ.
            </DialogDescription>
          </DialogHeader>

          <div className="p-6 overflow-y-auto space-y-4">
            {/* Rangkuman Transaksi */}
            <div className="p-4 bg-muted/30 border border-border/60 rounded-xl space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Mitra Agen:</span>
                <span className="font-bold text-foreground">{selectedAgentObj?.name || 'Mitra Agen'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Volume &amp; Kelas Kursi:</span>
                <span className="font-semibold text-foreground">
                  {agentTicketCount} Pax @ {formatRupiah(cleanDots(agentTicketPrice))} ({selectedSeatClassObj?.name || 'Reguler'})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total Penjualan Kotor (Bruto):</span>
                <span className="font-mono font-bold text-foreground">{formatRupiah(calculatedGrossTicketTotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Beban Komisi Agen:</span>
                <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                  {formatRupiah(cleanDots(agentCommissionAmount))}
                </span>
              </div>
              <div className="flex justify-between pt-1 border-t border-border/40">
                <span className="text-muted-foreground">Metode Penyerahan Setoran:</span>
                <Badge variant="outline" className="font-mono text-[10px]">
                  {agentSettlementType}
                </Badge>
              </div>
            </div>

            {/* Tabel Preview Jurnal */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Jurnal Akuntansi yang Akan Diterbitkan Otomatis:
              </h4>
              <div className="border border-border/60 rounded-xl overflow-hidden bg-background">
                <Table>
                  <TableHeader className="bg-muted/40">
                    <TableRow>
                      <TableHead className="text-xs font-semibold">Kode Akun</TableHead>
                      <TableHead className="text-xs font-semibold">Nama Akun Akuntansi</TableHead>
                      <TableHead className="text-xs font-semibold text-right">Debit</TableHead>
                      <TableHead className="text-xs font-semibold text-right">Kredit</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody className="text-xs font-mono">
                    <TableRow>
                      <TableCell className="font-bold text-primary">
                        {selectedAgentObj?.agentType === 'ONLINE_OTA' ? '12102' : '12103'}
                      </TableCell>
                      <TableCell className="font-sans">
                        Piutang Agen Penjualan Tiket {selectedAgentObj?.agentType === 'ONLINE_OTA' ? 'Online (OTA)' : 'Offline (Loket)'}
                      </TableCell>
                      <TableCell className="text-right font-bold">{formatRupiah(calculatedGrossTicketTotal)}</TableCell>
                      <TableCell className="text-right text-muted-foreground">-</TableCell>
                    </TableRow>

                    {Number(cleanDots(agentCommissionAmount)) > 0 && (
                      <TableRow>
                        <TableCell className="font-bold text-amber-600">54101</TableCell>
                        <TableCell className="font-sans">Beban Komisi Agen Penjualan Tiket</TableCell>
                        <TableCell className="text-right font-bold text-amber-600">
                          {formatRupiah(cleanDots(agentCommissionAmount))}
                        </TableCell>
                        <TableCell className="text-right text-muted-foreground">-</TableCell>
                      </TableRow>
                    )}

                    <TableRow>
                      <TableCell className="font-bold text-emerald-600">41101</TableCell>
                      <TableCell className="font-sans pl-4">➔ Pendapatan Tiket AKAP Reguler (Omzet Bruto)</TableCell>
                      <TableCell className="text-right text-muted-foreground">-</TableCell>
                      <TableCell className="text-right font-bold text-emerald-600">{formatRupiah(calculatedGrossTicketTotal)}</TableCell>
                    </TableRow>

                    {Number(cleanDots(agentCommissionAmount)) > 0 && (
                      <TableRow>
                        <TableCell className="font-bold text-purple-600">22101</TableCell>
                        <TableCell className="font-sans pl-4">➔ Utang Komisi Agen Penjualan Tiket</TableCell>
                        <TableCell className="text-right text-muted-foreground">-</TableCell>
                        <TableCell className="text-right font-bold text-purple-600">
                          {formatRupiah(cleanDots(agentCommissionAmount))}
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>

            {/* Catatan Alur Verifikasi Kasir / Finance (Anti-Pencatatan Ganda) */}
            <div className="p-3.5 bg-muted/40 rounded-xl border border-border/60 text-xs text-muted-foreground space-y-1.5 leading-relaxed">
              <p className="font-bold text-foreground flex items-center gap-1.5">
                <span>🛡️ Tata Kelola Verifikasi &amp; Anti-Pencatatan Ganda:</span>
              </p>
              <ul className="list-disc list-inside space-y-1 text-[11px]">
                <li>Transaksi ini murni mencatat <strong>Omzet Bruto</strong>, <strong>Piutang Agen</strong>, dan <strong>Utang Komisi</strong> ke Buku Besar.</li>
                {agentSettlementType === 'CASH_TO_CREW' && (
                  <li>Uang kas fisik dititipkan kepada supir dan akan ditagihkan secara resmi oleh <strong>Kasir Pool</strong> saat proses Settlement SPJ kedatangan bus.</li>
                )}
                {agentSettlementType === 'BANK_TRANSFER' && (
                  <li>Saldo rekening bank belum bertambah. <strong>Tim Finance</strong> akan memverifikasi mutasi bank riil terlebih dahulu sebelum membukukan pelunasan.</li>
                )}
                {agentSettlementType === 'CASH_TO_OFFICE' && (
                  <li>Pelunasan kas kantor akan diverifikasi dan dibukukan saat agen menyetorkan uang langsung ke kasir kantor.</li>
                )}
              </ul>
            </div>

            <div className="flex justify-end gap-2.5 pt-4 border-t border-border/50">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsPreviewOpen(false)}
              >
                Kembali &amp; Koreksi
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={submitting}
                onClick={handleExecuteSave}
                className="font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs gap-1.5 px-4"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Menyimpan...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />{' '}
                    {editingDeclaration
                      ? 'Simpan Perubahan Draf'
                      : 'Konfirmasi & Simpan Draf Transaksi'}
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
