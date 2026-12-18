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
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import ConfirmDialog from '@/components/shared/confirm-dialog';
import { AgentService } from '@/services/agent.service';
import { FareService } from '@/services/fare.service';
import { VehicleService } from '@/services/vehicle.service';
import { CashBankService } from '@/services/cash-bank.service';
import { SpjService } from '@/services/spj.service';
import { SpjFinanceService } from '@/services/spj-finance.service';
import type {
  Agent,
  AgentSettlementType,
  BankAccount,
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
  MapPin,
} from 'lucide-react';
import { toast } from 'sonner';
import { preventEnterSubmit } from '@/lib/utils';

interface QuickAgentTicketModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  spj: Spj | null;
  onSuccess: () => void;
}

const parseRupiahNumber = (val: string | number | undefined | null): number => {
  if (val === null || val === undefined || val === '') return 0;
  if (typeof val === 'number') return isNaN(val) ? 0 : val;
  const str = String(val).trim();
  if (str === '0.00' || str === '0') return 0;

  // 1. Format database decimal PostgreSQL (misal "400000.00", "1600000.00", "120000.50")
  if (/^\d+\.\d{1,2}$/.test(str)) {
    return parseFloat(str);
  }

  // 2. Format ribuan lokal Indonesia (misal "400.000", "1.600.000") atau angka murni
  const clean = str.replace(/\./g, '');
  const num = Number(clean);
  return isNaN(num) ? 0 : num;
};

const cleanDots = (val: string | number | undefined | null): string => {
  if (val === null || val === undefined || val === '') return '';
  const num = parseRupiahNumber(val);
  return String(Math.round(num));
};

const formatNumberWithDots = (val: string | number | undefined | null): string => {
  if (val === null || val === undefined || val === '') return '';
  const num = parseRupiahNumber(val);
  if (num === 0) return '0';
  return new Intl.NumberFormat('id-ID').format(num);
};

const formatRupiah = (val: number | string | undefined | null): string => {
  const num = parseRupiahNumber(val);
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

  // Full detailed SPJ from API to ensure vehicle.seatClasses and legs are accurate
  const [detailedSpj, setDetailedSpj] = useState<Spj | null>(null);

  // Manifest items list, tab selection & search query
  const [manifestItems, setManifestItems] = useState<SpjRevenueDeclaration[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeLegTab, setActiveLegTab] = useState<string>('ALL'); // 'ALL' or legId

  // Form toggle & editing state
  const [showForm, setShowForm] = useState(false);
  const [editingDeclaration, setEditingDeclaration] =
    useState<SpjRevenueDeclaration | null>(null);

  // Deletion confirm state
  const [deletingItem, setDeletingItem] =
    useState<SpjRevenueDeclaration | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Master options
  const [allAgents, setAllAgents] = useState<Agent[]>([]);
  const [filteredAgents, setFilteredAgents] = useState<Agent[]>([]);
  const [filterByLeg, setFilterByLeg] = useState(true);
  const [seatClasses, setSeatClasses] = useState<SeatClass[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);

  // Form states
  const [selectedLegId, setSelectedLegId] = useState('');
  const [selectedAgentId, setSelectedAgentId] = useState('');
  const [selectedSeatClassId, setSelectedSeatClassId] = useState('');
  const [ticketCount, setTicketCount] = useState<number | string>(1);
  const [ticketPrice, setTicketPrice] = useState('250.000');
  const [commissionAmount, setCommissionAmount] = useState('20.000');
  const [settlementType, setSettlementType] =
    useState<AgentSettlementType>('CASH_TO_CREW');
  const [selectedBankAccountId, setSelectedBankAccountId] = useState('');
  const [sourceReference, setSourceReference] = useState('');
  const [notes, setNotes] = useState('');

  // Dynamic Fare & Matrix state
  const [fareMatrixInfo, setFareMatrixInfo] = useState<{
    amount: number;
    seasonName: string;
    isSeasonal: boolean;
  } | null>(null);
  const [isFareLoading, setIsFareLoading] = useState(false);

  // Effective SPJ (prefers detailed SPJ if available)
  const activeSpj = detailedSpj || spj;

  // Legs ordered by sequenceNo ASC
  const sortedLegs = useMemo(() => {
    return [...(activeSpj?.legs || [])].sort(
      (a, b) => (a.sequenceNo || 0) - (b.sequenceNo || 0),
    );
  }, [activeSpj?.legs]);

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

  const filterAgentsByRoute = (
    selectedLeg: any,
    allList: Agent[],
    useLeg: boolean,
  ) => {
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
        return [
          'JAKARTA',
          'TANGERANG',
          'SOUTH TANGERANG',
          'BOGOR',
          'BEKASI',
          'DEPOK',
          'SERANG',
          'CILEGON',
        ].includes(a.city.toUpperCase());
      }
      if (isEastOrigin) {
        return [
          'YOGYAKARTA',
          'SLEMAN',
          'BANTUL',
          'KULON PROGO',
          'KLATEN',
          'SOLO',
          'SURAKARTA',
          'MAGELANG',
          'SUKOHARJO',
          'WONOGIRI',
          'SURABAYA',
        ].includes(a.city.toUpperCase());
      }
      return true;
    });

    return sortAgents(filtered);
  };

  // Load manifest list
  const loadManifestList = async (spjId: string) => {
    setLoadingList(true);
    try {
      const allRevs = await SpjFinanceService.getRevenues(spjId);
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

  // Kalkulasi komisi agen otomatis sesuai master rule
  const calculateCommissionForAgent = async (
    targetAgentId: string,
    targetSeatClassId: string,
    count: number | string,
    ticketPriceNum: number,
  ) => {
    const selAgent =
      allAgents.find((a) => a.id === targetAgentId) ||
      filteredAgents.find((a) => a.id === targetAgentId);
    if (selAgent?.settlementType) {
      setSettlementType(selAgent.settlementType);
    }

    if (!targetAgentId) return;

    const numCount = typeof count === 'string' ? Number(count) || 0 : count;

    try {
      const res = await AgentService.calculateCommission({
        agentId: targetAgentId,
        seatClassId: targetSeatClassId === 'ALL' ? undefined : targetSeatClassId,
        ticketPrice: ticketPriceNum,
      });

      if (res.data) {
        const commPerTicket = res.data.calculatedCommission || 20000;
        const totalComm = commPerTicket * (numCount || 1);
        setCommissionAmount(formatNumberWithDots(totalComm));
      }
    } catch {
      const fallbackComm = 20000 * (numCount || 1);
      setCommissionAmount(formatNumberWithDots(fallbackComm));
    }
  };

  // Auto-fetch fare matrix and calculate commission
  const fetchFareRate = async (
    targetLegId?: string,
    targetSeatClassId?: string,
    currentAgentId?: string,
    count?: number | string,
  ) => {
    const activeLegId = targetLegId || selectedLegId;
    const activeSeatClassId = targetSeatClassId || selectedSeatClassId;
    const activeAgentId = currentAgentId || selectedAgentId;
    const activeCount = count !== undefined ? count : ticketCount;

    if (!activeSeatClassId || !activeSpj) return;

    const targetLeg =
      sortedLegs.find((l) => l.id === activeLegId) || sortedLegs[0];
    const travelDate = targetLeg?.departureAt
      ? targetLeg.departureAt.split('T')[0]
      : activeSpj?.issuedAt
      ? activeSpj.issuedAt.split('T')[0]
      : new Date().toISOString().split('T')[0];

    setIsFareLoading(true);
    let resolvedPrice = Number(cleanDots(ticketPrice)) || 250000;

    try {
      const res = await FareService.calculateFare({
        routeId:
          activeSpj?.routeId ||
          activeSpj?.tripSchedule?.routeId ||
          activeSpj?.tripSchedule?.route?.id,
        origin: activeSpj?.tripSchedule?.route?.origin || targetLeg?.origin,
        destination:
          activeSpj?.tripSchedule?.route?.destination || targetLeg?.destination,
        seatClassId: activeSeatClassId,
        travelDate,
      });

      if (res.data && res.data.amount > 0) {
        resolvedPrice = res.data.amount;
        setTicketPrice(formatNumberWithDots(res.data.amount));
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
      await calculateCommissionForAgent(
        activeAgentId,
        activeSeatClassId,
        activeCount,
        resolvedPrice,
      );
    }
  };

  // Initial load when modal opens
  useEffect(() => {
    if (!open || !spj) return;

    let isMounted = true;

    const loadAll = async () => {
      setLoading(true);
      try {
        const [freshSpj, agentsRes, scRes, bankRes] = await Promise.all([
          SpjService.getSpj(spj.id).catch(() => spj),
          AgentService.findAll({ isActive: true }).catch(() => ({ data: [] })),
          VehicleService.getSeatClasses().catch(() => ({ data: [] })),
          CashBankService.findAllBankAccounts({ includeInactive: false }).catch(
            () => ({ data: [] }),
          ),
        ]);

        if (!isMounted) return;

        setDetailedSpj(freshSpj);

        const loadedAgents: Agent[] = agentsRes.data || [];
        setAllAgents(loadedAgents);

        const loadedBanks: BankAccount[] = bankRes.data || [];
        setBankAccounts(loadedBanks);

        const allGlobalSeatClasses: SeatClass[] = scRes.data || [];
        const currentSpj = freshSpj || spj;
        const busSeatClasses =
          currentSpj.vehicle?.seatClasses?.filter(
            (vsc) => vsc.isActive !== false,
          ) || [];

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

    // Reset view states
    setShowForm(false);
    setEditingDeclaration(null);
    setSearchQuery('');
    setActiveLegTab('ALL');
    setFilterByLeg(true);

    return () => {
      isMounted = false;
    };
  }, [open, spj]);

  // Open Form for Adding New Ticket (with optional leg pre-selection)
  const handleOpenAddFormForLeg = (targetLegId?: string) => {
    setEditingDeclaration(null);
    setFilterByLeg(true);
    setFareMatrixInfo(null);
    setSourceReference('');
    setNotes('');

    const targetLeg =
      sortedLegs.find((l) => l.id === targetLegId) ||
      (activeLegTab !== 'ALL'
        ? sortedLegs.find((l) => l.id === activeLegTab)
        : sortedLegs[0]) ||
      sortedLegs[0];

    const defaultLegId = targetLeg?.id || '';
    setSelectedLegId(defaultLegId);

    const filtered = filterAgentsByRoute(targetLeg, allAgents, true);
    setFilteredAgents(filtered);

    const initialAgent =
      filtered.length > 0
        ? filtered[0]
        : allAgents.length > 0
        ? allAgents[0]
        : null;
    const initialAgentId = initialAgent?.id || '';
    setSelectedAgentId(initialAgentId);

    const initialSettlement = initialAgent?.settlementType || 'CASH_TO_CREW';
    setSettlementType(initialSettlement);

    const defaultBankId = bankAccounts.length > 0 ? bankAccounts[0].id : '';
    setSelectedBankAccountId(defaultBankId);

    const initialSeatClassId = seatClasses.length > 0 ? seatClasses[0].id : '';
    setSelectedSeatClassId(initialSeatClassId);

    const initialCount = 1;
    setTicketCount(initialCount);

    if (initialSeatClassId) {
      fetchFareRate(defaultLegId, initialSeatClassId, initialAgentId, initialCount);
    } else {
      setTicketPrice('250.000');
      setCommissionAmount('20.000');
    }

    setShowForm(true);
  };

  // Open Form for Editing Existing Ticket
  const handleOpenEditForm = (item: SpjRevenueDeclaration) => {
    setEditingDeclaration(item);
    setFilterByLeg(false);
    setFareMatrixInfo(null);

    const legId = item.spjLegId || sortedLegs[0]?.id || '';
    setSelectedLegId(legId);

    setFilteredAgents(allAgents);
    setSelectedAgentId(item.agentId || '');
    setSelectedSeatClassId(item.seatClassId || seatClasses[0]?.id || '');
    setTicketCount(item.ticketCount || 1);
    setTicketPrice(
      formatNumberWithDots(item.ticketPrice ? String(item.ticketPrice) : '250000'),
    );
    setCommissionAmount(
      formatNumberWithDots(
        item.agentCommissionAmount ? String(item.agentCommissionAmount) : '20000',
      ),
    );
    setSettlementType(
      (item.settlementType as AgentSettlementType) || 'CASH_TO_CREW',
    );
    setSelectedBankAccountId(
      item.bankAccountId || (bankAccounts.length > 0 ? bankAccounts[0].id : ''),
    );
    setSourceReference(item.sourceReference || '');
    setNotes(item.notes || '');

    setShowForm(true);
  };

  const handleLegChange = (legId: string) => {
    setSelectedLegId(legId);
    const targetLeg = sortedLegs.find((l) => l.id === legId) || sortedLegs[0];
    const filtered = filterAgentsByRoute(targetLeg, allAgents, filterByLeg);
    setFilteredAgents(filtered);

    let nextAgentId = selectedAgentId;
    if (filtered.length > 0 && !filtered.some((a) => a.id === selectedAgentId)) {
      nextAgentId = filtered[0].id;
      setSelectedAgentId(nextAgentId);
    }

    fetchFareRate(legId, selectedSeatClassId, nextAgentId, ticketCount);
  };

  const handleToggleFilterByLeg = (enabled: boolean) => {
    setFilterByLeg(enabled);
    const targetLeg =
      sortedLegs.find((l) => l.id === selectedLegId) || sortedLegs[0];
    const filtered = filterAgentsByRoute(targetLeg, allAgents, enabled);
    setFilteredAgents(filtered);

    let nextAgentId = selectedAgentId;
    if (filtered.length > 0 && !filtered.some((a) => a.id === selectedAgentId)) {
      nextAgentId = filtered[0].id;
      setSelectedAgentId(nextAgentId);
    }

    fetchFareRate(selectedLegId, selectedSeatClassId, nextAgentId, ticketCount);
  };

  const handleSeatClassChange = (newSeatClassId: string) => {
    setSelectedSeatClassId(newSeatClassId);
    fetchFareRate(selectedLegId, newSeatClassId, selectedAgentId, ticketCount);
  };

  const handleAgentChange = (newAgentId: string) => {
    setSelectedAgentId(newAgentId);
    const currentPriceNum = Number(cleanDots(ticketPrice)) || 250000;
    calculateCommissionForAgent(
      newAgentId,
      selectedSeatClassId,
      ticketCount,
      currentPriceNum,
    );
  };

  const handleTicketCountChange = (count: number | string) => {
    setTicketCount(count);
    const currentPriceNum = Number(cleanDots(ticketPrice)) || 250000;
    calculateCommissionForAgent(
      selectedAgentId,
      selectedSeatClassId,
      count,
      currentPriceNum,
    );
  };

  const handleTicketPriceChange = (priceStr: string) => {
    setTicketPrice(priceStr);
    const cleanNum = Number(cleanDots(priceStr)) || 0;
    calculateCommissionForAgent(
      selectedAgentId,
      selectedSeatClassId,
      ticketCount,
      cleanNum,
    );
  };

  const currentPriceNum = Number(cleanDots(ticketPrice)) || 0;
  const numCount = Number(ticketCount) || 1;
  const totalGrossNum = currentPriceNum * numCount;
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

    if (numCount <= 0) {
      toast.error('Jumlah penumpang minimal 1 Pax!');
      return;
    }

    if (currentPriceNum <= 0) {
      toast.error('Tarif tiket per pax tidak boleh 0!');
      return;
    }

    if (settlementType === 'BANK_TRANSFER' && !selectedBankAccountId) {
      toast.error(
        'Harap pilih Rekening Bank Tujuan Perusahaan untuk transfer agen!',
      );
      return;
    }

    const agent = allAgents.find((a) => a.id === selectedAgentId);

    setSubmitting(true);
    try {
      const cleanPrice = cleanDots(ticketPrice);
      const grossTotal = String(currentPriceNum * numCount);

      const payload = {
        spjLegId: selectedLegId || undefined,
        amount: grossTotal,
        ticketCount: numCount,
        ticketPrice: cleanPrice,
        agentCommissionAmount: cleanDots(commissionAmount),
        settlementType,
        agentId: selectedAgentId,
        seatClassId: selectedSeatClassId || undefined,
        bankAccountId:
          settlementType === 'BANK_TRANSFER'
            ? selectedBankAccountId
            : undefined,
        sourceReference:
          sourceReference.trim() || `MNF-AGT-${numCount}PAX`,
        notes:
          notes.trim() || `Penjualan ${numCount} tiket oleh agen`,
      };

      if (editingDeclaration) {
        await SpjFinanceService.updateRevenue(editingDeclaration.id, payload);
        toast.success(
          `Draf manifes tiket agen '${agent?.name || 'Mitra'}' berhasil diperbarui!`,
        );
      } else {
        await SpjFinanceService.createRevenue(spj.id, {
          declarationType: 'TICKET_AGENT',
          ...payload,
        });
        toast.success(
          `Draf ${numCount} tiket dari Agen '${agent?.name || 'Mitra'}' berhasil ditambahkan!`,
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
    (sum, m) => sum + parseRupiahNumber(m.amount),
    0,
  );
  const totalCommSum = manifestItems.reduce(
    (sum, m) => sum + parseRupiahNumber(m.agentCommissionAmount),
    0,
  );
  const totalCashCrewSum = manifestItems
    .filter((m) => !m.settlementType || m.settlementType === 'CASH_TO_CREW')
    .reduce((sum, m) => sum + parseRupiahNumber(m.amount), 0);

  const isLocked =
    activeSpj?.financialStatus === 'SETTLED' ||
    activeSpj?.operationalStatus === 'CANCELLED';

  const selectedAgentObj =
    allAgents.find((a) => a.id === selectedAgentId) ||
    filteredAgents.find((a) => a.id === selectedAgentId);

  // Legs to display depending on tab
  const legsToDisplay = useMemo(() => {
    if (activeLegTab === 'ALL') {
      return sortedLegs;
    }
    return sortedLegs.filter((l) => l.id === activeLegTab);
  }, [sortedLegs, activeLegTab]);

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-6xl w-[95vw] xl:max-w-7xl max-h-[92vh] bg-background border border-border/70 rounded-2xl shadow-2xl p-0 flex flex-col overflow-hidden">
          {/* Header Dialog */}
          <DialogHeader className="p-6 pb-4 border-b border-border/50 bg-muted/20 shrink-0">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="p-2.5 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border border-sky-200 dark:border-sky-800 shadow-2xs">
                  <Ticket className="w-6 h-6" />
                </span>
                <div>
                  <DialogTitle className="text-lg sm:text-xl font-bold flex items-center gap-2 text-foreground">
                    Manifes Tiket Agen (Operasional SPJ)
                  </DialogTitle>
                  <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                    Kelola dan suntikkan data manifes tiket agen untuk{' '}
                    <strong className="text-foreground font-mono">
                      {activeSpj?.spjNo}
                    </strong>{' '}
                    ({activeSpj?.vehicle?.code} • {activeSpj?.vehicle?.plateNumber})
                  </DialogDescription>
                </div>
              </div>

              {!showForm && !isLocked && (
                <Button
                  size="sm"
                  onClick={() => handleOpenAddFormForLeg()}
                  className="bg-sky-600 hover:bg-sky-700 text-white font-semibold text-xs h-9 gap-1.5 shadow-2xs px-4"
                >
                  <Plus className="w-4 h-4" /> + Tambah Tiket Agen
                </Button>
              )}
            </div>
          </DialogHeader>

          {/* Body Dialog */}
          <div className="p-6 overflow-y-auto space-y-4 flex-1">
            {/* KPI Summary Header Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-xl bg-muted/30 border border-border/60 text-xs">
              <div className="space-y-0.5">
                <span className="text-[11px] text-muted-foreground block">
                  Total Manifes Terdata:
                </span>
                <span className="text-lg font-bold text-foreground">
                  {totalPaxSum} Pax
                </span>
                <span className="text-[10px] text-muted-foreground block">
                  {manifestItems.length} Transaksi Draf
                </span>
              </div>

              <div className="space-y-0.5">
                <span className="text-[11px] text-muted-foreground block">
                  Total Omzet Bruto:
                </span>
                <span className="text-lg font-bold text-indigo-600 dark:text-indigo-400 font-mono">
                  {formatRupiah(totalGrossSum)}
                </span>
                <span className="text-[10px] text-muted-foreground block">
                  100% Nilai Tiket Bruto
                </span>
              </div>

              <div className="space-y-0.5">
                <span className="text-[11px] text-muted-foreground block">
                  Total Hak Komisi:
                </span>
                <span className="text-lg font-bold text-amber-600 dark:text-amber-400 font-mono">
                  {formatRupiah(totalCommSum)}
                </span>
                <span className="text-[10px] text-muted-foreground block">
                  Tagihan AP Agen Mitra
                </span>
              </div>

              <div className="space-y-0.5">
                <span className="text-[11px] text-muted-foreground block">
                  Fisik Kas Kru (Kantong 2):
                </span>
                <span className="text-lg font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                  {formatRupiah(totalCashCrewSum)}
                </span>
                <span className="text-[10px] text-muted-foreground block">
                  Wajib Disetor ke Kasir Pool
                </span>
              </div>
            </div>

            {/* Ops Guidance Banner */}
            <div className="p-3 bg-sky-50/70 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 rounded-xl text-xs text-sky-900 dark:text-sky-200 flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
              <span className="text-[11px] leading-relaxed">
                Data tiket agen di bawah ini berstatus <strong>Draf Operasional</strong>. Penambahan dan perubahan tiket otomatis memperbarui kuota manifes penumpang pada Leg SPJ terkait. Pembukuan resmi AR/AP dan jurnal akuntansi difinalisasi oleh kasir pool saat kedatangan bus.
              </span>
            </div>

            {/* Sub-form: ADD or EDIT In-Place */}
            {showForm && (
              <div className="p-5 bg-sky-50/30 dark:bg-sky-950/20 border border-sky-200/80 dark:border-sky-800/60 rounded-2xl space-y-4 shadow-sm">
                <div className="flex items-center justify-between border-b pb-3 border-sky-200/60 dark:border-sky-800/50">
                  <div className="flex items-center gap-2.5">
                    {editingDeclaration ? (
                      <Pencil className="w-4.5 h-4.5 text-sky-600" />
                    ) : (
                      <Plus className="w-4.5 h-4.5 text-sky-600" />
                    )}
                    <h4 className="text-sm font-bold text-foreground">
                      {editingDeclaration
                        ? `Edit Draf Tiket Agen: ${editingDeclaration.agent?.name || 'Mitra'}`
                        : selectedAgentObj
                        ? `Input Draf Tiket Baru: ${selectedAgentObj.name}`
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
                    className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground rounded-full"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>

                <form
                  onSubmit={handleSubmitForm}
                  onKeyDown={preventEnterSubmit}
                  className="space-y-4 text-xs"
                >
                  {/* 1. Pilih Leg / Arah Perjalanan */}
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
                      <Select
                        value={selectedLegId}
                        onValueChange={handleLegChange}
                      >
                        <SelectTrigger className="h-10 text-xs bg-background font-normal w-full">
                          <SelectValue placeholder="Pilih rute perjalanan SPJ..." />
                        </SelectTrigger>
                        <SelectContent>
                          {sortedLegs.map((leg, idx) => (
                            <SelectItem
                              key={leg.id}
                              value={leg.id}
                              className="text-xs py-2 font-normal"
                            >
                              Leg #{leg.sequenceNo || idx + 1}: {leg.origin} ➔{' '}
                              {leg.destination} ({leg.passengerCount || 0} Pax)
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
                          className={`text-[11px] px-3 py-1 rounded-full font-medium transition-colors ${
                            filterByLeg
                              ? 'bg-emerald-600 text-white font-bold shadow-2xs'
                              : 'bg-muted text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          🎯 Sesuai Leg ({filteredAgents.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleFilterByLeg(false)}
                          className={`text-[11px] px-3 py-1 rounded-full font-medium transition-colors ${
                            !filterByLeg
                              ? 'bg-indigo-600 text-white font-bold shadow-2xs'
                              : 'bg-muted text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          🌐 Semua Agen ({sortedAllAgents.length})
                        </button>
                      </div>
                    </div>
                    <Select
                      value={selectedAgentId}
                      onValueChange={handleAgentChange}
                      required
                    >
                      <SelectTrigger className="h-10 text-xs bg-background font-normal w-full">
                        <SelectValue placeholder="Pilih Mitra Agen..." />
                      </SelectTrigger>
                      <SelectContent>
                        {(filterByLeg ? filteredAgents : sortedAllAgents).map(
                          (a) => (
                            <SelectItem
                              key={a.id}
                              value={a.id}
                              className="text-xs py-2 font-normal"
                            >
                              🏢 {a.name} ({a.city}) -{' '}
                              {a.agentType === 'ONLINE_OTA' ? '🌐 OTA' : '🏪 Loket'} [
                              {a.settlementType === 'CASH_TO_CREW'
                                ? 'Titip Kru'
                                : a.settlementType === 'BANK_TRANSFER'
                                ? 'Transfer Bank'
                                : 'Kasir Pool'}
                              ]
                            </SelectItem>
                          ),
                        )}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* 3. Baris Grid: Kelas Kursi Armada & Jumlah Tiket (Pax) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs font-semibold text-foreground">
                          Kelas Kursi Armada <span className="text-destructive">*</span>
                        </Label>
                        {activeSpj?.vehicle && (
                          <span className="text-[10px] font-mono font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
                            🚌 {activeSpj.vehicle.code} ({activeSpj.vehicle.plateNumber})
                          </span>
                        )}
                      </div>
                      <Select
                        value={selectedSeatClassId}
                        onValueChange={handleSeatClassChange}
                        required
                      >
                        <SelectTrigger className="h-10 text-xs bg-background font-normal w-full">
                          <SelectValue placeholder="Pilih Kelas Kursi..." />
                        </SelectTrigger>
                        <SelectContent>
                          {seatClasses.map((sc) => (
                            <SelectItem
                              key={sc.id}
                              value={sc.id}
                              className="text-xs py-2 font-normal"
                            >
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
                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-10 w-10 p-0 bg-background shrink-0 font-bold text-sm"
                          onClick={() => {
                            const next = Math.max(1, (Number(ticketCount) || 1) - 1);
                            handleTicketCountChange(next);
                          }}
                        >
                          -
                        </Button>
                        <Input
                          type="number"
                          min={1}
                          max={100}
                          value={ticketCount}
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
                            if (!ticketCount || Number(ticketCount) < 1) {
                              handleTicketCountChange(1);
                            }
                          }}
                          className="h-10 text-xs font-mono font-bold text-center bg-background w-full"
                          required
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-10 w-10 p-0 bg-background shrink-0 font-bold text-sm"
                          onClick={() => {
                            const next = (Number(ticketCount) || 1) + 1;
                            handleTicketCountChange(next);
                          }}
                        >
                          +
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* 4. Baris Grid: Tarif Tiket Satuan & Beban Komisi Agen */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs font-semibold text-foreground">
                          Harga Tiket Satuan Resmi (Rp) <span className="text-destructive">*</span>
                        </Label>
                        <div className="flex items-center gap-1.5">
                          {isFareLoading && (
                            <span className="text-[11px] text-muted-foreground flex items-center gap-1 font-mono">
                              <Loader2 className="w-3 h-3 animate-spin text-primary" />
                              Mengecek Matriks...
                            </span>
                          )}
                          {fareMatrixInfo && !isFareLoading && (
                            <Badge
                              variant="outline"
                              className="text-[10px] bg-primary/10 text-primary border-primary/30 flex items-center gap-1"
                            >
                              <Sparkles className="w-3 h-3" />
                              Matriks: {fareMatrixInfo.seasonName}{' '}
                              {fareMatrixInfo.isSeasonal ? '(High Season)' : '(Reguler)'}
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
                          value={formatNumberWithDots(ticketPrice)}
                          onChange={(e) =>
                            handleTicketPriceChange(
                              formatNumberWithDots(e.target.value),
                            )
                          }
                          placeholder="250.000"
                          className="pl-10 h-10 text-xs font-mono font-bold w-full bg-background"
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs font-semibold text-foreground">
                          Beban Komisi Agen ({numCount} Pax x Komisi Satuan) (Rp){' '}
                          <span className="text-destructive">*</span>
                        </Label>
                        <span className="text-[11px] text-muted-foreground font-mono">
                          @ {formatRupiah(Math.round(currentCommNum / numCount))} / Pax
                        </span>
                      </div>
                      <div className="relative">
                        <span className="absolute left-3.5 top-3 text-xs font-semibold text-amber-600 dark:text-amber-400 select-none">
                          Rp
                        </span>
                        <Input
                          type="text"
                          inputMode="numeric"
                          value={formatNumberWithDots(commissionAmount)}
                          onChange={(e) =>
                            setCommissionAmount(
                              formatNumberWithDots(e.target.value),
                            )
                          }
                          placeholder="20.000"
                          className="pl-10 h-10 text-xs font-mono font-bold text-amber-600 dark:text-amber-400 w-full bg-background"
                          required
                        />
                      </div>
                    </div>
                  </div>

                  {/* 5. Ringkasan Finansial Bruto vs Netto */}
                  <div className="p-4 bg-background border border-border/70 rounded-xl space-y-2 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground">Total Omzet Bruto (Kotor):</span>
                      <span className="font-mono font-bold text-foreground text-sm">
                        {formatRupiah(totalGrossNum)}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-amber-600 dark:text-amber-400">
                      <span>Dipotong Hak Komisi Agen:</span>
                      <span className="font-mono font-bold">
                        - {formatRupiah(currentCommNum)}
                      </span>
                    </div>
                    <div className="flex justify-between items-center pt-2 border-t border-border/60 font-semibold">
                      <span className="text-foreground">
                        {settlementType === 'CASH_TO_CREW'
                          ? 'Fisik Kas Wajib Disetor Kru ke Pool:'
                          : 'Netto Kas Masuk ke Perusahaan (PO Bus):'}
                      </span>
                      <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 text-sm">
                        {formatRupiah(netDueNum)}
                      </span>
                    </div>
                  </div>

                  {/* 6. Metode Penyerahan Setoran */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-foreground">
                      Metode Penyerahan Setoran ke PO Bus{' '}
                      <span className="text-destructive">*</span>
                    </Label>
                    <Select
                      value={settlementType}
                      onValueChange={(val: any) => setSettlementType(val)}
                      required
                    >
                      <SelectTrigger className="h-10 text-xs font-normal w-full bg-background">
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

                  {/* 7. Rekening Bank Tujuan Perusahaan (Hanya jika BANK_TRANSFER) */}
                  {settlementType === 'BANK_TRANSFER' && (
                    <div className="space-y-1.5 p-3.5 rounded-xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200/80 dark:border-blue-900/40 text-xs">
                      <Label className="text-xs font-semibold text-foreground flex items-center justify-between">
                        <span>Rekening Bank Tujuan Perusahaan (Rencana Setoran)</span>
                        <span className="text-[10px] text-blue-600 dark:text-blue-400 font-mono">
                          Verifikasi Finance
                        </span>
                      </Label>
                      <Select
                        value={selectedBankAccountId}
                        onValueChange={setSelectedBankAccountId}
                      >
                        <SelectTrigger className="h-10 text-xs font-normal w-full bg-background">
                          <SelectValue placeholder="Pilih Rekening Bank Tujuan..." />
                        </SelectTrigger>
                        <SelectContent>
                          {bankAccounts.map((b) => (
                            <SelectItem
                              key={b.id}
                              value={b.id}
                              className="text-xs py-2 font-normal"
                            >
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

                  {/* 8. Catatan & Referensi Manifes */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-foreground">
                        Nomor Resi / Manifes Loket
                      </Label>
                      <Input
                        type="text"
                        value={sourceReference}
                        onChange={(e) => setSourceReference(e.target.value)}
                        placeholder="Misal: MNF-LBB-08"
                        className="h-10 text-xs font-mono w-full bg-background"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-foreground">
                        Catatan Operasional (Opsional)
                      </Label>
                      <Input
                        type="text"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Misal: Rombongan keluarga, titik jemput khusus, dll. (Opsional)"
                        className="h-10 text-xs w-full bg-background"
                      />
                    </div>
                  </div>

                  {/* Actions Bar */}
                  <div className="flex justify-end gap-2.5 pt-3 border-t border-sky-200/60 dark:border-sky-800/50">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setShowForm(false);
                        setEditingDeclaration(null);
                      }}
                      disabled={submitting}
                      className="h-9 px-4 text-xs font-medium"
                    >
                      Batal
                    </Button>
                    <Button
                      type="submit"
                      size="sm"
                      className="bg-sky-600 hover:bg-sky-700 text-white font-semibold h-9 px-5 text-xs shadow-2xs gap-1.5"
                      disabled={submitting}
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Menyimpan...
                        </>
                      ) : (
                        <>
                          <Ticket className="w-4 h-4" />
                          {editingDeclaration
                            ? 'Simpan Perubahan Draf'
                            : 'Simpan Draf Manifes Tiket'}
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </div>
            )}

            {/* TAB FILTER & PENCARIAN TIKET MANIFES */}
            <div className="space-y-4 pt-1">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                {/* Tabs Selector: Semua Leg / Leg #1 / Leg #2 */}
                <Tabs
                  value={activeLegTab}
                  onValueChange={setActiveLegTab}
                  className="w-full sm:w-auto"
                >
                  <TabsList className="bg-slate-100 dark:bg-zinc-800/80 p-1 h-10 rounded-xl gap-1 border border-border/50">
                    <TabsTrigger
                      value="ALL"
                      className="text-xs font-semibold px-3.5 py-1.5 rounded-lg data-[state=active]:bg-sky-600 data-[state=active]:text-white data-[state=active]:font-bold data-[state=active]:shadow-xs transition-colors"
                    >
                      📋 Semua Leg ({manifestItems.length})
                    </TabsTrigger>
                    {sortedLegs.map((l) => {
                      const legPaxCount = manifestItems
                        .filter(
                          (m) =>
                            m.spjLegId === l.id ||
                            (!m.spjLegId && l.sequenceNo === 1),
                        )
                        .reduce((sum, m) => sum + (m.ticketCount || 0), 0);
                      const isActive = activeLegTab === l.id;

                      return (
                        <TabsTrigger
                          key={l.id}
                          value={l.id}
                          className="text-xs font-semibold px-3.5 py-1.5 rounded-lg gap-1.5 data-[state=active]:bg-sky-600 data-[state=active]:text-white data-[state=active]:font-bold data-[state=active]:shadow-xs transition-colors"
                        >
                          <span>
                            {l.direction === 'DEPARTURE' ? '🚌' : '🔄'} Leg #{l.sequenceNo}
                          </span>
                          <span
                            className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-bold leading-none ${
                              isActive
                                ? 'bg-white/25 text-white'
                                : 'bg-slate-200 dark:bg-zinc-700 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {legPaxCount} Pax
                          </span>
                        </TabsTrigger>
                      );
                    })}
                  </TabsList>
                </Tabs>

                {/* Search Box */}
                <div className="relative min-w-[240px] max-w-sm">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari agen / nomor resi / kota..."
                    className="h-9 pl-9 text-xs bg-background"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* LIST KARTU SEGMEN PER LEG (ATAS - BAWAH / TAB) */}
              {loading || loadingList ? (
                <div className="border border-border/70 rounded-2xl p-12 text-center text-xs text-muted-foreground bg-background">
                  <Loader2 className="w-6 h-6 animate-spin text-sky-600 mx-auto mb-2" />
                  Memuat data tiket manifes SPJ...
                </div>
              ) : legsToDisplay.length === 0 ? (
                <div className="border border-border/70 rounded-2xl p-10 text-center text-xs text-muted-foreground bg-background">
                  Belum ada segmen leg perjalanan untuk SPJ ini.
                </div>
              ) : (
                <div className="space-y-4">
                  {legsToDisplay.map((leg) => {
                    const legItems = filteredManifestItems.filter(
                      (m) =>
                        m.spjLegId === leg.id ||
                        (!m.spjLegId && leg.sequenceNo === 1),
                    );
                    const legPaxTotal = legItems.reduce(
                      (sum, m) => sum + (m.ticketCount || 0),
                      0,
                    );
                    const legGrossTotal = legItems.reduce(
                      (sum, m) => sum + parseRupiahNumber(m.amount),
                      0,
                    );
                    const legCommTotal = legItems.reduce(
                      (sum, m) => sum + parseRupiahNumber(m.agentCommissionAmount),
                      0,
                    );

                    return (
                      <div
                        key={leg.id}
                        className="border border-border/70 rounded-2xl overflow-hidden bg-background shadow-xs"
                      >
                        {/* Header Segmen Leg */}
                        <div className="p-3.5 px-4 bg-muted/30 border-b border-border/60 flex items-center justify-between gap-3 flex-wrap">
                          <div className="flex items-center gap-3">
                            <span className="p-1.5 px-2.5 rounded-lg bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 font-bold text-xs flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5" /> Leg #{leg.sequenceNo}
                            </span>
                            <div>
                              <div className="font-bold text-xs text-foreground flex items-center gap-1.5">
                                <span>{leg.origin.split('/')[0].trim()}</span>
                                <span className="text-muted-foreground">➔</span>
                                <span>{leg.destination.split('/')[0].trim()}</span>
                                <Badge
                                  variant="outline"
                                  className="text-[10px] font-normal py-0 ml-1 text-muted-foreground"
                                >
                                  {leg.direction === 'DEPARTURE'
                                    ? 'Keberangkatan'
                                    : leg.direction === 'RETURN'
                                    ? 'Kepulangan'
                                    : 'Perjalanan'}
                                </Badge>
                              </div>
                              <div className="text-[10px] text-muted-foreground mt-0.5">
                                {leg.origin} menuju {leg.destination}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            <div className="text-right text-xs">
                              <span className="font-bold text-foreground">
                                {legPaxTotal} Pax
                              </span>
                              <span className="text-muted-foreground mx-1.5">•</span>
                              <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                                {formatRupiah(legGrossTotal)}
                              </span>
                              {legCommTotal > 0 && (
                                <span className="text-[10px] text-amber-600 dark:text-amber-400 font-mono ml-1.5 block sm:inline">
                                  (Komisi: {formatRupiah(legCommTotal)})
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Tabel Tiket pada Segmen Leg Ini */}
                        {legItems.length === 0 ? (
                          <div className="py-7 text-center text-xs text-muted-foreground space-y-1.5 bg-muted/5">
                            <Ticket className="w-6 h-6 opacity-25 mx-auto text-muted-foreground" />
                            <p className="text-[11px] font-medium text-muted-foreground">
                              Belum ada tiket agen yang disuntikkan untuk Leg #{leg.sequenceNo}.
                            </p>
                          </div>
                        ) : (
                          <div className="overflow-hidden">
                            <Table className="w-full text-xs">
                              <TableHeader className="bg-muted/20 border-b border-border/50">
                                <TableRow>
                                  <TableHead className="w-10 text-center font-mono">#</TableHead>
                                  <TableHead className="min-w-[200px]">Mitra Agen Loket / OTA</TableHead>
                                  <TableHead className="w-40">Kursi &amp; Jumlah Pax</TableHead>
                                  <TableHead className="w-44 text-right">Finansial (Bruto / Komisi)</TableHead>
                                  <TableHead className="min-w-[220px]">Setoran &amp; Catatan Operasional</TableHead>
                                  {!isLocked && (
                                    <TableHead className="w-18 text-right pr-3">Aksi</TableHead>
                                  )}
                                </TableRow>
                              </TableHeader>

                              <TableBody>
                                {legItems.map((item, idx) => (
                                  <TableRow key={item.id} className="hover:bg-muted/30">
                                    {/* 1. Nomor Baris */}
                                    <TableCell className="font-mono text-center text-muted-foreground align-top pt-3">
                                      {idx + 1}
                                    </TableCell>

                                    {/* 2. Mitra Agen */}
                                    <TableCell className="align-top py-2.5">
                                      <div className="font-semibold text-foreground flex items-center gap-1.5">
                                        <Building2 className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                                        <span className="font-bold text-foreground">
                                          {item.agent?.name || 'Tiket Langsung / Umum'}
                                        </span>
                                      </div>
                                      <div className="text-[10px] text-muted-foreground ml-5 font-mono flex items-center gap-1.5 mt-0.5">
                                        {item.agent?.city && (
                                          <span>📍 {item.agent.city}</span>
                                        )}
                                        {item.agent?.agentType && (
                                          <span className="text-[9px] bg-muted px-1.5 py-0.2 rounded border border-border/40 font-sans">
                                            {item.agent.agentType === 'ONLINE_OTA'
                                              ? '🌐 OTA Online'
                                              : '🏪 Loket Terminal'}
                                          </span>
                                        )}
                                      </div>
                                    </TableCell>

                                    {/* 3. Kursi & Jumlah Pax */}
                                    <TableCell className="align-top py-2.5">
                                      <div className="flex items-center gap-1.5">
                                        <span className="font-bold text-foreground text-sm">
                                          {item.ticketCount || 1} Pax
                                        </span>
                                        {item.ticketPrice && (
                                          <span className="text-[10px] text-muted-foreground font-mono">
                                            @ {formatRupiah(item.ticketPrice)}
                                          </span>
                                        )}
                                      </div>
                                      <div className="text-[10px] text-muted-foreground mt-0.5 font-medium">
                                        💺 {item.seatClass?.name || 'Reguler'}
                                      </div>
                                    </TableCell>

                                    {/* 4. Finansial: Bruto & Komisi */}
                                    <TableCell className="text-right align-top py-2.5">
                                      <div className="font-mono font-bold text-foreground text-sm">
                                        {formatRupiah(item.amount)}
                                      </div>
                                      <div className="mt-0.5 font-mono text-[11px]">
                                        {Number(item.agentCommissionAmount || 0) > 0 ? (
                                          <span className="text-amber-600 dark:text-amber-400 font-semibold">
                                            - Komisi {formatRupiah(item.agentCommissionAmount)}
                                          </span>
                                        ) : (
                                          <span className="text-muted-foreground text-[10px]">
                                            Tanpa komisi
                                          </span>
                                        )}
                                      </div>
                                    </TableCell>

                                    {/* 5. Setoran, Status & Catatan */}
                                    <TableCell className="align-top py-2.5 space-y-1">
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        {/* Setoran Badge */}
                                        {item.settlementType === 'BANK_TRANSFER' ? (
                                          <Badge
                                            variant="outline"
                                            className="text-[9px] px-1.5 py-0 bg-sky-50 text-sky-800 dark:bg-sky-950/40 dark:text-sky-300 border-sky-300 font-mono"
                                          >
                                            🏦 Transfer Bank
                                          </Badge>
                                        ) : item.settlementType === 'CASH_TO_OFFICE' ? (
                                          <Badge
                                            variant="outline"
                                            className="text-[9px] px-1.5 py-0 bg-purple-50 text-purple-800 dark:bg-purple-950/40 dark:text-purple-300 border-purple-300 font-mono"
                                          >
                                            🏢 Tempo AR
                                          </Badge>
                                        ) : (
                                          <Badge
                                            variant="outline"
                                            className="text-[9px] px-1.5 py-0 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-300 font-mono"
                                          >
                                            💵 Titip Kru
                                          </Badge>
                                        )}

                                        {/* Status Badge */}
                                        {item.status === 'VERIFIED' ? (
                                          <Badge
                                            variant="default"
                                            className="text-[9px] px-1.5 py-0 bg-emerald-600 text-white flex items-center gap-0.5 font-bold"
                                          >
                                            <BadgeCheck className="w-2.5 h-2.5" /> Terverifikasi
                                          </Badge>
                                        ) : (
                                          <Badge
                                            variant="outline"
                                            className="text-[9px] px-1.5 py-0 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border-sky-300 font-semibold"
                                          >
                                            📝 Draf
                                          </Badge>
                                        )}
                                      </div>

                                      {/* Resi & Catatan Tambahan */}
                                      {(item.sourceReference || item.notes) && (
                                        <div className="text-[10px] text-muted-foreground flex items-center gap-1.5 flex-wrap">
                                          {item.sourceReference && (
                                            <span className="font-mono font-semibold text-foreground bg-muted/60 px-1 py-0.2 rounded border border-border/50">
                                              {item.sourceReference}
                                            </span>
                                          )}
                                          {item.notes && (
                                            <span className="italic truncate max-w-xs text-muted-foreground">
                                              {item.notes}
                                            </span>
                                          )}
                                        </div>
                                      )}
                                    </TableCell>

                                    {/* 6. Aksi */}
                                    {!isLocked && (
                                      <TableCell className="text-right align-top pt-2.5 pr-3">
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
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Footer Dialog */}
          <DialogFooter className="p-4 px-6 border-t border-border/50 bg-muted/10 shrink-0 flex items-center justify-between">
            <p className="text-[11px] text-muted-foreground">
              💡 Kuota manifes penumpang pada leg SPJ otomatis bertambah/berkurang secara real-time saat tiket disimpan/dihapus.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="text-xs px-4"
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
            ? `Apakah Anda yakin ingin menghapus draf tiket ${
                deletingItem.ticketCount || 1
              } Pax dari Agen '${
                deletingItem.agent?.name || 'Mitra'
              }' (${formatRupiah(
                deletingItem.amount,
              )})? Kuota penumpang leg SPJ terkait akan otomatis berkurang.`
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
