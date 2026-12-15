import ConfirmDialog from '@/components/shared/confirm-dialog';
import Heading from '@/components/shared/heading';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { usePermission } from '@/hooks/use-permission';
import { PartnerService } from '@/services/partner.service';
import type {
  CalculatedCoordinatorFeeResult,
  CalculatedMealResult,
  Coordinator,
  CoordinatorFeeRule,
  CoordinatorFeeRuleFormData,
  CoordinatorFormData,
  Restaurant,
  RestaurantFormData,
} from '@/types';
import { Calculator, Plus, Users, Utensils } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import CoordinatorFeeModal from './components/coordinator-fee-modal';
import CoordinatorModal from './components/coordinator-modal';
import { CoordinatorsTab } from './components/coordinators-tab';
import { PartnerMetrics } from './components/partner-metrics';
import RestaurantModal from './components/restaurant-modal';
import { RestaurantsTab } from './components/restaurants-tab';
import { SimulationTab } from './components/simulation-tab';

export default function PartnersPage() {
  const { isCreate, isUpdate, isDelete } = usePermission();
  const [activeTab, setActiveTab] = useState<
    'restaurants' | 'coordinators' | 'simulation'
  >('restaurants');
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [coordinators, setCoordinators] = useState<Coordinator[]>([]);
  const [coordinatorFees, setCoordinatorFees] = useState<CoordinatorFeeRule[]>(
    [],
  );
  const [loading, setLoading] = useState(false);

  // Search & Filter Tab 1 (Rumah Makan)
  const [restSearchInput, setRestSearchInput] = useState('');
  const [debouncedRestSearch, setDebouncedRestSearch] = useState('');
  const [restCityFilter, setRestCityFilter] = useState('ALL');
  const [restSettlementFilter, setRestSettlementFilter] = useState('ALL');
  const [restStatusFilter, setRestStatusFilter] = useState<
    'ALL' | 'ACTIVE' | 'INACTIVE'
  >('ALL');

  // Subtab & Filters Tab 2 (Koordinator)
  const [coordSubTab, setCoordSubTab] = useState<'master' | 'rules'>('master');
  const [masterCoordSearch, setMasterCoordSearch] = useState('');
  const [masterCoordTypeFilter, setMasterCoordTypeFilter] = useState<
    'ALL' | 'INDIVIDUAL' | 'ORGANIZATION'
  >('ALL');
  const [coordOriginFilter, setCoordOriginFilter] = useState('');
  const [coordDestinationFilter, setCoordDestinationFilter] = useState('');
  const [coordStatusFilter, setCoordStatusFilter] = useState<
    'ALL' | 'ACTIVE' | 'INACTIVE'
  >('ALL');

  // Modals State
  const [isRestModalOpen, setIsRestModalOpen] = useState(false);
  const [selectedRest, setSelectedRest] = useState<Restaurant | null>(null);

  const [isCoordinatorModalOpen, setIsCoordinatorModalOpen] = useState(false);
  const [selectedCoordinator, setSelectedCoordinator] =
    useState<Coordinator | null>(null);

  const [isFeeModalOpen, setIsFeeModalOpen] = useState(false);
  const [selectedFee, setSelectedFee] = useState<CoordinatorFeeRule | null>(
    null,
  );

  const [modalLoading, setModalLoading] = useState(false);

  // Confirm Dialog State
  const [itemToDelete, setItemToDelete] = useState<{
    type: 'restaurant' | 'coordinator_master' | 'coordinator_fee';
    item: Restaurant | Coordinator | CoordinatorFeeRule;
  } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
// Simulations State
const [simRestId, setSimRestId] = useState<string>('');
const [simMealPax, setSimMealPax] = useState<number | string>(24);
const [mealResult, setMealResult] = useState<CalculatedMealResult | null>(
  null,
);

const [simCoordOrigin, setSimCoordOrigin] = useState<string>('JAKARTA');
const [simCoordDestination, setSimCoordDestination] =
  useState<string>('YOGYAKARTA');
const [simCoordPax, setSimCoordPax] = useState<number | string>(24);
const [coordResult, setCoordResult] =
  useState<CalculatedCoordinatorFeeResult | null>(null);
const [simulating, setSimulating] = useState(false);

  // Debounce search effect (300ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedRestSearch(restSearchInput.trim().toUpperCase());
    }, 300);
    return () => clearTimeout(timer);
  }, [restSearchInput]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [restRes, feeRes, coordRes] = await Promise.all([
        PartnerService.findAllRestaurants(),
        PartnerService.findAllCoordinatorFees(),
        PartnerService.findAllCoordinators(),
      ]);

      if (restRes?.data) {
        setRestaurants(restRes.data);
        if (restRes.data.length > 0 && !simRestId) {
          setSimRestId(restRes.data[0].id);
        }
      }
      if (feeRes?.data) setCoordinatorFees(feeRes.data);
      if (coordRes?.data) setCoordinators(coordRes.data);
    } catch {
      toast.error('Gagal memuat data mitra rumah makan & koordinator');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Filter Reset Handlers
  const isRestFilterActive =
    restSearchInput.trim() !== '' ||
    restCityFilter !== 'ALL' ||
    restSettlementFilter !== 'ALL' ||
    restStatusFilter !== 'ALL';

  const handleResetRestFilters = () => {
    setRestSearchInput('');
    setDebouncedRestSearch('');
    setRestCityFilter('ALL');
    setRestSettlementFilter('ALL');
    setRestStatusFilter('ALL');
  };

  const isCoordFilterActive =
    coordOriginFilter.trim() !== '' ||
    coordDestinationFilter.trim() !== '' ||
    coordStatusFilter !== 'ALL';

  const handleResetCoordFilters = () => {
    setCoordOriginFilter('');
    setCoordDestinationFilter('');
    setCoordStatusFilter('ALL');
  };

  // Restaurant CRUD
  const handleRestSubmit = async (formData: RestaurantFormData) => {
    setModalLoading(true);
    try {
      if (selectedRest) {
        await PartnerService.updateRestaurant(selectedRest.id, formData);
        toast.success(`Data rumah makan '${formData.name}' berhasil diperbarui`);
      } else {
        await PartnerService.createRestaurant(formData);
        toast.success(
          `Rumah makan mitra '${formData.name}' berhasil didaftarkan`,
        );
      }
      setIsRestModalOpen(false);
      fetchData();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(
        error.response?.data?.message || 'Gagal menyimpan rumah makan',
      );
    } finally {
      setModalLoading(false);
    }
  };

  // Master Coordinator CRUD
  const handleCoordinatorSubmit = async (formData: CoordinatorFormData) => {
    setModalLoading(true);
    try {
      if (selectedCoordinator) {
        await PartnerService.updateCoordinator(
          selectedCoordinator.id,
          formData,
        );
        toast.success(
          `Profil koordinator '${formData.name}' berhasil diperbarui`,
        );
      } else {
        await PartnerService.createCoordinator(formData);
        toast.success(
          `Koordinator lapangan '${formData.name}' berhasil didaftarkan`,
        );
      }
      setIsCoordinatorModalOpen(false);
      fetchData();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(
        error.response?.data?.message || 'Gagal menyimpan data koordinator',
      );
    } finally {
      setModalLoading(false);
    }
  };

  // Coordinator Fee Rule CRUD
  const handleFeeSubmit = async (formData: CoordinatorFeeRuleFormData) => {
    setModalLoading(true);
    try {
      if (selectedFee) {
        await PartnerService.updateCoordinatorFee(selectedFee.id, formData);
        toast.success(
          `Aturan fee korlap Rute ${formData.origin}-${formData.destination} berhasil diperbarui`,
        );
      } else {
        await PartnerService.createCoordinatorFee(formData);
        toast.success(
          `Aturan fee korlap Rute ${formData.origin}-${formData.destination} berhasil dibuat`,
        );
      }
      setIsFeeModalOpen(false);
      fetchData();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(
        error.response?.data?.message || 'Gagal menyimpan aturan fee korlap',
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
      if (itemToDelete.type === 'restaurant') {
        const rest = itemToDelete.item as Restaurant;
        await PartnerService.deleteRestaurant(rest.id);
        toast.success(`Rumah makan mitra '${rest.name}' berhasil dihapus`);
      } else if (itemToDelete.type === 'coordinator_master') {
        const kor = itemToDelete.item as Coordinator;
        await PartnerService.deleteCoordinator(kor.id);
        toast.success(`Koordinator lapangan '${kor.name}' berhasil dihapus`);
      } else {
        const fee = itemToDelete.item as CoordinatorFeeRule;
        await PartnerService.deleteCoordinatorFee(fee.id);
        toast.success(
          `Aturan fee korlap Rute ${fee.origin}-${fee.destination} berhasil dihapus`,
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

  // Simulations
  const handleSimulateMeal = async () => {
    if (!simRestId) {
      toast.error('Pilih rumah makan terlebih dahulu');
      return;
    }
    setSimulating(true);
    try {
      const res = await PartnerService.calculateMealExpense({
        restaurantId: simRestId,
        paxCount: Math.max(1, Number(simMealPax) || 1),
      });
      if (res?.data) {
        setMealResult(res.data);
      }
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(
        error.response?.data?.message || 'Gagal mengkalkulasi kupon makan',
      );
    } finally {
      setSimulating(false);
    }
  };

  const handleSimulateCoord = async () => {
    setSimulating(true);
    try {
      const res = await PartnerService.getFeeForRoute({
        origin: simCoordOrigin,
        destination: simCoordDestination,
        paxCount: Math.max(1, Number(simCoordPax) || 1),
      });
      if (res?.data) {
        setCoordResult(res.data);
      }
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(
        error.response?.data?.message || 'Gagal mengkalkulasi fee korlap',
      );
    } finally {
      setSimulating(false);
    }
  };

  // Filtered Restaurants
  const filteredRestaurants = useMemo(() => {
    return restaurants.filter((r) => {
      if (restCityFilter !== 'ALL' && r.city.toUpperCase() !== restCityFilter) {
        return false;
      }
      if (
        restSettlementFilter !== 'ALL' &&
        r.settlementType !== restSettlementFilter
      ) {
        return false;
      }
      if (restStatusFilter === 'ACTIVE' && !r.isActive) return false;
      if (restStatusFilter === 'INACTIVE' && r.isActive) return false;
      if (debouncedRestSearch) {
        const matchName = r.name.toUpperCase().includes(debouncedRestSearch);
        const matchCode = r.code.toUpperCase().includes(debouncedRestSearch);
        const matchCity = r.city.toUpperCase().includes(debouncedRestSearch);
        const matchAddress = (r.address || '')
          .toUpperCase()
          .includes(debouncedRestSearch);
        const matchPIC = (r.contactPerson || '')
          .toUpperCase()
          .includes(debouncedRestSearch);
        if (
          !matchName &&
          !matchCode &&
          !matchCity &&
          !matchAddress &&
          !matchPIC
        ) {
          return false;
        }
      }
      return true;
    });
  }, [
    restaurants,
    restCityFilter,
    restSettlementFilter,
    restStatusFilter,
    debouncedRestSearch,
  ]);

  // Filtered Master Coordinators
  const filteredMasterCoordinators = useMemo(() => {
    return coordinators.filter((c) => {
      if (masterCoordTypeFilter !== 'ALL' && c.type !== masterCoordTypeFilter)
        return false;
      if (masterCoordSearch) {
        const s = masterCoordSearch.toUpperCase();
        const matchCode = c.code.toUpperCase().includes(s);
        const matchName = c.name.toUpperCase().includes(s);
        const matchOrg = (c.organizationName || '').toUpperCase().includes(s);
        const matchArea = (c.area || '').toUpperCase().includes(s);
        const matchPhone = (c.phone || '').toUpperCase().includes(s);
        const matchBank = (c.bankAccountNumber || '').toUpperCase().includes(s);
        if (
          !matchCode &&
          !matchName &&
          !matchOrg &&
          !matchArea &&
          !matchPhone &&
          !matchBank
        ) {
          return false;
        }
      }
      return true;
    });
  }, [coordinators, masterCoordSearch, masterCoordTypeFilter]);

  // Filtered Coordinator Rules
  const filteredCoordinators = useMemo(() => {
    return coordinatorFees.filter((f) => {
      if (
        coordOriginFilter.trim() !== '' &&
        !f.origin.toUpperCase().includes(coordOriginFilter.toUpperCase())
      )
        return false;
      if (
        coordDestinationFilter.trim() !== '' &&
        !f.destination
          .toUpperCase()
          .includes(coordDestinationFilter.toUpperCase())
      )
        return false;
      if (coordStatusFilter === 'ACTIVE' && !f.isActive) return false;
      if (coordStatusFilter === 'INACTIVE' && f.isActive) return false;
      return true;
    });
  }, [
    coordinatorFees,
    coordOriginFilter,
    coordDestinationFilter,
    coordStatusFilter,
  ]);

  // Dynamic KPI Stats
  const activeRestCount = useMemo(
    () => restaurants.filter((r) => r.isActive).length,
    [restaurants],
  );
  const activeCoordCount = useMemo(
    () => coordinators.filter((c) => c.isActive).length,
    [coordinators],
  );
  const avgRatePerPax = useMemo(() => {
    const activeRests = restaurants.filter((r) => r.isActive);
    if (activeRests.length === 0) return 25000;
    const total = activeRests.reduce(
      (sum, r) => sum + Number(r.ratePerPax),
      0,
    );
    return Math.round(total / activeRests.length);
  }, [restaurants]);

  return (
    <div className="space-y-6 p-6">
      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <Heading
          title="Restoran Mitra &amp; Korlap Lapangan"
          description="Master rumah makan servis makan AKAP &amp; data master koordinator lapangan eksternal lengkap dengan info rekening transfer."
        />
        <div className="flex items-center gap-2">
          {activeTab === 'restaurants' && isCreate && (
            <Button
              onClick={() => {
                setSelectedRest(null);
                setIsRestModalOpen(true);
              }}
              className="h-9 text-xs gap-1.5"
            >
              <Plus className="h-4 w-4" /> Daftarkan Rumah Makan
            </Button>
          )}
          {activeTab === 'coordinators' &&
            coordSubTab === 'master' &&
            isCreate && (
              <Button
                onClick={() => {
                  setSelectedCoordinator(null);
                  setIsCoordinatorModalOpen(true);
                }}
                className="h-9 text-xs gap-1.5 bg-amber-600 hover:bg-amber-700 text-white font-semibold"
              >
                <Plus className="h-4 w-4" /> Daftarkan Koordinator
              </Button>
            )}
          {activeTab === 'coordinators' &&
            coordSubTab === 'rules' &&
            isCreate && (
              <Button
                onClick={() => {
                  setSelectedFee(null);
                  setIsFeeModalOpen(true);
                }}
                className="h-9 text-xs gap-1.5"
              >
                <Plus className="h-4 w-4" /> Tambah Aturan Fee Korlap
              </Button>
            )}
        </div>
      </div>

      {/* Summary Cards */}
      <PartnerMetrics
        loading={loading}
        restaurantCount={restaurants.length}
        activeRestCount={activeRestCount}
        avgRatePerPax={avgRatePerPax}
        coordinatorCount={coordinators.length}
        activeCoordCount={activeCoordCount}
        ruleCount={coordinatorFees.length}
      />

      {/* Main Tabs */}
      <Tabs
        value={activeTab}
        onValueChange={(val) =>
          setActiveTab(val as 'restaurants' | 'coordinators' | 'simulation')
        }
        className="space-y-4"
      >
        <div className="flex justify-start">
          <TabsList className="bg-muted/70 p-1 rounded-xl h-auto flex flex-wrap gap-1 justify-start">
            <TabsTrigger
              value="restaurants"
              className="gap-2 py-1.5 px-3.5 text-xs font-semibold"
            >
              <Utensils className="h-4 w-4" /> Rumah Makan Servis Makan (
              {restaurants.length})
            </TabsTrigger>
            <TabsTrigger
              value="coordinators"
              className="gap-2 py-1.5 px-3.5 text-xs font-semibold"
            >
              <Users className="h-4 w-4" /> Koordinator Lapangan (
              {coordinators.length} PIC / {coordinatorFees.length} Aturan)
            </TabsTrigger>
            <TabsTrigger
              value="simulation"
              className="gap-2 py-1.5 px-3.5 text-xs font-semibold"
            >
              <Calculator className="h-4 w-4" /> Simulator Beban Kupon &amp; Fee
              Korlap
            </TabsTrigger>
          </TabsList>
        </div>

        {/* ==================== TAB 1: RUMAH MAKAN ==================== */}
        <TabsContent value="restaurants">
          <RestaurantsTab
            loading={loading}
            restSearchInput={restSearchInput}
            setRestSearchInput={setRestSearchInput}
            restCityFilter={restCityFilter}
            setRestCityFilter={setRestCityFilter}
            restSettlementFilter={restSettlementFilter}
            setRestSettlementFilter={setRestSettlementFilter}
            isRestFilterActive={isRestFilterActive}
            handleResetRestFilters={handleResetRestFilters}
            filteredRestaurants={filteredRestaurants}
            isUpdate={isUpdate}
            isDelete={isDelete}
            onEdit={(r) => {
              setSelectedRest(r);
              setIsRestModalOpen(true);
            }}
            onDelete={(r) => setItemToDelete({ type: 'restaurant', item: r })}
          />
        </TabsContent>

        {/* ==================== TAB 2: KOORDINATOR LAPANGAN ==================== */}
        <TabsContent value="coordinators">
          <CoordinatorsTab
            coordSubTab={coordSubTab}
            setCoordSubTab={setCoordSubTab}
            coordinators={coordinators}
            coordinatorFees={coordinatorFees}
            loading={loading}
            masterCoordSearch={masterCoordSearch}
            setMasterCoordSearch={setMasterCoordSearch}
            masterCoordTypeFilter={masterCoordTypeFilter}
            setMasterCoordTypeFilter={setMasterCoordTypeFilter}
            filteredMasterCoordinators={filteredMasterCoordinators}
            coordOriginFilter={coordOriginFilter}
            setCoordOriginFilter={setCoordOriginFilter}
            coordDestinationFilter={coordDestinationFilter}
            setCoordDestinationFilter={setCoordDestinationFilter}
            coordStatusFilter={coordStatusFilter}
            setCoordStatusFilter={setCoordStatusFilter}
            isCoordFilterActive={isCoordFilterActive}
            handleResetCoordFilters={handleResetCoordFilters}
            filteredCoordinators={filteredCoordinators}
            isUpdate={isUpdate}
            isDelete={isDelete}
            onEditCoordinator={(c) => {
              setSelectedCoordinator(c);
              setIsCoordinatorModalOpen(true);
            }}
            onDeleteCoordinator={(c) =>
              setItemToDelete({ type: 'coordinator_master', item: c })
            }
            onEditFee={(rule) => {
              setSelectedFee(rule);
              setIsFeeModalOpen(true);
            }}
            onDeleteFee={(rule) =>
              setItemToDelete({ type: 'coordinator_fee', item: rule })
            }
          />
        </TabsContent>

        {/* ==================== TAB 3: SIMULATOR PENGELUARAN ==================== */}
        <TabsContent value="simulation">
          <SimulationTab
            restaurants={restaurants}
            simRestId={simRestId}
            setSimRestId={setSimRestId}
            simMealPax={simMealPax}
            setSimMealPax={setSimMealPax}
            handleSimulateMeal={handleSimulateMeal}
            mealResult={mealResult}
            simCoordOrigin={simCoordOrigin}
            setSimCoordOrigin={setSimCoordOrigin}
            simCoordDestination={simCoordDestination}
            setSimCoordDestination={setSimCoordDestination}
            simCoordPax={simCoordPax}
            setSimCoordPax={setSimCoordPax}
            handleSimulateCoord={handleSimulateCoord}
            coordResult={coordResult}
            simulating={simulating}
          />
        </TabsContent>
      </Tabs>

      {/* Modal CRUD Rumah Makan */}
      <RestaurantModal
        isOpen={isRestModalOpen}
        onClose={() => setIsRestModalOpen(false)}
        onSubmit={handleRestSubmit}
        restaurant={selectedRest}
        loading={modalLoading}
      />

      {/* Modal CRUD Master Koordinator Lapangan */}
      <CoordinatorModal
        isOpen={isCoordinatorModalOpen}
        onClose={() => setIsCoordinatorModalOpen(false)}
        onSubmit={handleCoordinatorSubmit}
        coordinator={selectedCoordinator}
        loading={modalLoading}
      />

      {/* Modal CRUD Aturan Fee Korlap */}
      <CoordinatorFeeModal
        isOpen={isFeeModalOpen}
        onClose={() => setIsFeeModalOpen(false)}
        onSubmit={handleFeeSubmit}
        rule={selectedFee}
        coordinators={coordinators}
        loading={modalLoading}
      />

      {/* Confirm Dialog Hapus */}
      <ConfirmDialog
        open={!!itemToDelete}
        onOpenChange={(open: boolean) => !open && setItemToDelete(null)}
        title={
          itemToDelete?.type === 'restaurant'
            ? 'Hapus Rumah Makan Mitra'
            : itemToDelete?.type === 'coordinator_master'
              ? 'Hapus Master Koordinator Lapangan'
              : 'Hapus Aturan Fee Korlap'
        }
        description={
          itemToDelete?.type === 'restaurant'
            ? `Apakah Anda yakin ingin menghapus rumah makan mitra '${(itemToDelete?.item as Restaurant)?.name}' (${(itemToDelete?.item as Restaurant)?.code})?`
            : itemToDelete?.type === 'coordinator_master'
              ? `Apakah Anda yakin ingin menghapus master koordinator lapangan '${(itemToDelete?.item as Coordinator)?.name}' (${(itemToDelete?.item as Coordinator)?.code})?`
              : `Apakah Anda yakin ingin menghapus aturan fee koordinator lapangan untuk Rute ${(itemToDelete?.item as CoordinatorFeeRule)?.origin}-${(itemToDelete?.item as CoordinatorFeeRule)?.destination}?`
        }
        variant="danger"
        confirmText="Hapus Data"
        onConfirm={handleConfirmDelete}
        isLoading={isDeleting}
      />
    </div>
  );
}
