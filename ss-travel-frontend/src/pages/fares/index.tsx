import ConfirmDialog from '@/components/shared/confirm-dialog';
import Heading from '@/components/shared/heading';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { usePermission } from '@/hooks/use-permission';
import { FareService } from '@/services/fare.service';
import { RouteService } from '@/services/route.service';
import { VehicleService } from '@/services/vehicle.service';
import type {
  CalculatedFareResult,
  FareMatrix,
  FareMatrixFormData,
  FareSeason,
  FareSeasonFormData,
  Route,
  SeatClass,
} from '@/types';
import { Calendar, Plus, Ticket } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { FareMatrixTab } from './components/fare-matrix-tab';
import { FareMetrics } from './components/fare-metrics';
import { FareSeasonsTab } from './components/fare-seasons-tab';
import FareMatrixModal from './components/fare-matrix-modal';
import FareSeasonModal from './components/fare-season-modal';

export default function FaresPage() {
  const { isCreate, isUpdate, isDelete } = usePermission();
  const [activeTab, setActiveTab] = useState<'matrix' | 'seasons'>('matrix');
  const [seasons, setSeasons] = useState<FareSeason[]>([]);
  const [matrices, setMatrices] = useState<FareMatrix[]>([]);
  const [seatClasses, setSeatClasses] = useState<SeatClass[]>([]);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [loading, setLoading] = useState(false);

  // Search & Debounce
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Filters
  const [selectedSeasonFilter, setSelectedSeasonFilter] =
    useState<string>('ALL');
  const [selectedClassFilter, setSelectedClassFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<
    'ALL' | 'ACTIVE' | 'INACTIVE'
  >('ALL');

  // Pagination state
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  // Modals state
  const [isSeasonModalOpen, setIsSeasonModalOpen] = useState(false);
  const [selectedSeason, setSelectedSeason] = useState<FareSeason | null>(null);

  const [isMatrixModalOpen, setIsMatrixModalOpen] = useState(false);
  const [selectedMatrix, setSelectedMatrix] = useState<FareMatrix | null>(null);

  const [modalLoading, setModalLoading] = useState(false);

  // Confirm Dialog state
  const [itemToDelete, setItemToDelete] = useState<{
    type: 'season' | 'matrix';
    item: FareSeason | FareMatrix;
  } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Simulation calculator state
  const [simRouteId, setSimRouteId] = useState('CUSTOM');
  const [simOrigin, setSimOrigin] = useState('TANGERANG');
  const [simDestination, setSimDestination] = useState('YOGYAKARTA');
  const [simSeatClassId, setSimSeatClassId] = useState('');
  const [simTravelDate, setSimTravelDate] = useState(
    new Date().toISOString().split('T')[0],
  );
  const [calcResult, setCalcResult] =
    useState<CalculatedFareResult | null>(null);
  const [calculating, setCalculating] = useState(false);

  // Debounce search effect (300ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim().toUpperCase());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchDependencies = async () => {
    try {
      const [scRes, routeRes] = await Promise.all([
        VehicleService.getSeatClasses(),
        RouteService.findAll(),
      ]);
      if (scRes?.data) {
        setSeatClasses(scRes.data);
        if (scRes.data.length > 0 && !simSeatClassId) {
          setSimSeatClassId(scRes.data[0].id);
        }
      }
      if (routeRes?.data && Array.isArray(routeRes.data)) {
        setRoutes(routeRes.data);
      }
    } catch (err: unknown) {
      console.error('Failed fetching dependencies', err);
    }
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const [seasonRes, matrixRes] = await Promise.all([
        FareService.findAllSeasons(),
        FareService.findAllMatrix(),
      ]);

      if (seasonRes?.data) setSeasons(seasonRes.data);
      if (matrixRes?.data) setMatrices(matrixRes.data);
    } catch (err: unknown) {
      const error = err as {
        response?: { data?: { message?: string } };
        message?: string;
      };
      toast.error('Gagal memuat data matriks tarif tiket', {
        description: error?.response?.data?.message || error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDependencies();
    fetchData();
  }, []);

  const isFilterActive =
    searchInput.trim() !== '' ||
    selectedSeasonFilter !== 'ALL' ||
    selectedClassFilter !== 'ALL' ||
    statusFilter !== 'ALL';

  const handleResetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setSelectedSeasonFilter('ALL');
    setSelectedClassFilter('ALL');
    setStatusFilter('ALL');
    setPage(1);
  };

  // Handle Season CRUD
  const handleSeasonSubmit = async (formData: FareSeasonFormData) => {
    setModalLoading(true);
    try {
      if (selectedSeason) {
        await FareService.updateSeason(selectedSeason.id, formData);
        toast.success(`Kalender musim '${formData.name}' berhasil diperbarui`);
      } else {
        await FareService.createSeason(formData);
        toast.success(`Musim tarif baru '${formData.name}' berhasil dibuat`);
      }
      setIsSeasonModalOpen(false);
      fetchData();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(
        error.response?.data?.message || 'Gagal menyimpan musim tarif',
      );
    } finally {
      setModalLoading(false);
    }
  };

  // Handle Matrix CRUD
  const handleMatrixSubmit = async (formData: FareMatrixFormData) => {
    setModalLoading(true);
    try {
      if (selectedMatrix) {
        const {
          fareSeasonId: _sId,
          seatClassId: _scId,
          ...updatePayload
        } = formData;
        await FareService.updateMatrix(selectedMatrix.id, updatePayload);
        toast.success('Matriks tarif tiket berhasil diperbarui');
      } else {
        await FareService.createMatrix(formData);
        toast.success('Matriks tarif tiket baru berhasil ditambahkan');
      }
      setIsMatrixModalOpen(false);
      fetchData();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(
        error.response?.data?.message || 'Gagal menyimpan matriks tarif',
      );
    } finally {
      setModalLoading(false);
    }
  };

  // Confirm Delete Handler
  const handleConfirmDelete = async () => {
    if (!itemToDelete) return;
    setIsDeleting(true);
    try {
      if (itemToDelete.type === 'season') {
        const season = itemToDelete.item as FareSeason;
        if (season.code === 'REGULER') {
          toast.error('Musim tarif REGULER tidak boleh dihapus.');
          return;
        }
        await FareService.deleteSeason(season.id);
        toast.success(`Musim tarif '${season.name}' berhasil dihapus`);
      } else {
        const matrix = itemToDelete.item as FareMatrix;
        await FareService.deleteMatrix(matrix.id);
        toast.success(
          `Tarif rute ${matrix.origin} -> ${matrix.destination} berhasil dihapus`,
        );
      }
      setItemToDelete(null);
      fetchData();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(error.response?.data?.message || 'Gagal menghapus entri');
    } finally {
      setIsDeleting(false);
    }
  };

  // Live Simulation Calculation
  const handleSimulateCalculation = async () => {
    if (!simSeatClassId) {
      toast.error('Pilih kelas kursi terlebih dahulu');
      return;
    }
    setCalculating(true);
    try {
      const res = await FareService.calculateFare({
        routeId:
          simRouteId && simRouteId !== 'CUSTOM' ? simRouteId : undefined,
        origin: simOrigin,
        destination: simDestination,
        seatClassId: simSeatClassId,
        travelDate: simTravelDate,
      });
      if (res?.data) {
        setCalcResult(res.data);
      }
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(
        error.response?.data?.message || 'Kalkulasi tarif tidak ditemukan',
      );
      setCalcResult(null);
    } finally {
      setCalculating(false);
    }
  };

  // Filtered Matrices Logic
  const filteredMatrices = useMemo(() => {
    return matrices.filter((m) => {
      if (
        selectedSeasonFilter !== 'ALL' &&
        m.fareSeasonId !== selectedSeasonFilter
      ) {
        return false;
      }
      if (
        selectedClassFilter !== 'ALL' &&
        m.seatClassId !== selectedClassFilter
      ) {
        return false;
      }
      if (statusFilter === 'ACTIVE' && !m.isActive) {
        return false;
      }
      if (statusFilter === 'INACTIVE' && m.isActive) {
        return false;
      }
      if (debouncedSearch) {
        const matchOrigin = m.origin.toUpperCase().includes(debouncedSearch);
        const matchDestination = m.destination
          .toUpperCase()
          .includes(debouncedSearch);
        const matchSeason = (m.fareSeason?.name || '')
          .toUpperCase()
          .includes(debouncedSearch);
        const matchClass = (m.seatClass?.name || '')
          .toUpperCase()
          .includes(debouncedSearch);
        const matchRoute = m.route?.name
          ? m.route.name.toUpperCase().includes(debouncedSearch)
          : false;
        const matchRouteCode = m.route?.code
          ? m.route.code.toUpperCase().includes(debouncedSearch)
          : false;
        if (
          !matchOrigin &&
          !matchDestination &&
          !matchSeason &&
          !matchClass &&
          !matchRoute &&
          !matchRouteCode
        ) {
          return false;
        }
      }
      return true;
    });
  }, [
    matrices,
    selectedSeasonFilter,
    selectedClassFilter,
    statusFilter,
    debouncedSearch,
  ]);

  // Pagination calculation
  const totalMatrices = filteredMatrices.length;
  const totalPages = Math.ceil(totalMatrices / limit) || 1;
  const paginatedMatrices = useMemo(() => {
    const start = (page - 1) * limit;
    return filteredMatrices.slice(start, start + limit);
  }, [filteredMatrices, page, limit]);

  const startItem = totalMatrices === 0 ? 0 : (page - 1) * limit + 1;
  const endItem = Math.min(page * limit, totalMatrices);

  // Auto-reset page when filter changes
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, selectedSeasonFilter, selectedClassFilter, statusFilter]);

  // Statistik Ringkas
  const regulerMatrices = useMemo(
    () => matrices.filter((m) => m.fareSeason?.code === 'REGULER'),
    [matrices],
  );
  const avgRegulerFare = useMemo(() => {
    if (regulerMatrices.length === 0) return 0;
    const total = regulerMatrices.reduce((sum, m) => sum + Number(m.amount), 0);
    return Math.round(total / regulerMatrices.length);
  }, [regulerMatrices]);

  const seasonalMatrices = useMemo(
    () => matrices.filter((m) => m.fareSeason?.code !== 'REGULER'),
    [matrices],
  );
  const avgSeasonalFare = useMemo(() => {
    if (seasonalMatrices.length === 0) return 0;
    const total = seasonalMatrices.reduce(
      (sum, m) => sum + Number(m.amount),
      0,
    );
    return Math.round(total / seasonalMatrices.length);
  }, [seasonalMatrices]);

  return (
    <div className="space-y-6 p-6">
      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <Heading
          title="Matriks Tarif & Kalender Musim Tiket"
          description="Konfigurasi kalender musim dinamis (Reguler, Tuslah Lebaran, Libur Sekolah) & matriks tarif per kelas kursi bus."
        />
        <div className="flex items-center gap-2">
          {activeTab === 'seasons' && isCreate && (
            <Button
              onClick={() => {
                setSelectedSeason(null);
                setIsSeasonModalOpen(true);
              }}
              className="h-9 text-xs gap-1.5"
            >
              <Plus className="h-4 w-4" /> Tambah Musim Tarif
            </Button>
          )}
          {activeTab === 'matrix' && isCreate && (
            <Button
              onClick={() => {
                setSelectedMatrix(null);
                setIsMatrixModalOpen(true);
              }}
              className="h-9 text-xs gap-1.5"
            >
              <Plus className="h-4 w-4" /> Tambah Matriks Tarif
            </Button>
          )}
        </div>
      </div>

      {/* Summary Cards */}
      <FareMetrics
        loading={loading}
        seasonsCount={seasons.length}
        activeSeasonsCount={seasons.filter((s) => s.isActive).length}
        matricesCount={matrices.length}
        avgRegulerFare={avgRegulerFare}
        regulerCount={regulerMatrices.length}
        avgSeasonalFare={avgSeasonalFare}
        seasonalCount={seasonalMatrices.length}
      />

      {/* Main Tabs */}
      <Tabs
        value={activeTab}
        onValueChange={(val) => setActiveTab(val as 'matrix' | 'seasons')}
        className="space-y-4"
      >
        <div className="flex justify-start">
          <TabsList className="bg-muted/70 p-1 rounded-xl h-auto flex flex-wrap gap-1 justify-start">
            <TabsTrigger
              value="matrix"
              className="gap-2 py-1.5 px-3.5 text-xs font-semibold"
            >
              <Ticket className="h-4 w-4" /> Matriks Tarif Tiket (
              {matrices.length})
            </TabsTrigger>
            <TabsTrigger
              value="seasons"
              className="gap-2 py-1.5 px-3.5 text-xs font-semibold"
            >
              <Calendar className="h-4 w-4" /> Kalender Musim Tarif (
              {seasons.length})
            </TabsTrigger>
          </TabsList>
        </div>

        {/* ==================== TAB 1: MATRIKS TARIF TIKET ==================== */}
        <TabsContent value="matrix">
          <FareMatrixTab
            loading={loading}
            routes={routes}
            seatClasses={seatClasses}
            seasons={seasons}
            matrices={matrices}
            filteredMatrices={filteredMatrices}
            paginatedMatrices={paginatedMatrices}
            searchInput={searchInput}
            setSearchInput={setSearchInput}
            selectedSeasonFilter={selectedSeasonFilter}
            setSelectedSeasonFilter={setSelectedSeasonFilter}
            selectedClassFilter={selectedClassFilter}
            setSelectedClassFilter={setSelectedClassFilter}
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
            isFilterActive={isFilterActive}
            handleResetFilters={handleResetFilters}
            page={page}
            setPage={setPage}
            limit={limit}
            setLimit={setLimit}
            totalMatrices={totalMatrices}
            totalPages={totalPages}
            startItem={startItem}
            endItem={endItem}
            isCreate={isCreate}
            isUpdate={isUpdate}
            isDelete={isDelete}
            onAdd={() => {
              setSelectedMatrix(null);
              setIsMatrixModalOpen(true);
            }}
            onEdit={(m) => {
              setSelectedMatrix(m);
              setIsMatrixModalOpen(true);
            }}
            onDelete={(m) => setItemToDelete({ type: 'matrix', item: m })}
            simRouteId={simRouteId}
            setSimRouteId={setSimRouteId}
            simOrigin={simOrigin}
            setSimOrigin={setSimOrigin}
            simDestination={simDestination}
            setSimDestination={setSimDestination}
            simSeatClassId={simSeatClassId}
            setSimSeatClassId={setSimSeatClassId}
            simTravelDate={simTravelDate}
            setSimTravelDate={setSimTravelDate}
            calcResult={calcResult}
            calculating={calculating}
            onSimulate={handleSimulateCalculation}
          />
        </TabsContent>

        {/* ==================== TAB 2: KALENDER MUSIM TARIF ==================== */}
        <TabsContent value="seasons">
          <FareSeasonsTab
            loading={loading}
            seasons={seasons}
            isCreate={isCreate}
            isUpdate={isUpdate}
            isDelete={isDelete}
            onAdd={() => {
              setSelectedSeason(null);
              setIsSeasonModalOpen(true);
            }}
            onEdit={(s) => {
              setSelectedSeason(s);
              setIsSeasonModalOpen(true);
            }}
            onDelete={(s) => setItemToDelete({ type: 'season', item: s })}
          />
        </TabsContent>
      </Tabs>

      {/* Modal Kalender Musim Tarif */}
      <FareSeasonModal
        isOpen={isSeasonModalOpen}
        onClose={() => setIsSeasonModalOpen(false)}
        onSubmit={handleSeasonSubmit}
        season={selectedSeason}
        loading={modalLoading}
      />

      {/* Modal Matriks Tarif Tiket */}
      <FareMatrixModal
        isOpen={isMatrixModalOpen}
        onClose={() => setIsMatrixModalOpen(false)}
        onSubmit={handleMatrixSubmit}
        matrix={selectedMatrix}
        seasons={seasons}
        seatClasses={seatClasses}
        loading={modalLoading}
      />

      {/* Confirm Dialog Hapus Musim / Matriks */}
      <ConfirmDialog
        open={!!itemToDelete}
        onOpenChange={(open) => !open && setItemToDelete(null)}
        title={
          itemToDelete?.type === 'season'
            ? 'Hapus Kalender Musim Tarif'
            : 'Hapus Entri Matriks Tarif Tiket'
        }
        description={
          itemToDelete?.type === 'season'
            ? `Apakah Anda yakin ingin menghapus musim tarif '${(itemToDelete?.item as FareSeason)?.name}'? Seluruh matriks tarif yang terikat dengan musim ini akan ikut terhapus.`
            : `Apakah Anda yakin ingin menghapus tarif rute ${(itemToDelete?.item as FareMatrix)?.origin} -> ${(itemToDelete?.item as FareMatrix)?.destination}? Tindakan ini akan menghapus acuan harga dinamis rute terkait.`
        }
        variant="danger"
        confirmText={
          itemToDelete?.type === 'season' ? 'Hapus Musim' : 'Hapus Tarif'
        }
        onConfirm={handleConfirmDelete}
        isLoading={isDeleting}
      />
    </div>
  );
}
