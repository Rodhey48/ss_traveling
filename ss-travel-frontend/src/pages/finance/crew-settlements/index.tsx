import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CashBankService } from '@/services/cash-bank.service';
import { CrewSettlementService } from '@/services/crew-settlement.service';
import type {
  BankAccount,
  CashAccount,
  CrewSettlementBatch,
  CrewSettlementBatchDetail,
  PendingCrewSettlementsResponse,
} from '@/types';
import {
  CheckCircle2,
  ChevronRight,
  CreditCard,
  Info,
  RotateCcw,
  Send,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { BatchesTab } from './components/batches-tab';
import { CrewBatchDetailModal } from './components/crew-batch-detail-modal';
import { CrewPaymentModal } from './components/crew-payment-modal';
import { CrewSettlementFilterBar } from './components/crew-settlement-filter-bar';
import { CrewSettlementMetrics } from './components/crew-settlement-metrics';
import { GroupedTab } from './components/grouped-tab';
import { PendingTab } from './components/pending-tab';
import { formatRupiah } from './utils';

export default function CrewSettlementsPage() {
  const [searchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const spjIdParam = searchParams.get('spjId');
  const [activeTab, setActiveTab] = useState<'pending' | 'grouped' | 'batches'>(
    tabParam === 'batches'
      ? 'batches'
      : tabParam === 'grouped'
        ? 'grouped'
        : 'pending',
  );

  useEffect(() => {
    if (
      tabParam === 'batches' ||
      tabParam === 'grouped' ||
      tabParam === 'pending'
    ) {
      setActiveTab(tabParam);
    }
  }, [tabParam]);

  // Loading states
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Data states
  const [pendingData, setPendingData] =
    useState<PendingCrewSettlementsResponse | null>(null);
  const [batches, setBatches] = useState<CrewSettlementBatch[]>([]);
  const [selectedBatchDetail, setSelectedBatchDetail] =
    useState<CrewSettlementBatchDetail | null>(null);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [cashAccounts, setCashAccounts] = useState<CashAccount[]>([]);

  // Filter & Search states
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [crewFilter, setCrewFilter] = useState<string>('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortDirection, setSortDirection] = useState<'ASC' | 'DESC'>('DESC');

  // Selection states (for pending items)
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Modal states
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [detailModalOpen, setDetailModalOpen] = useState(false);

  // Form states in Payment Modal
  const [selectedBankId, setSelectedBankId] = useState<string>('');
  const [adminFee, setAdminFee] = useState<number>(0);
  const [paymentDate, setPaymentDate] = useState<string>(
    new Date().toISOString().split('T')[0],
  );
  const [referenceNumber, setReferenceNumber] = useState('');
  const [paymentNotes, setPaymentNotes] = useState('');

  // Pagination states
  const [pendingPage, setPendingPage] = useState(1);
  const [pendingLimit, setPendingLimit] = useState(10);
  const [batchPage, setBatchPage] = useState(1);
  const [batchLimit, setBatchLimit] = useState(10);

  // Debounced live search (300ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPendingPage(1);
      setBatchPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [pendingRes, batchesRes, banksRes, cashRes] = await Promise.all([
        CrewSettlementService.getPendingPayments({
          search: debouncedSearch || undefined,
          paymentCategory:
            categoryFilter !== 'ALL' ? categoryFilter : undefined,
          crewId: crewFilter !== 'ALL' ? crewFilter : undefined,
          spjId: spjIdParam || undefined,
          dateFrom: dateFrom || undefined,
          dateTo: dateTo || undefined,
          sortDirection,
        }),
        CrewSettlementService.getBatches({
          dateFrom: dateFrom || undefined,
          dateTo: dateTo || undefined,
          sortDirection,
        }).catch(() => []),
        CashBankService.findAllBankAccounts({ includeInactive: false }).catch(
          () => ({ data: [] }),
        ),
        CashBankService.findAllCashAccounts({ includeInactive: false }).catch(
          () => ({ data: [] }),
        ),
      ]);

      setPendingData(pendingRes);
      setBatches(batchesRes);
      setBankAccounts(banksRes.data || []);
      setCashAccounts(cashRes.data || []);
    } catch (err) {
      console.error(err);
      toast.error('Gagal memuat data kompensasi kru.');
    } finally {
      setLoading(false);
    }
  }, [
    debouncedSearch,
    categoryFilter,
    crewFilter,
    spjIdParam,
    dateFrom,
    dateTo,
    sortDirection,
  ]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleResetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setCategoryFilter('ALL');
    setCrewFilter('ALL');
    setDateFrom('');
    setDateTo('');
    setSortDirection('DESC');
    setPendingPage(1);
    setBatchPage(1);
  };

  const resetDateFilters = () => {
    setDateFrom('');
    setDateTo('');
    setSortDirection('DESC');
    setPendingPage(1);
    setBatchPage(1);
  };

  const isFilterActive =
    searchInput.trim() !== '' ||
    categoryFilter !== 'ALL' ||
    crewFilter !== 'ALL' ||
    dateFrom !== '' ||
    dateTo !== '' ||
    sortDirection !== 'DESC';

  // Selection helpers
  const pendingItems = useMemo(
    () => pendingData?.items || [],
    [pendingData?.items],
  );

  const toggleSelectAll = () => {
    if (selectedIds.length === pendingItems.length && pendingItems.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(pendingItems.map((item) => item.id));
    }
  };

  const toggleSelectItem = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id],
    );
  };

  const selectAllForCrew = (crewId: string) => {
    const crewItemIds = pendingItems
      .filter((i) => i.crewId === crewId)
      .map((i) => i.id);
    setSelectedIds((prev) => Array.from(new Set([...prev, ...crewItemIds])));
    setActiveTab('pending');
    toast.info(
      `${crewItemIds.length} pos hak kru ditambahkan ke antrean transfer.`,
    );
  };

  const allSelected =
    pendingItems.length > 0 && selectedIds.length === pendingItems.length;

  // Selected totals
  const selectedItems = useMemo(
    () => pendingItems.filter((i) => selectedIds.includes(i.id)),
    [pendingItems, selectedIds],
  );

  const selectedTotalAmount = useMemo(
    () =>
      selectedItems.reduce((acc, item) => acc + Number(item.amount || 0), 0),
    [selectedItems],
  );

  const selectedCrewCount = useMemo(
    () => new Set(selectedItems.map((i) => i.crewId)).size,
    [selectedItems],
  );

  const selectedCrewBreakdown = useMemo(() => {
    const map = new Map<
      string,
      {
        crewId: string;
        crewName: string;
        totalAmount: number;
        itemCount: number;
        categories: string[];
      }
    >();

    selectedItems.forEach((item) => {
      const cId = item.crewId || 'unknown';
      const cName = item.crew?.name || 'Kru';
      const catLabel =
        item.paymentCategory === 'TRIP_INCENTIVE'
          ? 'Premi Ritase'
          : item.paymentCategory === 'PERPAL_ALLOWANCE'
            ? 'Uang Perpal'
            : item.paymentCategory === 'HOTEL_ALLOWANCE'
              ? 'Uang Hotel Kru'
              : item.paymentCategory === 'CARGO_COMMISSION'
                ? 'Komisi Kargo'
                : item.paymentCategory === 'FULL_SEAT_BONUS'
                  ? 'Bonus Full Seat'
                  : 'Uang Makan';

      if (!map.has(cId)) {
        map.set(cId, {
          crewId: cId,
          crewName: cName,
          totalAmount: 0,
          itemCount: 0,
          categories: [],
        });
      }
      const existing = map.get(cId)!;
      existing.totalAmount += Number(item.amount || 0);
      existing.itemCount += 1;
      if (!existing.categories.includes(catLabel)) {
        existing.categories.push(catLabel);
      }
    });

    return Array.from(map.values());
  }, [selectedItems]);

  // Open batch modal
  const openPaymentModal = () => {
    if (selectedIds.length === 0) {
      toast.warning('Pilih minimal satu pos hak kru untuk dibayarkan.');
      return;
    }
    const wisataBank = bankAccounts.find(
      (b) =>
        b.accountName?.toLowerCase().includes('wisata') ||
        b.accountNumber?.includes('11122'),
    );
    const akapBank = bankAccounts.find(
      (b) =>
        b.accountName?.toLowerCase().includes('akap') ||
        b.accountNumber?.includes('11121'),
    );
    const defaultBank = wisataBank || akapBank || bankAccounts[0];

    setSelectedBankId(defaultBank?.id || '');
    setAdminFee(0);
    setPaymentDate(new Date().toISOString().split('T')[0]);
    setReferenceNumber('');
    setPaymentNotes('');
    setPaymentModalOpen(true);
  };

  // Submit batch payment
  const handleExecutePayment = async () => {
    if (!selectedBankId) {
      toast.error('Pilih rekening bank sumber dana pembayaran.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await CrewSettlementService.createBatch({
        crewPaymentIds: selectedIds,
        bankAccountId: selectedBankId,
        paymentDate,
        referenceNumber: referenceNumber || undefined,
        notes: paymentNotes || undefined,
        adminFee: adminFee > 0 ? adminFee : undefined,
      });

      toast.success(
        `Batch ${res.batchNo} berhasil dieksekusi! Jurnal GL telah terposting.`,
      );
      setPaymentModalOpen(false);
      setSelectedIds([]);
      setAdminFee(0);
      loadData();

      handleOpenBatchDetail(res.batchNo);
    } catch (err: any) {
      console.error(err);
      toast.error(
        err.response?.data?.message || 'Gagal memproses pembayaran batch.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Open detail batch modal
  const handleOpenBatchDetail = async (batchNo: string) => {
    setLoadingDetail(true);
    setDetailModalOpen(true);
    try {
      const detail = await CrewSettlementService.getBatchDetail(batchNo);
      setSelectedBatchDetail(detail);
    } catch (err) {
      console.error(err);
      toast.error('Gagal memuat rincian batch.');
      setDetailModalOpen(false);
    } finally {
      setLoadingDetail(false);
    }
  };

  // Pagination for Pending
  const totalPendingCount = pendingItems.length;
  const totalPendingPages = Math.ceil(totalPendingCount / pendingLimit) || 1;
  const paginatedPendingItems = useMemo(() => {
    const start = (pendingPage - 1) * pendingLimit;
    return pendingItems.slice(start, start + pendingLimit);
  }, [pendingItems, pendingPage, pendingLimit]);

  const startPendingItem =
    totalPendingCount === 0 ? 0 : (pendingPage - 1) * pendingLimit + 1;
  const endPendingItem = Math.min(pendingPage * pendingLimit, totalPendingCount);

  // Filter & Pagination for Batches
  const filteredBatches = useMemo(() => {
    if (!debouncedSearch) return batches;
    const lower = debouncedSearch.toLowerCase();
    return batches.filter(
      (b) =>
        b.batchNo.toLowerCase().includes(lower) ||
        (b.journalNo && b.journalNo.toLowerCase().includes(lower)) ||
        b.bankName.toLowerCase().includes(lower),
    );
  }, [batches, debouncedSearch]);

  const totalBatchCount = filteredBatches.length;
  const totalBatchPages = Math.ceil(totalBatchCount / batchLimit) || 1;
  const paginatedBatches = useMemo(() => {
    const start = (batchPage - 1) * batchLimit;
    return filteredBatches.slice(start, start + batchLimit);
  }, [filteredBatches, batchPage, batchLimit]);

  const startBatchItem =
    totalBatchCount === 0 ? 0 : (batchPage - 1) * batchLimit + 1;
  const endBatchItem = Math.min(batchPage * batchLimit, totalBatchCount);

  return (
    <div className="p-6 space-y-6 max-w-full">
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
              <span className="p-2 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400">
                <CreditCard className="w-6 h-6" />
              </span>
              Pembayaran Kompensasi &amp; Hak Kru Operasional
            </h1>
            <Badge
              variant="outline"
              className="font-mono text-xs border-purple-500/50 text-purple-700 dark:text-purple-300 bg-purple-50/50"
            >
              Payroll Kru &amp; Premi Ritase
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Rekapitulasi snapshot hak kompensasi kru per SPJ (Beban 53101-53104)
            dan eksekusi pembayaran transfer bank korporat sesuai unit usaha
            (Bank BCA Wisata 11122 / BCA AKAP 11121).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            onClick={openPaymentModal}
            disabled={selectedIds.length === 0}
            size="sm"
            className="gap-1.5 font-semibold text-xs h-8.5 shadow-2xs bg-purple-600 hover:bg-purple-700 text-white disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            Bayarkan Hak Kru via Bank ({selectedIds.length})
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={loadData}
            disabled={loading}
            className="text-xs h-8.5 gap-1.5"
            title="Muat ulang seluruh data"
          >
            <RotateCcw
              className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
            />
            Refresh Data
          </Button>
        </div>
      </div>

      {/* METRIC CARDS HEADER */}
      <CrewSettlementMetrics
        loading={loading}
        pendingData={pendingData}
        batchCount={batches.length}
      />

      {/* BANNER SOP KOMPENSASI KRU */}
      <details className="group rounded-xl border border-purple-200/70 bg-purple-50/50 text-xs text-purple-950 shadow-2xs dark:border-purple-900/40 dark:bg-purple-950/20 dark:text-purple-200">
        <summary className="flex cursor-pointer list-none items-center gap-3 p-3.5 [&::-webkit-details-marker]:hidden">
          <span className="rounded-md bg-purple-500/10 p-1 text-purple-600 dark:text-purple-400">
            <Info className="h-4 w-4" />
          </span>
          <span className="flex-1 font-bold text-sm">
            Tata Kelola Kompensasi &amp; Hak Kru (Payroll Operasional)
          </span>
          <span className="text-[11px] text-purple-700 dark:text-purple-300">
            Lihat panduan
          </span>
          <ChevronRight className="h-4 w-4 shrink-0 transition-transform group-open:rotate-90" />
        </summary>
        <div className="space-y-1 border-t border-purple-200/70 px-4 pb-4 pt-3 leading-relaxed dark:border-purple-900/40">
          <p className="leading-relaxed">
            Kompensasi kru supir dan kondektur (Premi Ritase `53102`, Uang Perpal
            `53101`, Komisi Kargo `53104`, dan Bonus Full Seat `53103`) dikelola
            secara transparan dan{' '}
            <strong>
              tidak boleh dipotongkan sepihak dari setoran kas penumpang
            </strong>{' '}
            (Prinsip Anti-Netting). Pencairan dapat dieksekusi via transfer bank
            korporat secara batch sesuai unit usaha armada (BCA Wisata `11122` /
            BCA AKAP `11121`) yang otomatis membukukan pengeluaran di Buku Besar GL
            serta menerbitkan bukti transfer resmi WhatsApp.
          </p>
        </div>
      </details>

      {/* STICKY SELECTION BANNER */}
      {selectedIds.length > 0 && (
        <div className="p-3.5 bg-purple-600 text-white rounded-xl shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center gap-2 text-xs">
            <CheckCircle2 className="w-4 h-4 text-purple-200 shrink-0" />
            <span>
              <strong>{selectedIds.length} pos hak kru</strong> dipilih dari{' '}
              <strong>{selectedCrewCount} personil kru</strong>. Total Transfer:{' '}
              <span className="font-mono font-bold text-sm underline ml-1">
                {formatRupiah(selectedTotalAmount)}
              </span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setSelectedIds([])}
              className="h-7 text-xs bg-purple-700 hover:bg-purple-800 text-white border-0"
            >
              Batal Pilih
            </Button>
            <Button
              size="sm"
              onClick={openPaymentModal}
              className="h-7 text-xs font-bold bg-white text-purple-900 hover:bg-purple-50 shadow-xs"
            >
              Lanjutkan Transfer via Bank ➔
            </Button>
          </div>
        </div>
      )}

      {/* TABS CONTAINER & FILTER BAR */}
      <div className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md p-4 rounded-xl border border-slate-200/80 dark:border-white/10 shadow-xs space-y-4">
        <CrewSettlementFilterBar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          pendingCount={pendingItems.length}
          crewGroupedCount={pendingData?.byCrew?.length || 0}
          batchesCount={batches.length}
          searchInput={searchInput}
          setSearchInput={setSearchInput}
          categoryFilter={categoryFilter}
          setCategoryFilter={setCategoryFilter}
          crewFilter={crewFilter}
          setCrewFilter={setCrewFilter}
          byCrew={pendingData?.byCrew}
          isFilterActive={isFilterActive}
          onResetFilters={handleResetFilters}
          dateFrom={dateFrom}
          setDateFrom={setDateFrom}
          dateTo={dateTo}
          setDateTo={setDateTo}
          sortDirection={sortDirection}
          setSortDirection={setSortDirection}
          setPendingPage={setPendingPage}
          setBatchPage={setBatchPage}
          totalPendingCount={totalPendingCount}
        />

        {/* TAB 1: DAFTAR HAK KRU SIAP BAYAR */}
        {activeTab === 'pending' && (
          <PendingTab
            loading={loading}
            paginatedPendingItems={paginatedPendingItems}
            selectedIds={selectedIds}
            allSelected={allSelected}
            onToggleSelectAll={toggleSelectAll}
            onToggleSelectItem={toggleSelectItem}
            isFilterActive={isFilterActive}
            onResetFilters={handleResetFilters}
            pendingLimit={pendingLimit}
            setPendingLimit={setPendingLimit}
            pendingPage={pendingPage}
            setPendingPage={setPendingPage}
            totalPendingPages={totalPendingPages}
            startPendingItem={startPendingItem}
            endPendingItem={endPendingItem}
            totalPendingCount={totalPendingCount}
          />
        )}

        {/* TAB 2: RINGKASAN PER PERSONIL KRU */}
        {activeTab === 'grouped' && (
          <GroupedTab
            byCrew={pendingData?.byCrew}
            onSelectAllForCrew={selectAllForCrew}
          />
        )}

        {/* TAB 3: RIWAYAT BATCH TRANSFER BANK */}
        {activeTab === 'batches' && (
          <BatchesTab
            loading={loading}
            filteredBatches={filteredBatches}
            paginatedBatches={paginatedBatches}
            dateFrom={dateFrom}
            setDateFrom={setDateFrom}
            dateTo={dateTo}
            setDateTo={setDateTo}
            sortDirection={sortDirection}
            setSortDirection={setSortDirection}
            onResetDateFilters={resetDateFilters}
            debouncedSearch={debouncedSearch}
            batchLimit={batchLimit}
            setBatchLimit={setBatchLimit}
            batchPage={batchPage}
            setBatchPage={setBatchPage}
            totalBatchPages={totalBatchPages}
            startBatchItem={startBatchItem}
            endBatchItem={endBatchItem}
            totalBatchCount={totalBatchCount}
            onOpenBatchDetail={handleOpenBatchDetail}
          />
        )}
      </div>

      {/* MODAL 1: EKSEKUSI TRANSFER BANK BATCH */}
      <CrewPaymentModal
        open={paymentModalOpen}
        onOpenChange={setPaymentModalOpen}
        selectedIds={selectedIds}
        selectedCrewCount={selectedCrewCount}
        selectedTotalAmount={selectedTotalAmount}
        selectedCrewBreakdown={selectedCrewBreakdown}
        bankAccounts={bankAccounts}
        cashAccounts={cashAccounts}
        selectedBankId={selectedBankId}
        setSelectedBankId={setSelectedBankId}
        adminFee={adminFee}
        setAdminFee={setAdminFee}
        paymentDate={paymentDate}
        setPaymentDate={setPaymentDate}
        referenceNumber={referenceNumber}
        setReferenceNumber={setReferenceNumber}
        paymentNotes={paymentNotes}
        setPaymentNotes={setPaymentNotes}
        submitting={submitting}
        onExecutePayment={handleExecutePayment}
      />

      {/* MODAL 2: DETAIL BATCH & SALIN TEMPLATE WHATSAPP */}
      <CrewBatchDetailModal
        open={detailModalOpen}
        onOpenChange={setDetailModalOpen}
        loadingDetail={loadingDetail}
        batchDetail={selectedBatchDetail}
      />
    </div>
  );
}
