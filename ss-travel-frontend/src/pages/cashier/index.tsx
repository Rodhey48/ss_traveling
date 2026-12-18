import ConfirmDialog from '@/components/shared/confirm-dialog';
import Heading from '@/components/shared/heading';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CashierService } from '@/services/cashier.service';
import type {
  CrewCashDiscrepancy,
  CrewCashSettlement,
  SettlementSummary,
} from '@/types';
import {
  CheckCircle2,
  Receipt,
  RotateCcw,
  Scale,
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { AntiNettingBanner } from './components/anti-netting-banner';
import { CashierFilterBar } from './components/cashier-filter-bar';
import { CashierMetrics } from './components/cashier-metrics';
import { CashierSettlementModal } from './components/CashierSettlementModal';
import { CashReceiptVoucherModal } from './components/CashReceiptVoucherModal';
import { CreateDiscrepancyModal } from './components/CreateDiscrepancyModal';
import { DiscrepanciesTab } from './components/discrepancies-tab';
import { DiscrepancyResolutionModal } from './components/DiscrepancyResolutionModal';
import { PendingSpjsTab } from './components/pending-spjs-tab';
import { SettlementsTab } from './components/settlements-tab';

export default function CashierPage() {
  const [activeTab, setActiveTab] = useState<
    'pending' | 'settled' | 'discrepancies'
  >('pending');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortDirection, setSortDirection] = useState<'ASC' | 'DESC'>('DESC');
  const [loading, setLoading] = useState(false);

  // Pagination states
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  // Data states
  const [pendingSpjs, setPendingSpjs] = useState<any[]>([]);
  const [totalPendingCount, setTotalPendingCount] = useState(0);

  const [settlements, setSettlements] = useState<CrewCashSettlement[]>([]);
  const [totalSettlementsCount, setTotalSettlementsCount] = useState(0);

  const [discrepancies, setDiscrepancies] = useState<CrewCashDiscrepancy[]>([]);
  const [totalDiscrepanciesCount, setTotalDiscrepanciesCount] = useState(0);

  // Modals state
  const [selectedSpjId, setSelectedSpjId] = useState<string | null>(null);
  const [isSettlementModalOpen, setIsSettlementModalOpen] = useState(false);

  const [selectedDiscrepancy, setSelectedDiscrepancy] =
    useState<CrewCashDiscrepancy | null>(null);
  const [isResolutionModalOpen, setIsResolutionModalOpen] = useState(false);

  const [selectedVoucherSettlement, setSelectedVoucherSettlement] =
    useState<CrewCashSettlement | null>(null);
  const [isVoucherModalOpen, setIsVoucherModalOpen] = useState(false);

  const [discrepancySummary, setDiscrepancySummary] =
    useState<SettlementSummary | null>(null);
  const [isCreateDiscrepancyModalOpen, setIsCreateDiscrepancyModalOpen] =
    useState(false);

  // Confirm Dialog State (Zero Native Alert)
  const [isConfirmLoading, setIsConfirmLoading] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    title: string;
    description: string;
    variant: 'danger' | 'warning' | 'info' | 'primary';
    confirmText?: string;
    onConfirm: () => void | Promise<void>;
  }>({
    open: false,
    title: '',
    description: '',
    variant: 'primary',
    onConfirm: () => {},
  });

  // Debounced search (300ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [resPending, resSettlements, resDiscrepancies] = await Promise.all([
        CashierService.getPendingSpjs({
          search: debouncedSearch || undefined,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
          sortDirection,
          page: activeTab === 'pending' ? page : 1,
          limit: activeTab === 'pending' ? limit : 50,
        }),
        CashierService.getSettlements({
          search: debouncedSearch || undefined,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
          sortDirection,
          page: activeTab === 'settled' ? page : 1,
          limit: activeTab === 'settled' ? limit : 50,
        }),
        CashierService.getDiscrepancies({
          search: debouncedSearch || undefined,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
          sortDirection,
          page: activeTab === 'discrepancies' ? page : 1,
          limit: activeTab === 'discrepancies' ? limit : 50,
        }),
      ]);
      setPendingSpjs(resPending.items || []);
      setTotalPendingCount(resPending.total || 0);

      setSettlements(resSettlements.items || []);
      setTotalSettlementsCount(resSettlements.total || 0);

      setDiscrepancies(resDiscrepancies.items || []);
      setTotalDiscrepanciesCount(resDiscrepancies.total || 0);
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } }; message?: string };
      toast.error(
        'Gagal mengambil data meja kasir: ' +
          (error.response?.data?.message || error.message),
      );
    } finally {
      setLoading(false);
    }
  }, [
    debouncedSearch,
    startDate,
    endDate,
    sortDirection,
    activeTab,
    page,
    limit,
  ]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setDebouncedSearch(searchInput.trim());
    setPage(1);
  };

  const handleResetSearch = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setPage(1);
  };

  const handleResetDateFilters = () => {
    setStartDate('');
    setEndDate('');
    setSortDirection('DESC');
    setPage(1);
  };

  // Metrik Ringkasan KPI Header
  const totalPending = totalPendingCount;
  const totalDiscrepancies = useMemo(
    () =>
      discrepancies.filter(
        (d) => d.resolutionStatus === 'PENDING_INVESTIGATION',
      ).length,
    [discrepancies],
  );
  const totalSettled = totalSettlementsCount;
  const totalBkmToday = useMemo(
    () =>
      settlements
        .filter((s) => s.status === 'VERIFIED')
        .reduce((acc, s) => acc + (Number(s.totalCashReceived) || 0), 0),
    [settlements],
  );

  // Pagination metrics for current active tab
  const currentTotal =
    activeTab === 'pending'
      ? totalPendingCount
      : activeTab === 'settled'
        ? totalSettlementsCount
        : totalDiscrepanciesCount;

  const totalPages = Math.ceil(currentTotal / limit) || 1;
  const startItem = currentTotal === 0 ? 0 : (page - 1) * limit + 1;
  const endItem = Math.min(page * limit, currentTotal);

  const handleUnblockPeriodClosing = (settlementId: string) => {
    setConfirmDialog({
      open: true,
      title: 'Unblock Tutup Buku Bulanan (Akun 11999)',
      description:
        'Apakah Anda yakin ingin memposting selisih kasir ini ke akun penampung 11999 Selisih Kas Operasional Sementara? Hal ini memastikan tutup buku bulanan tidak terblokir sembari investigasi Finance Manager tetap berjalan.',
      variant: 'warning',
      confirmText: 'Posting ke Akun 11999',
      onConfirm: async () => {
        setIsConfirmLoading(true);
        try {
          await CashierService.unblockPeriodClosing(settlementId);
          toast.success(
            'Akun penampung 11999 berhasil diposting, tutup buku bulanan tidak terblokir!',
          );
          setConfirmDialog((prev) => ({ ...prev, open: false }));
          fetchData();
        } catch (err: unknown) {
          const error = err as { response?: { data?: { message?: string } }; message?: string };
          toast.error(
            'Gagal unblock tutup buku: ' +
              (error.response?.data?.message || error.message),
          );
        } finally {
          setIsConfirmLoading(false);
        }
      },
    });
  };

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <Heading
          title="Meja Kasir Pool & Settlement Kas Kru"
          description="Rekonsiliasi fisik Dua Kantong Kas Kru (Anti-Netting), penerbitan voucher BKM/BKK, dan pusat investigasi selisih kasir."
        />
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchData}
            disabled={loading}
            className="text-xs h-8.5 gap-1.5"
          >
            <RotateCcw
              className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
            />
            Refresh Data
          </Button>
        </div>
      </div>

      {/* METRIC CARDS HEADER */}
      <CashierMetrics
        loading={loading}
        hasInitialData={pendingSpjs.length > 0 || settlements.length > 0}
        totalPending={totalPending}
        totalDiscrepancies={totalDiscrepancies}
        totalSettled={totalSettled}
        totalBkmToday={totalBkmToday}
      />

      {/* Prinsip edukasi dapat dibuka saat dibutuhkan agar ruang halaman tetap lega. */}
      <AntiNettingBanner />

      {/* TABS NAVIGATION */}
      <div className="flex flex-wrap border-b border-slate-200/80 dark:border-white/10 gap-2 sm:gap-4 text-xs font-semibold">
        <button
          onClick={() => {
            setActiveTab('pending');
            setPage(1);
          }}
          className={`pb-3 px-2 border-b-2 flex items-center gap-2 transition-all ${
            activeTab === 'pending'
              ? 'border-emerald-600 text-emerald-700 dark:text-emerald-400'
              : 'border-transparent text-muted-foreground hover:text-foreground cursor-pointer'
          }`}
        >
          <Receipt className="h-4 w-4" />
          SPJ Siap Rekonsiliasi Pool
          {totalPending > 0 && (
            <Badge className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 text-[10px] ml-1">
              {totalPending}
            </Badge>
          )}
        </button>

        <button
          onClick={() => {
            setActiveTab('settled');
            setPage(1);
          }}
          className={`pb-3 px-2 border-b-2 flex items-center gap-2 transition-all ${
            activeTab === 'settled'
              ? 'border-emerald-600 text-emerald-700 dark:text-emerald-400'
              : 'border-transparent text-muted-foreground hover:text-foreground cursor-pointer'
          }`}
        >
          <CheckCircle2 className="h-4 w-4" />
          Riwayat Dokumen Settlement ({totalSettlementsCount})
        </button>

        <button
          onClick={() => {
            setActiveTab('discrepancies');
            setPage(1);
          }}
          className={`pb-3 px-2 border-b-2 flex items-center gap-2 transition-all ${
            activeTab === 'discrepancies'
              ? 'border-rose-600 text-rose-700 dark:text-rose-400'
              : 'border-transparent text-muted-foreground hover:text-foreground cursor-pointer'
          }`}
        >
          <Scale className="h-4 w-4 text-rose-600 dark:text-rose-400" />
          Pusat Investigasi Selisih (FM Hub)
          {totalDiscrepancies > 0 && (
            <Badge className="bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-500/20 text-[10px] ml-1">
              {totalDiscrepancies} Butuh Putusan
            </Badge>
          )}
        </button>
      </div>

      {/* FILTER SEARCH BAR */}
      <CashierFilterBar
        activeTab={activeTab}
        searchInput={searchInput}
        setSearchInput={setSearchInput}
        debouncedSearch={debouncedSearch}
        handleSearchSubmit={handleSearchSubmit}
        handleResetSearch={handleResetSearch}
        startDate={startDate}
        setStartDate={setStartDate}
        endDate={endDate}
        setEndDate={setEndDate}
        sortDirection={sortDirection}
        setSortDirection={setSortDirection}
        handleResetDateFilters={handleResetDateFilters}
        startItem={startItem}
        endItem={endItem}
        currentTotal={currentTotal}
      />

      {/* TAB 1: SPJ SIAP REKONSILIASI KAS */}
      {activeTab === 'pending' && (
        <PendingSpjsTab
          loading={loading}
          pendingSpjs={pendingSpjs}
          limit={limit}
          setLimit={setLimit}
          page={page}
          setPage={setPage}
          totalPages={totalPages}
          debouncedSearch={debouncedSearch}
          handleResetSearch={handleResetSearch}
          onOpenSettlement={(spjId) => {
            setSelectedSpjId(spjId);
            setIsSettlementModalOpen(true);
          }}
        />
      )}

      {/* TAB 2: RIWAYAT DOKUMEN SETTLEMENT */}
      {activeTab === 'settled' && (
        <SettlementsTab
          loading={loading}
          settlements={settlements}
          limit={limit}
          setLimit={setLimit}
          page={page}
          setPage={setPage}
          totalPages={totalPages}
          debouncedSearch={debouncedSearch}
          handleResetSearch={handleResetSearch}
          onUnblockPeriodClosing={handleUnblockPeriodClosing}
          onPrintVoucher={(s) => {
            setSelectedVoucherSettlement(s);
            setIsVoucherModalOpen(true);
          }}
        />
      )}

      {/* TAB 3: PUSAT INVESTIGASI SELISIH (FINANCE MANAGER HUB) */}
      {activeTab === 'discrepancies' && (
        <DiscrepanciesTab
          loading={loading}
          discrepancies={discrepancies}
          limit={limit}
          setLimit={setLimit}
          page={page}
          setPage={setPage}
          totalPages={totalPages}
          debouncedSearch={debouncedSearch}
          handleResetSearch={handleResetSearch}
          onOpenResolution={(d) => {
            setSelectedDiscrepancy(d);
            setIsResolutionModalOpen(true);
          }}
        />
      )}

      {/* MODAL 1: REKONSILIASI KASIR POOL */}
      {selectedSpjId && (
        <CashierSettlementModal
          isOpen={isSettlementModalOpen}
          onClose={() => {
            setIsSettlementModalOpen(false);
            setSelectedSpjId(null);
          }}
          spjId={selectedSpjId}
          onSuccess={fetchData}
          onOpenDiscrepancyModal={(sum) => {
            setIsSettlementModalOpen(false);
            setDiscrepancySummary(sum);
            setIsCreateDiscrepancyModalOpen(true);
          }}
        />
      )}

      {/* MODAL 2: RESOLUSI KEPUTUSAN FINANCE MANAGER */}
      {selectedDiscrepancy && (
        <DiscrepancyResolutionModal
          isOpen={isResolutionModalOpen}
          onClose={() => {
            setIsResolutionModalOpen(false);
            setSelectedDiscrepancy(null);
          }}
          discrepancy={selectedDiscrepancy}
          onSuccess={fetchData}
        />
      )}

      {/* MODAL 3: CETAK VOUCHER RESMI BKM / BKK */}
      {selectedVoucherSettlement && (
        <CashReceiptVoucherModal
          isOpen={isVoucherModalOpen}
          onClose={() => {
            setIsVoucherModalOpen(false);
            setSelectedVoucherSettlement(null);
          }}
          settlement={selectedVoucherSettlement}
        />
      )}

      {/* MODAL 4: CATAT TEMUAN SELISIH BARU */}
      {discrepancySummary && (
        <CreateDiscrepancyModal
          isOpen={isCreateDiscrepancyModalOpen}
          onClose={() => {
            setIsCreateDiscrepancyModalOpen(false);
            setDiscrepancySummary(null);
          }}
          summary={discrepancySummary}
          onSuccess={fetchData}
        />
      )}

      {/* REUSABLE CONFIRM DIALOG */}
      <ConfirmDialog
        open={confirmDialog.open}
        onOpenChange={(open) => setConfirmDialog((prev) => ({ ...prev, open }))}
        title={confirmDialog.title}
        description={confirmDialog.description}
        variant={confirmDialog.variant}
        confirmText={confirmDialog.confirmText}
        onConfirm={confirmDialog.onConfirm}
        isLoading={isConfirmLoading}
      />
    </div>
  );
}
