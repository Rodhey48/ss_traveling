import React, { useEffect, useMemo, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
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
import { Badge } from '@/components/ui/badge';
import ConfirmDialog from '@/components/shared/confirm-dialog';
import { AgentService } from '@/services/agent.service';
import { FareService } from '@/services/fare.service';
import { VehicleService } from '@/services/vehicle.service';
import { SpjFinanceService } from '@/services/spj-finance.service';
import type {
  Agent,
  AgentSettlementType,
  SeatClass,
  Spj,
  SpjRevenueDeclaration,
} from '@/types';
import {
  Ticket,
  Building2,
  Loader2,
  Sparkles,
  AlertCircle,
  Plus,
  Pencil,
  Trash2,
  BadgeCheck,
  Search,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { preventEnterSubmit } from '@/lib/utils';

interface QuickAgentTicketModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  spj: Spj | null;
  onSuccess: () => void;
}

const cleanDots = (val: string | number) => String(val).replace(/\./g, '');
const formatWithDots = (val: string | number) => {
  const num = cleanDots(val);
  if (!num || isNaN(Number(num))) return '';
  return new Intl.NumberFormat('id-ID').format(Number(num));
};

const formatRupiah = (val: number | string | undefined) => {
  const num = typeof val === 'string' ? Number(val) : (val || 0);
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(num);
};

export default function QuickAgentTicketModal({
  open,
  onOpenChange,
  spj,
  onSuccess,
}: QuickAgentTicketModalProps) {
  const [loading, setLoading] = useState(false);
  const [loadingList, setLoadingList] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Manifest items list
  const [manifestItems, setManifestItems] = useState<SpjRevenueDeclaration[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  // Form toggle & editing
  const [showForm, setShowForm] = useState(false);
  const [editingDeclaration, setEditingDeclaration] =
    useState<SpjRevenueDeclaration | null>(null);

  // Deletion confirm
  const [deletingItem, setDeletingItem] =
    useState<SpjRevenueDeclaration | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Master options
  const [agents, setAgents] = useState<Agent[]>([]);
  const [seatClasses, setSeatClasses] = useState<SeatClass[]>([]);

  // Form states
  const [selectedLegId, setSelectedLegId] = useState('');
  const [selectedAgentId, setSelectedAgentId] = useState('');
  const [selectedSeatClassId, setSelectedSeatClassId] = useState('');
  const [ticketCount, setTicketCount] = useState(1);
  const [ticketPrice, setTicketPrice] = useState('250.000');
  const [commissionAmount, setCommissionAmount] = useState('0');
  const [settlementType, setSettlementType] =
    useState<AgentSettlementType>('CASH_TO_CREW');
  const [sourceReference, setSourceReference] = useState('');
  const [notes, setNotes] = useState('');

  // Load manifest list
  const loadManifestList = async (spjId: string) => {
    setLoadingList(true);
    try {
      const allRevs = await SpjFinanceService.getRevenues(spjId);
      // Filter for ticket items (TICKET_AGENT, TICKET_CASH, or items with agent)
      const tickets = (allRevs || []).filter(
        (r) =>
          r.declarationType === 'TICKET_AGENT' ||
          r.declarationType === 'TICKET_CASH' ||
          Boolean(r.agentId),
      );
      setManifestItems(tickets);
    } catch (err) {
      console.error('Error loading manifest list:', err);
    } finally {
      setLoadingList(false);
    }
  };

  // Initial load when modal opens
  useEffect(() => {
    if (!open || !spj) return;

    let isMounted = true;

    const loadAll = async () => {
      setLoading(true);
      try {
        const [agentsRes, scRes] = await Promise.all([
          AgentService.findAll({ isActive: true }).catch(() => ({ data: [] })),
          VehicleService.getSeatClasses().catch(() => ({ data: [] })),
        ]);

        if (!isMounted) return;

        const allAgents: Agent[] = agentsRes.data || [];
        setAgents(allAgents);

        const allGlobalSeatClasses: SeatClass[] = scRes.data || [];
        const busSeatClasses =
          spj.vehicle?.seatClasses?.filter((vsc) => vsc.isActive !== false) || [];

        let availableSc: SeatClass[] = [];
        if (busSeatClasses.length > 0) {
          availableSc = busSeatClasses
            .map((vsc) => {
              const scId = vsc.seatClassId || vsc.seatClass?.id;
              const globalSc = allGlobalSeatClasses.find(
                (g) => g.id === scId || g.code === vsc.className,
              );
              const baseName =
                vsc.seatClass?.name || globalSc?.name || vsc.className;
              return {
                id: scId || globalSc?.id || vsc.id,
                name: `${baseName} (${vsc.seatCapacity} Kursi)`,
                code: globalSc?.code || vsc.className,
                isActive: true,
              } as SeatClass;
            })
            .filter((sc) => !!sc.id);
        }

        if (availableSc.length === 0) {
          availableSc = allGlobalSeatClasses;
        }

        setSeatClasses(availableSc);

        // Load declared tickets for this SPJ
        await loadManifestList(spj.id);
      } catch (err) {
        console.error('Error loading masters for quick manifest modal:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadAll();

    // Reset view
    setShowForm(false);
    setEditingDeclaration(null);
    setSearchQuery('');

    return () => {
      isMounted = false;
    };
  }, [open, spj]);

  // Open Form for Adding New
  const handleOpenAddForm = () => {
    setEditingDeclaration(null);
    setSelectedAgentId('');
    setTicketCount(1);
    setTicketPrice('250.000');
    setCommissionAmount('0');
    setSettlementType('CASH_TO_CREW');
    setSourceReference('');
    setNotes('');

    if (spj?.legs && spj.legs.length > 0) {
      setSelectedLegId(spj.legs[0].id);
    }
    if (seatClasses.length > 0) {
      setSelectedSeatClassId(seatClasses[0].id);
    }
    setShowForm(true);
  };

  // Open Form for Editing Existing
  const handleOpenEditForm = (item: SpjRevenueDeclaration) => {
    setEditingDeclaration(item);
    setSelectedLegId(item.spjLegId || (spj?.legs?.[0]?.id || ''));
    setSelectedAgentId(item.agentId || '');
    setSelectedSeatClassId(item.seatClassId || (seatClasses[0]?.id || ''));
    setTicketCount(item.ticketCount || 1);
    setTicketPrice(
      formatWithDots(item.ticketPrice ? String(item.ticketPrice) : '250000'),
    );
    setCommissionAmount(
      formatWithDots(
        item.agentCommissionAmount ? String(item.agentCommissionAmount) : '0',
      ),
    );
    setSettlementType((item.settlementType as AgentSettlementType) || 'CASH_TO_CREW');
    setSourceReference(item.sourceReference || '');
    setNotes(item.notes || '');
    setShowForm(true);
  };

  // When agent changes in form
  const handleAgentChange = async (agentId: string) => {
    setSelectedAgentId(agentId);
    const agent = agents.find((a) => a.id === agentId);
    if (agent?.settlementType) {
      setSettlementType(agent.settlementType);
    }
    await recomputeFareAndCommission(agentId, selectedLegId, selectedSeatClassId, ticketCount);
  };

  // Auto-fetch fare matrix and calculate commission
  const recomputeFareAndCommission = async (
    agentId: string,
    legId: string,
    scId: string,
    count: number,
  ) => {
    if (!spj) return;
    const leg = spj.legs?.find((l) => l.id === legId) || spj.legs?.[0];

    let pricePerTicket = Number(cleanDots(ticketPrice)) || 250000;

    // Fetch fare
    if (scId) {
      try {
        const travelDate = leg?.departureAt
          ? leg.departureAt.split('T')[0]
          : (spj.issuedAt ? spj.issuedAt.split('T')[0] : new Date().toISOString().split('T')[0]);

        const fareRes = await FareService.calculateFare({
          routeId: spj.routeId || spj.tripSchedule?.routeId || spj.tripSchedule?.route?.id,
          origin: spj.tripSchedule?.route?.origin || leg?.origin,
          destination: spj.tripSchedule?.route?.destination || leg?.destination,
          seatClassId: scId,
          travelDate,
        });
        if (fareRes?.data && fareRes.data.amount > 0) {
          pricePerTicket = fareRes.data.amount;
          setTicketPrice(formatWithDots(pricePerTicket));
        }
      } catch {
        // Fallback to current ticketPrice
      }
    }

    // Calculate commission
    if (agentId) {
      try {
        const commRes = await AgentService.calculateCommission({
          agentId,
          seatClassId: scId || undefined,
          ticketPrice: pricePerTicket,
        });

        if (commRes?.data?.calculatedCommission) {
          const totalComm = commRes.data.calculatedCommission * count;
          setCommissionAmount(formatWithDots(totalComm));
        } else {
          setCommissionAmount(formatWithDots(20000 * count));
        }
      } catch {
        setCommissionAmount(formatWithDots(20000 * count));
      }
    }
  };

  const currentPriceNum = Number(cleanDots(ticketPrice)) || 0;
  const totalGrossNum = currentPriceNum * ticketCount;
  const currentCommNum = Number(cleanDots(commissionAmount)) || 0;
  const netDueNum = Math.max(0, totalGrossNum - currentCommNum);

  // Submit Add or Edit Form
  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!spj) return;

    if (!selectedAgentId) {
      toast.error('Pilih mitra agen penjual tiket!');
      return;
    }

    if (ticketCount <= 0) {
      toast.error('Jumlah penumpang minimal 1!');
      return;
    }

    const priceNum = Number(cleanDots(ticketPrice));
    if (priceNum <= 0) {
      toast.error('Tarif tiket per pax tidak boleh 0!');
      return;
    }

    const agent = agents.find((a) => a.id === selectedAgentId);

    setSubmitting(true);
    try {
      const payload = {
        spjLegId: selectedLegId || undefined,
        amount: totalGrossNum.toFixed(2),
        ticketCount,
        ticketPrice: priceNum.toFixed(2),
        agentCommissionAmount: currentCommNum.toFixed(2),
        settlementType,
        agentId: selectedAgentId,
        seatClassId: selectedSeatClassId || undefined,
        sourceReference: sourceReference.trim() || undefined,
        notes: notes.trim() || undefined,
      };

      if (editingDeclaration) {
        await SpjFinanceService.updateRevenue(editingDeclaration.id, payload);
        toast.success(
          `Draf manifes tiket agen ${agent?.name || 'Mitra'} berhasil diperbarui!`,
        );
      } else {
        await SpjFinanceService.createRevenue(spj.id, {
          declarationType: 'TICKET_AGENT',
          ...payload,
        });
        toast.success(
          `Draf ${ticketCount} tiket dari Agen ${agent?.name || 'Mitra'} berhasil ditambahkan!`,
        );
      }

      setShowForm(false);
      setEditingDeclaration(null);
      await loadManifestList(spj.id);
      onSuccess();
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message || 'Gagal menyimpan draf manifes tiket.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Delete manifest ticket
  const handleExecuteDelete = async () => {
    if (!deletingItem || !spj) return;

    setIsDeleting(true);
    try {
      await SpjFinanceService.deleteRevenue(deletingItem.id);
      toast.success('Draf tiket manifes berhasil dihapus.');
      setDeletingItem(null);
      await loadManifestList(spj.id);
      onSuccess();
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message || 'Gagal menghapus draf tiket manifes.',
      );
    } finally {
      setIsDeleting(false);
    }
  };

  // Filtered manifest items by search
  const filteredManifestItems = useMemo(() => {
    if (!searchQuery.trim()) return manifestItems;
    const q = searchQuery.toLowerCase();
    return manifestItems.filter(
      (m) =>
        m.agent?.name?.toLowerCase().includes(q) ||
        m.sourceReference?.toLowerCase().includes(q) ||
        m.notes?.toLowerCase().includes(q) ||
        m.spjLeg?.origin?.toLowerCase().includes(q) ||
        m.spjLeg?.destination?.toLowerCase().includes(q),
    );
  }, [manifestItems, searchQuery]);

  // Aggregate KPI summary
  const totalPaxSum = manifestItems.reduce(
    (sum, m) => sum + (m.ticketCount || 0),
    0,
  );
  const totalGrossSum = manifestItems.reduce(
    (sum, m) => sum + Number(m.amount || 0),
    0,
  );
  const totalCommSum = manifestItems.reduce(
    (sum, m) => sum + Number(m.agentCommissionAmount || 0),
    0,
  );
  const totalCashCrewSum = manifestItems
    .filter((m) => !m.settlementType || m.settlementType === 'CASH_TO_CREW')
    .reduce((sum, m) => sum + Number(m.amount || 0), 0);

  const isLocked =
    spj?.financialStatus === 'SETTLED' ||
    spj?.operationalStatus === 'CANCELLED';

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl max-h-[92vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-3">
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-lg bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border border-sky-200 dark:border-sky-800">
                  <Ticket className="w-5 h-5" />
                </span>
                <div>
                  <DialogTitle className="text-base sm:text-lg font-bold flex items-center gap-2 text-foreground">
                    Manifes Tiket Agen (Operasional SPJ)
                  </DialogTitle>
                  <DialogDescription className="text-xs">
                    Kelola dan suntikkan data manifes tiket agen untuk{' '}
                    <strong className="text-foreground font-mono">
                      {spj?.spjNo}
                    </strong>{' '}
                    ({spj?.vehicle?.code} • {spj?.vehicle?.plateNumber})
                  </DialogDescription>
                </div>
              </div>

              {!showForm && !isLocked && (
                <Button
                  size="sm"
                  onClick={handleOpenAddForm}
                  className="bg-sky-600 hover:bg-sky-700 text-white font-semibold text-xs h-8.5 gap-1.5 shadow-2xs"
                >
                  <Plus className="w-4 h-4" /> + Tambah Tiket Agen
                </Button>
              )}
            </div>
          </DialogHeader>

          {/* KPI Summary Header Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 rounded-xl bg-muted/40 border text-xs">
            <div>
              <span className="text-[11px] text-muted-foreground block">
                Total Manifes Terdata:
              </span>
              <span className="text-base font-bold text-foreground">
                {totalPaxSum} Pax
              </span>
              <span className="text-[10px] text-muted-foreground block">
                {manifestItems.length} Transaksi Draf
              </span>
            </div>

            <div>
              <span className="text-[11px] text-muted-foreground block">
                Total Omzet Bruto:
              </span>
              <span className="text-base font-bold text-indigo-600 dark:text-indigo-400 font-mono">
                {formatRupiah(totalGrossSum)}
              </span>
              <span className="text-[10px] text-muted-foreground block">
                100% Nilai Tiket Bruto
              </span>
            </div>

            <div>
              <span className="text-[11px] text-muted-foreground block">
                Total Hak Komisi:
              </span>
              <span className="text-base font-bold text-amber-600 dark:text-amber-400 font-mono">
                {formatRupiah(totalCommSum)}
              </span>
              <span className="text-[10px] text-muted-foreground block">
                Tagihan AP Agen Mitra
              </span>
            </div>

            <div>
              <span className="text-[11px] text-muted-foreground block">
                Fisik Kas Kru (Kantong 2):
              </span>
              <span className="text-base font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                {formatRupiah(totalCashCrewSum)}
              </span>
              <span className="text-[10px] text-muted-foreground block">
                Wajib Disetor ke Kasir Pool
              </span>
            </div>
          </div>

          {/* Ops Guidance Banner */}
          <div className="p-2.5 bg-sky-50/70 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 rounded-lg text-xs text-sky-900 dark:text-sky-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
            <span className="text-[11px] leading-relaxed">
              Data tiket agen di bawah ini berstatus <strong>Draf Operasional</strong>. Penambahan dan perubahan tiket otomatis memperbarui kuota manifes penumpang pada Leg SPJ terkait.
            </span>
          </div>

          {/* Sub-form: ADD or EDIT In-Place */}
          {showForm ? (
            <div className="p-4 bg-sky-50/40 dark:bg-sky-950/20 border border-sky-200 dark:border-sky-800 rounded-xl space-y-4">
              <div className="flex items-center justify-between border-b pb-2">
                <div className="flex items-center gap-2">
                  {editingDeclaration ? (
                    <Pencil className="w-4 h-4 text-sky-600" />
                  ) : (
                    <Plus className="w-4 h-4 text-sky-600" />
                  )}
                  <h4 className="text-xs font-bold text-foreground">
                    {editingDeclaration
                      ? `Edit Draf Tiket Agen: ${editingDeclaration.agent?.name || 'Mitra'}`
                      : 'Input Draf Tiket Agen Baru'}
                  </h4>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setShowForm(false);
                    setEditingDeclaration(null);
                  }}
                  className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
                >
                  <X className="w-3.5 h-3.5" />
                </Button>
              </div>

              <form
                onSubmit={handleSubmitForm}
                onKeyDown={preventEnterSubmit}
                className="space-y-3.5 text-xs"
              >
                {/* 1. Pilih Leg / Arah */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">
                      Rute / Leg Perjalanan <span className="text-destructive">*</span>
                    </Label>
                    <Select
                      value={selectedLegId}
                      onValueChange={(val) => {
                        setSelectedLegId(val);
                        recomputeFareAndCommission(
                          selectedAgentId,
                          val,
                          selectedSeatClassId,
                          ticketCount,
                        );
                      }}
                    >
                      <SelectTrigger className="h-9 text-xs bg-background">
                        <SelectValue placeholder="Pilih rute perjalanan SPJ..." />
                      </SelectTrigger>
                      <SelectContent>
                        {spj?.legs?.map((leg) => (
                          <SelectItem key={leg.id} value={leg.id} className="text-xs">
                            Leg #{leg.sequenceNo}: {leg.origin} ➔ {leg.destination}{' '}
                            ({leg.passengerCount || 0} Pax)
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* 2. Pilih Agen */}
                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">
                      Mitra Agen / Loket Penjual <span className="text-destructive">*</span>
                    </Label>
                    <Select
                      value={selectedAgentId}
                      onValueChange={handleAgentChange}
                    >
                      <SelectTrigger className="h-9 text-xs bg-background">
                        <SelectValue placeholder="Pilih loket agen mitra..." />
                      </SelectTrigger>
                      <SelectContent>
                        {agents.map((agent) => (
                          <SelectItem key={agent.id} value={agent.id} className="text-xs">
                            <div className="flex items-center gap-2">
                              <Building2 className="w-3.5 h-3.5 text-muted-foreground" />
                              <span>{agent.name}</span>
                              <Badge variant="outline" className="text-[10px] py-0 px-1 font-mono">
                                {agent.code || 'AGENT'}
                              </Badge>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* 3. Baris Grid: Kelas Kursi & Jumlah Tiket */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Kelas Kursi</Label>
                    <Select
                      value={selectedSeatClassId}
                      onValueChange={(val) => {
                        setSelectedSeatClassId(val);
                        recomputeFareAndCommission(
                          selectedAgentId,
                          selectedLegId,
                          val,
                          ticketCount,
                        );
                      }}
                    >
                      <SelectTrigger className="h-9 text-xs bg-background">
                        <SelectValue placeholder="Pilih kelas kursi..." />
                      </SelectTrigger>
                      <SelectContent>
                        {seatClasses.map((sc) => (
                          <SelectItem key={sc.id} value={sc.id} className="text-xs">
                            {sc.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">
                      Jumlah Penumpang (Pax) <span className="text-destructive">*</span>
                    </Label>
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-9 w-9 p-0 bg-background"
                        onClick={() => {
                          const next = Math.max(1, ticketCount - 1);
                          setTicketCount(next);
                          recomputeFareAndCommission(
                            selectedAgentId,
                            selectedLegId,
                            selectedSeatClassId,
                            next,
                          );
                        }}
                      >
                        -
                      </Button>
                      <Input
                        type="number"
                        min={1}
                        value={ticketCount}
                        onChange={(e) => {
                          const val = Math.max(1, Number(e.target.value) || 1);
                          setTicketCount(val);
                          recomputeFareAndCommission(
                            selectedAgentId,
                            selectedLegId,
                            selectedSeatClassId,
                            val,
                          );
                        }}
                        className="h-9 text-xs font-bold text-center bg-background"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-9 w-9 p-0 bg-background"
                        onClick={() => {
                          const next = ticketCount + 1;
                          setTicketCount(next);
                          recomputeFareAndCommission(
                            selectedAgentId,
                            selectedLegId,
                            selectedSeatClassId,
                            next,
                          );
                        }}
                      >
                        +
                      </Button>
                    </div>
                  </div>
                </div>

                {/* 4. Baris Grid: Tarif Tiket & Komisi Agen */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-semibold">Tarif Tiket / Pax</Label>
                      <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                        <Sparkles className="w-2.5 h-2.5 text-amber-500" /> Auto-tarif
                      </span>
                    </div>
                    <div className="relative">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground text-xs">
                        Rp
                      </span>
                      <Input
                        type="text"
                        value={ticketPrice}
                        onChange={(e) => {
                          const formatted = formatWithDots(e.target.value);
                          setTicketPrice(formatted);
                        }}
                        className="h-9 pl-8 text-xs font-mono font-medium bg-background"
                        placeholder="250.000"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Total Komisi Agen</Label>
                    <div className="relative">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground text-xs">
                        Rp
                      </span>
                      <Input
                        type="text"
                        value={commissionAmount}
                        onChange={(e) => {
                          const formatted = formatWithDots(e.target.value);
                          setCommissionAmount(formatted);
                        }}
                        className="h-9 pl-8 text-xs font-mono font-medium bg-background"
                        placeholder="0"
                      />
                    </div>
                  </div>
                </div>

                {/* 5. Metode Penyerahan Setoran */}
                <div className="space-y-1">
                  <Label className="text-xs font-semibold">
                    Metode Pembayaran / Setoran Agen
                  </Label>
                  <Select
                    value={settlementType}
                    onValueChange={(val) => setSettlementType(val as AgentSettlementType)}
                  >
                    <SelectTrigger className="h-9 text-xs bg-background">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="CASH_TO_CREW" className="text-xs">
                        💵 Titip Kas Tunai ke Kru / Supir (Wajib disetor di Kasir Pool)
                      </SelectItem>
                      <SelectItem value="BANK_TRANSFER" className="text-xs">
                        🏦 Transfer Bank Langsung ke Rekening Kantor
                      </SelectItem>
                      <SelectItem value="CASH_TO_OFFICE" className="text-xs">
                        🏢 Tagihan Tempo AR (Setor Langsung ke Kasir Kantor)
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* 6. Ringkasan Kalkulasi */}
                <div className="p-3 bg-background rounded-lg border text-xs space-y-1.5">
                  <div className="flex justify-between items-center text-muted-foreground">
                    <span>Total Omzet Bruto ({ticketCount} Pax x Rp {ticketPrice}):</span>
                    <span className="font-mono font-semibold text-foreground">
                      Rp {formatWithDots(totalGrossNum)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-muted-foreground">
                    <span>Hak Komisi Mitra Agen:</span>
                    <span className="font-mono font-semibold text-amber-600 dark:text-amber-400">
                      - Rp {formatWithDots(currentCommNum)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center border-t pt-1 font-bold text-xs">
                    <span>
                      {settlementType === 'CASH_TO_CREW'
                        ? 'Fisik Kas Wajib Disetor Kru ke Pool:'
                        : 'Nilai Piutang Bersih Kantor:'}
                    </span>
                    <span className="font-mono text-emerald-600 dark:text-emerald-400">
                      Rp {formatWithDots(netDueNum)}
                    </span>
                  </div>
                </div>

                {/* 7. Catatan / Referensi */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">No. Tiket / Referensi Fisik</Label>
                    <Input
                      type="text"
                      value={sourceReference}
                      onChange={(e) => setSourceReference(e.target.value)}
                      placeholder="Misal: MNF-001 / LOK-12"
                      className="h-9 text-xs bg-background"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Keterangan / Nama Penumpang</Label>
                    <Input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Misal: 4 Pax Pak Joko"
                      className="h-9 text-xs bg-background"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setShowForm(false);
                      setEditingDeclaration(null);
                    }}
                    disabled={submitting}
                  >
                    Batal
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    className="bg-sky-600 hover:bg-sky-700 text-white font-semibold"
                    disabled={submitting}
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                        Menyimpan...
                      </>
                    ) : (
                      <>
                        <Ticket className="w-3.5 h-3.5 mr-1.5" />
                        {editingDeclaration
                          ? 'Simpan Perubahan Draf'
                          : 'Simpan Draf Manifes Tiket'}
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </div>
          ) : null}

          {/* Table View: List of Manifested Tickets */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="relative flex-1 max-w-xs">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari agen / resi / rute..."
                  className="h-8 pl-8 text-xs"
                />
              </div>
              <span className="text-xs text-muted-foreground font-mono">
                {filteredManifestItems.length} tiket terdata
              </span>
            </div>

            <div className="border rounded-xl overflow-hidden bg-background">
              <Table>
                <TableHeader className="bg-muted/40">
                  <TableRow className="text-xs">
                    <TableHead className="w-10">#</TableHead>
                    <TableHead>Mitra Agen</TableHead>
                    <TableHead>Rute Leg</TableHead>
                    <TableHead>Kursi &amp; Pax</TableHead>
                    <TableHead className="text-right">Bruto (Rp)</TableHead>
                    <TableHead className="text-right">Komisi</TableHead>
                    <TableHead>Setoran</TableHead>
                    <TableHead>Ref / Catatan</TableHead>
                    <TableHead>Status</TableHead>
                    {!isLocked && <TableHead className="text-right w-20">Aksi</TableHead>}
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {loading || loadingList ? (
                    <TableRow>
                      <TableCell
                        colSpan={isLocked ? 9 : 10}
                        className="py-8 text-center text-xs text-muted-foreground"
                      >
                        <Loader2 className="w-4 h-4 animate-spin text-sky-600 inline mr-2" />
                        Memuat data tiket manifes...
                      </TableCell>
                    </TableRow>
                  ) : filteredManifestItems.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={isLocked ? 9 : 10}
                        className="py-8 text-center text-xs text-muted-foreground space-y-2"
                      >
                        <Ticket className="w-8 h-8 opacity-40 mx-auto" />
                        <p>Belum ada tiket agen yang disuntikkan ke SPJ ini.</p>
                        {!isLocked && !showForm && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={handleOpenAddForm}
                            className="text-xs h-7 gap-1 mt-1 text-sky-700 border-sky-300 hover:bg-sky-50"
                          >
                            <Plus className="w-3.5 h-3.5" /> Input Tiket Pertama
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredManifestItems.map((item, idx) => (
                      <TableRow key={item.id} className="text-xs hover:bg-muted/30">
                        <TableCell className="font-mono text-muted-foreground">
                          {idx + 1}
                        </TableCell>
                        <TableCell>
                          <div className="font-semibold text-foreground flex items-center gap-1.5">
                            <Building2 className="w-3 h-3 text-muted-foreground" />
                            {item.agent?.name || 'Tiket Langsung / Umum'}
                          </div>
                          {item.agent?.city && (
                            <div className="text-[10px] text-muted-foreground">
                              {item.agent.city}
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          {item.spjLeg ? (
                            <span className="font-medium text-muted-foreground">
                              Leg #{item.spjLeg.sequenceNo}:{' '}
                              {item.spjLeg.origin.split('/')[0]} ➔{' '}
                              {item.spjLeg.destination}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <span className="font-bold text-foreground">
                            {item.ticketCount || 1} Pax
                          </span>
                          {item.ticketPrice && (
                            <div className="text-[10px] text-muted-foreground font-mono">
                              @ {formatRupiah(item.ticketPrice)}
                            </div>
                          )}
                          {item.seatClass && (
                            <div className="text-[10px] text-muted-foreground">
                              {item.seatClass.name}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="text-right font-mono font-bold text-foreground">
                          {formatRupiah(item.amount)}
                        </TableCell>
                        <TableCell className="text-right font-mono text-amber-600 dark:text-amber-400">
                          {Number(item.agentCommissionAmount || 0) > 0
                            ? `- ${formatRupiah(item.agentCommissionAmount)}`
                            : '-'}
                        </TableCell>
                        <TableCell>
                          {item.settlementType === 'BANK_TRANSFER' ? (
                            <Badge
                              variant="outline"
                              className="text-[9px] bg-sky-50 text-sky-800 dark:bg-sky-950/40 dark:text-sky-300 border-sky-300 font-mono"
                            >
                              🏦 Transfer Bank
                            </Badge>
                          ) : item.settlementType === 'CASH_TO_OFFICE' ? (
                            <Badge
                              variant="outline"
                              className="text-[9px] bg-purple-50 text-purple-800 dark:bg-purple-950/40 dark:text-purple-300 border-purple-300 font-mono"
                            >
                              🏢 Tempo AR
                            </Badge>
                          ) : (
                            <Badge
                              variant="outline"
                              className="text-[9px] bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-300 font-mono"
                            >
                              💵 Titip Kru
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          {item.sourceReference && (
                            <div className="font-mono text-[10px] text-foreground font-medium">
                              {item.sourceReference}
                            </div>
                          )}
                          {item.notes && (
                            <div className="text-[10px] text-muted-foreground italic truncate max-w-[120px]">
                              {item.notes}
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          {item.status === 'VERIFIED' ? (
                            <Badge
                              variant="default"
                              className="text-[9px] bg-emerald-600 text-white flex items-center gap-1 font-bold"
                            >
                              <BadgeCheck className="w-2.5 h-2.5" /> Terverifikasi
                            </Badge>
                          ) : (
                            <Badge
                              variant="outline"
                              className="text-[9px] bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border-sky-300 font-semibold"
                            >
                              📝 Draf
                            </Badge>
                          )}
                        </TableCell>

                        {!isLocked && (
                          <TableCell className="text-right">
                            {item.status !== 'VERIFIED' ? (
                              <div className="flex items-center justify-end gap-1">
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => handleOpenEditForm(item)}
                                  className="h-7 w-7 p-0 text-muted-foreground hover:text-sky-600 hover:bg-sky-50 dark:hover:bg-sky-950/50"
                                  title="Edit draf tiket ini"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => setDeletingItem(item)}
                                  className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                                  title="Hapus draf tiket ini"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </Button>
                              </div>
                            ) : null}
                          </TableCell>
                        )}
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>

          <DialogFooter className="pt-2 border-t flex items-center justify-between">
            <p className="text-[11px] text-muted-foreground">
              💡 Kuota penumpang pada leg SPJ akan otomatis tersinkronisasi saat
              tiket ditambahkan/diedit/dihapus.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
            >
              Tutup
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirm Deletion Dialog */}
      <ConfirmDialog
        open={Boolean(deletingItem)}
        onOpenChange={(v) => {
          if (!v) setDeletingItem(null);
        }}
        title="Hapus Draf Tiket Agen"
        description={
          deletingItem
            ? `Apakah Anda yakin ingin menghapus draf tiket ${deletingItem.ticketCount || 1} Pax dari Agen '${deletingItem.agent?.name || 'Mitra'}' (${formatRupiah(deletingItem.amount)})? Kuota penumpang leg SPJ akan otomatis disesuaikan.`
            : ''
        }
        variant="danger"
        confirmText="Ya, Hapus Draf"
        cancelText="Batal"
        isLoading={isDeleting}
        onConfirm={handleExecuteDelete}
      />
    </>
  );
}
