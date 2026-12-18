import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import ConfirmDialog from '@/components/shared/confirm-dialog';
import { CustomerService } from '@/services/customer.service';
import { RouteService } from '@/services/route.service';
import { TripScheduleService } from '@/services/trip-schedule.service';
import { UserService } from '@/services/user.service';
import { VehicleService } from '@/services/vehicle.service';
import type {
  ConflictCheckResult,
  CreateTripScheduleFormData,
  Customer,
  Route,
  TripSchedule,
  TripServiceType,
  User,
  Vehicle,
} from '@/types';
import { Clock, FileText, Lock } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { preventEnterSubmit } from '@/lib/utils';
import QuickCustomerModal from './quick-customer-modal';
import { CharterSection } from './schedule-modal/charter-section';
import { FooterActions } from './schedule-modal/footer-actions';
import { LockedBanner } from './schedule-modal/locked-banner';
import { PlottingSection } from './schedule-modal/plotting-section';
import { RouteSection } from './schedule-modal/route-section';
import { TimingSection } from './schedule-modal/timing-section';
import { splitIsoToDateAndTime } from './schedule-modal/utils';

interface ScheduleModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  schedule?: TripSchedule | null;
  onSuccess: () => void;
  onConfirmSchedule?: (id: string, no: string) => void;
  onGenerateSpj?: (schedule: TripSchedule) => void;
  onDeleteSchedule?: (id: string, no: string) => void;
}

export default function ScheduleModal({
  open,
  onOpenChange,
  schedule,
  onSuccess,
  onGenerateSpj,
  onDeleteSchedule,
}: ScheduleModalProps) {
  const [loading, setLoading] = useState(false);
  const [checkingConflict, setCheckingConflict] = useState(false);
  const [quickCustomerModalOpen, setQuickCustomerModalOpen] = useState(false);

  // Current active schedule state inside modal
  const [currentSchedule, setCurrentSchedule] = useState<TripSchedule | null>(
    schedule || null,
  );
  const [reopenConfirmOpen, setReopenConfirmOpen] = useState(false);
  const [isReopening, setIsReopening] = useState(false);

  useEffect(() => {
    setCurrentSchedule(schedule || null);
  }, [schedule]);

  // Status proteksi: jika sudah ada SPJ atau status non-DRAFT, jadwal terkunci mutlak (Read-Only)
  const hasSpj = Boolean(currentSchedule?.spjId || currentSchedule?.spj);
  const isLocked = Boolean(
    hasSpj ||
      currentSchedule?.status === 'IN_PROGRESS' ||
      currentSchedule?.status === 'COMPLETED' ||
      currentSchedule?.status === 'CANCELLED' ||
      (currentSchedule && currentSchedule.status !== 'DRAFT'),
  );

  // Master Data
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [drivers, setDrivers] = useState<User[]>([]);
  const [conductors, setConductors] = useState<User[]>([]);
  const [routes, setRoutes] = useState<Route[]>([]);

  // Form State
  const [serviceType, setServiceType] = useState<TripServiceType>('AKAP');
  const [routeId, setRouteId] = useState<string>('');
  const [vehicleId, setVehicleId] = useState<string>('');

  // Tanggal & Jam Terpisah (24-Jam Format)
  const [departureDate, setDepartureDate] = useState<string>('');
  const [departureTime, setDepartureTime] = useState<string>('07:30');
  const [returnDate, setReturnDate] = useState<string>('');
  const [returnTime, setReturnTime] = useState<string>('19:00');

  const [origin, setOrigin] = useState<string>('');
  const [destination, setDestination] = useState<string>('');
  const [customerId, setCustomerId] = useState<string>('');
  const [picName, setPicName] = useState<string>('');
  const [picPhone, setPicPhone] = useState<string>('');
  const [pickupNotes, setPickupNotes] = useState<string>('');
  const [totalPackagePrice, setTotalPackagePrice] = useState<number>(0);
  const [plannedDriver1Id, setPlannedDriver1Id] = useState<string>('');
  const [plannedDriver2Id, setPlannedDriver2Id] = useState<string>('');
  const [plannedConductorId, setPlannedConductorId] = useState<string>('');
  const [notes, setNotes] = useState<string>('');

  // Conflict / Buffer feedback state
  const [conflictResult, setConflictResult] =
    useState<ConflictCheckResult | null>(null);

  const resetForm = () => {
    setServiceType('AKAP');
    setRouteId('');
    setVehicleId('');
    const now = new Date();
    const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    const dep = splitIsoToDateAndTime(now);
    setDepartureDate(dep.date);
    setDepartureTime('07:30');

    const ret = splitIsoToDateAndTime(tomorrow);
    setReturnDate(ret.date);
    setReturnTime('19:00');

    setOrigin('');
    setDestination('');
    setCustomerId('');
    setPicName('');
    setPicPhone('');
    setPickupNotes('');
    setTotalPackagePrice(0);
    setPlannedDriver1Id('');
    setPlannedDriver2Id('');
    setPlannedConductorId('');
    setNotes('');
    setConflictResult(null);
  };

  const loadMasterData = async () => {
    try {
      const [vehRes, custRes, usersRes, routesRes] = await Promise.allSettled([
        VehicleService.findAll({ limit: 50 }),
        CustomerService.findAll({ limit: 100 }),
        UserService.findAll({ limit: 100 }),
        RouteService.findAll(),
      ]);

      if (vehRes.status === 'fulfilled') {
        setVehicles(vehRes.value.data?.data || []);
      }
      if (custRes.status === 'fulfilled') {
        setCustomers(custRes.value.data?.data || []);
      }
      if (routesRes.status === 'fulfilled') {
        setRoutes(routesRes.value.data || []);
      }
      if (usersRes.status === 'fulfilled') {
        const allUsers = usersRes.value.data?.data || [];
        const drvs = allUsers.filter(
          (u: User) =>
            u.roles?.some(
              (r) => r.name === 'CREW_DRIVER' || r.name === 'SUPER_ADMIN',
            ) || u.email?.includes('driver'),
        );
        const conds = allUsers.filter(
          (u: User) =>
            u.roles?.some(
              (r) =>
                r.name === 'CREW_CONDUCTOR' || r.name === 'CREW_STEWARDESS',
            ) ||
            u.email?.includes('conductor') ||
            u.email?.includes('stewardess'),
        );

        setDrivers(drvs.length > 0 ? drvs : allUsers);
        setConductors(conds.length > 0 ? conds : allUsers);
      }

      if (
        vehRes.status === 'rejected' &&
        custRes.status === 'rejected' &&
        usersRes.status === 'rejected' &&
        routesRes.status === 'rejected'
      ) {
        toast.error('Gagal memuat master data armada, rute, dan kru.');
      }
    } catch {
      toast.error('Gagal memuat master data armada, rute, dan kru.');
    }
  };

  useEffect(() => {
    if (open) {
      loadMasterData();
      if (schedule) {
        setServiceType(schedule.serviceType);
        setRouteId(schedule.routeId || '');
        setVehicleId(schedule.vehicleId || '');

        const dep = splitIsoToDateAndTime(schedule.plannedDepartureAt);
        setDepartureDate(dep.date);
        setDepartureTime(dep.time);

        const ret = splitIsoToDateAndTime(schedule.plannedReturnAt);
        setReturnDate(ret.date);
        setReturnTime(ret.time);

        setOrigin(schedule.origin);
        setDestination(schedule.destination);
        setCustomerId(schedule.customerId || '');
        setPicName(schedule.picName || '');
        setPicPhone(schedule.picPhone || '');
        setPickupNotes(schedule.pickupNotes || '');
        setTotalPackagePrice(Number(schedule.totalPackagePrice) || 0);
        setPlannedDriver1Id(schedule.plannedDriver1Id || '');
        setPlannedDriver2Id(schedule.plannedDriver2Id || '');
        setPlannedConductorId(schedule.plannedConductorId || '');
        setNotes(schedule.notes || '');
        setConflictResult(null);
      } else {
        resetForm();
      }
    }
  }, [open, schedule]);

  const selectedRoute = routes.find((r) => r.id === routeId);

  const handleRouteChange = (rId: string) => {
    if (rId === 'NONE' || rId === 'CUSTOM') {
      setRouteId('');
      return;
    }
    setRouteId(rId);
    const matched = routes.find((r) => r.id === rId);
    if (matched) {
      setOrigin(matched.origin);
      setDestination(matched.destination);
    }
  };

  const handleCustomerChange = (cId: string) => {
    setCustomerId(cId);
    const selected = customers.find((c) => c.id === cId);
    if (selected) {
      setPicName(selected.picName || '');
      setPicPhone(selected.phone || '');
    }
  };

  const handleQuickCustomerCreated = (newCustomer: Customer) => {
    setCustomers((prev) => [newCustomer, ...prev]);
    setCustomerId(newCustomer.id);
    setPicName(newCustomer.picName || '');
    setPicPhone(newCustomer.phone || '');
  };

  const handlePriceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = e.target.value.replace(/\D/g, '');
    const num = rawValue ? parseInt(rawValue, 10) : 0;
    setTotalPackagePrice(num);
  };

  const handleServiceTypeChange = (st: TripServiceType) => {
    setServiceType(st);
    setConflictResult(null);
    if (st === 'AKAP') {
      const akapRoute = routes.find(
        (r) => r.serviceType === 'AKAP' && r.isActive,
      );
      if (akapRoute) {
        setRouteId(akapRoute.id);
        setOrigin(akapRoute.origin);
        setDestination(akapRoute.destination);
      } else {
        setRouteId('');
        setOrigin('Pool Ciputat / Jakarta');
        setDestination('Terminal Giwangan Yogyakarta');
      }
      setTotalPackagePrice(0);
      setDepartureTime('07:30');
      setReturnTime('19:00');
    } else if (st === 'WISATA') {
      setRouteId('');
      setOrigin('Pool Ciputat / Tangerang');
      setDestination('');
      setTotalPackagePrice(0);
      setDepartureTime('06:00');
      setReturnTime('21:00');
    } else {
      setRouteId('');
      setOrigin('');
      setDestination('');
      setTotalPackagePrice(0);
      setDepartureTime('08:00');
      setReturnTime('17:00');
    }
  };

  const handleVehicleChange = (val: string) => {
    const selectedBus = val === 'NONE' ? '' : val;
    setVehicleId(selectedBus);
    setConflictResult(null);
    if (selectedBus && !isTimeInvalid && departureDate && returnDate) {
      handleCheckConflict({ vehicleId: selectedBus });
    }
  };

  const handleDriver1Change = (val: string) => {
    const selectedDriver = val === 'NONE' ? '' : val;
    setPlannedDriver1Id(selectedDriver);
    setConflictResult(null);
    if (selectedDriver && !isTimeInvalid && departureDate && returnDate) {
      handleCheckConflict({ plannedDriver1Id: selectedDriver });
    }
  };

  const handleDriver2Change = (val: string) => {
    const selectedDriver2 = val === 'NONE' ? '' : val;
    setPlannedDriver2Id(selectedDriver2);
    setConflictResult(null);
    if (selectedDriver2 && !isTimeInvalid && departureDate && returnDate) {
      handleCheckConflict({ plannedDriver2Id: selectedDriver2 });
    }
  };

  const handleConductorChange = (val: string) => {
    const selectedCond = val === 'NONE' ? '' : val;
    setPlannedConductorId(selectedCond);
    setConflictResult(null);
    if (selectedCond && !isTimeInvalid && departureDate && returnDate) {
      handleCheckConflict({ plannedConductorId: selectedCond });
    }
  };

  const handleDurationPreset = (daysAdd: number) => {
    if (!departureDate) return;
    const d = new Date(departureDate);
    d.setDate(d.getDate() + (daysAdd - 1));
    const pad = (n: number) => String(n).padStart(2, '0');
    const newRetDate = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    setReturnDate(newRetDate);
    setReturnTime('21:00');
    setConflictResult(null);
  };

  // Validasi & Kalkulasi Durasi
  const departureDateTime = new Date(
    `${departureDate || '2000-01-01'}T${departureTime || '00:00'}:00`,
  );
  const returnDateTime = new Date(
    `${returnDate || '2000-01-01'}T${returnTime || '00:00'}:00`,
  );

  const isTimeInvalid =
    !departureDate ||
    !returnDate ||
    returnDateTime.getTime() <= departureDateTime.getTime();

  // Hitung Hari Kalender
  const d1 = new Date(departureDate || new Date());
  const d2 = new Date(returnDate || new Date());
  const daysCount = Math.max(
    1,
    Math.round((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24)) + 1,
  );
  const nightsCount = Math.max(0, daysCount - 1);
  const diffHours = !isTimeInvalid
    ? Math.round(
        ((returnDateTime.getTime() - departureDateTime.getTime()) /
          (1000 * 60 * 60)) *
          10,
      ) / 10
    : 0;

  const handleCheckConflict = async (override?: {
    vehicleId?: string;
    plannedDriver1Id?: string;
    plannedDriver2Id?: string;
    plannedConductorId?: string;
  }) => {
    if (isTimeInvalid) {
      toast.warning(
        'Pastikan waktu kepulangan lebih lama daripada waktu keberangkatan.',
      );
      return;
    }

    const currentVId =
      override?.vehicleId !== undefined ? override.vehicleId : vehicleId;
    const currentD1Id =
      override?.plannedDriver1Id !== undefined
        ? override.plannedDriver1Id
        : plannedDriver1Id;
    const currentD2Id =
      override?.plannedDriver2Id !== undefined
        ? override.plannedDriver2Id
        : plannedDriver2Id;
    const currentCId =
      override?.plannedConductorId !== undefined
        ? override.plannedConductorId
        : plannedConductorId;

    if (!currentVId && !currentD1Id && !currentD2Id && !currentCId) {
      setConflictResult(null);
      return;
    }

    setCheckingConflict(true);
    try {
      const crewIds: string[] = [];
      if (currentD1Id) crewIds.push(currentD1Id);
      if (currentD2Id) crewIds.push(currentD2Id);
      if (currentCId) crewIds.push(currentCId);

      const res = await TripScheduleService.checkConflict({
        vehicleId: currentVId || undefined,
        crewIds,
        departureAt: departureDateTime.toISOString(),
        returnAt: returnDateTime.toISOString(),
        excludeScheduleId: schedule?.id,
      });

      setConflictResult(res);
      if (res.hasConflict) {
        toast.error('Terdeteksi bentrok jadwal operasional!', {
          description: res.conflictDetails.join(' | '),
          duration: 10000,
        });
      } else if (res.warnings && res.warnings.length > 0) {
        toast.warning(
          'Tidak ada bentrok, namun terdapat peringatan waktu istirahat minimal (3 jam).',
          {
            duration: 8000,
          },
        );
      } else {
        toast.success('Jadwal aman! Tidak ada bentrok armada maupun kru.');
      }
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      const rawMsg =
        error.response?.data?.message || 'Gagal memeriksa bentrok jadwal.';
      toast.error('Gagal memeriksa jadwal', {
        description: rawMsg,
        duration: 8000,
      });
    } finally {
      setCheckingConflict(false);
    }
  };

  const handleConfirmCurrentSchedule = async () => {
    if (!schedule) return;
    if (isTimeInvalid) {
      toast.error(
        'Waktu kepulangan harus lebih lama daripada waktu keberangkatan.',
      );
      return;
    }

    if (!vehicleId || vehicleId === 'NONE') {
      toast.error('Armada Bus Wajib Ditugaskan!', {
        description: 'Armada bus wajib ditugaskan sebelum mengonfirmasi dan mengunci jadwal.',
      });
      return;
    }

    if (!plannedDriver1Id || plannedDriver1Id === 'NONE') {
      toast.error('Driver 1 (Utama) Wajib Ditugaskan!', {
        description:
          'Jadwal dinas wajib menugaskan minimal 1 orang pengemudi utama (Driver 1) sebelum dapat dikonfirmasi dan dikunci.',
      });
      return;
    }

    if (serviceType === 'AKAP' && (!routeId || routeId === 'CUSTOM' || routeId === 'NONE')) {
      toast.error('Master Trayek Wajib Dipilih!', {
        description: 'Jadwal dinas AKAP wajib memiliki master trayek resmi sebelum dikonfirmasi.',
      });
      return;
    }

    if (serviceType === 'WISATA' && (!totalPackagePrice || totalPackagePrice <= 0)) {
      toast.error('Nilai Kontrak Sewa Wajib Diisi!', {
        description:
          'Total nilai kontrak sewa wisata harus lebih dari Rp 0 sebelum jadwal dapat dikonfirmasi.',
      });
      return;
    }

    setLoading(true);
    try {
      const payload: CreateTripScheduleFormData = {
        serviceType,
        routeId:
          routeId && routeId !== 'CUSTOM' && routeId !== 'NONE'
            ? routeId
            : undefined,
        vehicleId: vehicleId || undefined,
        plannedDepartureAt: departureDateTime.toISOString(),
        plannedReturnAt: returnDateTime.toISOString(),
        origin,
        destination,
        customerId: customerId || undefined,
        picName: picName || undefined,
        picPhone: picPhone || undefined,
        pickupNotes: pickupNotes || undefined,
        totalPackagePrice: totalPackagePrice || 0,
        plannedDriver1Id: plannedDriver1Id || undefined,
        plannedDriver2Id: plannedDriver2Id || undefined,
        plannedConductorId: plannedConductorId || undefined,
        notes: notes || undefined,
      };

      await TripScheduleService.updateSchedule(schedule.id, payload);
      await TripScheduleService.confirmSchedule(schedule.id);

      toast.success(
        `Jadwal ${schedule.scheduleNo} berhasil disimpan dan dikonfirmasi (Terkunci)!`,
      );
      onOpenChange(false);
      onSuccess();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(
        error.response?.data?.message || 'Gagal mengonfirmasi jadwal.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleReopenSchedule = () => {
    setReopenConfirmOpen(true);
  };

  const handleConfirmReopen = async (reason?: string) => {
    if (!currentSchedule) return;
    setIsReopening(true);
    try {
      const updated = await TripScheduleService.reopenSchedule(
        currentSchedule.id,
        reason,
      );
      setCurrentSchedule(updated);
      setNotes(updated.notes || '');
      toast.success(
        `Kunci jadwal '${currentSchedule.scheduleNo}' berhasil dibuka (Status: DRAFT).`,
        {
          description:
            'Armada bus, supir, rute trayek, dan waktu keberangkatan sekarang dapat disesuaikan kembali.',
        },
      );
      setReopenConfirmOpen(false);
      onSuccess();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(
        error.response?.data?.message || 'Gagal membuka kunci jadwal.',
      );
    } finally {
      setIsReopening(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isLocked) {
      onOpenChange(false);
      return;
    }

    if (isTimeInvalid) {
      toast.error(
        'Waktu kepulangan harus lebih lama daripada waktu keberangkatan.',
      );
      return;
    }

    if (!vehicleId || vehicleId === 'NONE') {
      toast.error('Armada Bus Wajib Ditugaskan!', {
        description:
          'Setiap rencana jadwal dinas (baik AKAP maupun Wisata) wajib menentukan unit armada bus operasional.',
      });
      return;
    }

    if (serviceType === 'AKAP') {
      if (!routeId || routeId === 'CUSTOM' || routeId === 'NONE') {
        toast.error('Master Trayek Wajib Dipilih!', {
          description:
            'Jadwal dinas AKAP reguler wajib memilih salah satu master trayek resmi terdaftar.',
        });
        return;
      }
    }

    if (serviceType === 'WISATA' && (!totalPackagePrice || totalPackagePrice <= 0)) {
      toast.error('Nilai Kontrak Sewa Wajib Diisi!', {
        description:
          'Untuk layanan pariwisata/charter wisata, total nilai kontrak sewa wajib lebih dari Rp 0.',
      });
      return;
    }

    setLoading(true);
    try {
      const payload: CreateTripScheduleFormData = {
        serviceType,
        routeId:
          routeId && routeId !== 'CUSTOM' && routeId !== 'NONE'
            ? routeId
            : undefined,
        vehicleId: vehicleId || undefined,
        plannedDepartureAt: departureDateTime.toISOString(),
        plannedReturnAt: returnDateTime.toISOString(),
        origin,
        destination,
        customerId: customerId || undefined,
        picName: picName || undefined,
        picPhone: picPhone || undefined,
        pickupNotes: pickupNotes || undefined,
        totalPackagePrice: totalPackagePrice || 0,
        plannedDriver1Id: plannedDriver1Id || undefined,
        plannedDriver2Id: plannedDriver2Id || undefined,
        plannedConductorId: plannedConductorId || undefined,
        notes: notes || undefined,
      };

      if (schedule) {
        const res = await TripScheduleService.updateSchedule(
          schedule.id,
          payload,
        );
        toast.success('Rencana jadwal berhasil diperbarui.');
        if (res.warnings && res.warnings.length > 0) {
          toast.warning(
            `Catatan: ${res.warnings.map((w: { message: string }) => w.message).join(' ')}`,
          );
        }
      } else {
        const res = await TripScheduleService.createSchedule(payload);
        toast.success(
          `Rencana jadwal ${res.schedule.scheduleNo} berhasil dibuat.`,
        );
        if (res.warnings && res.warnings.length > 0) {
          toast.warning(
            `Catatan: ${res.warnings.map((w: { message: string }) => w.message).join(' ')}`,
          );
        }
      }

      onOpenChange(false);
      onSuccess();
    } catch (err: unknown) {
      const error = err as {
        response?: { status?: number; data?: { message?: string } };
      };
      const rawMsg =
        error.response?.data?.message || 'Gagal menyimpan rencana jadwal.';

      // Jika error 409 Conflict: parse kalimat-kalimat bentroknya dan tampilkan di banner modal
      if (
        error.response?.status === 409 ||
        rawMsg.toLowerCase().includes('bentrok')
      ) {
        let details: string[] = [];
        if (rawMsg.includes(':')) {
          const detailSection = rawMsg.split(':').slice(1).join(':').trim();
          details = detailSection
            .split(/(?<=\.)\s+/)
            .map((s: string) => s.trim())
            .filter((s: string) => s.length > 0);
        }

        setConflictResult({
          hasConflict: true,
          conflictDetails: details.length > 0 ? details : [rawMsg],
          warnings: conflictResult?.warnings || [],
        });

        toast.error('Gagal Menyimpan: Bentrok Operasional Terdeteksi!', {
          description: rawMsg,
          duration: 12000,
        });
      } else {
        toast.error(rawMsg, { duration: 6000 });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-250 max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <span
                className={`p-2 rounded-lg ${
                  isLocked
                    ? 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                    : 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300'
                }`}
              >
                {isLocked ? (
                  <Lock className="w-5 h-5" />
                ) : (
                  <Clock className="w-5 h-5" />
                )}
              </span>
              <div>
                <DialogTitle className="text-xl font-bold flex items-center gap-2 flex-wrap">
                  <span>
                    {isLocked
                      ? `Detail Jadwal Dinas: ${currentSchedule?.scheduleNo}`
                      : currentSchedule
                        ? `Edit Jadwal Dinas: ${currentSchedule.scheduleNo}`
                        : 'Booking / Rencana Jadwal Dinas Bus'}
                  </span>
                  {isLocked && currentSchedule?.status && (
                    <Badge className="text-[10px] h-5 font-mono font-bold bg-amber-600 text-white">
                      {currentSchedule.status}
                    </Badge>
                  )}
                  {hasSpj && currentSchedule?.spj?.spjNo && (
                    <Badge className="text-[10px] h-5 font-mono font-bold bg-indigo-600 text-white">
                      SPJ: {currentSchedule.spj.spjNo}
                    </Badge>
                  )}
                </DialogTitle>
                <DialogDescription className="text-xs">
                  {isLocked
                    ? 'Rincian data jadwal dinas terkunci (Read-Only) demi integritas operasional dan akuntansi.'
                    : 'Atur penugasan armada dan personil kru dinas sebelum dokumen SPJ diterbitkan.'}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {/* Banner Peringatan Jadwal Terkunci */}
          <LockedBanner
            isLocked={isLocked}
            hasSpj={hasSpj}
            schedule={currentSchedule}
            onReopenSchedule={handleReopenSchedule}
          />

          <form onSubmit={handleSubmit} onKeyDown={preventEnterSubmit} className="space-y-5 pt-2">
            {/* Layanan & Pilihan Waktu Terpisah 24 Jam */}
            <TimingSection
              serviceType={serviceType}
              onServiceTypeChange={handleServiceTypeChange}
              departureDate={departureDate}
              setDepartureDate={setDepartureDate}
              departureTime={departureTime}
              setDepartureTime={setDepartureTime}
              returnDate={returnDate}
              setReturnDate={setReturnDate}
              returnTime={returnTime}
              setReturnTime={setReturnTime}
              isLocked={isLocked}
              loading={loading}
              isTimeInvalid={isTimeInvalid}
              daysCount={daysCount}
              nightsCount={nightsCount}
              diffHours={diffHours}
              onDurationPreset={handleDurationPreset}
              onResetConflict={() => setConflictResult(null)}
            />

            {/* Master Trayek / Rute Perjalanan */}
            <RouteSection
              serviceType={serviceType}
              routeId={routeId}
              onRouteChange={handleRouteChange}
              routes={routes}
              selectedRoute={selectedRoute}
              origin={origin}
              setOrigin={setOrigin}
              destination={destination}
              setDestination={setDestination}
              isLocked={isLocked}
              loading={loading}
            />

            {/* Bagian Khusus Pariwisata / CRM Auto-complete */}
            <CharterSection
              serviceType={serviceType}
              customers={customers}
              customerId={customerId}
              onCustomerChange={handleCustomerChange}
              onOpenQuickCustomer={() => setQuickCustomerModalOpen(true)}
              totalPackagePrice={totalPackagePrice}
              onPriceChange={handlePriceChange}
              picName={picName}
              setPicName={setPicName}
              picPhone={picPhone}
              setPicPhone={setPicPhone}
              pickupNotes={pickupNotes}
              setPickupNotes={setPickupNotes}
              isLocked={isLocked}
              loading={loading}
            />

            {/* Plotting Armada & Personel Kru */}
            <PlottingSection
              serviceType={serviceType}
              isLocked={isLocked}
              loading={loading}
              checkingConflict={checkingConflict}
              isTimeInvalid={isTimeInvalid}
              onCheckConflict={handleCheckConflict}
              vehicleId={vehicleId}
              onVehicleChange={handleVehicleChange}
              vehicles={vehicles}
              plannedDriver1Id={plannedDriver1Id}
              onDriver1Change={handleDriver1Change}
              plannedDriver2Id={plannedDriver2Id}
              onDriver2Change={handleDriver2Change}
              plannedConductorId={plannedConductorId}
              onConductorChange={handleConductorChange}
              drivers={drivers}
              conductors={conductors}
              conflictResult={conflictResult}
            />

            {/* Header Blok Catatan Operasional & Itinerary */}
            <div className="p-4 rounded-xl border bg-muted/30 space-y-3">
              <div className="flex items-center justify-between border-b pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-xs font-bold text-foreground uppercase tracking-wide">
                        {serviceType === 'WISATA' ? '5.' : '4.'} Catatan Operasional &amp; Itinerary Dinas
                      </h4>
                      <Badge
                        variant="outline"
                        className="text-[10px] h-4.5 px-1.5 font-medium bg-emerald-50/50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800"
                      >
                        Instruksi Khusus
                      </Badge>
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      Tuliskan rincian susunan jadwal singgah, fasilitas kabin (bantal/selimut/mic), atau catatan teknis kru.
                    </p>
                  </div>
                </div>
                <Badge variant="outline" className="text-[10px] font-mono font-medium">
                  {notes.length} Karakter
                </Badge>
              </div>

              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Tuliskan rincian itinerary wisata (hari ke-1 s/d selesai), titik henti/transit, permintaan fasilitas armada (bantal, selimut, wireless mic, dispenser), permintaan khusus rombongan, atau catatan rute..."
                rows={3}
                disabled={isLocked || loading}
                className="text-xs resize-y min-h-20 leading-relaxed bg-background"
              />
            </div>

            <FooterActions
              schedule={currentSchedule}
              hasSpj={hasSpj}
              isLocked={isLocked}
              loading={loading}
              isTimeInvalid={isTimeInvalid}
              vehicleId={vehicleId}
              onConfirmCurrentSchedule={handleConfirmCurrentSchedule}
              onReopenSchedule={handleReopenSchedule}
              onGenerateSpj={onGenerateSpj}
              onDeleteSchedule={onDeleteSchedule}
              onClose={() => onOpenChange(false)}
            />
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal Quick Create Customer Baru */}
      <QuickCustomerModal
        open={quickCustomerModalOpen}
        onOpenChange={setQuickCustomerModalOpen}
        onCreated={handleQuickCustomerCreated}
      />

      {/* Modal Konfirmasi Buka Kunci Jadwal */}
      <ConfirmDialog
        open={reopenConfirmOpen}
        onOpenChange={setReopenConfirmOpen}
        title={`Buka Kunci Jadwal Dinas (${currentSchedule?.scheduleNo || ''})`}
        description={`PERINGATAN: Jadwal '${currentSchedule?.scheduleNo || ''}' saat ini berstatus CONFIRMED (Terkunci). Membuka kunci akan mengembalikannya menjadi status DRAFT sehingga armada bus, kru supir, master trayek, dan waktu keberangkatan dapat disesuaikan kembali. Pastikan belum ada lembar SPJ fisik yang telah dicetak.`}
        variant="warning"
        confirmText="Buka Kunci Jadwal"
        cancelText="Batal (Tetap Kunci)"
        isLoading={isReopening}
        promptInput={{
          label: 'Alasan Pembukaan Kunci Jadwal (Wajib)',
          placeholder: 'Contoh: Kendala armada bus di garasi / supir berhalangan / penyesuaian jam dinas',
          required: true,
        }}
        onConfirm={handleConfirmReopen}
      />
    </>
  );
}
