import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { getVehicleColorStyles } from '@/lib/fleet-colors';
import { cn, preventEnterSubmit } from '@/lib/utils';
import { CrewRateService } from '@/services/crew-rate.service';
import { SpjService } from '@/services/spj.service';
import { TripScheduleService, type CustomCrewRatePayload } from '@/services/trip-schedule.service';
import { UserService } from '@/services/user.service';
import type { CrewRateRule, TripSchedule, User, Vehicle } from '@/types';
import {
  ArrowRight,
  Building2,
  Bus,
  CheckCircle2,
  Clock,
  Coins,
  FileText,
  Info,
  Lock,
  MapPin,
  RotateCcw,
  RotateCw,
  Route,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

interface ReviewPublishSpjModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  schedule: TripSchedule | null;
  vehicles: Vehicle[];
  onSuccess: () => void;
}

export default function ReviewPublishSpjModal({
  open,
  onOpenChange,
  schedule,
  vehicles,
  onSuccess,
}: ReviewPublishSpjModalProps) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [availableUsers, setAvailableUsers] = useState<User[]>([]);
  const [crewRules, setCrewRules] = useState<CrewRateRule[]>([]);
  const [estimatedSpjNo, setEstimatedSpjNo] = useState<string | null>(null);
  const [isFetchingPreview, setIsFetchingPreview] = useState(false);

  // State operasional (Armada & Kru dikunci murni dari jadwal dinas terkonfirmasi)
  const [notes, setNotes] = useState('');
  const [isRoundTrip, setIsRoundTrip] = useState(true);

  // State Kompensasi Kru Fleksibel (Addendum v1.19 - In-SPJ Customizer)
  const [driver1Meal, setDriver1Meal] = useState<number>(0);
  const [driver1Incentive, setDriver1Incentive] = useState<number>(0);
  const [driver1Timing, setDriver1Timing] = useState<'AT_SETTLEMENT' | 'EARLY_DISBURSEMENT'>('AT_SETTLEMENT');

  const [driver2Meal, setDriver2Meal] = useState<number>(0);
  const [driver2Incentive, setDriver2Incentive] = useState<number>(0);
  const [driver2Timing, setDriver2Timing] = useState<'AT_SETTLEMENT' | 'EARLY_DISBURSEMENT'>('AT_SETTLEMENT');

  const [conductorMeal, setConductorMeal] = useState<number>(0);
  const [conductorIncentive, setConductorIncentive] = useState<number>(0);
  const [conductorTiming, setConductorTiming] = useState<'AT_SETTLEMENT' | 'EARLY_DISBURSEMENT'>('AT_SETTLEMENT');

  // Menandai apakah user melakukan manual override pada kompensasi
  const [isUserOverridden, setIsUserOverridden] = useState(false);

  // Penugasan armada dan kru terikat erat dengan rencana jadwal (Read-Only)
  const vehicleId = schedule?.vehicleId || '';
  const driver1Id = schedule?.plannedDriver1Id || '';
  const driver2Id = schedule?.plannedDriver2Id || '';
  const conductorId = schedule?.plannedConductorId || '';

  const selectedBus = useMemo(() => {
    if (!schedule) return null;
    return schedule.vehicle || vehicles.find((v) => v.id === vehicleId) || null;
  }, [schedule, vehicles, vehicleId]);

  const busVisual = useMemo(() => {
    if (!selectedBus) return null;
    return getVehicleColorStyles(selectedBus.color, selectedBus.code);
  }, [selectedBus]);

  const driver1User = useMemo(() => {
    if (!schedule) return null;
    return schedule.plannedDriver1 || availableUsers.find((u) => u.id === driver1Id) || null;
  }, [schedule, availableUsers, driver1Id]);

  const driver2User = useMemo(() => {
    if (!schedule) return null;
    return schedule.plannedDriver2 || availableUsers.find((u) => u.id === driver2Id) || null;
  }, [schedule, availableUsers, driver2Id]);

  const conductorUser = useMemo(() => {
    if (!schedule) return null;
    return schedule.plannedConductor || availableUsers.find((u) => u.id === conductorId) || null;
  }, [schedule, availableUsers, conductorId]);

  // Nomor pratinjau SPJ dinamis berdasarkan bulan dan tahun keberangkatan dinas
  const spjPrefixPreview = useMemo(() => {
    if (!schedule) return 'SPJ/AKP/YYMM/XXXX';
    const depDate = schedule.plannedDepartureAt ? new Date(schedule.plannedDepartureAt) : new Date();
    const yy = String(depDate.getFullYear()).slice(-2);
    const mm = String(depDate.getMonth() + 1).padStart(2, '0');
    return schedule.serviceType === 'AKAP'
      ? `SPJ/AKP/${yy}${mm}/XXXX`
      : `SPJ/WIS/${yy}${mm}/XXXX`;
  }, [schedule]);

  // Hitung durasi satuan: 1 Hari = 1 Leg (AKAP), N Hari (Wisata)
  const { multiplier, unitLabel } = useMemo(() => {
    if (!schedule) return { multiplier: 1, unitLabel: '1 Hari' };

    if (schedule.serviceType === 'AKAP') {
      const mult = isRoundTrip ? 2 : 1;
      return { multiplier: mult, unitLabel: mult === 2 ? '2 Leg (PP)' : '1 Leg (Engkel)' };
    } else {
      const dep = new Date(schedule.plannedDepartureAt);
      const ret = new Date(schedule.plannedReturnAt);
      const utc1 = Date.UTC(dep.getFullYear(), dep.getMonth(), dep.getDate());
      const utc2 = Date.UTC(ret.getFullYear(), ret.getMonth(), ret.getDate());
      const days = Math.max(1, Math.round((utc2 - utc1) / (1000 * 60 * 60 * 24)) + 1);
      return { multiplier: days, unitLabel: `${days} Hari Sewa` };
    }
  }, [schedule, isRoundTrip]);

  // Kalkulasi Rekomendasi Tarif Dasar berdasarkan Database (crew_rate_rules)
  const systemRecommendedRates = useMemo(() => {
    if (!schedule) {
      return {
        driverMeal: 0,
        driverInc: 0,
        coDriverMeal: 0,
        coDriverInc: 0,
        condMeal: 0,
        condInc: 0,
      };
    }

    const serviceTypeKey = schedule.serviceType === 'WISATA' ? 'TOURISM' : 'AKAP';

    const driverRule = crewRules.find(
      (r) => r.serviceType === serviceTypeKey && r.role === 'DRIVER' && r.isActive,
    );
    const coDriverRule =
      crewRules.find(
        (r) => r.serviceType === serviceTypeKey && r.role === 'CO_DRIVER' && r.isActive,
      ) || driverRule;
    const conductorRule = crewRules.find(
      (r) =>
        r.serviceType === serviceTypeKey &&
        (r.role === 'CONDUCTOR' || r.role === 'STEWARDESS') &&
        r.isActive,
    );

    // Ambil nilai murni dari database (default 0 jika belum disetup di DB)
    const rawDriverMeal = Number(driverRule?.mealAllowance || 0);
    const rawDriverInc = Number(driverRule?.tripIncentive || 0);

    const rawCoDriverMeal = Number(coDriverRule?.mealAllowance || 0);
    const rawCoDriverInc = Number(coDriverRule?.tripIncentive || 0);

    const rawCondMeal = Number(conductorRule?.mealAllowance || 0);
    const rawCondInc = Number(conductorRule?.tripIncentive || 0);

    if (schedule.serviceType === 'AKAP') {
      // Di AKAP tarif master berjenis PER_TRIP (1 rit PP)
      // Jika 2 Leg (PP), gunakan nilai master utuh dari DB (misal premi 250k, makan 0)
      // Jika 1 Leg (Engkel), gunakan separuh tarif (50%)
      const akapMultiplier = isRoundTrip ? 1 : 0.5;
      return {
        driverMeal: Math.round(rawDriverMeal * akapMultiplier),
        driverInc: Math.round(rawDriverInc * akapMultiplier),
        coDriverMeal: Math.round(rawCoDriverMeal * akapMultiplier),
        coDriverInc: Math.round(rawCoDriverInc * akapMultiplier),
        condMeal: Math.round(rawCondMeal * akapMultiplier),
        condInc: Math.round(rawCondInc * akapMultiplier),
      };
    } else {
      // Di Wisata tarif master berjenis PER_DAY (harian), kalikan dengan durasi hari sewa
      return {
        driverMeal: rawDriverMeal * multiplier,
        driverInc: rawDriverInc * multiplier,
        coDriverMeal: rawCoDriverMeal * multiplier,
        coDriverInc: rawCoDriverInc * multiplier,
        condMeal: rawCondMeal * multiplier,
        condInc: rawCondInc * multiplier,
      };
    }
  }, [schedule, crewRules, isRoundTrip, multiplier]);

  // Terapkan kalkulasi otomatis jika belum di-override manual
  useEffect(() => {
    if (!isUserOverridden) {
      setDriver1Meal(systemRecommendedRates.driverMeal);
      setDriver1Incentive(systemRecommendedRates.driverInc);

      setDriver2Meal(systemRecommendedRates.coDriverMeal);
      setDriver2Incentive(systemRecommendedRates.coDriverInc);

      setConductorMeal(systemRecommendedRates.condMeal);
      setConductorIncentive(systemRecommendedRates.condInc);
    }
  }, [systemRecommendedRates, isUserOverridden]);

  const fetchSpjNumberPreview = React.useCallback(async () => {
    if (!schedule) return;
    setIsFetchingPreview(true);
    try {
      const res = await SpjService.previewNextNumber({
        serviceType: schedule.serviceType,
        departureDate: schedule.plannedDepartureAt || undefined,
      });
      if (res?.estimatedSpjNo) {
        setEstimatedSpjNo(res.estimatedSpjNo);
      }
    } catch (err) {
      console.warn('Gagal memuat estimasi nomor SPJ:', err);
    } finally {
      setIsFetchingPreview(false);
    }
  }, [schedule]);

  useEffect(() => {
    if (open && schedule) {
      setNotes(schedule.notes || '');
      setIsRoundTrip(schedule.serviceType === 'AKAP');
      setIsUserOverridden(false);
      setEstimatedSpjNo(null);
      fetchSpjNumberPreview();
      loadMasterData();
    }
  }, [open, schedule, fetchSpjNumberPreview]);

  const loadMasterData = async () => {
    try {
      const [usersRes, ratesRes] = await Promise.allSettled([
        UserService.findAll({ limit: 100 }),
        CrewRateService.findAll(),
      ]);
      if (usersRes.status === 'fulfilled') {
        setAvailableUsers(usersRes.value.data?.data || []);
      }
      if (ratesRes.status === 'fulfilled') {
        setCrewRules(ratesRes.value.data || []);
      }
      if (usersRes.status === 'rejected' && ratesRes.status === 'rejected') {
        toast.error('Gagal memuat master kru dan tarif.');
      }
    } catch {
      toast.error('Gagal memuat master kru dan tarif.');
    }
  };

  const handleResetRates = () => {
    setIsUserOverridden(false);
    setDriver1Meal(systemRecommendedRates.driverMeal);
    setDriver1Incentive(systemRecommendedRates.driverInc);
    setDriver2Meal(systemRecommendedRates.coDriverMeal);
    setDriver2Incentive(systemRecommendedRates.coDriverInc);
    setConductorMeal(systemRecommendedRates.condMeal);
    setConductorIncentive(systemRecommendedRates.condInc);
    toast.info('Nilai kompensasi kru telah di-reset ke rekomendasi standar sistem.');
  };

  if (!schedule) return null;

  // Cek apakah waktu rencana berangkat lebih awal dari waktu sistem saat ini
  const isPastDeparture = schedule.plannedDepartureAt
    ? new Date(schedule.plannedDepartureAt).getTime() < Date.now()
    : false;

  // Total estimasi hak kru
  const totalCrewCompensation =
    (driver1Id ? Number(driver1Meal || 0) + Number(driver1Incentive || 0) : 0) +
    (driver2Id ? Number(driver2Meal || 0) + Number(driver2Incentive || 0) : 0) +
    (conductorId ? Number(conductorMeal || 0) + Number(conductorIncentive || 0) : 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!vehicleId) {
      toast.error('Armada bus belum ditentukan pada jadwal dinas ini. Lengkapi di jadwal terlebih dahulu.');
      return;
    }

    if (!driver1Id && !driver2Id) {
      toast.error('Penerbitan SPJ memerlukan minimal 1 orang Supir (Driver). Lengkapi di jadwal terlebih dahulu.');
      return;
    }

    // Bangun payload custom crew rates
    const customCrewRates: CustomCrewRatePayload[] = [];
    if (driver1Id) {
      customCrewRates.push({
        crewId: driver1Id,
        role: 'DRIVER',
        mealAllowance: Number(driver1Meal || 0),
        incentive: Number(driver1Incentive || 0),
        payoutTiming: driver1Timing,
      });
    }
    if (driver2Id) {
      customCrewRates.push({
        crewId: driver2Id,
        role: 'CO_DRIVER',
        mealAllowance: Number(driver2Meal || 0),
        incentive: Number(driver2Incentive || 0),
        payoutTiming: driver2Timing,
      });
    }
    if (conductorId) {
      customCrewRates.push({
        crewId: conductorId,
        role: 'CONDUCTOR',
        mealAllowance: Number(conductorMeal || 0),
        incentive: Number(conductorIncentive || 0),
        payoutTiming: conductorTiming,
      });
    }

    setLoading(true);
    try {
      const spj = await TripScheduleService.generateSpj(schedule.id, {
        vehicleId,
        driver1Id: driver1Id || undefined,
        driver2Id: driver2Id || undefined,
        conductorId: conductorId || undefined,
        isRoundTrip,
        customCrewRates,
        notes: notes || undefined,
      });

      toast.success(`Surat Perintah Jalan '${spj.spjNo}' berhasil diterbitkan resmi!`, {
        description: `Armada ${selectedBus ? selectedBus.code : 'Bus'} dan kru telah dikunci dengan total hak kompensasi Rp ${totalCrewCompensation.toLocaleString('id-ID')}.`,
        action: {
          label: 'Buka Halaman SPJ',
          onClick: () => navigate('/spjs'),
        },
      });

      onOpenChange(false);
      onSuccess();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gagal menerbitkan Surat Perintah Jalan.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-220 max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <div className="border-b pb-3 pr-7 space-y-3">
            <div className="flex items-center gap-2.5">
              <span className="p-2 rounded-lg bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                <FileText className="w-5 h-5" />
              </span>
              <div>
                <DialogTitle className="text-lg font-bold text-foreground">
                  Review & Konfirmasi Penerbitan SPJ Resmi
                </DialogTitle>
                <DialogDescription className="text-xs">
                  Periksa rute dinas, alokasi {unitLabel}, serta sesuaikan kompensasi hak kru sebelum SPJ diterbitkan resmi.
                </DialogDescription>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <Badge
                variant="outline"
                className="gap-1.5 bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />
                Status setelah terbit: ISSUED
              </Badge>
              <Badge
                variant="outline"
                className={schedule.serviceType === 'AKAP'
                  ? 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800'
                  : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800'}
              >
                {schedule.serviceType === 'AKAP' ? 'AKAP Reguler' : 'Sewa Wisata'}
              </Badge>
              <Badge variant="secondary" className="gap-1.5">
                <Route className="h-3 w-3" /> {unitLabel}
              </Badge>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} onKeyDown={preventEnterSubmit} className="space-y-4 pt-1">
          {/* Header Preview Dokumen Fisik */}
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 dark:border-emerald-900 dark:bg-emerald-950/20">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                <FileText className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                Nomor dokumen SPJ
              </span>
              <div className="flex items-center gap-1.5">
                <Badge
                  variant="outline"
                  className="gap-1 bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800"
                >
                  {estimatedSpjNo ? (
                    <>
                      <Sparkles className="h-3 w-3 text-amber-500" />
                      Estimasi server
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="h-3 w-3" />
                      Otomatis server
                    </>
                  )}
                </Badge>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={fetchSpjNumberPreview}
                  disabled={isFetchingPreview}
                  title="Perbarui estimasi nomor SPJ dari server"
                  className="h-6 w-6 rounded-md hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300"
                >
                  <RotateCw className={cn('h-3.5 w-3.5', isFetchingPreview && 'animate-spin')} />
                </Button>
              </div>
            </div>
            <div className="mt-1.5 break-all font-mono text-lg font-bold text-emerald-800 dark:text-emerald-300">
              {estimatedSpjNo || spjPrefixPreview}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {estimatedSpjNo
                ? 'Estimasi nomor urut riil terkini. Nomor resmi dipatenkan saat SPJ diterbitkan.'
                : 'Format pratinjau. Nomor resmi diberikan saat SPJ diterbitkan.'}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-emerald-200/70 pt-2 text-xs dark:border-emerald-900">
              <span className="text-muted-foreground">Jadwal asal</span>
              <span className="font-mono font-semibold text-foreground">{schedule.scheduleNo}</span>
            </div>
          </div>

          {isPastDeparture && (
            <div className="p-3 rounded-xl border border-amber-200 bg-amber-50/70 text-amber-900 dark:bg-amber-950/30 dark:text-amber-200 dark:border-amber-800 text-xs flex items-center gap-2.5">
              <Clock className="w-4 h-4 text-amber-600 shrink-0" />
              <div>
                <span className="font-semibold block text-[11px]">Pemberitahuan Waktu Keberangkatan:</span>
                <span className="text-[11px] text-amber-800 dark:text-amber-300 leading-relaxed">
                  Rencana keberangkatan ({new Date(schedule.plannedDepartureAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB) lebih awal dari jam sistem saat ini. Jadwal tetap valid dan sah diterbitkan untuk pencatatan perjalanan susulan / hari ini.
                </span>
              </div>
            </div>
          )}

          {/* SECTION: Konfigurasi & Visualisasi Segmen Leg Perjalanan (AKAP vs Wisata) */}
          <div className="p-4 rounded-xl border bg-card space-y-3 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-2.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                <Route className="w-4 h-4 text-indigo-600" />
                <span>Rencana Segmen Perjalanan (Leg Routing)</span>
              </div>

              {schedule.serviceType === 'AKAP' ? (
                <div className="flex items-center gap-1 bg-muted p-0.5 rounded-lg">
                  <button
                    type="button"
                    onClick={() => {
                      setIsRoundTrip(true);
                      setIsUserOverridden(false);
                    }}
                    className={`text-[11px] px-2.5 py-1 rounded-md font-semibold transition-colors ${
                      isRoundTrip
                        ? 'bg-background text-foreground shadow-2xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    2 Leg (PP Pulang-Pergi)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsRoundTrip(false);
                      setIsUserOverridden(false);
                    }}
                    className={`text-[11px] px-2.5 py-1 rounded-md font-semibold transition-colors ${
                      !isRoundTrip
                        ? 'bg-background text-foreground shadow-2xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    1 Leg (Satu Arah)
                  </button>
                </div>
              ) : (
                <span className="text-[11px] text-muted-foreground font-medium">
                  Durasi Sewa: <strong>{unitLabel}</strong>
                </span>
              )}
            </div>

            {/* Trayek Resmi Terpilih */}
            {schedule.route && (
              <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200/80 dark:border-indigo-800/80 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-indigo-950 dark:text-indigo-200">
                  <Badge variant="outline" className="bg-indigo-100 text-indigo-800 border-indigo-300 font-mono text-[10px]">
                    {schedule.route.code}
                  </Badge>
                  <span>Trayek: {schedule.route.name}</span>
                </div>
                <div className="flex items-center gap-2 text-[11px] text-indigo-700 dark:text-indigo-300">
                  {schedule.route.via && <span>Via: {schedule.route.via}</span>}
                  {schedule.route.distanceKm && <span>• ~{schedule.route.distanceKm} km</span>}
                </div>
              </div>
            )}

            {/* Visualisasi Kartu Segmen Leg 1 & Leg 2 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              {/* Leg 1: Arah Berangkat */}
              <div className="p-3 rounded-lg border border-indigo-200/80 bg-indigo-50/30 dark:bg-indigo-950/20 dark:border-indigo-900/40 space-y-2">
                <div className="flex items-center justify-between">
                  <Badge variant="outline" className="bg-indigo-100/70 text-indigo-800 border-indigo-300 dark:bg-indigo-900/60 dark:text-indigo-200 font-bold text-[10px]">
                    Leg 1: Keberangkatan {isRoundTrip ? '(Arah Berangkat / DEPARTURE)' : '(ONE WAY)'}
                  </Badge>
                  {schedule.plannedDepartureAt && (
                    <span className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 flex items-center gap-1 font-mono">
                      <Clock className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                      {new Date(schedule.plannedDepartureAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB
                    </span>
                  )}
                </div>

                <div className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>{schedule.origin}</span>
                  <ArrowRight className="w-3 h-3 text-muted-foreground shrink-0" />
                  <span>{schedule.destination}</span>
                </div>

                <div className="text-[11px] text-muted-foreground space-y-0.5">
                  <p>
                    Tanggal Berangkat: <strong>{new Date(schedule.plannedDepartureAt).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</strong>
                    {' '}• Pukul <strong>{new Date(schedule.plannedDepartureAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB</strong>
                  </p>
                  {driver1User && (
                    <p className="text-indigo-700 dark:text-indigo-400 font-medium">
                      👤 Kru Dinas: {driver1User.name} {driver2User ? `& ${driver2User.name}` : ''}
                    </p>
                  )}
                </div>
              </div>

              {/* Leg 2: Arah Pulang (Jika PP) */}
              {isRoundTrip ? (
                <div className="p-3 rounded-lg border border-amber-200/80 bg-amber-50/30 dark:bg-amber-950/20 dark:border-amber-900/40 space-y-2">
                  <div className="flex items-center justify-between">
                    <Badge variant="outline" className="bg-amber-100/70 text-amber-800 border-amber-300 dark:bg-amber-900/60 dark:text-amber-200 font-bold text-[10px]">
                      Leg 2: Kepulangan (Arah Pulang / RETURN)
                    </Badge>
                    {schedule.plannedReturnAt && (
                      <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 flex items-center gap-1 font-mono">
                        <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                        {new Date(schedule.plannedReturnAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB
                      </span>
                    )}
                  </div>

                  <div className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span>{schedule.destination}</span>
                    <ArrowRight className="w-3 h-3 text-muted-foreground shrink-0" />
                    <span>{schedule.origin}</span>
                  </div>

                  <div className="text-[11px] text-muted-foreground space-y-0.5">
                    <p>
                      Estimasi Tiba di Pool: <strong>{new Date(schedule.plannedReturnAt).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</strong>
                      {' '}• Pukul <strong>{new Date(schedule.plannedReturnAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB</strong>
                    </p>
                    <p className="text-amber-800 dark:text-amber-300 font-medium">
                      🔄 Kru Leg 2: {driver2User ? `${driver1User?.name || 'Driver 1'} & ${driver2User.name}` : (driver1User?.name || 'Driver Terjadwal')} (Fleksibel diganti di transit)
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-3 rounded-lg border border-dashed border-border flex items-center justify-center text-xs text-muted-foreground text-center">
                  <span>Perjalanan dinas ini hanya 1 Leg (Satu Arah tanpa rute pulang otomatis).</span>
                </div>
              )}
            </div>
          </div>

          {/* Grid Ringkasan Armada & Plotting Kru (Terkunci Sesuai Jadwal Dinas) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Kolom Kiri: Pilihan Armada Bus (Terkunci) */}
            <div className="space-y-3 p-3.5 rounded-xl border bg-card">
              <div className="flex items-center justify-between border-b pb-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                  <Bus className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <span>Armada Bus Tertugaskan</span>
                </div>
                <Badge
                  variant="outline"
                  className="text-[10px] bg-slate-100 text-slate-700 dark:bg-zinc-800 dark:text-zinc-300 border-slate-300 dark:border-zinc-700 font-semibold flex items-center gap-1"
                >
                  <Lock className="w-3 h-3 text-slate-500" />
                  Terkunci dari Jadwal
                </Badge>
              </div>

              {selectedBus ? (
                <div className="p-3 rounded-lg border bg-muted/20 space-y-2">
                  <div className="flex items-center justify-between">
                    <span
                      style={busVisual?.styleBadge}
                      className="px-2 py-0.5 rounded text-xs font-mono font-extrabold border flex items-center gap-1.5 shadow-2xs"
                    >
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: busVisual?.hex }} />
                      {selectedBus.code}
                    </span>
                    <Badge variant="secondary" className="font-mono text-xs font-bold">
                      {selectedBus.plateNumber}
                    </Badge>
                  </div>
                  <div className="text-xs font-bold text-foreground">
                    {selectedBus.nickname ? `"${selectedBus.nickname}"` : selectedBus.vehicleType}
                  </div>
                  <div className="text-[11px] text-muted-foreground flex items-center gap-2">
                    <span>
                      Kapasitas: <strong className="text-foreground">{selectedBus.capacity} Kursi</strong>
                    </span>
                    <span>•</span>
                    <span>
                      Tipe: <strong className="text-foreground">{selectedBus.vehicleType}</strong>
                    </span>
                  </div>
                </div>
              ) : (
                <div className="p-3 rounded-lg border border-rose-200 bg-rose-50/50 dark:bg-rose-950/20 dark:border-rose-900/40 text-rose-800 dark:text-rose-300 text-xs">
                  ⚠️ Armada bus belum ditentukan pada jadwal dinas.
                </div>
              )}

              {schedule.customer && (
                <div className="p-2.5 rounded-lg border bg-muted/30 text-xs space-y-1">
                  <div className="font-semibold text-foreground flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                    <span className="truncate">Klien B2B: {schedule.customer.institutionName || schedule.customer.picName}</span>
                  </div>
                  <div className="text-[11px] text-muted-foreground flex items-center justify-between">
                    <span>Nilai Kontrak Sewa:</span>
                    <strong className="text-foreground font-mono">
                      Rp {Number(schedule.totalPackagePrice || 0).toLocaleString('id-ID')}
                    </strong>
                  </div>
                </div>
              )}
            </div>

            {/* Kolom Kanan: Personel Kru Dinas (Terkunci) */}
            <div className="space-y-3 p-3.5 rounded-xl border bg-card">
              <div className="flex items-center justify-between border-b pb-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                  <Users className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <span>Personel Kru Bertugas</span>
                </div>
                <Badge
                  variant="outline"
                  className="text-[10px] bg-slate-100 text-slate-700 dark:bg-zinc-800 dark:text-zinc-300 border-slate-300 dark:border-zinc-700 font-semibold flex items-center gap-1"
                >
                  <Lock className="w-3 h-3 text-slate-500" />
                  Terkunci dari Jadwal
                </Badge>
              </div>

              <div className="space-y-2 text-xs">
                {/* Driver 1 */}
                <div className="p-2.5 rounded-lg border bg-muted/20 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                    <div>
                      <div className="font-bold text-foreground flex items-center gap-1.5">
                        <span>{driver1User?.name || 'Driver 1 Terjadwal'}</span>
                        <Badge
                          variant="outline"
                          className="text-[9px] h-4 px-1.5 bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300 font-semibold"
                        >
                          Driver 1 (Utama)
                        </Badge>
                      </div>
                      <span className="text-[10px] text-muted-foreground block">
                        {driver1User?.nip ? `NIP: ${driver1User.nip}` : (driver1User?.email || 'Awak Utama')}
                      </span>
                    </div>
                  </div>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                </div>

                {/* Driver 2 */}
                <div className="p-2.5 rounded-lg border bg-muted/20 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        driver2User ? 'bg-sky-500' : 'bg-slate-300 dark:bg-zinc-600'
                      }`}
                    />
                    <div>
                      <div className="font-bold text-foreground flex items-center gap-1.5">
                        <span>{driver2User ? driver2User.name : 'Tidak Ada Driver 2'}</span>
                        {driver2User && (
                          <Badge
                            variant="outline"
                            className="text-[9px] h-4 px-1.5 bg-sky-50 text-sky-700 border-sky-300 dark:bg-sky-950/40 dark:text-sky-300 font-semibold"
                          >
                            Driver 2 (Cadangan)
                          </Badge>
                        )}
                      </div>
                      <span className="text-[10px] text-muted-foreground block">
                        {driver2User
                          ? driver2User.nip
                            ? `NIP: ${driver2User.nip}`
                            : driver2User.email
                          : 'Dinas tunggal / tanpa supir kedua'}
                      </span>
                    </div>
                  </div>
                  {driver2User ? (
                    <CheckCircle2 className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                  ) : (
                    <span className="text-[10px] text-muted-foreground italic font-normal">Opsional</span>
                  )}
                </div>

                {/* Kondektur */}
                <div className="p-2.5 rounded-lg border bg-muted/20 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        conductorUser ? 'bg-amber-500' : 'bg-slate-300 dark:bg-zinc-600'
                      }`}
                    />
                    <div>
                      <div className="font-bold text-foreground flex items-center gap-1.5">
                        <span>{conductorUser ? conductorUser.name : 'Tidak Ada Kondektur'}</span>
                        {conductorUser && (
                          <Badge
                            variant="outline"
                            className="text-[9px] h-4 px-1.5 bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/40 dark:text-amber-300 font-semibold"
                          >
                            Kondektur / Helper
                          </Badge>
                        )}
                      </div>
                      <span className="text-[10px] text-muted-foreground block">
                        {conductorUser
                          ? conductorUser.nip
                            ? `NIP: ${conductorUser.nip}`
                            : conductorUser.email
                          : 'Dinas tanpa kru pendamping'}
                      </span>
                    </div>
                  </div>
                  {conductorUser ? (
                    <CheckCircle2 className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  ) : (
                    <span className="text-[10px] text-muted-foreground italic font-normal">Opsional</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* SECTION: Rincian Hak Kompensasi Kru (Addendum v1.19 - Editable In-SPJ Customizer) */}
          <div className="p-4 rounded-xl border bg-card space-y-3.5 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-2.5">
              <div className="flex items-center gap-1.5">
                <Coins className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span className="text-xs font-bold text-foreground">
                  Rincian Kompensasi Kru (Uang Makan & Premi Dinas — Basis {unitLabel})
                </span>
                {isUserOverridden && (
                  <Badge variant="outline" className="bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/40 dark:text-amber-300 text-[9px] font-bold">
                    Telah Disesuaikan Manual
                  </Badge>
                )}
              </div>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleResetRates}
                  className="h-7 text-[10px] text-muted-foreground hover:text-foreground"
                >
                  <RotateCcw className="w-3 h-3 mr-1" />
                  Reset Rekomendasi
                </Button>
                <Badge variant="secondary" className="font-mono font-bold text-[11px] text-emerald-700 bg-emerald-50 dark:bg-emerald-950 dark:text-emerald-300">
                  Total: Rp {totalCrewCompensation.toLocaleString('id-ID')}
                </Badge>
              </div>
            </div>

            {/* Input Kompensasi Driver 1 */}
            {driver1Id && (
              <div className="p-3 rounded-lg border bg-muted/20 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-indigo-600" />
                    Supir 1: {driver1User?.name || 'Driver 1'}
                  </span>
                  <div className="flex items-center gap-1 text-[10px]">
                    <span className="text-muted-foreground">Waktu Bayar:</span>
                    <button
                      type="button"
                      onClick={() => setDriver1Timing('AT_SETTLEMENT')}
                      className={`px-2 py-0.5 rounded text-[10px] font-medium transition-colors ${
                        driver1Timing === 'AT_SETTLEMENT'
                          ? 'bg-indigo-600 text-white font-bold'
                          : 'bg-muted text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      Kasir Pool (Pulang)
                    </button>
                    <button
                      type="button"
                      onClick={() => setDriver1Timing('EARLY_DISBURSEMENT')}
                      className={`px-2 py-0.5 rounded text-[10px] font-medium transition-colors ${
                        driver1Timing === 'EARLY_DISBURSEMENT'
                          ? 'bg-amber-600 text-white font-bold'
                          : 'bg-muted text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      Bayar di Awal (Transfer)
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <Label className="text-[11px] text-muted-foreground">Uang Makan ({unitLabel})</Label>
                    <div className="relative mt-1">
                      <span className="absolute left-2.5 top-2.5 text-xs text-muted-foreground font-semibold">Rp</span>
                      <Input
                        type="text"
                        inputMode="numeric"
                        placeholder="0"
                        value={driver1Meal > 0 ? driver1Meal.toLocaleString('id-ID') : (driver1Meal === 0 ? '0' : '')}
                        onChange={(e) => {
                          const raw = e.target.value.replace(/\D/g, '');
                          setDriver1Meal(raw ? parseInt(raw, 10) : 0);
                          setIsUserOverridden(true);
                        }}
                        className="pl-8 h-9 text-xs font-semibold font-mono"
                      />
                    </div>
                  </div>
                  <div>
                    <Label className="text-[11px] text-muted-foreground">Premi Ritase / Dinas ({unitLabel})</Label>
                    <div className="relative mt-1">
                      <span className="absolute left-2.5 top-2.5 text-xs text-muted-foreground font-semibold">Rp</span>
                      <Input
                        type="text"
                        inputMode="numeric"
                        placeholder="0"
                        value={driver1Incentive > 0 ? driver1Incentive.toLocaleString('id-ID') : (driver1Incentive === 0 ? '0' : '')}
                        onChange={(e) => {
                          const raw = e.target.value.replace(/\D/g, '');
                          setDriver1Incentive(raw ? parseInt(raw, 10) : 0);
                          setIsUserOverridden(true);
                        }}
                        className="pl-8 h-9 text-xs font-semibold font-mono"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Input Kompensasi Driver 2 */}
            {driver2Id && (
              <div className="p-3 rounded-lg border bg-muted/20 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-sky-600" />
                    Supir 2 / Co-Driver: {driver2User?.name || 'Driver 2'}
                  </span>
                  <div className="flex items-center gap-1 text-[10px]">
                    <span className="text-muted-foreground">Waktu Bayar:</span>
                    <button
                      type="button"
                      onClick={() => setDriver2Timing('AT_SETTLEMENT')}
                      className={`px-2 py-0.5 rounded text-[10px] font-medium transition-colors ${
                        driver2Timing === 'AT_SETTLEMENT'
                          ? 'bg-indigo-600 text-white font-bold'
                          : 'bg-muted text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      Kasir Pool (Pulang)
                    </button>
                    <button
                      type="button"
                      onClick={() => setDriver2Timing('EARLY_DISBURSEMENT')}
                      className={`px-2 py-0.5 rounded text-[10px] font-medium transition-colors ${
                        driver2Timing === 'EARLY_DISBURSEMENT'
                          ? 'bg-amber-600 text-white font-bold'
                          : 'bg-muted text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      Bayar di Awal (Transfer)
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <Label className="text-[11px] text-muted-foreground">Uang Makan ({unitLabel})</Label>
                    <div className="relative mt-1">
                      <span className="absolute left-2.5 top-2.5 text-xs text-muted-foreground font-semibold">Rp</span>
                      <Input
                        type="text"
                        inputMode="numeric"
                        placeholder="0"
                        value={driver2Meal > 0 ? driver2Meal.toLocaleString('id-ID') : (driver2Meal === 0 ? '0' : '')}
                        onChange={(e) => {
                          const raw = e.target.value.replace(/\D/g, '');
                          setDriver2Meal(raw ? parseInt(raw, 10) : 0);
                          setIsUserOverridden(true);
                        }}
                        className="pl-8 h-9 text-xs font-semibold font-mono"
                      />
                    </div>
                  </div>
                  <div>
                    <Label className="text-[11px] text-muted-foreground">Premi Ritase / Dinas ({unitLabel})</Label>
                    <div className="relative mt-1">
                      <span className="absolute left-2.5 top-2.5 text-xs text-muted-foreground font-semibold">Rp</span>
                      <Input
                        type="text"
                        inputMode="numeric"
                        placeholder="0"
                        value={driver2Incentive > 0 ? driver2Incentive.toLocaleString('id-ID') : (driver2Incentive === 0 ? '0' : '')}
                        onChange={(e) => {
                          const raw = e.target.value.replace(/\D/g, '');
                          setDriver2Incentive(raw ? parseInt(raw, 10) : 0);
                          setIsUserOverridden(true);
                        }}
                        className="pl-8 h-9 text-xs font-semibold font-mono"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Input Kompensasi Kondektur */}
            {conductorId && (
              <div className="p-3 rounded-lg border bg-muted/20 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-amber-600" />
                    Kondektur / Helper: {conductorUser?.name || 'Kondektur'}
                  </span>
                  <div className="flex items-center gap-1 text-[10px]">
                    <span className="text-muted-foreground">Waktu Bayar:</span>
                    <button
                      type="button"
                      onClick={() => setConductorTiming('AT_SETTLEMENT')}
                      className={`px-2 py-0.5 rounded text-[10px] font-medium transition-colors ${
                        conductorTiming === 'AT_SETTLEMENT'
                          ? 'bg-indigo-600 text-white font-bold'
                          : 'bg-muted text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      Kasir Pool (Pulang)
                    </button>
                    <button
                      type="button"
                      onClick={() => setConductorTiming('EARLY_DISBURSEMENT')}
                      className={`px-2 py-0.5 rounded text-[10px] font-medium transition-colors ${
                        conductorTiming === 'EARLY_DISBURSEMENT'
                          ? 'bg-amber-600 text-white font-bold'
                          : 'bg-muted text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      Bayar di Awal (Transfer)
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <Label className="text-[11px] text-muted-foreground">Uang Makan ({unitLabel})</Label>
                    <div className="relative mt-1">
                      <span className="absolute left-2.5 top-2.5 text-xs text-muted-foreground font-semibold">Rp</span>
                      <Input
                        type="text"
                        inputMode="numeric"
                        placeholder="0"
                        value={conductorMeal > 0 ? conductorMeal.toLocaleString('id-ID') : (conductorMeal === 0 ? '0' : '')}
                        onChange={(e) => {
                          const raw = e.target.value.replace(/\D/g, '');
                          setConductorMeal(raw ? parseInt(raw, 10) : 0);
                          setIsUserOverridden(true);
                        }}
                        className="pl-8 h-9 text-xs font-semibold font-mono"
                      />
                    </div>
                  </div>
                  <div>
                    <Label className="text-[11px] text-muted-foreground">Premi Ritase / Dinas ({unitLabel})</Label>
                    <div className="relative mt-1">
                      <span className="absolute left-2.5 top-2.5 text-xs text-muted-foreground font-semibold">Rp</span>
                      <Input
                        type="text"
                        inputMode="numeric"
                        placeholder="0"
                        value={conductorIncentive > 0 ? conductorIncentive.toLocaleString('id-ID') : (conductorIncentive === 0 ? '0' : '')}
                        onChange={(e) => {
                          const raw = e.target.value.replace(/\D/g, '');
                          setConductorIncentive(raw ? parseInt(raw, 10) : 0);
                          setIsUserOverridden(true);
                        }}
                        className="pl-8 h-9 text-xs font-semibold font-mono"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Kotak Edukasi Operasional Lapangan: SOP Pergantian Kru di Cabang (Skenario 1 Poin 7) */}
          <div className="p-3.5 rounded-xl border border-indigo-200/80 bg-indigo-50/40 dark:border-indigo-900/40 dark:bg-indigo-950/20 text-xs text-foreground space-y-1 shadow-2xs">
            <div className="font-bold flex items-center gap-1.5 text-xs text-indigo-950 dark:text-indigo-200">
              <Info className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <span>SOP Penugasan Kru & Fleksibilitas Revisi Leg 2</span>
            </div>
            <p className="text-muted-foreground text-[11px] leading-relaxed">
              Kru yang ditugaskan di atas otomatis aktif untuk rute awal (Leg 1). Sesuai Blueprint operasional, jika terjadi <strong>pergantian supir di kota transit (Yogyakarta)</strong> atau ada kru yang sakit saat istirahat pool cabang, personel pada <strong>Leg 2</strong> dapat direvisi langsung di perjalanan melalui tombol <strong>[Ganti Kru]</strong> pada dokumen SPJ tanpa membatalkan perjalanan.
            </p>
          </div>

          {/* Catatan Instruksi Khusus Perjalanan */}
          <div>
            <Label className="text-xs font-semibold">Instruksi Khusus Operasional / Catatan Perjalanan SPJ</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Contoh: Wajib servis makan di RM Raos Eco Gringsing, cek kelayakan ban di Rest Area KM 379, bawa dokumen izin trayek lengkap."
              className="mt-1.5 text-xs min-h-15"
            />
          </div>

          {/* Banner Edukasi Hak Kompensasi Kru */}
          <div className="p-3 rounded-lg border bg-muted/40 text-[11px] text-muted-foreground flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              Saat SPJ diterbitkan resmi, sistem otomatis melakukan <strong>Rate Snapshotting</strong> (Uang Makan & Premi Dinas) sesuai nominal di atas, mengunci hak kru secara sah untuk rekonsiliasi kasir pool.
            </span>
          </div>

          {/* Footer Tombol Aksi */}
          <DialogFooter className="pt-3 border-t gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={loading}
              className="text-xs h-9"
            >
              Batal
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={loading || !vehicleId || (!driver1Id && !driver2Id)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs h-9 shadow-xs min-w-42.5"
            >
              <CheckCircle2 className="w-4 h-4 mr-1.5" />
              {loading ? 'Menerbitkan...' : `Konfirmasi & Terbitkan SPJ (${isRoundTrip ? '2 Leg' : '1 Leg'})`}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
