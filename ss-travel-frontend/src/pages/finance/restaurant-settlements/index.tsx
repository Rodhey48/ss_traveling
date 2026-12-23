import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CashBankService } from '@/services/cash-bank.service';
import { RestaurantSettlementService } from '@/services/restaurant-settlement.service';
import type {
  BankAccount,
  CashAccount,
  Restaurant,
  RestaurantSettlementBatch,
  SpjMealRecord,
} from '@/types';
import { Building2, FileText, RefreshCw, UtensilsCrossed } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { BatchDetailModal } from './components/batch-detail-modal';
import { BatchesTab } from './components/batches-tab';
import { BulkTransferModal } from './components/bulk-transfer-modal';
import { PendingMealsTab } from './components/pending-meals-tab';
import { RestaurantsTab } from './components/restaurants-tab';

export default function RestaurantSettlementsPage() {
  const [searchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState<
    'pending' | 'batches' | 'restaurants'
  >(
    tabParam === 'batches'
      ? 'batches'
      : tabParam === 'restaurants'
        ? 'restaurants'
        : 'pending',
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (
      tabParam === 'batches' ||
      tabParam === 'restaurants' ||
      tabParam === 'pending'
    ) {
      setActiveTab(tabParam);
    }
  }, [tabParam]);

  // Data states
  const [pendingRecords, setPendingRecords] = useState<SpjMealRecord[]>([]);
  const [batches, setBatches] = useState<RestaurantSettlementBatch[]>([]);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [cashAccounts, setCashAccounts] = useState<CashAccount[]>([]);

  // Filter states
  const [restaurantFilter, setRestaurantFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortDirection, setSortDirection] = useState<'ASC' | 'DESC'>('DESC');

  // Selection states
  const [selectedRecordIds, setSelectedRecordIds] = useState<string[]>([]);

  // Modal Bulk Transfer states
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [batchPaymentDate, setBatchPaymentDate] = useState(
    new Date().toISOString().split('T')[0],
  );
  const [batchBankAccountId, setBatchBankAccountId] = useState('');
  const [batchAdminFee, setBatchAdminFee] = useState<number>(0);
  const [batchRefNumber, setBatchRefNumber] = useState('');
  const [batchNotes, setBatchNotes] = useState('');
  const [batchSubmitting, setBatchSubmitting] = useState(false);

  // Modal Batch Detail & WA states
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedBatchDetail, setSelectedBatchDetail] =
    useState<RestaurantSettlementBatch | null>(null);
  const [copiedWA, setCopiedWA] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [pendingRes, batchRes, restsRes, banksRes, cashRes] =
        await Promise.all([
          RestaurantSettlementService.getPendingRecords({
            restaurantId:
              restaurantFilter === 'ALL' ? undefined : restaurantFilter,
            search: searchQuery || undefined,
            dateFrom: dateFrom || undefined,
            dateTo: dateTo || undefined,
            sortDirection,
          }),
          RestaurantSettlementService.getBatches({
            dateFrom: dateFrom || undefined,
            dateTo: dateTo || undefined,
            sortDirection,
          }),
          RestaurantSettlementService.getRestaurants(),
          CashBankService.findAllBankAccounts(),
          CashBankService.findAllCashAccounts({ includeInactive: false }),
        ]);

      setPendingRecords(pendingRes || []);
      setBatches(batchRes || []);
      setRestaurants(restsRes || []);

      const banks = (banksRes.data || []).filter(
        (b: BankAccount) => b.isActive,
      );
      const cash = (cashRes.data || []).filter((c: CashAccount) => c.isActive);
      setBankAccounts(banks);
      setCashAccounts(cash);

      // Default payment bank: prefer BCA Ops AKAP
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
    } catch {
      toast.error('Gagal memuat data tagihan restoran mitra.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [restaurantFilter, searchQuery, dateFrom, dateTo, sortDirection]);

  const isFilterActive =
    restaurantFilter !== 'ALL' ||
    searchQuery.trim() !== '' ||
    dateFrom !== '' ||
    dateTo !== '' ||
    sortDirection !== 'DESC';

  const resetDateFilters = () => {
    setDateFrom('');
    setDateTo('');
    setSortDirection('DESC');
  };

  const handleResetFilters = () => {
    setRestaurantFilter('ALL');
    setSearchQuery('');
    resetDateFilters();
  };

  const selectedRecords = pendingRecords.filter((r) =>
    selectedRecordIds.includes(r.id),
  );
  const selectedTotalAmount = selectedRecords.reduce(
    (acc, r) => acc + Number(r.totalAmount || 0),
    0,
  );
  const selectedTotalCoupons = selectedRecords.reduce(
    (acc, r) => acc + (r.actualPax || 0),
    0,
  );

  const toggleSelectRecord = (id: string) => {
    const record = pendingRecords.find((r) => r.id === id);
    if (!record) return;

    if (selectedRecordIds.includes(id)) {
      setSelectedRecordIds((prev) => prev.filter((item) => item !== id));
      return;
    }

    // Periksa apakah sudah ada record terpilih dari restoran lain
    if (selectedRecords.length > 0) {
      const activeRestId = selectedRecords[0].restaurantId;
      const activeRestName =
        selectedRecords[0].restaurant?.name || 'Restoran Terpilih';
      if (record.restaurantId !== activeRestId) {
        toast.warning(
          `Pembayaran gelondongan hanya dapat dilakukan ke satu restoran per batch. Anda sedang memilih tagihan ${activeRestName}. Kosongkan pilihan terlebih dahulu atau filter per restoran.`,
        );
        return;
      }
    }

    setSelectedRecordIds((prev) => [...prev, id]);
  };

  const selectAllPending = () => {
    if (
      selectedRecordIds.length === pendingRecords.length &&
      pendingRecords.length > 0
    ) {
      setSelectedRecordIds([]);
      return;
    }

    // Jika filter ALL dan terdapat beberapa restoran dalam pendingRecords
    const uniqueRestIds = Array.from(
      new Set(pendingRecords.map((r) => r.restaurantId)),
    );
    if (restaurantFilter === 'ALL' && uniqueRestIds.length > 1) {
      const firstRestId = pendingRecords[0].restaurantId;
      const firstRestName =
        pendingRecords[0].restaurant?.name || 'Restoran';
      const firstRestIds = pendingRecords
        .filter((r) => r.restaurantId === firstRestId)
        .map((r) => r.id);
      setSelectedRecordIds(firstRestIds);
      toast.info(
        `Memilih seluruh tagihan (${firstRestIds.length} SPJ) untuk ${firstRestName}. Untuk membayar restoran lain, silakan filter per restoran atau bayar terpisah.`,
      );
      return;
    }

    setSelectedRecordIds(pendingRecords.map((r) => r.id));
  };

  // Target restaurant for the selected batch
  const targetRestaurant =
    selectedRecords[0]?.restaurant ||
    (restaurantFilter !== 'ALL'
      ? restaurants.find((rm) => rm.id === restaurantFilter)
      : undefined);

  const handleExecuteBulkPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedRecordIds.length === 0) {
      toast.error('Pilih minimal satu SPJ untuk dibayar gelondongan.');
      return;
    }

    const distinctRestaurants = Array.from(
      new Set(selectedRecords.map((r) => r.restaurantId)),
    );
    if (distinctRestaurants.length > 1) {
      toast.error(
        'Seluruh SPJ yang dipilih harus berasal dari restoran mitra yang sama.',
      );
      return;
    }

    if (!batchBankAccountId) {
      toast.error('Pilih rekening bank kantor sumber pembayaran.');
      return;
    }

    setBatchSubmitting(true);
    try {
      const firstRecord = selectedRecords[0];
      const restaurantId = firstRecord ? firstRecord.restaurantId : '';

      const res = await RestaurantSettlementService.createBatch({
        restaurantId,
        spjMealRecordIds: selectedRecordIds,
        paymentDate: batchPaymentDate,
        bankAccountId: batchBankAccountId,
        referenceNumber: batchRefNumber,
        notes: batchNotes,
        adminFee: batchAdminFee > 0 ? batchAdminFee : undefined,
      });

      toast.success(
        `Pembayaran gelondongan ${res.batchNo} berhasil dieksekusi! Jurnal pelunasan utang 21101 otomatis terposting.`,
      );
      setBatchModalOpen(false);
      setSelectedRecordIds([]);
      setBatchRefNumber('');
      setBatchNotes('');
      setBatchAdminFee(0);
      loadData();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      const msg = error.response?.data?.message || '';
      if (msg.includes('sudah pernah diposting')) {
        toast.info(
          'Transaksi telah tercatat di pembukuan. Memperbarui status tagihan...',
        );
        setBatchModalOpen(false);
        setSelectedRecordIds([]);
        loadData();
      } else {
        toast.error(msg || 'Gagal memproses pembayaran gelondongan restoran.');
      }
    } finally {
      setBatchSubmitting(false);
    }
  };

  const openBatchDetail = async (batchId: string) => {
    try {
      const detail = await RestaurantSettlementService.getBatchDetail(batchId);
      setSelectedBatchDetail(detail);
      setDetailModalOpen(true);
      setCopiedWA(false);
    } catch {
      toast.error('Gagal mengambil rincian batch restoran.');
    }
  };

  const copyToClipboard = (text?: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedWA(true);
    toast.success('Rincian format WhatsApp berhasil disalin ke clipboard!');
    setTimeout(() => setCopiedWA(false), 3000);
  };

  return (
    <div className="p-6 space-y-6 max-w-full">
      {/* Header Halaman */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
              <span className="p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                <UtensilsCrossed className="w-6 h-6" />
              </span>
              Tagihan Restoran Servis Makan Penumpang
            </h1>
            <Badge
              variant="outline"
              className="font-mono text-xs border-amber-500/50 text-amber-700 dark:text-amber-300 bg-amber-50/50"
            >
              Mitra Rumah Makan Jalur AKAP
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Rekapitulasi snapshot kewajiban servis makan kupon penumpang atas SPJ
            bus (Beban 51102) dan eksekusi transfer bank gelondongan (Pelunasan
            Utang 21101).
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
        onValueChange={(val) =>
          setActiveTab(val as 'pending' | 'batches' | 'restaurants')
        }
        className="space-y-4"
      >
        <TabsList className="bg-muted/60 p-1 border border-border/60">
          <TabsTrigger
            value="pending"
            className="text-xs font-semibold gap-1.5"
          >
            <UtensilsCrossed className="w-3.5 h-3.5" />
            Tagihan Siap Bayar Gelondongan ({pendingRecords.length} SPJ)
          </TabsTrigger>
          <TabsTrigger
            value="batches"
            className="text-xs font-semibold gap-1.5"
          >
            <FileText className="w-3.5 h-3.5" />
            Riwayat Pembayaran Gelondongan ({batches.length} Batch)
          </TabsTrigger>
          <TabsTrigger
            value="restaurants"
            className="text-xs font-semibold gap-1.5"
          >
            <Building2 className="w-3.5 h-3.5" />
            Daftar Restoran Mitra Resmi ({restaurants.length} Restoran)
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: TAGIHAN SIAP BAYAR GELONDONGAN (OUTSTANDING SPJ) */}
        <TabsContent value="pending" className="space-y-4">
          <PendingMealsTab
            loading={loading}
            pendingRecords={pendingRecords}
            restaurants={restaurants}
            restaurantFilter={restaurantFilter}
            setRestaurantFilter={setRestaurantFilter}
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
            selectedRecordIds={selectedRecordIds}
            onToggleSelectRecord={toggleSelectRecord}
            onSelectAllPending={selectAllPending}
            targetRestaurant={targetRestaurant}
            selectedTotalAmount={selectedTotalAmount}
            selectedTotalCoupons={selectedTotalCoupons}
            onOpenBatchModal={() => setBatchModalOpen(true)}
            onClearSelection={() => setSelectedRecordIds([])}
          />
        </TabsContent>

        {/* TAB 2: RIWAYAT PEMBAYARAN GELONDONGAN (BATCHES) */}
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

        {/* TAB 3: DAFTAR RESTORAN MITRA RESMI */}
        <TabsContent value="restaurants" className="space-y-4">
          <RestaurantsTab restaurants={restaurants} />
        </TabsContent>
      </Tabs>

      {/* MODAL 1: EKSEKUSI PEMBAYARAN RESTORAN (BULK TRANSFER) */}
      <BulkTransferModal
        open={batchModalOpen}
        onOpenChange={setBatchModalOpen}
        selectedRecordCount={selectedRecordIds.length}
        selectedTotalCoupons={selectedTotalCoupons}
        selectedTotalAmount={selectedTotalAmount}
        targetRestaurant={targetRestaurant}
        batchPaymentDate={batchPaymentDate}
        setBatchPaymentDate={setBatchPaymentDate}
        batchBankAccountId={batchBankAccountId}
        setBatchBankAccountId={setBatchBankAccountId}
        batchAdminFee={batchAdminFee}
        setBatchAdminFee={setBatchAdminFee}
        batchRefNumber={batchRefNumber}
        setBatchRefNumber={setBatchRefNumber}
        batchNotes={batchNotes}
        setBatchNotes={setBatchNotes}
        batchSubmitting={batchSubmitting}
        bankAccounts={bankAccounts}
        cashAccounts={cashAccounts}
        onSubmit={handleExecuteBulkPayment}
      />

      {/* MODAL 2: RINCIAN BATCH & SALIN FORMAT WHATSAPP */}
      <BatchDetailModal
        open={detailModalOpen}
        onOpenChange={setDetailModalOpen}
        selectedBatchDetail={selectedBatchDetail}
        onCopyWA={copyToClipboard}
        copiedWA={copiedWA}
      />
    </div>
  );
}
