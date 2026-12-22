import ConfirmDialog from '@/components/shared/confirm-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useAuth } from '@/hooks/use-auth';
import { usePermission } from '@/hooks/use-permission';
import { AgentService } from '@/services/agent.service';
import { CashBankService } from '@/services/cash-bank.service';
import { CoordinationFeeService } from '@/services/coordination-fee.service';
import { PartnerService } from '@/services/partner.service';
import { RestaurantSettlementService } from '@/services/restaurant-settlement.service';
import { SpjFinanceService } from '@/services/spj-finance.service';
import { SpjService } from '@/services/spj.service';
import { VehicleService } from '@/services/vehicle.service';
import type {
  Agent,
  BankAccount,
  CashAccount,
  Coordinator,
  CrewMealPayment,
  Restaurant,
  SeatClass,
  Spj,
  SpjCoordinationFee,
  SpjExpense,
  SpjMealRecord,
  SpjRevenueDeclaration,
  SpjUj,
} from '@/types';
import { ArrowLeft, BookOpen, FileText, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { formatRupiah } from './utils';
import { TripProfitabilityDetailModal } from '@/pages/reports/trip-profitability/TripProfitabilityDetailModal';

// Sub-components: Dialog Modals
import AdditionalUjModal from './components/dialogs/additional-uj-modal';
import ApproveAdditionalUjModal from './components/dialogs/approve-additional-uj-modal';
import AgentTicketModal from './components/dialogs/agent-ticket-modal';
import DisburseUjModal from './components/dialogs/disburse-uj-modal';
import EarlyPayoutModal from './components/dialogs/early-payout-modal';
import EditCoordinationFeeModal from './components/dialogs/edit-coordination-fee-modal';
import ExpenseFormModal from './components/dialogs/expense-form-modal';
import FullSeatModal from './components/dialogs/full-seat-modal';
import MealCouponModal from './components/dialogs/meal-coupon-modal';
import PerpalModal from './components/dialogs/perpal-modal';
import HotelModal from './components/dialogs/hotel-modal';
import ReturnUjModal from './components/dialogs/return-uj-modal';
import RevenueFormModal from './components/dialogs/revenue-form-modal';
import RolloverUjModal from './components/dialogs/rollover-uj-modal';

// Sub-components: Sections & Widgets
import FinanceHeaderBanners from './components/sections/finance-header-banners';
import KpiSummaryCards from './components/sections/kpi-summary-cards';
import SectionCoordinationFees from './components/sections/section-coordination-fees';
import SectionCrewCompensations from './components/sections/section-crew-compensations';
import SectionExpenses from './components/sections/section-expenses';
import SectionMealServices from './components/sections/section-meal-services';
import SectionRevenues from './components/sections/section-revenues';
import SectionCharterBilling from './components/sections/section-charter-billing';
import SectionUj from './components/sections/section-uj';

export default function SpjFinancePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { user } = useAuth();
  const { actions, isUpdate } = usePermission('/spjs');
  const isSuperAdmin =
    user?.role === 'SUPER_ADMIN' ||
    user?.role?.toUpperCase() === 'SUPER_ADMIN' ||
    Boolean(
      user?.roles?.some(
        (r: any) =>
          r.name === 'SUPER_ADMIN' ||
          r.name?.toUpperCase() === 'SUPER_ADMIN',
      ),
    );
  const canDisburseUj = isSuperAdmin || Boolean((actions as any)?.disburse_uj);
  const canUpdateSpj = isSuperAdmin || isUpdate;
  const canManageSpj = isSuperAdmin || canDisburseUj || canUpdateSpj;

  const [spj, setSpj] = useState<Spj | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Status Operasional SPJ Helpers
  const isDraft = spj?.operationalStatus === 'DRAFT';
  const isTripInProgress = spj?.operationalStatus === 'IN_PROGRESS';
  const isTripCompleted = spj?.operationalStatus === 'COMPLETED';
  const isCancelled = spj?.operationalStatus === 'CANCELLED';

  // Data states
  const [uj, setUj] = useState<SpjUj | null>(null);
  const [expenses, setExpenses] = useState<SpjExpense[]>([]);
  const [revenues, setRevenues] = useState<SpjRevenueDeclaration[]>([]);
  const [crewPayments, setCrewPayments] = useState<CrewMealPayment[]>([]);
  const [cashAccounts, setCashAccounts] = useState<CashAccount[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [availableSpjs, setAvailableSpjs] = useState<Spj[]>([]);
  const [allAgents, setAllAgents] = useState<Agent[]>([]);
  const [seatClasses, setSeatClasses] = useState<SeatClass[]>([]);

  // Sub-dialogs visibility
  const [disburseOpen, setDisburseOpen] = useState(false);
  const [returnOpen, setReturnOpen] = useState(false);
  const [additionalReqOpen, setAdditionalReqOpen] = useState(false);
  const [requestToApprove, setRequestToApprove] = useState<any>(null);
  const [isApprovingAddReq, setIsApprovingAddReq] = useState(false);
  const [rolloverOpen, setRolloverOpen] = useState(false);
  const [expenseFormOpen, setExpenseFormOpen] = useState(false);
  const [revenueFormOpen, setRevenueFormOpen] = useState(false);
  const [earlyPayoutOpen, setEarlyPayoutOpen] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<CrewMealPayment | null>(null);
  const [agentTicketModalOpen, setAgentTicketModalOpen] = useState(false);
  const [mealCouponModalOpen, setMealCouponModalOpen] = useState(false);
  const [selectedLegForMeal, setSelectedLegForMeal] = useState<any>(null);
  const [selectedMealRecord, setSelectedMealRecord] = useState<SpjMealRecord | null>(null);
  const [perpalModalOpen, setPerpalModalOpen] = useState(false);
  const [hotelModalOpen, setHotelModalOpen] = useState(false);
  const [fullSeatModalOpen, setFullSeatModalOpen] = useState(false);
  const [editingRevenue, setEditingRevenue] = useState<SpjRevenueDeclaration | null>(null);

  // Konfirmasi Pembatalan/Hapus Deklarasi Penerimaan
  const [revenueToDelete, setRevenueToDelete] = useState<SpjRevenueDeclaration | null>(null);
  const [isDeletingRevenue, setIsDeletingRevenue] = useState(false);

  // Konfirmasi Pembatalan/Hapus Hak Kompensasi Kru
  const [paymentToDelete, setPaymentToDelete] = useState<CrewMealPayment | null>(null);
  const [isDeletingPayment, setIsDeletingPayment] = useState(false);

  // Dialog Konfirmasi Kunci / Buka Kunci Keuangan SPJ
  const [genericConfirmDialog, setGenericConfirmDialog] = useState<{
    open: boolean;
    title: string;
    description: string;
    variant?: 'danger' | 'warning' | 'info';
    confirmText?: string;
    onConfirm: () => Promise<void>;
  }>({
    open: false,
    title: '',
    description: '',
    onConfirm: async () => {},
  });
  const [isGenericConfirmLoading, setIsGenericConfirmLoading] = useState(false);

  // Modal Buku Pembukuan Keuangan Eksekutif
  const [bookkeepingModalOpen, setBookkeepingModalOpen] = useState(false);

  // Operational related data
  const [spjMealRecords, setSpjMealRecords] = useState<SpjMealRecord[]>([]);
  const [restaurantsList, setRestaurantsList] = useState<Restaurant[]>([]);
  const [coordinationFees, setCoordinationFees] = useState<SpjCoordinationFee[]>([]);
  const [coordinatorsList, setCoordinatorsList] = useState<Coordinator[]>([]);
  const [selectedFeeForEdit, setSelectedFeeForEdit] = useState<SpjCoordinationFee | null>(null);
  const [editCoordinationFeeModalOpen, setEditCoordinationFeeModalOpen] = useState(false);

  useEffect(() => {
    if (id) {
      loadInitialData();
    }
  }, [id]);

  const loadInitialData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [spjRes, ujData] = await Promise.all([
        SpjService.getSpj(id),
        SpjFinanceService.getUj(id).catch(() => null),
      ]);
      setSpj(spjRes);
      if (ujData) setUj(ujData);

      // Segera buka tampilan (non-blocking) agar halaman langsung responsif
      setLoading(false);

      // Muat rincian lanjutan secara asinkron di latar belakang
      Promise.all([
        loadFinanceData(id),
        loadAccounts(id),
        loadAgentsAndSeatClasses(spjRes),
      ]).catch((bgErr) => {
        console.warn('Latar belakang pembukuan selesai dimuat dengan peringatan:', bgErr);
      });
    } catch (err) {
      console.error('Error memuat data dasar SPJ:', err);
      toast.error('Gagal memuat rincian SPJ.');
      setLoading(false);
    }
  };

  const loadFinanceData = async (spjId?: string) => {
    const targetId = spjId || id;
    if (!targetId) return;
    try {
      const [
        freshSpj,
        ujData,
        expensesData,
        revenuesData,
        paymentsData,
        ,
        coorData,
        mealRecordsData,
        restsData,
        coordsRes,
      ] = await Promise.all([
        SpjService.getSpj(targetId).catch(() => null),
        SpjFinanceService.getUj(targetId).catch(() => null),
        SpjFinanceService.getExpenses(targetId).catch(() => []),
        SpjFinanceService.getRevenues(targetId).catch(() => []),
        SpjFinanceService.getCrewPayments(targetId).catch(() => []),
        SpjFinanceService.getMealService(targetId).catch(() => null),
        CoordinationFeeService.getSpjFees(targetId).catch(() => []),
        RestaurantSettlementService.getSpjMealRecords(targetId).catch(() => []),
        RestaurantSettlementService.getRestaurants().catch(() => []),
        PartnerService.findAllCoordinators({ isActive: true }).catch(() => ({ data: [] })),
      ]);
      if (freshSpj) setSpj(freshSpj);
      setUj(ujData);
      setExpenses(expensesData || []);
      setRevenues(revenuesData || []);
      setCrewPayments(paymentsData || []);
      setCoordinationFees(coorData || []);
      setSpjMealRecords(mealRecordsData || []);
      setRestaurantsList(restsData || []);
      setCoordinatorsList(coordsRes.data || []);
    } catch {
      toast.error('Gagal memuat pembukuan keuangan SPJ.');
    }
  };

  const handleSyncCoordinationFees = async () => {
    if (!id) return;
    try {
      await CoordinationFeeService.syncSpjFee(id);
      toast.success('Uang koordinasi lapangan SPJ berhasil disinkronkan & diakrualkan!');
      loadFinanceData(id);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gagal menyinkronkan uang koordinasi.');
    }
  };

  const handleDeleteCoordinationFee = async (feeId: string) => {
    try {
      await CoordinationFeeService.deleteFee(feeId);
      toast.success('Uang koordinasi dan jurnal akrual berhasil dibatalkan!');
      loadFinanceData(id);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gagal menghapus uang koordinasi.');
    }
  };

  const loadAccounts = async (currentSpjId: string) => {
    try {
      const spjsRes = await SpjService.getSpjs({ limit: 50 });
      setAvailableSpjs(spjsRes.data?.filter((s) => s.id !== currentSpjId) || []);

      // Selalu muat rekening bank agar dropdown tiket agen transfer bank (BANK_TRANSFER) dapat memilih rekening tujuan (misal BCA Ops AKAP)
      const bankRes = await CashBankService.findAllBankAccounts({ includeInactive: false }).catch(() => ({ data: [] }));
      setBankAccounts(bankRes.data || []);

      if (canDisburseUj) {
        const cashRes = await CashBankService.findAllCashAccounts({ includeInactive: false }).catch(() => ({ data: [] }));
        setCashAccounts(cashRes.data || []);
      }
    } catch {
      // silent fallback
    }
  };

  const loadAgentsAndSeatClasses = async (currentSpj: Spj) => {
    try {
      const allRes = await AgentService.findAll({ isActive: true });
      setAllAgents(allRes.data || []);

      const scRes = await VehicleService.getSeatClasses();
      const allGlobalSeatClasses: SeatClass[] = scRes.data || [];

      // Saring kelas kursi sesuai armada bus SPJ jika tersedia
      const busSeatClasses = currentSpj.vehicle?.seatClasses?.filter((vsc) => vsc.isActive !== false) || [];
      let availableSeatClasses: SeatClass[] = [];

      if (busSeatClasses.length > 0) {
        availableSeatClasses = busSeatClasses
          .map((vsc) => {
            const scId = vsc.seatClassId || vsc.seatClass?.id;
            const globalSc = allGlobalSeatClasses.find((g) => g.id === scId || g.code === vsc.className);
            const baseName = vsc.seatClass?.name || globalSc?.name || vsc.className;
            return {
              id: scId || globalSc?.id || vsc.id,
              name: `${baseName} (${vsc.seatCapacity} Kursi)`,
              code: globalSc?.code || vsc.className,
              isActive: true,
            } as SeatClass;
          })
          .filter((sc) => !!sc.id);
      }

      if (availableSeatClasses.length === 0) {
        availableSeatClasses = allGlobalSeatClasses;
      }
      setSeatClasses(availableSeatClasses);
    } catch {
      // silent fallback
    }
  };

  const handleRefresh = async () => {
    if (!id) return;
    setRefreshing(true);
    try {
      const spjRes = await SpjService.getSpj(id);
      setSpj(spjRes);
      await Promise.all([
        loadFinanceData(id),
        loadAgentsAndSeatClasses(spjRes),
      ]);
      toast.success('Data keuangan SPJ berhasil diperbarui.');
    } catch {
      toast.error('Gagal menyinkronkan data keuangan.');
    } finally {
      setRefreshing(false);
    }
  };

  const handleStartSpj = async () => {
    if (!id || !spj) return;
    try {
      await SpjService.startSpj(id);
      toast.success(`Armada bus '${spj.vehicle?.code}' resmi diberangkatkan (IN_PROGRESS)!`);
      handleRefresh();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gagal memberangkatkan bus.');
    }
  };

  const handleCompleteSpj = async () => {
    if (!id || !spj) return;
    try {
      await SpjService.completeSpj(id);
      toast.success(`Operasional bus '${spj.vehicle?.code}' selesai (COMPLETED).`);
      handleRefresh();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gagal menyelesaikan operasional SPJ.');
    }
  };

  const handleLockFinancial = () => {
    if (!id || !spj) return;
    setGenericConfirmDialog({
      open: true,
      title: 'Kunci Seluruh Form Keuangan & Ajukan ke Kasir',
      description: `Kunci seluruh pengeluaran, penerimaan tiket, dan kompensasi SPJ '${spj.spjNo}'?\n\nStatus finansial akan beralih ke UNDER_REVIEW dan seluruh input dikunci agar Kasir Pool dapat melakukan rekonsiliasi fisik kas tanpa perubahan data.`,
      variant: 'info',
      confirmText: 'Kunci & Ajukan ke Kasir',
      onConfirm: async () => {
        setIsGenericConfirmLoading(true);
        try {
          await SpjService.lockFinancialReview(id);
          toast.success(`Keuangan SPJ '${spj.spjNo}' berhasil dikunci (UNDER_REVIEW). Siap untuk Kasir Pool!`);
          setGenericConfirmDialog((prev) => ({ ...prev, open: false }));
          handleRefresh();
        } catch (err: any) {
          toast.error(err.response?.data?.message || 'Gagal mengunci keuangan SPJ.');
        } finally {
          setIsGenericConfirmLoading(false);
        }
      },
    });
  };

  const handleUnlockFinancial = () => {
    if (!id || !spj) return;
    setGenericConfirmDialog({
      open: true,
      title: 'Buka Kembali Kunci Keuangan SPJ',
      description: `Buka kembali kunci keuangan SPJ '${spj.spjNo}' ke status PENDING_SETTLEMENT?\n\nTim staf admin/finance akan dapat menginput nota susulan atau mengoreksi data sebelum diajukan kembali ke Kasir Pool.`,
      variant: 'warning',
      confirmText: 'Buka Kunci untuk Revisi',
      onConfirm: async () => {
        setIsGenericConfirmLoading(true);
        try {
          await SpjService.unlockFinancialReview(id, 'Koreksi nota / tiket oleh admin');
          toast.success(`Kunci keuangan SPJ '${spj.spjNo}' berhasil dibuka (PENDING_SETTLEMENT).`);
          setGenericConfirmDialog((prev) => ({ ...prev, open: false }));
          handleRefresh();
        } catch (err: any) {
          toast.error(err.response?.data?.message || 'Gagal membuka kunci keuangan.');
        } finally {
          setIsGenericConfirmLoading(false);
        }
      },
    });
  };

  // -------------------------------------------------------------
  // HANDLERS
  // -------------------------------------------------------------

  const handleProcessAddReq = async (requestId: string, status: 'APPROVED' | 'REJECTED') => {
    try {
      await SpjFinanceService.processAdditionalRequest(requestId, {
        status,
        rejectionReason: status === 'REJECTED' ? 'Tidak disetujui oleh manajemen' : undefined,
      });
      toast.success(`Pengajuan tambahan UJ berhasil di-${status.toLowerCase()}!`);
      if (id) loadFinanceData(id);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gagal memproses pengajuan tambahan.');
    }
  };

  const handleConfirmApproveAddReq = async (payload: {
    paymentMethod: any;
    bankAccountId?: string;
    cashAccountId?: string;
    receiptRef?: string;
  }) => {
    if (!requestToApprove) return;
    setIsApprovingAddReq(true);
    try {
      await SpjFinanceService.processAdditionalRequest(requestToApprove.id, {
        status: 'APPROVED',
        ...payload,
      });
      toast.success('Pengajuan tambahan UJ berhasil disetujui & dicairkan dari rekening terpilih!');
      setRequestToApprove(null);
      if (id) loadFinanceData(id);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gagal memproses persetujuan tambahan UJ.');
    } finally {
      setIsApprovingAddReq(false);
    }
  };

  const handleVerifyExpense = async (expenseId: string, status: 'APPROVED' | 'REJECTED') => {
    try {
      await SpjFinanceService.verifyExpense(expenseId, status);
      toast.success(`Pengeluaran berhasil di-${status === 'APPROVED' ? 'verifikasi' : 'tolak'}!`);
      if (id) loadFinanceData(id);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gagal memperbarui status nota.');
    }
  };

  const handleDeleteExpense = async (expenseId: string) => {
    try {
      await SpjFinanceService.deleteExpense(expenseId);
      toast.success('Pengeluaran berhasil dihapus.');
      if (id) loadFinanceData(id);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gagal menghapus pengeluaran.');
    }
  };

  const requestDeleteRevenue = (revenueId: string) => {
    const rev = revenues.find((r) => r.id === revenueId);
    if (!rev) return;
    setRevenueToDelete(rev);
  };

  const handleEditRevenue = (rev: SpjRevenueDeclaration) => {
    if (spj?.financialStatus === 'SETTLED') {
      toast.error('SPJ telah selesai direkonsiliasi (SETTLED). Penerimaan dikunci.');
      return;
    }
    if (rev.status === 'VERIFIED') {
      toast.error('Penerimaan telah diverifikasi kasir dan tidak dapat diubah.');
      return;
    }
    setEditingRevenue(rev);
    if (rev.declarationType === 'TICKET_AGENT' || rev.agentId) {
      setAgentTicketModalOpen(true);
    } else {
      setRevenueFormOpen(true);
    }
  };

  const executeDeleteRevenue = async () => {
    if (!revenueToDelete) return;
    setIsDeletingRevenue(true);
    try {
      await SpjFinanceService.deleteRevenue(revenueToDelete.id);
      toast.success('Deklarasi penerimaan beserta dokumen AR/AP terkait berhasil dihapus.');
      setRevenueToDelete(null);
      if (id) loadFinanceData(id);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gagal menghapus deklarasi penerimaan.');
    } finally {
      setIsDeletingRevenue(false);
    }
  };

  const executeDeleteCrewPayment = async () => {
    if (!paymentToDelete) return;
    setIsDeletingPayment(true);
    try {
      await SpjFinanceService.deleteCrewPayment(paymentToDelete.id);
      toast.success(`Baris hak kompensasi (${paymentToDelete.paymentCategory}) berhasil dihapus.`);
      setPaymentToDelete(null);
      if (id) loadFinanceData(id);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gagal menghapus baris kompensasi kru.');
    } finally {
      setIsDeletingPayment(false);
    }
  };

  const handleSyncCrewPayments = async () => {
    if (!id) return;
    try {
      await SpjFinanceService.syncCrewPayments(id);
      toast.success('Hak kompensasi kru berhasil disinkronkan dari snapshot penugasan!');
      loadFinanceData(id);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gagal menyinkronkan hak kompensasi.');
    }
  };

  const handleDeleteMealRecord = async (recordId: string) => {
    try {
      await RestaurantSettlementService.deleteMealRecord(recordId);
      toast.success('Catatan kupon makan dan jurnal akrual berhasil dibatalkan!');
      loadFinanceData(id);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gagal menghapus kupon makan.');
    }
  };

  // Kalkulasi Total Finansial untuk KPI & Header Sub-bagian
  const isWisata = spj?.serviceType === 'WISATA';
  const totalRevenuesGross = revenues.reduce((acc, r) => acc + Number(r.amount || 0), 0);
  const totalTicketsSold = revenues.reduce((acc, r) => acc + Number(r.ticketCount || 0), 0);
  const totalAgentCommissions = revenues.reduce((acc, r) => acc + Number(r.agentCommissionAmount || 0), 0);
  const cargoDeclarations = revenues.filter((r) => r.declarationType?.includes('CARGO'));
  const totalCargoAmount = cargoDeclarations.reduce((acc, r) => acc + Number(r.amount || 0), 0);

  const totalExpensesAmount = expenses.reduce((acc, e) => acc + Number(e.amount || 0), 0);
  const totalFuelLiters = expenses
    .filter((e) => e.expenseType === 'FUEL')
    .reduce((acc, e) => acc + Number(e.fuelLiters || 0), 0);

  const vehicleCapacity = spj?.vehicle?.capacity || 24;

  // Sinkronisasi dinamis manifes per leg dari tiket riil agar tidak terjadi desinkronisasi/stale state
  const legsWithDynamicPax = (spj?.legs || []).map((leg) => {
    const legTicketPax = revenues
      .filter((r) => r.spjLegId === leg.id)
      .reduce((sum, r) => sum + Number(r.ticketCount || 0), 0);
    return {
      ...leg,
      passengerCount: Math.max(leg.passengerCount || 0, legTicketPax),
    };
  });

  const totalManifestPax = legsWithDynamicPax.reduce((acc, l) => acc + (l.passengerCount || 0), 0);
  const maxLegPax = legsWithDynamicPax.reduce((acc, l) => Math.max(acc, l.passengerCount || 0), 0);

  // Evaluasi Full Seat Per-Leg (Sesuai Blueprint Addendum v1.9)
  // Syarat: Keterisian tiket/manifes pada leg tersebut mencapai 100% kapasitas kursi fisik bus
  const fullSeatEligibleLegs = legsWithDynamicPax.filter(
    (l) => vehicleCapacity > 0 && (l.passengerCount || 0) >= vehicleCapacity,
  );
  const isFullSeatEligible = !isWisata && fullSeatEligibleLegs.length > 0;

  const totalMealCoupons = spjMealRecords.reduce((acc, r) => acc + (r.actualPax || 0), 0);
  const totalEstimatedMealCost = spjMealRecords.reduce((acc, r) => acc + Number(r.totalAmount || 0), 0);

  const totalCrewComp = crewPayments.reduce((acc, c) => acc + Number(c.amount || 0), 0);
  const totalCrewPaid = crewPayments.filter((c) => c.status === 'PAID').reduce((acc, c) => acc + Number(c.amount || 0), 0);
  const totalCrewPending = crewPayments.filter((c) => c.status !== 'PAID').reduce((acc, c) => acc + Number(c.amount || 0), 0);

  const totalCoordinationFee = coordinationFees.reduce((acc, f) => acc + Number(f.totalFee || 0), 0);
  const totalCoordinationTickets = coordinationFees.reduce((acc, f) => acc + (f.ticketCount || 0), 0);
  const isSettled = spj?.financialStatus === 'SETTLED';

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-3">
        <RefreshCw className="w-8 h-8 text-primary animate-spin" />
        <p className="text-sm text-muted-foreground font-medium">Memuat seluruh pembukuan keuangan SPJ...</p>
      </div>
    );
  }

  if (!spj) {
    return (
      <div className="text-center py-20 space-y-4">
        <h3 className="text-lg font-bold text-foreground">Dokumen SPJ Tidak Ditemukan</h3>
        <Button onClick={() => navigate('/spjs')}>
          <ArrowLeft className="w-4 h-4 mr-1.5" /> Kembali ke Daftar SPJ
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6 w-full">
      {/* 1. Header & Operational Status Banners */}
      <FinanceHeaderBanners
        spj={spj}
        uj={uj}
        refreshing={refreshing}
        canDisburseUj={canManageSpj}
        onRefresh={handleRefresh}
        onBack={() => navigate('/spjs')}
        onCompleteSpj={handleCompleteSpj}
        onStartSpj={canManageSpj ? handleStartSpj : undefined}
        onLockFinance={canManageSpj ? handleLockFinancial : undefined}
        onUnlockFinance={canManageSpj ? handleUnlockFinancial : undefined}
      />

      {/* 2. Executive KPI Summary Cards */}
      <KpiSummaryCards
        uj={uj}
        expensesCount={expenses.length}
        totalRevenuesGross={totalRevenuesGross}
        revenuesCount={revenues.length}
        totalCrewComp={totalCrewComp}
        crewPaymentsCount={crewPayments.length}
      />

      {/* 3. Card Induk Dokumen Keuangan SPJ */}
      <Card className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs rounded-2xl overflow-hidden w-full">
        <CardHeader className="p-5 border-b border-slate-200/80 dark:border-white/10 bg-slate-50/50 dark:bg-zinc-900/40">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <CardTitle className="text-lg font-bold text-foreground flex items-center gap-2">
                <FileText className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                Rincian Pembukuan Operasional &amp; Keuangan SPJ
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground mt-0.5">
                Dokumen tunggal pertanggungjawaban modal jalan, pengeluaran operasional, pendapatan kotor tiket agen &amp; kargo, serta hak kompensasi kru.
              </CardDescription>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setBookkeepingModalOpen(true)}
                className="h-7 text-xs gap-1.5 border-emerald-300 text-emerald-800 bg-emerald-50/70 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800"
              >
                <BookOpen className="w-3.5 h-3.5" />
                Buku Pembukuan Keuangan
              </Button>
              <Badge variant="outline" className="text-xs font-mono">
                Ops: <strong className="ml-1 text-foreground">{spj.operationalStatus}</strong>
              </Badge>
              <Badge
                variant={
                  spj.financialStatus === 'SETTLED'
                    ? 'default'
                    : spj.financialStatus === 'DISCREPANCY'
                      ? 'destructive'
                      : 'secondary'
                }
                className="text-xs font-mono font-bold"
              >
                Fin: {spj.financialStatus}
              </Badge>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-6 space-y-8 divide-y divide-slate-200/70 dark:divide-white/10">
          {/* Bagian 1: Uang Jalan (UJ) */}
          <SectionUj
            uj={uj}
            canDisburseUj={canDisburseUj}
            canManageSpj={canManageSpj}
            isDraft={isDraft}
            isTripInProgress={isTripInProgress}
            isTripCompleted={isTripCompleted}
            isCancelled={isCancelled}
            onOpenDisburse={() => {
              if (!canDisburseUj) {
                toast.error('Akses ditolak: Anda tidak memiliki wewenang untuk mencairkan UJ (memerlukan izin SPJ:disburse_uj).');
                return;
              }
              setDisburseOpen(true);
            }}
            onOpenReturn={() => {
              if (!isTripCompleted && !isCancelled) {
                toast.info('Pengembalian sisa UJ dilakukan setelah perjalanan selesai (COMPLETED) dan bus tiba kembali di pool.');
                return;
              }
              setReturnOpen(true);
            }}
            onOpenAdditionalReq={() => {
              if (!isTripInProgress) {
                toast.info('Permintaan tambahan UJ hanya aktif saat armada bus sedang dalam perjalanan (status: IN_PROGRESS).');
                return;
              }
              setAdditionalReqOpen(true);
            }}
            onOpenRollover={() => {
              if (spj?.financialStatus === 'SETTLED') {
                toast.info('Estafet rollover saldo UJ tidak dapat dilakukan karena SPJ sudah berstatus SETTLED.');
                return;
              }
              if (Number(uj?.balance || 0) <= 0) {
                toast.info('Tidak ada sisa saldo UJ yang dapat diestafetkan.');
                return;
              }
              setRolloverOpen(true);
            }}
            onProcessAddReq={handleProcessAddReq}
            onOpenApproveAddReq={(req) => setRequestToApprove(req)}
          />

          {/* Bagian 2: Pengeluaran Operasional (BBM, Tol, dll) */}
          <SectionExpenses
            expenses={expenses}
            canDisburseUj={canManageSpj}
            financialStatus={spj?.financialStatus}
            totalExpensesAmount={totalExpensesAmount}
            totalFuelLiters={totalFuelLiters}
            totalCoordinationFee={totalCoordinationFee}
            totalCoordinationTickets={totalCoordinationTickets}
            onOpenExpenseForm={() => {
              if (spj?.financialStatus === 'SETTLED') {
                toast.error('SPJ telah selesai direkonsiliasi (SETTLED). Pencatatan nota ditutup.');
                return;
              }
              if (spj?.financialStatus === 'UNDER_REVIEW') {
                toast.error('Keuangan SPJ sedang dikunci untuk pemeriksaan Kasir Pool (UNDER_REVIEW). Silakan klik [Buka Kunci untuk Koreksi] di header.');
                return;
              }
              setExpenseFormOpen(true);
            }}
            onVerifyExpense={handleVerifyExpense}
            onDeleteExpense={handleDeleteExpense}
          />

          {/* Bagian 3: Kontrak Sewa Wisata (Wisata) ATAU Deklarasi Tiket Mitra Agen (AKAP) */}
          {isWisata ? (
            <SectionCharterBilling
              spj={spj}
              canDisburseUj={canManageSpj}
              onRefreshSpj={handleRefresh}
            />
          ) : (
            <SectionRevenues
              revenues={revenues}
              isWisata={isWisata}
              isDraft={isDraft}
              isTripCompleted={isTripCompleted}
              financialStatus={spj?.financialStatus}
              isCancelled={isCancelled}
              canDisburseUj={canManageSpj}
              totalTicketsSold={totalTicketsSold}
              totalRevenuesGross={totalRevenuesGross}
              totalAgentCommissions={totalAgentCommissions}
              cargoDeclarationsCount={cargoDeclarations.length}
              totalCargoAmount={totalCargoAmount}
              onOpenAgentTicket={() => {
                if (spj?.financialStatus === 'SETTLED') {
                  toast.error('SPJ telah selesai direkonsiliasi (SETTLED). Penjualan tiket agen dikunci.');
                  return;
                }
                if (spj?.financialStatus === 'UNDER_REVIEW') {
                  toast.error('Keuangan SPJ sedang dikunci untuk pemeriksaan Kasir Pool (UNDER_REVIEW). Silakan klik [Buka Kunci untuk Koreksi] di header.');
                  return;
                }
                setEditingRevenue(null);
                setAgentTicketModalOpen(true);
              }}
              onOpenRevenueForm={() => {
                if (spj?.financialStatus === 'SETTLED') {
                  toast.error('SPJ telah selesai direkonsiliasi (SETTLED). Penambahan penerimaan dikunci.');
                  return;
                }
                if (spj?.financialStatus === 'UNDER_REVIEW') {
                  toast.error('Keuangan SPJ sedang dikunci untuk pemeriksaan Kasir Pool (UNDER_REVIEW). Silakan klik [Buka Kunci untuk Koreksi] di header.');
                  return;
                }
                setEditingRevenue(null);
                setRevenueFormOpen(true);
              }}
              onEditRevenue={handleEditRevenue}
              onDeleteRevenue={requestDeleteRevenue}
            />
          )}

          {/* Bagian 4: Tagihan Servis Makan Restoran Mitra */}
          <SectionMealServices
            legs={legsWithDynamicPax}
            spjMealRecords={spjMealRecords}
            totalMealCoupons={totalMealCoupons}
            totalManifestPax={totalManifestPax}
            totalEstimatedMealCost={totalEstimatedMealCost}
            isWisata={isWisata}
            financialStatus={spj?.financialStatus}
            onManageSettlements={() =>
              navigate(`/finance/restaurant-settlements${isSettled ? '?tab=batches' : ''}`)
            }
            onOpenMealCoupon={(leg, existingRecord) => {
              if (spj?.financialStatus === 'SETTLED') {
                toast.error('SPJ telah selesai direkonsiliasi (SETTLED). Kupon makan dikunci.');
                return;
              }
              if (spj?.financialStatus === 'UNDER_REVIEW') {
                toast.error('Keuangan SPJ sedang dikunci untuk pemeriksaan Kasir Pool (UNDER_REVIEW). Silakan buka kunci terlebih dahulu.');
                return;
              }
              setSelectedLegForMeal(leg);
              setSelectedMealRecord(existingRecord || null);
              setMealCouponModalOpen(true);
            }}
            onDeleteMealRecord={handleDeleteMealRecord}
          />

          {/* Bagian 5: Beban Koordinasi Lapangan (52105) */}
          <SectionCoordinationFees
            coordinationFees={coordinationFees}
            totalCoordinationFee={totalCoordinationFee}
            totalCoordinationTickets={totalCoordinationTickets}
            isWisata={isWisata}
            isTripInProgress={isTripInProgress}
            isTripCompleted={isTripCompleted}
            financialStatus={spj?.financialStatus}
            onSyncCoordination={() => {
              if (spj?.financialStatus === 'SETTLED') {
                toast.error('SPJ telah selesai direkonsiliasi (SETTLED). Sinkronisasi koordinasi dikunci.');
                return;
              }
              if (!isTripInProgress && !isTripCompleted) {
                toast.info('Sinkronisasi uang koordinasi aktif setelah bus diberangkatkan (IN_PROGRESS) atau setelah tiba.');
                return;
              }
              handleSyncCoordinationFees();
            }}
            onManageCoordinationFees={() =>
              navigate(`/finance/coordination-fees${isSettled ? '?tab=batches' : ''}`)
            }
            onDeleteCoordinationFee={handleDeleteCoordinationFee}
            onEditCoordinationFee={(fee) => {
              if (spj?.financialStatus === 'SETTLED') {
                toast.error('SPJ telah selesai direkonsiliasi (SETTLED). Penyesuaian uang koordinasi dikunci.');
                return;
              }
              setSelectedFeeForEdit(fee);
              setEditCoordinationFeeModalOpen(true);
            }}
          />

          {/* Bagian 6: Hak Kompensasi Kru */}
          <SectionCrewCompensations
            crewPayments={crewPayments}
            totalCrewComp={totalCrewComp}
            totalCrewPaid={totalCrewPaid}
            totalCrewPending={totalCrewPending}
            isWisata={isWisata}
            isTripInProgress={isTripInProgress}
            isTripCompleted={isTripCompleted}
            financialStatus={spj?.financialStatus}
            canDisburseUj={canDisburseUj}
            canUpdateSpj={canUpdateSpj}
            vehicleCapacity={vehicleCapacity}
            maxOccupancyPax={maxLegPax}
            isFullSeatEligible={isFullSeatEligible}
            fullSeatEligibleLegsCount={fullSeatEligibleLegs.length}
            onOpenPerpal={() => {
              if (spj?.financialStatus === 'SETTLED') {
                toast.error('SPJ telah selesai direkonsiliasi (SETTLED). Penambahan uang perpal dikunci.');
                return;
              }
              if (isWisata) {
                toast.info('Uang perpal menginap di terminal hanya berlaku untuk layanan AKAP. Untuk wisata gunakan Hak Uang Hotel Kru.');
                return;
              }
              if (!isTripInProgress && !isTripCompleted) {
                toast.info('Uang perpal kru (menginap di terminal) dicatat saat bus sedang beroperasi (IN_PROGRESS) atau setelah tiba.');
                return;
              }
              setPerpalModalOpen(true);
            }}
            onOpenHotel={() => {
              if (spj?.financialStatus === 'SETTLED') {
                toast.error('SPJ telah selesai direkonsiliasi (SETTLED). Penambahan uang hotel dikunci.');
                return;
              }
              if (!isWisata) {
                toast.info('Hak uang hotel hanya berlaku untuk layanan bus pariwisata/charter. Untuk AKAP gunakan Uang Perpal Terminal.');
                return;
              }
              if (!isTripInProgress && !isTripCompleted) {
                toast.info('Uang hotel kru dicatat saat armada bus wisata sedang beroperasi (IN_PROGRESS) atau setelah tiba.');
                return;
              }
              setHotelModalOpen(true);
            }}
            onOpenFullSeat={() => {
              if (spj?.financialStatus === 'SETTLED') {
                toast.error('SPJ telah selesai direkonsiliasi (SETTLED). Klaim bonus dikunci.');
                return;
              }
              if (!isTripInProgress && !isTripCompleted) {
                toast.info('Klaim bonus full seat kru dicatat saat bus sedang beroperasi (IN_PROGRESS) atau setelah tiba.');
                return;
              }
              setFullSeatModalOpen(true);
            }}
            onSyncCrewPayments={() => {
              if (spj?.financialStatus === 'SETTLED') {
                toast.error('SPJ telah selesai direkonsiliasi (SETTLED). Sinkronisasi hak kru dikunci.');
                return;
              }
              handleSyncCrewPayments();
            }}
            onOpenEarlyPayout={(pay) => {
              setSelectedPayment(pay);
              setEarlyPayoutOpen(true);
            }}
            onDeleteCrewPayment={(pay) => setPaymentToDelete(pay)}
          />
        </CardContent>
      </Card>

      {/* ========================================================= */}
      {/* SELURUH DIALOG MODALS                                     */}
      {/* ========================================================= */}
      <AgentTicketModal
        open={agentTicketModalOpen}
        onOpenChange={(open) => {
          setAgentTicketModalOpen(open);
          if (!open) setEditingRevenue(null);
        }}
        spj={spj}
        allAgents={allAgents}
        seatClasses={seatClasses}
        bankAccounts={bankAccounts}
        editingDeclaration={editingRevenue}
        onSuccess={() => {
          if (id) loadFinanceData(id);
        }}
      />

      <DisburseUjModal
        open={disburseOpen}
        onOpenChange={setDisburseOpen}
        spjId={id}
        spjNo={spj.spjNo}
        cashAccounts={cashAccounts}
        bankAccounts={bankAccounts}
        onSuccess={() => {
          if (id) loadFinanceData(id);
        }}
      />

      <ReturnUjModal
        open={returnOpen}
        onOpenChange={setReturnOpen}
        spjId={id}
        defaultAmount={uj?.balance ? String(uj.balance) : '0'}
        cashAccounts={cashAccounts}
        bankAccounts={bankAccounts}
        onSuccess={() => {
          if (id) loadFinanceData(id);
        }}
      />

      <AdditionalUjModal
        open={additionalReqOpen}
        onOpenChange={setAdditionalReqOpen}
        spjId={id}
        onSuccess={() => {
          if (id) loadFinanceData(id);
        }}
      />

      <ApproveAdditionalUjModal
        open={Boolean(requestToApprove)}
        onOpenChange={(open) => {
          if (!open) setRequestToApprove(null);
        }}
        request={requestToApprove}
        bankAccounts={bankAccounts}
        cashAccounts={cashAccounts}
        isSubmitting={isApprovingAddReq}
        onConfirm={handleConfirmApproveAddReq}
      />

      <RolloverUjModal
        open={rolloverOpen}
        onOpenChange={setRolloverOpen}
        spjId={id}
        currentSpj={spj}
        defaultAmount={uj?.balance ? String(uj.balance) : '0'}
        availableSpjs={availableSpjs}
        onSuccess={() => {
          if (id) loadFinanceData(id);
        }}
      />

      <ExpenseFormModal
        open={expenseFormOpen}
        onOpenChange={setExpenseFormOpen}
        spjId={id}
        onSuccess={() => {
          if (id) loadFinanceData(id);
        }}
      />

      <RevenueFormModal
        open={revenueFormOpen}
        onOpenChange={(open) => {
          setRevenueFormOpen(open);
          if (!open) setEditingRevenue(null);
        }}
        spjId={id}
        isWisata={isWisata}
        crewAssignments={spj.crewAssignments}
        legs={legsWithDynamicPax}
        editingDeclaration={editingRevenue}
        onSuccess={() => {
          if (id) loadFinanceData(id);
        }}
      />

      <EarlyPayoutModal
        open={earlyPayoutOpen}
        onOpenChange={setEarlyPayoutOpen}
        payment={selectedPayment}
        bankAccounts={bankAccounts}
        onSuccess={() => {
          setSelectedPayment(null);
          if (id) loadFinanceData(id);
        }}
      />

      <MealCouponModal
        open={mealCouponModalOpen}
        onOpenChange={(open) => {
          setMealCouponModalOpen(open);
          if (!open) setSelectedMealRecord(null);
        }}
        spjId={id}
        leg={selectedLegForMeal}
        existingRecord={selectedMealRecord}
        restaurantsList={restaurantsList}
        onSuccess={() => {
          if (id) loadFinanceData(id);
        }}
      />

      <EditCoordinationFeeModal
        open={editCoordinationFeeModalOpen}
        onOpenChange={(open) => {
          setEditCoordinationFeeModalOpen(open);
          if (!open) setSelectedFeeForEdit(null);
        }}
        fee={selectedFeeForEdit}
        coordinatorsList={coordinatorsList}
        onSuccess={() => {
          if (id) loadFinanceData(id);
        }}
      />

      <PerpalModal
        open={perpalModalOpen}
        onOpenChange={setPerpalModalOpen}
        spjId={id}
        crewAssignments={spj.crewAssignments}
        onSuccess={() => {
          if (id) loadFinanceData(id);
        }}
      />

      <HotelModal
        open={hotelModalOpen}
        onOpenChange={setHotelModalOpen}
        spjId={id}
        crewAssignments={spj.crewAssignments}
        onSuccess={() => {
          if (id) loadFinanceData(id);
        }}
      />

      <FullSeatModal
        open={fullSeatModalOpen}
        onOpenChange={setFullSeatModalOpen}
        spjId={id}
        vehicleCapacity={vehicleCapacity}
        crewAssignments={spj.crewAssignments}
        legs={legsWithDynamicPax}
        totalTicketsSold={totalTicketsSold}
        totalManifestPax={totalManifestPax}
        onSuccess={() => {
          if (id) loadFinanceData(id);
        }}
      />

      {/* ConfirmDialog Konfirmasi Hapus Penerimaan / Tiket Agen (Anti-Salah Klik) */}
      <ConfirmDialog
        open={Boolean(revenueToDelete)}
        onOpenChange={(open) => {
          if (!open) setRevenueToDelete(null);
        }}
        title="Konfirmasi Hapus Penerimaan / Tiket Agen"
        description={
          revenueToDelete
            ? `Apakah Anda yakin ingin menghapus penerimaan ini?\n\n` +
              `• Jenis: ${revenueToDelete.declarationType}\n` +
              `• Mitra / Pengirim: ${revenueToDelete.agent?.name || revenueToDelete.cargoSenderName || revenueToDelete.sourceReference || '-'}\n` +
              `• Nominal Bruto: ${formatRupiah(revenueToDelete.amount)}\n\n` +
              `Perhatian: Tindakan ini akan menghapus dokumen faktur piutang (AR Invoice) dan tagihan komisi (AP Bill) yang belum lunas, serta membalikkan pencatatan jurnal di Buku Besar GL.`
            : ''
        }
        variant="danger"
        confirmText="Ya, Hapus Penerimaan"
        cancelText="Batal"
        isLoading={isDeletingRevenue}
        onConfirm={executeDeleteRevenue}
      />

      {/* ConfirmDialog Konfirmasi Hapus Baris Kompensasi Kru (Anti-Salah Klik) */}
      <ConfirmDialog
        open={Boolean(paymentToDelete)}
        onOpenChange={(open) => {
          if (!open) setPaymentToDelete(null);
        }}
        title="Konfirmasi Batalkan Hak Kompensasi Kru"
        description={
          paymentToDelete
            ? `Apakah Anda yakin ingin membatalkan/menghapus baris hak kompensasi ini?\n\n` +
              `• Penerima: ${paymentToDelete.crew?.name || 'Kru SPJ'}\n` +
              `• Kategori: ${paymentToDelete.paymentCategory}\n` +
              `• Nominal: ${formatRupiah(paymentToDelete.amount)}\n\n` +
              `Perhatian: Tindakan ini hanya dapat dilakukan sebelum kasir pool mencairkan kas pembayaran (status masih PENDING).`
            : ''
        }
        variant="danger"
        confirmText="Ya, Batalkan Kompensasi"
        cancelText="Batal"
        isLoading={isDeletingPayment}
        onConfirm={executeDeleteCrewPayment}
      />

      {/* ConfirmDialog Konfirmasi Kunci / Buka Kunci Keuangan SPJ */}
      <ConfirmDialog
        open={genericConfirmDialog.open}
        onOpenChange={(open) => {
          if (!open) setGenericConfirmDialog((prev) => ({ ...prev, open: false }));
        }}
        title={genericConfirmDialog.title}
        description={genericConfirmDialog.description}
        variant={genericConfirmDialog.variant || 'info'}
        confirmText={genericConfirmDialog.confirmText || 'Konfirmasi'}
        cancelText="Batal"
        isLoading={isGenericConfirmLoading}
        onConfirm={genericConfirmDialog.onConfirm}
      />

      {/* Modal Buku Pembukuan Keuangan Perjalanan (Eksekutif) */}
      <TripProfitabilityDetailModal
        open={bookkeepingModalOpen}
        onOpenChange={setBookkeepingModalOpen}
        spjId={id || null}
        viewMode="BY_JOURNEY_GROUP"
      />
    </div>
  );
}
