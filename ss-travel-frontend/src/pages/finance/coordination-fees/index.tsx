import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import { CashBankService } from '@/services/cash-bank.service';
import { CoordinationFeeService } from '@/services/coordination-fee.service';
import { PartnerService } from '@/services/partner.service';
import { RouteService } from '@/services/route.service';
import type {
  BankAccount,
  CashAccount,
  CoordinationFeeBatch,
  Coordinator,
  CoordinatorFeeRule,
  Route,
  SpjCoordinationFee,
} from '@/types';
import {
  Coins,
  FileText,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { BatchDetailModal } from './components/batch-detail-modal';
import { BatchesTab } from './components/batches-tab';
import { BulkTransferModal } from './components/bulk-transfer-modal';
import { EditRuleModal } from './components/edit-rule-modal';
import { PendingFeesTab } from './components/pending-fees-tab';
import { RulesTab } from './components/rules-tab';

export default function CoordinationFeesPage() {
  const [searchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState<'pending' | 'batches' | 'rules'>(
    tabParam === 'batches' ? 'batches' : tabParam === 'rules' ? 'rules' : 'pending',
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (tabParam === 'batches' || tabParam === 'rules' || tabParam === 'pending') {
      setActiveTab(tabParam);
    }
  }, [tabParam]);

  // Data states
  const [pendingFees, setPendingFees] = useState<SpjCoordinationFee[]>([]);
  const [batches, setBatches] = useState<CoordinationFeeBatch[]>([]);
  const [rules, setRules] = useState<CoordinatorFeeRule[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [cashAccounts, setCashAccounts] = useState<CashAccount[]>([]);
  const [availableRoutes, setAvailableRoutes] = useState<Route[]>([]);
  const [availableCoordinators, setAvailableCoordinators] = useState<Coordinator[]>([]);

  // Filter states
  const [selectedRouteId, setSelectedRouteId] = useState<string>('ALL');
  const [selectedCoordinatorId, setSelectedCoordinatorId] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortDirection, setSortDirection] = useState<'ASC' | 'DESC'>('DESC');

  // Selection states
  const [selectedFeeIds, setSelectedFeeIds] = useState<string[]>([]);

  // Modal Bulk Transfer states
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [batchBankAccountId, setBatchBankAccountId] = useState('');

  // Modal Batch Detail states
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedBatchDetail, setSelectedBatchDetail] = useState<CoordinationFeeBatch | null>(null);

  // Modal Edit Rule states
  const [editRuleModalOpen, setEditRuleModalOpen] = useState(false);
  const [selectedRule, setSelectedRule] = useState<CoordinatorFeeRule | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [pendingRes, batchRes, ruleRes, banksRes, cashRes, routesRes, coordRes] =
        await Promise.all([
          CoordinationFeeService.getPendingFees({
            routeId: selectedRouteId === 'ALL' ? undefined : selectedRouteId,
            coordinatorId:
              selectedCoordinatorId === 'ALL' ? undefined : selectedCoordinatorId,
            search: searchQuery || undefined,
            dateFrom: dateFrom || undefined,
            dateTo: dateTo || undefined,
            sortDirection,
          }),
          CoordinationFeeService.getBatches({
            dateFrom: dateFrom || undefined,
            dateTo: dateTo || undefined,
            sortDirection,
          }),
          CoordinationFeeService.getRules(),
          CashBankService.findAllBankAccounts(),
          CashBankService.findAllCashAccounts({ includeInactive: false }),
          RouteService.findAll(),
          PartnerService.findAllCoordinators(),
        ]);

      setPendingFees(pendingRes || []);
      setBatches(batchRes || []);
      setRules(ruleRes || []);

      const banks = (banksRes.data || []).filter((b: BankAccount) => b.isActive);
      const cash = (cashRes.data || []).filter((c: CashAccount) => c.isActive);
      setBankAccounts(banks);
      setCashAccounts(cash);

      if (!batchBankAccountId && banks.length > 0) {
        const preferredBank =
          banks.find(
            (b: BankAccount) =>
              b.accountName?.includes('AKAP') || b.code?.includes('AKAP'),
          ) ||
          banks.find((b: BankAccount) => b.bankName === 'BCA') ||
          banks[0];
        if (preferredBank) {
          setBatchBankAccountId(preferredBank.id);
        }
      }

      if (routesRes.status && Array.isArray(routesRes.data)) {
        setAvailableRoutes(routesRes.data);
      }
      if (coordRes?.data && Array.isArray(coordRes.data)) {
        setAvailableCoordinators(coordRes.data);
      }
    } catch {
      toast.error('Gagal memuat data uang koordinasi lapangan.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedRouteId, selectedCoordinatorId, searchQuery, dateFrom, dateTo, sortDirection]);

  const isFilterActive =
    selectedRouteId !== 'ALL' ||
    selectedCoordinatorId !== 'ALL' ||
    searchQuery.trim() !== '' ||
    dateFrom !== '' ||
    dateTo !== '' ||
    sortDirection !== 'DESC';

  const handleResetFilters = () => {
    setSelectedRouteId('ALL');
    setSelectedCoordinatorId('ALL');
    setSearchQuery('');
    setDateFrom('');
    setDateTo('');
    setSortDirection('DESC');
  };

  const resetDateFilters = () => {
    setDateFrom('');
    setDateTo('');
    setSortDirection('DESC');
  };

  const selectedFees = pendingFees.filter((f) => selectedFeeIds.includes(f.id));
  const selectedTotalAmount = selectedFees.reduce(
    (acc, f) => acc + Number(f.totalFee || 0),
    0,
  );
  const selectedTotalTickets = selectedFees.reduce(
    (acc, f) => acc + (f.ticketCount || 0),
    0,
  );

  const targetCoordinator =
    selectedFees[0]?.coordinator ||
    (selectedCoordinatorId !== 'ALL'
      ? availableCoordinators.find((c) => c.id === selectedCoordinatorId)
      : undefined);

  const toggleSelectFee = (id: string) => {
    const fee = pendingFees.find((f) => f.id === id);
    if (!fee) return;

    if (selectedFeeIds.includes(id)) {
      setSelectedFeeIds((prev) => prev.filter((item) => item !== id));
      return;
    }

    if (selectedFees.length > 0) {
      const activeCoordId = selectedFees[0].coordinatorId;
      const activeCoordName =
        selectedFees[0].coordinator?.name || 'Koordinator Terpilih';
      if (fee.coordinatorId && activeCoordId && fee.coordinatorId !== activeCoordId) {
        toast.warning(
          `Pembayaran gelondongan hanya dapat dilakukan ke satu koordinator per batch. Anda sedang memilih tagihan ${activeCoordName}. Kosongkan pilihan terlebih dahulu atau filter per koordinator.`,
        );
        return;
      }
    }

    setSelectedFeeIds((prev) => [...prev, id]);
  };

  const selectAllPending = () => {
    if (selectedFeeIds.length === pendingFees.length && pendingFees.length > 0) {
      setSelectedFeeIds([]);
      return;
    }

    const uniqueCoordIds = Array.from(
      new Set(pendingFees.map((f) => f.coordinatorId).filter(Boolean)),
    );
    if (selectedCoordinatorId === 'ALL' && uniqueCoordIds.length > 1) {
      const firstCoordId = pendingFees[0].coordinatorId;
      const firstCoordName = pendingFees[0].coordinator?.name || 'Koordinator';
      const firstCoordFees = pendingFees
        .filter((f) => f.coordinatorId === firstCoordId)
        .map((f) => f.id);
      setSelectedFeeIds(firstCoordFees);
      toast.info(
        `Memilih seluruh tagihan (${firstCoordFees.length} SPJ) untuk ${firstCoordName}. Untuk koordinator lain, silakan filter per koordinator atau bayar terpisah.`,
      );
      return;
    }

    setSelectedFeeIds(pendingFees.map((f) => f.id));
  };

  const openBatchDetail = async (batchId: string) => {
    try {
      const detail = await CoordinationFeeService.getBatchDetail(batchId);
      setSelectedBatchDetail(detail);
      setDetailModalOpen(true);
    } catch {
      toast.error('Gagal mengambil rincian batch.');
    }
  };

  const handleOpenEditRule = (rule: CoordinatorFeeRule) => {
    setSelectedRule(rule);
    setEditRuleModalOpen(true);
  };

  return (
    <div className="p-6 space-y-6 max-w-full">
      {/* Header Halaman */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
              <span className="p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                <Coins className="w-6 h-6" />
              </span>
              Pembayaran Uang Koordinasi Lapangan
            </h1>
            <Badge
              variant="outline"
              className="font-mono text-xs border-amber-500/50 text-amber-700 dark:text-amber-300 bg-amber-50/50"
            >
              Pengurus Jalur &amp; Paguyuban Terminal
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Rekapitulasi snapshot kewajiban uang jasa koordinator per tiket
            terjual atas SPJ bus (Beban 52105) dan eksekusi pembayaran transfer
            bank gelondongan (Pelunasan Utang 22102).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={loadData}
            disabled={loading}
            className="h-8 text-xs font-medium border-slate-300 dark:border-zinc-700 gap-1.5"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
            />{' '}
            Refresh Data
          </Button>
        </div>
      </div>

      {/* Tabs Navigasi */}
      <Tabs
        value={activeTab}
        onValueChange={(val: any) => setActiveTab(val)}
        className="space-y-4"
      >
        <TabsList className="bg-muted/60 p-1 border border-border/60">
          <TabsTrigger value="pending" className="text-xs font-semibold gap-1.5">
            <Coins className="w-3.5 h-3.5" />
            Tagihan Siap Bayar Gelondongan ({pendingFees.length} SPJ)
          </TabsTrigger>
          <TabsTrigger value="batches" className="text-xs font-semibold gap-1.5">
            <FileText className="w-3.5 h-3.5" />
            Riwayat Pembayaran Gelondongan ({batches.length} Batch)
          </TabsTrigger>
          <TabsTrigger value="rules" className="text-xs font-semibold gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5" />
            Pengaturan Tarif &amp; Koordinator ({rules.length} Aturan)
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: TAGIHAN SIAP BAYAR GELONDONGAN */}
        <TabsContent value="pending" className="space-y-4">
          <PendingFeesTab
            loading={loading}
            pendingFees={pendingFees}
            availableRoutes={availableRoutes}
            availableCoordinators={availableCoordinators}
            selectedRouteId={selectedRouteId}
            setSelectedRouteId={setSelectedRouteId}
            selectedCoordinatorId={selectedCoordinatorId}
            setSelectedCoordinatorId={setSelectedCoordinatorId}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            dateFrom={dateFrom}
            setDateFrom={setDateFrom}
            dateTo={dateTo}
            setDateTo={setDateTo}
            sortDirection={sortDirection}
            setSortDirection={setSortDirection}
            isFilterActive={isFilterActive}
            onResetFilters={handleResetFilters}
            selectedFeeIds={selectedFeeIds}
            onToggleSelectFee={toggleSelectFee}
            onSelectAllPending={selectAllPending}
            onClearSelection={() => setSelectedFeeIds([])}
            targetCoordinator={targetCoordinator}
            selectedTotalAmount={selectedTotalAmount}
            selectedTotalTickets={selectedTotalTickets}
            onOpenBatchModal={() => setBatchModalOpen(true)}
          />
        </TabsContent>

        {/* TAB 2: RIWAYAT PEMBAYARAN GELONDONGAN */}
        <TabsContent value="batches" className="space-y-4">
          <BatchesTab
            batches={batches}
            dateFrom={dateFrom}
            setDateFrom={setDateFrom}
            dateTo={dateTo}
            setDateTo={setDateTo}
            sortDirection={sortDirection}
            setSortDirection={setSortDirection}
            onResetDateFilters={resetDateFilters}
            onOpenBatchDetail={openBatchDetail}
          />
        </TabsContent>

        {/* TAB 3: PENGATURAN TARIF & KOORDINATOR */}
        <TabsContent value="rules" className="space-y-4">
          <RulesTab rules={rules} onEditRule={handleOpenEditRule} />
        </TabsContent>
      </Tabs>

      {/* MODAL 1: EKSEKUSI PEMBAYARAN GELONDONGAN */}
      <BulkTransferModal
        open={batchModalOpen}
        onOpenChange={setBatchModalOpen}
        selectedFees={selectedFees}
        selectedFeeIds={selectedFeeIds}
        targetCoordinator={targetCoordinator}
        selectedTotalAmount={selectedTotalAmount}
        selectedTotalTickets={selectedTotalTickets}
        bankAccounts={bankAccounts}
        cashAccounts={cashAccounts}
        batchBankAccountId={batchBankAccountId}
        setBatchBankAccountId={setBatchBankAccountId}
        onSuccess={() => {
          setSelectedFeeIds([]);
          loadData();
        }}
      />

      {/* MODAL 2: RINCIAN BATCH & SALIN FORMAT WHATSAPP */}
      <BatchDetailModal
        open={detailModalOpen}
        onOpenChange={setDetailModalOpen}
        batchDetail={selectedBatchDetail}
      />

      {/* MODAL 3: EDIT ATURAN TARIF & KOORDINATOR */}
      <EditRuleModal
        open={editRuleModalOpen}
        onOpenChange={setEditRuleModalOpen}
        rule={selectedRule}
        availableCoordinators={availableCoordinators}
        onSuccess={loadData}
      />
    </div>
  );
}
