import Heading from '@/components/shared/heading';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { usePermission } from '@/hooks/use-permission';
import { JournalService } from '@/services/journal.service';
import { OrganizationService } from '@/services/organization.service';
import type {
  BusinessUnit,
  JournalEntry,
  JournalSourceType,
  JournalStatus,
} from '@/types';
import { Calendar, Layers, Plus } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import CreateJournalModal from './components/create-journal-modal';
import JournalDetailModal from './components/journal-detail-modal';
import { JournalFilterBar } from './components/journal-filter-bar';
import { JournalMetrics } from './components/journal-metrics';
import { JournalSopBanner } from './components/journal-sop-banner';
import { JournalTable } from './components/journal-table';
import ReverseJournalModal from './components/reverse-journal-modal';
import { getCurrentMonthRange } from './utils';

export default function JournalsPage() {
  const { isCreate, isUpdate } = usePermission();

  // Range default: Bulan berjalan
  const defaultRange = useMemo(() => getCurrentMonthRange(), []);

  // Data State
  const [journals, setJournals] = useState<JournalEntry[]>([]);
  const [businessUnits, setBusinessUnits] = useState<BusinessUnit[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(15);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [showGuide, setShowGuide] = useState(true);

  // Sorting State
  const [sortBy, setSortBy] = useState<'journalDate' | 'createdAt'>(
    'journalDate',
  );
  const [sortOrder, setSortOrder] = useState<'ASC' | 'DESC'>('DESC');

  // Filters State (Default: Bulan & Tahun Berjalan)
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [sourceTypeFilter, setSourceTypeFilter] = useState<string>('ALL');
  const [businessUnitFilter, setBusinessUnitFilter] = useState<string>('ALL');
  const [startDate, setStartDate] = useState(defaultRange.start);
  const [endDate, setEndDate] = useState(defaultRange.end);

  // Modals State
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedJournalForDetail, setSelectedJournalForDetail] =
    useState<JournalEntry | null>(null);
  const [selectedJournalForReverse, setSelectedJournalForReverse] =
    useState<JournalEntry | null>(null);

  // Debounced search (300ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Load Business Units on mount
  useEffect(() => {
    OrganizationService.getBusinessUnits()
      .then((res) => {
        if (res.data) setBusinessUnits(res.data);
      })
      .catch(() => {});
  }, []);

  // Fetch Journals
  const fetchJournals = useCallback(async () => {
    setLoading(true);
    try {
      const res = await JournalService.getJournals({
        search: debouncedSearch || undefined,
        status:
          statusFilter !== 'ALL'
            ? (statusFilter as JournalStatus)
            : undefined,
        sourceType:
          sourceTypeFilter !== 'ALL'
            ? (sourceTypeFilter as JournalSourceType)
            : undefined,
        businessUnitId:
          businessUnitFilter !== 'ALL' ? businessUnitFilter : undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        page,
        limit,
        sortBy,
        sortOrder,
      });

      if (res.data) {
        setJournals(res.data.journals || []);
        setTotal(res.data.total || 0);
        setTotalPages(res.data.totalPages || 1);
      }
    } catch (err: unknown) {
      const error = err as {
        response?: { data?: { message?: string } };
        message?: string;
      };
      toast.error('Gagal memuat daftar jurnal', {
        description: error.response?.data?.message || error.message,
      });
    } finally {
      setLoading(false);
    }
  }, [
    debouncedSearch,
    statusFilter,
    sourceTypeFilter,
    businessUnitFilter,
    startDate,
    endDate,
    page,
    limit,
    sortBy,
    sortOrder,
  ]);

  useEffect(() => {
    fetchJournals();
  }, [fetchJournals]);

  const handleResetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setStatusFilter('ALL');
    setSourceTypeFilter('ALL');
    setBusinessUnitFilter('ALL');
    const range = getCurrentMonthRange();
    setStartDate(range.start);
    setEndDate(range.end);
    setSortBy('journalDate');
    setSortOrder('DESC');
    setPage(1);
    toast.info('Filter disetel kembali ke bulan berjalan.');
  };

  const handleShowAllDates = () => {
    setStartDate('');
    setEndDate('');
    setPage(1);
    toast.info('Menampilkan seluruh periode transaksi.');
  };

  const handleToggleColumnSort = (field: 'journalDate' | 'createdAt') => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'DESC' ? 'ASC' : 'DESC');
    } else {
      setSortBy(field);
      setSortOrder('DESC');
    }
    setPage(1);
  };

  // Summary Metrics
  const { postedCount, reversedCount, totalDebitSum } = useMemo(() => {
    let pCount = 0;
    let rCount = 0;
    let dSum = 0;

    for (const j of journals) {
      if (j.status === 'POSTED') {
        pCount++;
        dSum += Number(j.totalDebit) || 0;
      } else if (j.status === 'REVERSED') {
        rCount++;
      }
    }

    return {
      postedCount: pCount,
      reversedCount: rCount,
      totalDebitSum: dSum,
    };
  }, [journals]);

  const isCurrentMonthActive =
    startDate === defaultRange.start && endDate === defaultRange.end;
  const activeBu = businessUnits.find((bu) => bu.id === businessUnitFilter);

  const hasActiveFilters = useMemo(() => {
    return (
      debouncedSearch !== '' ||
      statusFilter !== 'ALL' ||
      sourceTypeFilter !== 'ALL' ||
      businessUnitFilter !== 'ALL' ||
      startDate !== defaultRange.start ||
      endDate !== defaultRange.end
    );
  }, [
    debouncedSearch,
    statusFilter,
    sourceTypeFilter,
    businessUnitFilter,
    startDate,
    endDate,
    defaultRange,
  ]);

  const startItem = total === 0 ? 0 : (page - 1) * limit + 1;
  const endItem = Math.min(page * limit, total);

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <Heading
            title="Buku Jurnal Umum (General Journal)"
            description="Pencatatan dan audit transaksi akuntansi atomik terisolasi per unit bisnis (AKAP / Wisata)"
          />
          <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              Periode Aktif:
            </span>
            {isCurrentMonthActive ? (
              <Badge
                variant="outline"
                className="bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border-blue-200 dark:border-blue-900/40 text-[11px]"
              >
                <Calendar className="h-3 w-3 mr-1" />
                Bulan Berjalan ({defaultRange.label})
              </Badge>
            ) : startDate || endDate ? (
              <Badge
                variant="outline"
                className="bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border-amber-200 dark:border-amber-900/40 text-[11px]"
              >
                <Calendar className="h-3 w-3 mr-1" />
                Kustom: {startDate || 'Awal'} s.d. {endDate || 'Sekarang'}
              </Badge>
            ) : (
              <Badge
                variant="outline"
                className="bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-300 border-slate-200 dark:border-white/10 text-[11px]"
              >
                Semua Periode Transaksi
              </Badge>
            )}

            {activeBu && (
              <>
                <span className="text-slate-300 dark:text-zinc-700">|</span>
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  Unit Usaha:
                </span>
                <Badge
                  variant="outline"
                  className={`text-[11px] font-bold ${
                    activeBu.code === 'AKAP'
                      ? 'bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300 border-purple-200 dark:border-purple-800/60'
                      : activeBu.code === 'WISATA'
                        ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border-blue-200 dark:border-blue-800/60'
                        : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60'
                  }`}
                >
                  <Layers className="h-3 w-3 mr-1" />
                  {activeBu.code} ({activeBu.name})
                </Badge>
              </>
            )}

            <span className="text-slate-300 dark:text-zinc-700">|</span>
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              Urutan:
            </span>
            <Badge
              variant="outline"
              className="bg-slate-50 text-slate-700 dark:bg-white/5 dark:text-slate-300 border-slate-200 dark:border-white/10 text-[11px]"
            >
              {sortBy === 'journalDate' ? 'Tanggal Transaksi' : 'Waktu Input'}{' '}
              ({sortOrder === 'DESC'
                ? 'Terbaru → Terlama'
                : 'Terlama → Terbaru'}
              )
            </Badge>
          </div>
        </div>

        {isCreate && (
          <Button
            onClick={() => setIsCreateOpen(true)}
            size="sm"
            className="gap-1.5 font-semibold text-xs h-8.5 shadow-2xs cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Entri Jurnal Memorial
          </Button>
        )}
      </div>

      {/* Summary Metrics */}
      <JournalMetrics
        loading={loading}
        hasJournals={journals.length > 0}
        total={total}
        postedCount={postedCount}
        totalDebitSum={totalDebitSum}
        reversedCount={reversedCount}
      />

      {/* SOP & Guide Banner */}
      <JournalSopBanner showGuide={showGuide} setShowGuide={setShowGuide} />

      {/* Filter Bar & Sort Controls */}
      <JournalFilterBar
        searchInput={searchInput}
        setSearchInput={setSearchInput}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        sourceTypeFilter={sourceTypeFilter}
        setSourceTypeFilter={setSourceTypeFilter}
        businessUnitFilter={businessUnitFilter}
        setBusinessUnitFilter={setBusinessUnitFilter}
        businessUnits={businessUnits}
        startDate={startDate}
        setStartDate={setStartDate}
        endDate={endDate}
        setEndDate={setEndDate}
        sortBy={sortBy}
        setSortBy={setSortBy}
        sortOrder={sortOrder}
        setSortOrder={setSortOrder}
        setPage={setPage}
        handleResetFilters={handleResetFilters}
        handleShowAllDates={handleShowAllDates}
        hasActiveFilters={hasActiveFilters}
        startItem={startItem}
        endItem={endItem}
        total={total}
      />

      {/* Main Journal Data Table */}
      <JournalTable
        loading={loading}
        journals={journals}
        total={total}
        page={page}
        setPage={setPage}
        limit={limit}
        setLimit={setLimit}
        totalPages={totalPages}
        startItem={startItem}
        endItem={endItem}
        sortBy={sortBy}
        sortOrder={sortOrder}
        handleToggleColumnSort={handleToggleColumnSort}
        isCurrentMonthActive={isCurrentMonthActive}
        defaultRangeLabel={defaultRange.label}
        handleShowAllDates={handleShowAllDates}
        hasActiveFilters={hasActiveFilters}
        handleResetFilters={handleResetFilters}
        isUpdate={isUpdate}
        onViewDetail={(journal) => setSelectedJournalForDetail(journal)}
        onReverse={(journal) => setSelectedJournalForReverse(journal)}
      />

      {/* Modals */}
      <CreateJournalModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSuccess={fetchJournals}
      />

      <JournalDetailModal
        isOpen={Boolean(selectedJournalForDetail)}
        onClose={() => setSelectedJournalForDetail(null)}
        journal={selectedJournalForDetail}
        onReverseClick={(j) => setSelectedJournalForReverse(j)}
        canReverse={isUpdate}
      />

      <ReverseJournalModal
        isOpen={Boolean(selectedJournalForReverse)}
        onClose={() => setSelectedJournalForReverse(null)}
        onSuccess={fetchJournals}
        journal={selectedJournalForReverse}
      />
    </div>
  );
}
