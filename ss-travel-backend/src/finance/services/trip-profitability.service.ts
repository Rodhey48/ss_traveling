import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { SpjEntity } from '../../@models/trips/spj.entity';
import { VehicleEntity } from '../../@models/fleet/vehicle.entity';
import { JournalLineEntity } from '../../@models/finance/journal-line.entity';
import {
  CrewAssignmentRole,
  SpjRevenueDeclarationType,
  SpjFinancialStatus,
  TripServiceType,
  SpjExpenseType,
  SpjExpenseStatus,
} from '../../@models/trips/trip.enums';
import { MoneyHelper } from '../../@common/helpers/money.helper';
import {
  TripProfitabilityFilterDto,
  TripProfitabilityViewMode,
} from '../../@dto/finance/reports.dto';

export interface TripProfitabilityItem {
  id: string; // spjId or journeyGroupId
  journeyGroupId?: string;
  spjNo: string;
  parentSpjNo?: string;
  hasReplacement: boolean;
  serviceType: string;
  costCenterId?: string;
  costCenterCode?: string;
  costCenterName?: string;
  departureDate: string;
  origin: string;
  destination: string;
  vehicleCode: string;
  vehiclePlate: string;
  vehicleCapacity?: number;
  driverName?: string;
  paxCount: number;
  paxBreakdownText?: string;
  // Revenue Breakdown
  ticketRevenue: string;
  cargoRevenue: string;
  charterRevenue: string;
  grossRevenue: string;
  // Cost Breakdown
  fuelCost: string;
  tollAndParkingCost: string;
  mealCouponCost: string;
  crewCost: string;
  agentAndPartnerCost: string;
  incidentalRepairCost: string;
  totalDirectCost: string;
  // Margin
  contributionMargin: string;
  contributionMarginRatio: number; // e.g. 42.75 (%)
  pendingCrewCompensation?: string;
  netMarginAfterAllCrew?: string;
  operationalStatus?: string;
  status: string;
}

export interface TripProfitabilitySummary {
  totalTrips: number;
  totalRevenue: string;
  totalDirectCost: string;
  totalContributionMargin: string;
  averageMarginRatio: number;
}

export interface TripProfitabilityResponse {
  summary: TripProfitabilitySummary;
  viewMode: TripProfitabilityViewMode;
  items: TripProfitabilityItem[];
}

export interface TripJournalLineItem {
  lineId: string;
  lineNo: number;
  accountCode: string;
  accountName: string;
  debit: string;
  credit: string;
  description?: string;
}

export interface TripJournalEntryItem {
  journalId: string;
  journalNo: string;
  journalDate: string;
  sourceType: string;
  status: string;
  description: string;
  totalDebit: string;
  totalCredit: string;
  isBalanced: boolean;
  costCenterCode?: string;
  lines: TripJournalLineItem[];
}
export interface TripBookkeepingLedger {
  cashInflow: {
    totalInflow: string;
    totalCashDesk: string;
    totalGrossRevenue: string;
    items: Array<{
      source: string;
      channel: 'CASHIER_DRAWER' | 'BANK_TRANSFER' | 'UJ_RETURN' | 'ROLLOVER';
      amount: string;
      reference?: string;
      isCashDrawer: boolean;
    }>;
  };
  cashOutflow: {
    totalUjDisbursed: string;
    totalCashDisbursedFromDrawer?: string;
    totalRolloverDisbursed?: string;
    totalSpentOnRoad: string;
    totalUjReturned: string;
    totalCashReturnedToDrawer?: string;
    totalRolloverReturned?: string;
    items: Array<{
      category: string;
      amount: string;
      notes?: string;
    }>;
  };
  outstandingLiabilities: {
    totalLiabilities: string;
    items: Array<{
      partnerName: string;
      category: string;
      amount: string;
      status: string;
      dueDate?: string;
      reference?: string;
    }>;
  };
  outstandingReceivables: {
    totalReceivables: string;
    items: Array<{
      debtorName: string;
      category: string;
      amount: string;
      status: string;
      dueDate?: string;
      invoiceNo?: string;
    }>;
  };
  summary: {
    netCashierDeskCash: string;
    realizedOperatingMargin: string;
    pendingCrewPayroll: string;
    netMarginAfterCrew: string;
  };
}

export interface TripProfitabilityDetailResponse {
  info: TripProfitabilityItem & {
    pendingCrewCompensation?: string;
    netMarginAfterAllCrew?: string;
  };
  relatedSpjs?: Array<{
    id: string;
    spjNo: string;
    vehicleCode: string;
    role: 'PARENT' | 'REPLACEMENT';
  }>;
  revenueDetails: Array<{
    source: string;
    description: string;
    amount: string;
    costCenterCode?: string;
    costCenterName?: string;
  }>;
  costDetails: Array<{
    category: string;
    accountCode: string;
    accountName: string;
    description: string;
    amount: string;
    costCenterCode?: string;
    costCenterName?: string;
  }>;
  journalEntries: TripJournalEntryItem[];
  bookkeeping?: TripBookkeepingLedger;
}

@Injectable()
export class TripProfitabilityService {
  constructor(
    @InjectRepository(SpjEntity)
    private readonly spjRepo: Repository<SpjEntity>,
    @InjectRepository(VehicleEntity)
    private readonly vehicleRepo: Repository<VehicleEntity>,
    @InjectRepository(JournalLineEntity)
    private readonly journalLineRepo: Repository<JournalLineEntity>,
    private readonly dataSource: DataSource,
  ) {}

  private formatDateWIB(date?: Date | string | null): string {
    if (!date) return '-';
    try {
      const d = new Date(date);
      if (isNaN(d.getTime())) return '-';
      return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Jakarta',
      }).format(d);
    } catch {
      return '-';
    }
  }

  /**
   * Menghitung Laporan Margin Kontribusi Perjalanan Bus (Trip Profitability)
   * Mendukung sudut pandang per Armada Bus (BY_BUS) vs per Kelompok Perjalanan Ekonomi (BY_JOURNEY_GROUP).
   */
  async getTripProfitability(
    filter: TripProfitabilityFilterDto,
  ): Promise<TripProfitabilityResponse> {
    const viewMode =
      filter.viewMode || TripProfitabilityViewMode.BY_JOURNEY_GROUP;

    // Ambil data SPJ dengan relasi terkait
    const spjQb = this.spjRepo
      .createQueryBuilder('spj')
      .leftJoinAndSelect('spj.vehicle', 'vehicle')
      .leftJoinAndSelect('spj.costCenter', 'costCenter')
      .leftJoinAndSelect('spj.tripSchedule', 'schedule')
      .leftJoinAndSelect('spj.parentSpj', 'parentSpj')
      .leftJoinAndSelect('parentSpj.vehicle', 'parentVehicle')
      .leftJoinAndSelect('parentSpj.costCenter', 'parentCostCenter')
      .leftJoinAndSelect('parentSpj.tripSchedule', 'parentSchedule')
      .leftJoinAndSelect('spj.replacementSpjs', 'replacementSpjs')
      .leftJoinAndSelect('replacementSpjs.vehicle', 'replacementVehicle')
      .leftJoinAndSelect('replacementSpjs.costCenter', 'replacementCostCenter')
      .leftJoinAndSelect('replacementSpjs.expenses', 'repExpenses')
      .leftJoinAndSelect('spj.crewAssignments', 'crewAssignments')
      .leftJoinAndSelect('crewAssignments.crew', 'crewUser')
      .leftJoinAndSelect('spj.revenueDeclarations', 'revDecl')
      .leftJoinAndSelect('spj.legs', 'legs')
      .leftJoinAndSelect('spj.expenses', 'expenses')
      .orderBy('spj.issuedAt', 'DESC')
      .addOrderBy('spj.createdAt', 'DESC');

    if (filter.startDate) {
      spjQb.andWhere(
        'DATE(COALESCE(schedule.plannedDepartureAt, spj.issuedAt, spj.createdAt)) >= :startDate',
        {
          startDate: filter.startDate,
        },
      );
    }
    if (filter.endDate) {
      spjQb.andWhere(
        'DATE(COALESCE(schedule.plannedDepartureAt, spj.issuedAt, spj.createdAt)) <= :endDate',
        {
          endDate: filter.endDate,
        },
      );
    }
    if (filter.serviceType) {
      spjQb.andWhere('spj.serviceType = :svc', { svc: filter.serviceType });
    }
    if (filter.vehicleId) {
      spjQb.andWhere('spj.vehicleId = :vId', { vId: filter.vehicleId });
    }
    if (filter.costCenterId) {
      spjQb.andWhere('spj.costCenterId = :ccId', { ccId: filter.costCenterId });
    }
    if (filter.search) {
      spjQb.andWhere(
        '(spj.spjNo ILIKE :q OR vehicle.code ILIKE :q OR vehicle.plateNumber ILIKE :q OR schedule.origin ILIKE :q OR schedule.destination ILIKE :q)',
        { q: `%${filter.search}%` },
      );
    }
    if (filter.spjIds && filter.spjIds.length > 0) {
      spjQb.andWhere('spj.id IN (:...sIds)', { sIds: filter.spjIds });
    }
    if (filter.journeyGroupId) {
      spjQb.andWhere('(spj.parentSpjId = :jgId OR spj.id = :jgId)', {
        jgId: filter.journeyGroupId,
      });
    }

    const spjs = await spjQb.getMany();

    if (spjs.length === 0) {
      return {
        summary: {
          totalTrips: 0,
          totalRevenue: '0.00',
          totalDirectCost: '0.00',
          totalContributionMargin: '0.00',
          averageMarginRatio: 0,
        },
        viewMode,
        items: [],
      };
    }

    const spjIds = spjs.map((s) => s.id);

    // Ambil seluruh journal_lines POSTED yang tertaut ke trip_id beserta cost center
    const journalLinesQuery = `
      SELECT
        jl.trip_id AS "tripId",
        jl.vehicle_id AS "vehicleId",
        jl.cost_center_id AS "costCenterId",
        cc.code AS "costCenterCode",
        cc.name AS "costCenterName",
        a.code AS "accountCode",
        a.name AS "accountName",
        a.type AS "accountType",
        jl.debit AS "debit",
        jl.credit AS "credit",
        jl.description AS "description"
      FROM journal_lines jl
      INNER JOIN journal_entries j ON j.id = jl.journal_entry_id
      INNER JOIN accounts a ON a.id = jl.account_id
      LEFT JOIN cost_centers cc ON cc.id = jl.cost_center_id
      WHERE j.status IN ('POSTED', 'REVERSED') AND jl.trip_id IN (${spjIds.map((_, idx) => `$${idx + 1}`).join(',')})
      `;

    const lines: Array<{
      tripId: string;
      vehicleId: string;
      costCenterId?: string;
      costCenterCode?: string;
      costCenterName?: string;
      accountCode: string;
      accountName: string;
      accountType: string;
      debit: string;
      credit: string;
      description: string;
    }> = await this.dataSource.query(journalLinesQuery, spjIds);

    // Map financial lines per tripId
    const linesByTripId = new Map<string, typeof lines>();
    for (const l of lines) {
      const arr = linesByTripId.get(l.tripId) || [];
      arr.push(l);
      linesByTripId.set(l.tripId, arr);
    }

    if (viewMode === TripProfitabilityViewMode.BY_BUS) {
      // 1. Tampilan Per Bus (Mengisolasi unit fisik individual)
      return this.aggregateByBus(spjs, linesByTripId);
    } else {
      // 2. Tampilan Per Kelompok Perjalanan (Konsolidasi Perjalanan Ekonomi Utuh)
      return this.aggregateByJourneyGroup(spjs, linesByTripId);
    }
  }

  /**
   * Mode 1: BY_BUS
   * Mengisolasi kinerja armada individual (misal SS-01 menanggung biaya kerusakan vs SS-03 penerus).
   */
  private aggregateByBus(
    spjs: SpjEntity[],
    linesByTripId: Map<string, any[]>,
  ): TripProfitabilityResponse {
    const items: TripProfitabilityItem[] = [];

    let totalRev = '0.00';
    let totalCost = '0.00';
    let totalMargin = '0.00';

    for (const spj of spjs) {
      const tripLines = linesByTripId.get(spj.id) || [];
      const costs = this.calculateCostsFromLines(tripLines, spj);
      const revs = this.calculateRevenues(spj, tripLines);

      const margin = MoneyHelper.sub(revs.grossRevenue, costs.totalDirectCost);
      const marginRatio = MoneyHelper.isEqual(revs.grossRevenue, 0)
        ? 0
        : Number(
            (
              (MoneyHelper.toDecimal(margin).toNumber() /
                MoneyHelper.toDecimal(revs.grossRevenue).toNumber()) *
              100
            ).toFixed(2),
          );

      const driverAssignment = spj.crewAssignments?.find(
        (c) => c.role === CrewAssignmentRole.DRIVER,
      );
      const departureDate = this.formatDateWIB(
        spj.legs?.[0]?.departureAt ||
          spj.tripSchedule?.plannedDepartureAt ||
          spj.issuedAt,
      );
      const origin =
        spj.tripSchedule?.origin || spj.legs?.[0]?.origin || 'Jakarta/Ciputat';
      const destination =
        spj.tripSchedule?.destination ||
        spj.legs?.[0]?.destination ||
        'Yogyakarta';

      const pax =
        spj.legs?.reduce((acc, curr) => acc + (curr.passengerCount || 0), 0) ||
        0;
      const paxBreakdownText =
        spj.legs && spj.legs.length > 1
          ? spj.legs
              .map(
                (l) =>
                  `Leg #${l.sequenceNo || 1} (${l.origin?.split('/')[0]?.trim()} ➔ ${l.destination?.split('/')[0]?.trim()}): ${l.passengerCount || 0} Pax`,
              )
              .join(' • ')
          : undefined;
      const vehicleCapacity = spj.vehicle?.capacity || 24;

      const fallbackCostCenterCode =
        spj.serviceType === 'WISATA' ? 'CC-OPS-WISATA' : 'CC-OPS-AKAP';
      const fallbackCostCenterName =
        spj.serviceType === 'WISATA'
          ? 'Operasional Divisi Pariwisata'
          : 'Operasional Divisi AKAP';

      items.push({
        id: spj.id,
        journeyGroupId: spj.parentSpjId || spj.id,
        spjNo: spj.spjNo,
        parentSpjNo: spj.parentSpj?.spjNo,
        hasReplacement: Boolean(
          spj.parentSpjId ||
          (spj.replacementSpjs && spj.replacementSpjs.length > 0),
        ),
        serviceType: spj.serviceType,
        costCenterId: spj.costCenterId,
        costCenterCode: spj.costCenter?.code || fallbackCostCenterCode,
        costCenterName: spj.costCenter?.name || fallbackCostCenterName,
        departureDate,
        origin,
        destination,
        vehicleCode: spj.vehicle?.code || 'ARMADA',
        vehiclePlate: spj.vehicle?.plateNumber || '-',
        vehicleCapacity,
        driverName: driverAssignment?.crew?.name || '-',
        paxCount: pax,
        paxBreakdownText,
        ticketRevenue: revs.ticketRevenue,
        cargoRevenue: revs.cargoRevenue,
        charterRevenue: revs.charterRevenue,
        grossRevenue: revs.grossRevenue,
        fuelCost: costs.fuelCost,
        tollAndParkingCost: costs.tollAndParkingCost,
        mealCouponCost: costs.mealCouponCost,
        crewCost: costs.crewCost,
        agentAndPartnerCost: costs.agentAndPartnerCost,
        incidentalRepairCost: costs.incidentalRepairCost,
        totalDirectCost: costs.totalDirectCost,
        contributionMargin: margin,
        contributionMarginRatio: marginRatio,
        operationalStatus: spj.operationalStatus,
        status: spj.financialStatus,
      });

      totalRev = MoneyHelper.add(totalRev, revs.grossRevenue);
      totalCost = MoneyHelper.add(totalCost, costs.totalDirectCost);
      totalMargin = MoneyHelper.add(totalMargin, margin);
    }

    const avgRatio =
      items.length > 0 && !MoneyHelper.isEqual(totalRev, 0)
        ? Number(
            (
              (MoneyHelper.toDecimal(totalMargin).toNumber() /
                MoneyHelper.toDecimal(totalRev).toNumber()) *
              100
            ).toFixed(2),
          )
        : 0;

    return {
      summary: {
        totalTrips: items.length,
        totalRevenue: totalRev,
        totalDirectCost: totalCost,
        totalContributionMargin: totalMargin,
        averageMarginRatio: avgRatio,
      },
      viewMode: TripProfitabilityViewMode.BY_BUS,
      items,
    };
  }

  /**
   * Mode 2: BY_JOURNEY_GROUP (Default)
   * Menggabungkan SPJ Induk dan SPJ Pengganti menjadi 1 kelompok perjalanan ekonomi utuh.
   */
  private aggregateByJourneyGroup(
    spjs: SpjEntity[],
    linesByTripId: Map<string, any[]>,
  ): TripProfitabilityResponse {
    // Kelompokkan SPJ berdasarkan parentSpjId || spj.id
    const groupsMap = new Map<string, SpjEntity[]>();

    for (const spj of spjs) {
      const groupKey = spj.parentSpjId || spj.id;
      const list = groupsMap.get(groupKey) || [];
      list.push(spj);
      groupsMap.set(groupKey, list);
    }

    const items: TripProfitabilityItem[] = [];
    let totalRev = '0.00';
    let totalCost = '0.00';
    let totalMargin = '0.00';

    for (const [groupId, groupSpjs] of groupsMap.entries()) {
      // Tentukan SPJ utama (parent) atau yang pertama
      const parentSpj = groupSpjs.find((s) => s.id === groupId) || groupSpjs[0];
      const hasReplacement = groupSpjs.length > 1;

      // Kumpulkan kendaraan yang terlibat
      const vehicleCodes = groupSpjs.map((s) => s.vehicle?.code || 'ARMADA');
      const uniqueVehicles = Array.from(new Set(vehicleCodes)).join(' → ');

      const plates = groupSpjs.map((s) => s.vehicle?.plateNumber || '-');
      const uniquePlates = Array.from(new Set(plates)).join(' / ');

      // Agregasi seluruh baris finansial untuk semua SPJ dalam grup ini
      let gTicketRev = '0.00';
      let gCargoRev = '0.00';
      let gCharterRev = '0.00';
      let gGrossRev = '0.00';

      let gFuel = '0.00';
      let gToll = '0.00';
      let gMealCoupon = '0.00';
      let gCrew = '0.00';
      let gAgent = '0.00';
      let gIncidental = '0.00';
      let gTotalCost = '0.00';

      for (const spj of groupSpjs) {
        const tripLines = linesByTripId.get(spj.id) || [];
        const costs = this.calculateCostsFromLines(tripLines, spj);
        const revs = this.calculateRevenues(spj, tripLines);

        gTicketRev = MoneyHelper.add(gTicketRev, revs.ticketRevenue);
        gCargoRev = MoneyHelper.add(gCargoRev, revs.cargoRevenue);
        gCharterRev = MoneyHelper.add(gCharterRev, revs.charterRevenue);
        gGrossRev = MoneyHelper.add(gGrossRev, revs.grossRevenue);

        gFuel = MoneyHelper.add(gFuel, costs.fuelCost);
        gToll = MoneyHelper.add(gToll, costs.tollAndParkingCost);
        gMealCoupon = MoneyHelper.add(gMealCoupon, costs.mealCouponCost);
        gCrew = MoneyHelper.add(gCrew, costs.crewCost);
        gAgent = MoneyHelper.add(gAgent, costs.agentAndPartnerCost);
        gIncidental = MoneyHelper.add(gIncidental, costs.incidentalRepairCost);
        gTotalCost = MoneyHelper.add(gTotalCost, costs.totalDirectCost);
      }

      // Hitung total penumpang (Pax) dengan deduplikasi jika terjadi pergantian armada insidental (Skenario 3 Rollover)
      let gPax = 0;
      if (hasReplacement) {
        // Kelompokkan leg berdasarkan direction (DEPARTURE / RETURN)
        const directionPaxMap = new Map<string, number>();
        for (const spj of groupSpjs) {
          if (spj.legs) {
            for (const l of spj.legs) {
              const dirKey = l.direction || `LEG_${l.sequenceNo || 1}`;
              const currMax = directionPaxMap.get(dirKey) || 0;
              directionPaxMap.set(
                dirKey,
                Math.max(currMax, l.passengerCount || 0),
              );
            }
          }
        }
        for (const p of directionPaxMap.values()) {
          gPax += p;
        }
      } else {
        for (const spj of groupSpjs) {
          const pax =
            spj.legs?.reduce(
              (acc, curr) => acc + (curr.passengerCount || 0),
              0,
            ) || 0;
          gPax += pax;
        }
      }

      const margin = MoneyHelper.sub(gGrossRev, gTotalCost);
      const marginRatio = MoneyHelper.isEqual(gGrossRev, 0)
        ? 0
        : Number(
            (
              (MoneyHelper.toDecimal(margin).toNumber() /
                MoneyHelper.toDecimal(gGrossRev).toNumber()) *
              100
            ).toFixed(2),
          );

      const driverAssignment = parentSpj.crewAssignments?.find(
        (c) => c.role === CrewAssignmentRole.DRIVER,
      );
      const departureDate = this.formatDateWIB(
        parentSpj.tripSchedule?.plannedDepartureAt ||
          parentSpj.legs?.[0]?.departureAt ||
          parentSpj.issuedAt,
      );
      const origin =
        parentSpj.tripSchedule?.origin ||
        parentSpj.legs?.[0]?.origin ||
        'Jakarta/Ciputat';
      const destination =
        parentSpj.tripSchedule?.destination ||
        parentSpj.legs?.[0]?.destination ||
        'Yogyakarta';

      const legDetails: string[] = [];
      for (const spj of groupSpjs) {
        const vCode = spj.vehicle?.code || 'ARMADA';
        const isRep = Boolean(spj.parentSpjId);
        if (spj.legs) {
          for (const l of spj.legs) {
            const orig = l.origin?.split('/')[0]?.trim();
            const dest = l.destination?.split('/')[0]?.trim();
            const suffix = isRep ? ' (Oper Estafet)' : '';
            legDetails.push(
              `${vCode} Leg #${l.sequenceNo || 1} (${orig} ➔ ${dest}): ${l.passengerCount || 0} Pax${suffix}`,
            );
          }
        }
      }
      const paxBreakdownText =
        legDetails.length > 1 ? legDetails.join(' • ') : undefined;
      const vehicleCapacity = parentSpj.vehicle?.capacity || 24;

      const fallbackCostCenterCode =
        parentSpj.serviceType === 'WISATA' ? 'CC-OPS-WISATA' : 'CC-OPS-AKAP';
      const fallbackCostCenterName =
        parentSpj.serviceType === 'WISATA'
          ? 'Operasional Divisi Pariwisata'
          : 'Operasional Divisi AKAP';

      items.push({
        id: groupId,
        journeyGroupId: groupId,
        spjNo: hasReplacement
          ? `${parentSpj.spjNo} (Konsolidasi)`
          : parentSpj.spjNo,
        hasReplacement,
        serviceType: parentSpj.serviceType,
        costCenterId: parentSpj.costCenterId,
        costCenterCode: parentSpj.costCenter?.code || fallbackCostCenterCode,
        costCenterName: parentSpj.costCenter?.name || fallbackCostCenterName,
        departureDate,
        origin,
        destination,
        vehicleCode: uniqueVehicles,
        vehiclePlate: uniquePlates,
        vehicleCapacity,
        driverName: driverAssignment?.crew?.name || '-',
        paxCount: gPax,
        paxBreakdownText,
        ticketRevenue: gTicketRev,
        cargoRevenue: gCargoRev,
        charterRevenue: gCharterRev,
        grossRevenue: gGrossRev,
        fuelCost: gFuel,
        tollAndParkingCost: gToll,
        mealCouponCost: gMealCoupon,
        crewCost: gCrew,
        agentAndPartnerCost: gAgent,
        incidentalRepairCost: gIncidental,
        totalDirectCost: gTotalCost,
        contributionMargin: margin,
        contributionMarginRatio: marginRatio,
        operationalStatus: parentSpj.operationalStatus,
        status: parentSpj.financialStatus,
      });

      totalRev = MoneyHelper.add(totalRev, gGrossRev);
      totalCost = MoneyHelper.add(totalCost, gTotalCost);
      totalMargin = MoneyHelper.add(totalMargin, margin);
    }

    const avgRatio =
      items.length > 0 && !MoneyHelper.isEqual(totalRev, 0)
        ? Number(
            (
              (MoneyHelper.toDecimal(totalMargin).toNumber() /
                MoneyHelper.toDecimal(totalRev).toNumber()) *
              100
            ).toFixed(2),
          )
        : 0;

    return {
      summary: {
        totalTrips: items.length,
        totalRevenue: totalRev,
        totalDirectCost: totalCost,
        totalContributionMargin: totalMargin,
        averageMarginRatio: avgRatio,
      },
      viewMode: TripProfitabilityViewMode.BY_JOURNEY_GROUP,
      items,
    };
  }

  /**
   * Mengkalkulasi pendapatan dari deklarasi SPJ dan journal_lines (41101, 42101, 43101)
   */
  private calculateRevenues(
    spj: SpjEntity,
    lines: any[],
  ): {
    ticketRevenue: string;
    cargoRevenue: string;
    charterRevenue: string;
    grossRevenue: string;
  } {
    let ticket = '0.00';
    let cargo = '0.00';
    let charter = '0.00';

    // Cari dari baris jurnal yang terposting resmi di GL
    for (const l of lines) {
      const code = l.accountCode;
      const net = MoneyHelper.sub(l.credit, l.debit);
      if (code === '41101') ticket = MoneyHelper.add(ticket, net);
      else if (code === '42101') charter = MoneyHelper.add(charter, net);
      else if (code === '43101') cargo = MoneyHelper.add(cargo, net);
    }

    // Hitung total deklarasi dari kru/agen
    let declTicket = '0.00';
    let declCargo = '0.00';
    let declCharter = '0.00';

    if (
      spj.serviceType === TripServiceType.WISATA &&
      spj.tripSchedule?.totalPackagePrice
    ) {
      declCharter = MoneyHelper.toAmount(spj.tripSchedule.totalPackagePrice);
    }

    if (spj.revenueDeclarations && spj.revenueDeclarations.length > 0) {
      for (const rev of spj.revenueDeclarations) {
        if (
          rev.declarationType === SpjRevenueDeclarationType.TICKET_CASH ||
          rev.declarationType === SpjRevenueDeclarationType.AGENT_DEPOSIT ||
          rev.declarationType === SpjRevenueDeclarationType.TICKET_AGENT
        ) {
          declTicket = MoneyHelper.add(declTicket, rev.amount);
        } else if (
          rev.declarationType === SpjRevenueDeclarationType.CARGO_MOTORCYCLE ||
          rev.declarationType === SpjRevenueDeclarationType.CARGO_BOX
        ) {
          declCargo = MoneyHelper.add(declCargo, rev.amount);
        } else if (
          rev.declarationType === SpjRevenueDeclarationType.CHARTER_CASH
        ) {
          declCharter = MoneyHelper.add(declCharter, rev.amount);
        }
      }
    }

    // Jika deklarasi lebih besar dari jurnal GL (misal tiket tunai atau kargo yang masih interim menunggu setoran kasir pool),
    // gunakan angka deklarasi aktual agar omzet interim akurat
    if (MoneyHelper.isGreaterThan(declTicket, ticket)) {
      ticket = declTicket;
    }
    if (MoneyHelper.isGreaterThan(declCargo, cargo)) {
      cargo = declCargo;
    }
    if (MoneyHelper.isGreaterThan(declCharter, charter)) {
      charter = declCharter;
    }

    const grossRevenue = MoneyHelper.add(
      MoneyHelper.add(ticket, cargo),
      charter,
    );

    return {
      ticketRevenue: ticket,
      cargoRevenue: cargo,
      charterRevenue: charter,
      grossRevenue,
    };
  }

  /**
   * Mengkalkulasi pos beban langsung perjalanan dari baris jurnal POSTED
   */
  private calculateCostsFromLines(
    lines: any[],
    spj?: SpjEntity,
  ): {
    fuelCost: string;
    tollAndParkingCost: string;
    mealCouponCost: string;
    crewCost: string;
    agentAndPartnerCost: string;
    incidentalRepairCost: string;
    totalDirectCost: string;
  } {
    let fuel = '0.00';
    let toll = '0.00';
    let mealCoupon = '0.00';
    let crew = '0.00';
    let agent = '0.00';
    let repair = '0.00';

    for (const l of lines) {
      const code = l.accountCode;
      const net = MoneyHelper.sub(l.debit, l.credit);

      if (code === '51101') fuel = MoneyHelper.add(fuel, net);
      else if (code === '51102') mealCoupon = MoneyHelper.add(mealCoupon, net);
      else if (code === '52105' || code.startsWith('541'))
        agent = MoneyHelper.add(agent, net);
      else if (code.startsWith('521')) toll = MoneyHelper.add(toll, net);
      else if (code.startsWith('531')) crew = MoneyHelper.add(crew, net);
      else if (code.startsWith('551')) repair = MoneyHelper.add(repair, net);
    }

    // Jika baris jurnal BBM & Tol dari GL belum diposting (misal SPJ masih dalam perjalanan / belum settlement kasir),
    // gunakan nota pengeluaran operasional terverifikasi (spj_expenses APPROVED)
    if (
      MoneyHelper.isEqual(fuel, 0) &&
      MoneyHelper.isEqual(toll, 0) &&
      spj?.expenses
    ) {
      for (const exp of spj.expenses) {
        if (exp.status === SpjExpenseStatus.APPROVED) {
          const amt = MoneyHelper.toAmount(exp.amount);
          if (exp.expenseType === SpjExpenseType.FUEL) {
            fuel = MoneyHelper.add(fuel, amt);
          } else if (
            exp.expenseType === SpjExpenseType.TOLL ||
            exp.expenseType === SpjExpenseType.PARKING ||
            exp.expenseType === SpjExpenseType.PARKING_TOURISM ||
            exp.expenseType === SpjExpenseType.RETRIBUTION
          ) {
            toll = MoneyHelper.add(toll, amt);
          } else if (
            exp.expenseType === SpjExpenseType.RESTAURANT_MEAL_SERVICE
          ) {
            mealCoupon = MoneyHelper.add(mealCoupon, amt);
          } else if (exp.expenseType === SpjExpenseType.COORDINATOR_FEE) {
            agent = MoneyHelper.add(agent, amt);
          } else if (
            exp.expenseType === SpjExpenseType.EMERGENCY_REPAIR ||
            exp.expenseType === SpjExpenseType.TOWING
          ) {
            repair = MoneyHelper.add(repair, amt);
          }
        }
      }
    }

    const totalDirectCost = MoneyHelper.add(
      MoneyHelper.add(
        MoneyHelper.add(fuel, toll),
        MoneyHelper.add(mealCoupon, crew),
      ),
      MoneyHelper.add(agent, repair),
    );

    return {
      fuelCost: fuel,
      tollAndParkingCost: toll,
      mealCouponCost: mealCoupon,
      crewCost: crew,
      agentAndPartnerCost: agent,
      incidentalRepairCost: repair,
      totalDirectCost,
    };
  }

  /**
   * Detail Audit Finansial Lengkap Perjalanan / Kelompok Perjalanan
   */
  async getTripProfitabilityDetail(
    id: string,
    mode: TripProfitabilityViewMode = TripProfitabilityViewMode.BY_JOURNEY_GROUP,
  ): Promise<TripProfitabilityDetailResponse> {
    const mainSpj = await this.spjRepo.findOne({
      where: { id },
      relations: [
        'vehicle',
        'costCenter',
        'tripSchedule',
        'tripSchedule.customer',
        'parentSpj',
        'parentSpj.vehicle',
        'parentSpj.costCenter',
        'replacementSpjs',
        'replacementSpjs.vehicle',
        'replacementSpjs.costCenter',
        'crewAssignments',
        'crewAssignments.crew',
        'revenueDeclarations',
        'legs',
      ],
    });

    if (!mainSpj) {
      throw new NotFoundException(
        `Data SPJ dengan ID '${id}' tidak ditemukan.`,
      );
    }

    let targetSpjIds: string[] = [mainSpj.id];

    if (mode === TripProfitabilityViewMode.BY_JOURNEY_GROUP) {
      const parentId = mainSpj.parentSpjId || mainSpj.id;
      const allRelated = await this.spjRepo.find({
        where: [{ id: parentId }, { parentSpjId: parentId }],
        relations: ['vehicle', 'costCenter'],
      });
      targetSpjIds = allRelated.map((s) => s.id);
    }

    // Cari journal IDs dari settlement batch restoran, korlap, AP payments, dan AR receipts yang terkait dengan SPJ ini
    const relatedBatchJournalsRaw: Array<{ id: string }> =
      await this.dataSource.query(
        `
      SELECT DISTINCT b.journal_id as id
      FROM spj_meal_records m
      JOIN restaurant_settlement_batches b ON b.id = m.settlement_batch_id
      WHERE m.spj_id = ANY($1) AND b.journal_id IS NOT NULL
      UNION
      SELECT DISTINCT b.journal_id as id
      FROM spj_coordination_fees f
      JOIN coordination_fee_batches b ON b.id = f.settlement_batch_id
      WHERE f.spj_id = ANY($1) AND b.journal_id IS NOT NULL
      UNION
      SELECT DISTINCT p.journal_entry_id as id
      FROM ap_invoice_lines l
      JOIN ap_allocations a ON a.invoice_id = l.invoice_id
      JOIN ap_payments p ON p.id = a.payment_id
      WHERE l.trip_id = ANY($1) AND p.journal_entry_id IS NOT NULL
      UNION
      SELECT DISTINCT r.journal_entry_id as id
      FROM ar_invoices inv
      JOIN ar_allocations a ON a.invoice_id = inv.id
      JOIN ar_receipts r ON r.id = a.receipt_id
      WHERE inv.trip_id = ANY($1) AND r.journal_entry_id IS NOT NULL
      `,
        [targetSpjIds],
      );
    const relatedJournalIds = relatedBatchJournalsRaw
      .map((r) => r.id)
      .filter(Boolean);

    // Ambil baris jurnal & jurnal entries
    const jLinesQb = this.journalLineRepo
      .createQueryBuilder('jl')
      .innerJoinAndSelect('jl.journalEntry', 'j')
      .innerJoinAndSelect('jl.account', 'a')
      .leftJoinAndSelect('jl.costCenter', 'cc')
      .where('j.status IN (:...st)', { st: ['POSTED', 'REVERSED'] });

    if (relatedJournalIds.length > 0) {
      jLinesQb.andWhere(
        '(jl.tripId IN (:...targetSpjIds) OR j.id IN (:...relatedJournalIds))',
        {
          targetSpjIds,
          relatedJournalIds,
        },
      );
    } else {
      jLinesQb.andWhere('jl.tripId IN (:...targetSpjIds)', { targetSpjIds });
    }

    const jLines = await jLinesQb
      .orderBy('j.journalDate', 'ASC')
      .addOrderBy('j.journalNo', 'ASC')
      .addOrderBy('jl.lineNo', 'ASC')
      .getMany();

    const revenueDetails: Array<{
      source: string;
      description: string;
      amount: string;
      costCenterCode?: string;
      costCenterName?: string;
    }> = [];
    const costDetails: Array<{
      category: string;
      accountCode: string;
      accountName: string;
      description: string;
      amount: string;
      costCenterCode?: string;
      costCenterName?: string;
    }> = [];

    const journalMap = new Map<string, TripJournalEntryItem>();

    for (const jl of jLines) {
      const entry = jl.journalEntry;
      if (entry) {
        if (!journalMap.has(entry.id)) {
          const deb = MoneyHelper.toAmount(entry.totalDebit || 0);
          const cred = MoneyHelper.toAmount(entry.totalCredit || 0);
          journalMap.set(entry.id, {
            journalId: entry.id,
            journalNo: entry.journalNo,
            journalDate: entry.journalDate,
            sourceType: entry.sourceType,
            status: entry.status,
            description: entry.description,
            totalDebit: deb,
            totalCredit: cred,
            isBalanced: MoneyHelper.isEqual(deb, cred),
            costCenterCode: jl.costCenter?.code,
            lines: [],
          });
        }

        const acc = jl.account;
        journalMap.get(entry.id)!.lines.push({
          lineId: jl.id,
          lineNo: jl.lineNo,
          accountCode: acc?.code || '',
          accountName: acc?.name || '',
          debit: MoneyHelper.toAmount(jl.debit),
          credit: MoneyHelper.toAmount(jl.credit),
          description: jl.description || '',
        });
      }

      const acc = jl.account;
      if (!acc) continue;

      // Hanya masukkan ke rincian pos pendapatan & beban (Laba Rugi SPJ) jika baris berasal langsung dari trip
      const isDirectTripLine = jl.tripId && targetSpjIds.includes(jl.tripId);
      if (!isDirectTripLine) continue;

      const ccCode =
        jl.costCenter?.code ||
        (mainSpj.serviceType === 'WISATA' ? 'CC-OPS-WISATA' : 'CC-OPS-AKAP');
      const ccName =
        jl.costCenter?.name ||
        (mainSpj.serviceType === 'WISATA'
          ? 'Operasional Divisi Pariwisata'
          : 'Operasional Divisi AKAP');

      if (acc.type === 'REVENUE') {
        const net = MoneyHelper.sub(jl.credit, jl.debit);
        revenueDetails.push({
          source: acc.name,
          description: jl.description || entry?.description || '-',
          amount: net,
          costCenterCode: ccCode,
          costCenterName: ccName,
        });
      } else if (acc.type === 'EXPENSE') {
        const net = MoneyHelper.sub(jl.debit, jl.credit);
        let category = 'Biaya Operasional Langsung';
        if (acc.code === '51101') category = 'BBM Solar Armada';
        else if (acc.code === '51102')
          category = 'Servis Makan Penumpang (RM Mitra)';
        else if (acc.code === '52101') category = 'Beban Tol Trans Jawa';
        else if (acc.code === '52102')
          category = 'Parkir, TPR & Retribusi Terminal';
        else if (acc.code === '52103')
          category = 'Cuci Bus & Perlengkapan Armada';
        else if (acc.code === '52104') category = 'Snack & Ameniti Onboard';
        else if (acc.code === '52105')
          category = 'Uang Koordinasi Pengurus Jalur';
        else if (acc.code.startsWith('521'))
          category = 'Tol & Fasilitas Perjalanan';
        else if (acc.code.startsWith('531')) category = 'Hak & Uang Makan Kru';
        else if (acc.code.startsWith('541')) category = 'Komisi Agen & Rekanan';
        else if (acc.code.startsWith('551'))
          category = 'Derek & Perbaikan Bengkel';

        costDetails.push({
          category,
          accountCode: acc.code,
          accountName: acc.name,
          description: jl.description || entry?.description || '-',
          amount: net,
          costCenterCode: ccCode,
          costCenterName: ccName,
        });
      }
    }

    // Ringkasan info item
    const targetParentId = mainSpj.parentSpjId || mainSpj.id;
    const overview = await this.getTripProfitability({
      viewMode: mode,
      ...(mode === TripProfitabilityViewMode.BY_JOURNEY_GROUP
        ? { journeyGroupId: targetParentId }
        : { spjIds: [mainSpj.id] }),
    });
    const info =
      overview.items.find(
        (i) => i.id === id || i.journeyGroupId === targetParentId,
      ) || overview.items[0];

    // Query data pelengkap untuk Buku Pembukuan Keuangan (Inflow, Outflow, Hutang, Piutang)
    const [
      arRows,
      apRows,
      rmRows,
      korlapRows,
      crewRows,
      ujRows,
      settlementRows,
      revDeclRows,
      expRows,
      arReceiptRows,
      ujReturnRows,
      ujDisbSummaryRows,
    ] = await Promise.all([
      this.dataSource.query(
        `SELECT invoice_no, customer_name, total_amount, paid_amount, status::text, due_date, settlement_type, source_type::text as source_type
         FROM ar_invoices 
         WHERE trip_id = ANY($1)`,
        [targetSpjIds],
      ),
      this.dataSource.query(
        `SELECT i.bill_no, i.vendor_name, i.total_amount, i.paid_amount, i.status::text, i.due_date,
                i.vendor_type::text as vendor_type, i.notes,
                l.description as line_description
         FROM ap_invoices i
         JOIN ap_invoice_lines l ON l.invoice_id = i.id
         WHERE l.trip_id = ANY($1) AND i.status != 'PAID'`,
        [targetSpjIds],
      ),
      this.dataSource.query(
        `SELECT COALESCE(r.name, 'Rumah Makan Mitra') as restaurant_name, m.actual_pax, m.rate_per_pax, m.total_amount, m.status::text
         FROM spj_meal_records m
         LEFT JOIN restaurants r ON r.id = m.restaurant_id
         WHERE m.spj_id = ANY($1) AND m.status != 'PAID'`,
        [targetSpjIds],
      ),
      this.dataSource.query(
        `SELECT COALESCE(c.name, u.name, 'Koordinator Wilayah Lapangan') as coordinator_name, f.ticket_count, f.fee_per_pax, f.total_fee, f.status::text
         FROM spj_coordination_fees f
         LEFT JOIN coordinators c ON c.id = f.coordinator_id
         LEFT JOIN users u ON u.id = f.coordinator_user_id
         WHERE f.spj_id = ANY($1) AND f.status != 'PAID'`,
        [targetSpjIds],
      ),
      this.dataSource.query(
        `SELECT u.name as crew_name, p.payment_category, p.amount, p.status::text
         FROM crew_meal_payments p
         JOIN users u ON u.id = p.crew_id
         WHERE p.spj_id = ANY($1) AND p.status != 'PAID'
         ORDER BY u.name, p.payment_category`,
        [targetSpjIds],
      ),
      this.dataSource.query(
        `SELECT 
           COALESCE(SUM(total_disbursed), 0) as total_disbursed,
           COALESCE(SUM(total_spent), 0) as total_spent,
           COALESCE(SUM(total_returned), 0) as total_returned,
           COALESCE(SUM(balance), 0) as balance
         FROM spj_uj 
         WHERE spj_id = ANY($1)`,
        [targetSpjIds],
      ),
      this.dataSource.query(
        `SELECT settlement_no, bkm_no, bkk_no, total_cash_received, total_cash_paid, uj_status::text, revenue_status::text
         FROM crew_cash_settlements 
         WHERE spj_id = ANY($1)
         ORDER BY "createdAt" DESC LIMIT 1`,
        [targetSpjIds],
      ),
      this.dataSource.query(
        `SELECT declaration_type, amount, settlement_type, status::text, source_reference, journal_id
         FROM spj_revenue_declarations 
         WHERE spj_id = ANY($1)
         ORDER BY "createdAt" ASC`,
        [targetSpjIds],
      ),
      this.dataSource.query(
        `SELECT expense_type, amount, notes, odometer_km, fuel_liters
         FROM spj_expenses 
         WHERE spj_id = ANY($1) AND payment_source = 'UJ'
         ORDER BY "createdAt" ASC`,
        [targetSpjIds],
      ),
      this.dataSource.query(
        `SELECT DISTINCT
           r.id,
           r.receipt_no as "receiptNo",
           r.amount,
           r.payment_method::text as "paymentMethod",
           r.reference,
           r.is_down_payment as "isDownPayment",
           r.notes,
           inv.invoice_no as "invoiceNo",
           inv.source_type::text as "sourceType",
           inv.customer_name as "customerName"
         FROM ar_receipts r
         LEFT JOIN ar_allocations alloc ON alloc.receipt_id = r.id
         LEFT JOIN ar_invoices inv ON alloc.invoice_id = inv.id
         WHERE (r.down_payment_trip_id = ANY($1) OR inv.trip_id = ANY($1))
           AND r.status = 'CONFIRMED'
         ORDER BY r.receipt_no ASC`,
        [targetSpjIds],
      ),
      this.dataSource.query(
        `SELECT r.amount, r.payment_method::text as payment_method, r.receipt_ref, r.notes
         FROM spj_uj_returns r
         JOIN spj_uj u ON u.id = r.spj_uj_id
         WHERE u.spj_id = ANY($1)
         ORDER BY r."createdAt" ASC`,
        [targetSpjIds],
      ),
      this.dataSource.query(
        `SELECT 
           COALESCE(SUM(CASE WHEN d.payment_method != 'ROLLOVER' AND d.disbursement_type != 'ROLLOVER_IN' THEN d.amount ELSE 0 END), 0) as physical_cash_disbursed,
           COALESCE(SUM(CASE WHEN d.payment_method = 'ROLLOVER' OR d.disbursement_type = 'ROLLOVER_IN' THEN d.amount ELSE 0 END), 0) as rollover_in_disbursed,
           COALESCE(SUM(d.amount), 0) as total_disbursed
         FROM spj_uj_disbursements d
         JOIN spj_uj u ON u.id = d.spj_uj_id
         WHERE u.spj_id = ANY($1)`,
        [targetSpjIds],
      ),
    ]);

    const latestSettlement = settlementRows?.[0];
    const bkmNo = latestSettlement?.bkmNo || 'BKM Kasir';

    // 1. Inflow
    const inflowItems: TripBookkeepingLedger['cashInflow']['items'] = [];
    let calcCashDesk = '0.00';

    // a. Penerimaan fisik kas dari kru di laci kasir pool (CASH_TO_CREW):
    //    Hanya deklarasi kas tunai yang dimasukkan ke inflow laci kasir pool.
    //    Deklarasi non-kas (OTA / transfer kantor) dicatat arus kas masuknya saat kuitansi AR (ar_receipts) terbit
    //    agar tidak terjadi double-counting.
    for (const r of revDeclRows) {
      const isCash = !r.settlement_type || r.settlement_type === 'CASH_TO_CREW';
      if (!isCash) {
        continue;
      }

      let srcLabel = 'Penerimaan Tiket / Kargo';
      if (r.declaration_type === 'TICKET_CASH')
        srcLabel = 'Tiket Tunai Penumpang di Jalan';
      else if (r.declaration_type === 'CARGO_MOTORCYCLE')
        srcLabel = 'Kargo Paket Bagasi Motor';
      else if (r.declaration_type === 'CARGO_BOX')
        srcLabel = 'Kargo Paket Dus / Barang';
      else if (r.declaration_type === 'TICKET_AGENT') {
        srcLabel = `Tiket Agen Titip Kru Tunai (${r.source_reference || 'Loket'})`;
      } else if (r.declaration_type === 'CHARTER_CASH')
        srcLabel = 'Pelunasan Tunai Sewa Bus Wisata';

      calcCashDesk = MoneyHelper.add(calcCashDesk, r.amount);

      inflowItems.push({
        source: srcLabel,
        channel: 'CASHIER_DRAWER',
        amount: MoneyHelper.toAmount(r.amount),
        reference: bkmNo,
        isCashDrawer: true,
      });
    }

    // Hanya tambahkan deklarasi pendapatan yang BELUM diposting ke GL (journal_id IS NULL)
    // agar tidak menduplikasi pos pendapatan yang sudah masuk dari journal_lines
    for (const r of revDeclRows) {
      if (!r.journal_id) {
        let srcName = 'Pendapatan Tiket (Tunai Kru)';
        let desc =
          'Tiket Tunai Penumpang di Jalan (Interim - Menunggu Setoran Kasir)';
        if (r.declaration_type === 'TICKET_AGENT') {
          srcName = 'Pendapatan Tiket Agen (Interim)';
          desc = `Tiket Agen Titip Kru (${r.source_reference || 'Loket'}) (Interim)`;
        } else if (r.declaration_type === 'CARGO_MOTORCYCLE') {
          srcName = 'Pendapatan Kargo & Bagasi Motor';
          desc = 'Kargo Paket Bagasi Motor (Interim - Menunggu Setoran Kasir)';
        } else if (r.declaration_type === 'CARGO_BOX') {
          srcName = 'Pendapatan Kargo & Ekspedisi';
          desc = 'Kargo Paket Dus / Barang (Interim - Menunggu Setoran Kasir)';
        } else if (r.declaration_type === 'CHARTER_CASH') {
          srcName = 'Pendapatan Sewa Bus Wisata';
          desc = 'Pelunasan Sewa Bus Wisata (Interim - Menunggu Setoran Kasir)';
        }
        revenueDetails.push({
          source: srcName,
          description: desc,
          amount: MoneyHelper.toAmount(r.amount),
          costCenterCode:
            mainSpj.serviceType === 'WISATA' ? 'CC-OPS-WISATA' : 'CC-OPS-AKAP',
          costCenterName:
            mainSpj.serviceType === 'WISATA'
              ? 'Operasional Divisi Pariwisata'
              : 'Operasional Divisi AKAP',
        });
      }
    }

    // Jika pos BBM atau Tol dari GL belum diposting (karena SPJ masih berjalan / belum settlement kasir pool),
    // tambahkan dari nota pengeluaran operasional (spj_expenses) agar rincian beban di modal audit lengkap & sinkron dengan totalDirectCost
    const hasFuelInCostDetails = costDetails.some(
      (c) => c.accountCode === '51101',
    );
    const hasTollInCostDetails = costDetails.some(
      (c) => c.accountCode.startsWith('521') && c.accountCode !== '52105',
    );

    if (!hasFuelInCostDetails && MoneyHelper.isGreaterThan(info.fuelCost, 0)) {
      costDetails.unshift({
        category: 'BBM Solar Armada',
        accountCode: '51101',
        accountName: 'Beban BBM Solar Armada',
        description:
          'BBM Solar Armada Bus (Nota UJ - Menunggu Settlement Kasir)',
        amount: info.fuelCost,
        costCenterCode:
          mainSpj.serviceType === 'WISATA' ? 'CC-OPS-WISATA' : 'CC-OPS-AKAP',
        costCenterName:
          mainSpj.serviceType === 'WISATA'
            ? 'Operasional Divisi Pariwisata'
            : 'Operasional Divisi AKAP',
      });
    }

    if (
      !hasTollInCostDetails &&
      MoneyHelper.isGreaterThan(info.tollAndParkingCost, 0)
    ) {
      costDetails.splice(1, 0, {
        category: 'Tol & Fasilitas Perjalanan',
        accountCode: '52101',
        accountName: 'Beban Tol Trans Jawa & Fasilitas',
        description:
          'E-Toll & Fasilitas Jalan Operasional (Nota UJ - Menunggu Settlement Kasir)',
        amount: info.tollAndParkingCost,
        costCenterCode:
          mainSpj.serviceType === 'WISATA' ? 'CC-OPS-WISATA' : 'CC-OPS-AKAP',
        costCenterName:
          mainSpj.serviceType === 'WISATA'
            ? 'Operasional Divisi Pariwisata'
            : 'Operasional Divisi AKAP',
      });
    }

    // b. Masukkan mutasi penerimaan bank AR / kuitansi pelunasan OTA / DP Wisata ke arus uang masuk
    for (const ar of arReceiptRows || []) {
      const isCash = ar.paymentMethod === 'CASH';
      let srcLabel = 'Penerimaan Piutang / Pelunasan Tiket';

      if (ar.isDownPayment) {
        srcLabel = 'Penerimaan Uang Muka (DP Sewa Wisata)';
      } else if (
        ar.sourceType === 'CHARTER_CONTRACT' ||
        mainSpj.serviceType === TripServiceType.WISATA
      ) {
        srcLabel = `Pelunasan Sewa Bus Wisata (${ar.invoiceNo || ar.receiptNo})`;
      } else if (
        ar.sourceType === 'OTA_SETTLEMENT' ||
        ar.customerName?.toLowerCase().includes('ota') ||
        ar.customerName?.toLowerCase().includes('redbus') ||
        ar.customerName?.toLowerCase().includes('traveloka')
      ) {
        srcLabel = `Pelunasan Tiket Online OTA (${ar.customerName || 'Mitra OTA'})`;
      } else if (ar.customerName) {
        srcLabel = `Pelunasan Piutang Agen (${ar.customerName})`;
      } else if (ar.invoiceNo) {
        srcLabel = `Pelunasan Piutang Tiket (${ar.invoiceNo})`;
      }

      if (isCash) {
        calcCashDesk = MoneyHelper.add(calcCashDesk, ar.amount);
      }

      const refText = ar.receiptNo + (ar.reference ? ` (${ar.reference})` : '');

      inflowItems.push({
        source: srcLabel,
        channel: isCash ? 'CASHIER_DRAWER' : 'BANK_TRANSFER',
        amount: MoneyHelper.toAmount(ar.amount),
        reference: refText,
        isCashDrawer: isCash,
      });
    }

    let totalCashReturnedToDrawer = '0.00';
    let totalRolloverReturned = '0.00';

    // Masukkan mutasi pengembalian sisa UJ (Pisahkan pengembalian tunai fisik kasir vs estafet rollover antar-SPJ)
    for (const ret of ujReturnRows || []) {
      const isRollover = ret.payment_method === 'ROLLOVER';
      const isCash = ret.payment_method === 'CASH';

      // Hanya pengembalian tunai fisik ke kasir yang menambah fisik laci kasir pool
      if (isCash) {
        totalCashReturnedToDrawer = MoneyHelper.add(
          totalCashReturnedToDrawer,
          ret.amount,
        );
        calcCashDesk = MoneyHelper.add(calcCashDesk, ret.amount);
      } else if (isRollover) {
        totalRolloverReturned = MoneyHelper.add(
          totalRolloverReturned,
          ret.amount,
        );
      }

      inflowItems.push({
        source: isRollover
          ? ret.notes || 'Estafet Rollover Sisa UJ ke SPJ Pengganti'
          : 'Pengembalian Fisik Sisa Uang Jalan (UJ)',
        channel: isRollover
          ? 'ROLLOVER'
          : isCash
            ? 'CASHIER_DRAWER'
            : 'BANK_TRANSFER',
        amount: MoneyHelper.toAmount(ret.amount),
        reference: ret.receipt_ref || (isRollover ? 'MUTASI-ROLLOVER' : bkmNo),
        isCashDrawer: isCash,
      });
    }

    const ujReturned = MoneyHelper.toAmount(ujRows?.[0]?.total_returned || 0);

    // 2. Outflow
    const outflowItems: TripBookkeepingLedger['cashOutflow']['items'] = [];
    for (const e of expRows) {
      let catLabel = e.expense_type;
      if (e.expense_type === 'FUEL')
        catLabel = `BBM Solar Bus${e.fuel_liters ? ` (${e.fuel_liters}L)` : ''}`;
      else if (e.expense_type === 'TOLL') catLabel = 'Tol Trans Jawa (E-Toll)';
      else if (
        e.expense_type === 'PARKING' ||
        e.expense_type === 'PARKING_TOURISM'
      )
        catLabel = 'Parkir & Retribusi Terminal';
      else if (e.expense_type === 'RETRIBUTION')
        catLabel = 'Retribusi Daerah / TPR';
      else if (e.expense_type === 'RESTAURANT_MEAL_SERVICE')
        catLabel = 'Servis Makan RM';

      outflowItems.push({
        category: catLabel,
        amount: MoneyHelper.toAmount(e.amount),
        notes: e.notes || undefined,
      });
    }

    // 3. Outstanding Liabilities
    const liabilityItems: TripBookkeepingLedger['outstandingLiabilities']['items'] =
      [];
    let totalLiab = '0.00';

    for (const rm of rmRows) {
      const amt = MoneyHelper.toAmount(rm.total_amount);
      totalLiab = MoneyHelper.add(totalLiab, amt);
      liabilityItems.push({
        partnerName: rm.restaurant_name,
        category: `Servis Makan Penumpang (${rm.actual_pax} Kupon)`,
        amount: amt,
        status: 'Menunggu Tagihan / Transfer AP',
      });
    }

    for (const ap of apRows) {
      const amt = MoneyHelper.toAmount(ap.total_amount);
      totalLiab = MoneyHelper.add(totalLiab, amt);

      let catLabel = 'Tagihan Vendor Operasional';
      const vType = (ap.vendor_type || '').toUpperCase();
      const desc =
        `${ap.line_description || ''} ${ap.notes || ''}`.toUpperCase();

      if (
        vType === 'WORKSHOP' ||
        vType === 'MAINTENANCE' ||
        desc.includes('DEREK') ||
        desc.includes('BENGKEL') ||
        desc.includes('SERVIS') ||
        desc.includes('SPAREPART')
      ) {
        catLabel = 'Perbaikan Bengkel / Derek';
      } else if (vType === 'AGENT') {
        catLabel = 'Komisi Agen Tiket';
      } else if (vType === 'CATERING') {
        catLabel = 'Servis Makan Penumpang';
      }

      liabilityItems.push({
        partnerName: ap.vendor_name,
        category: catLabel,
        amount: amt,
        status:
          ap.status === 'APPROVED' ? 'Disetujui (Menunggu Bayar)' : ap.status,
        dueDate: ap.due_date ? String(ap.due_date).split('T')[0] : undefined,
        reference: ap.bill_no,
      });
    }

    for (const k of korlapRows) {
      const amt = MoneyHelper.toAmount(k.total_fee);
      totalLiab = MoneyHelper.add(totalLiab, amt);
      liabilityItems.push({
        partnerName: k.coordinator_name,
        category: `Uang Jasa Koordinasi (${k.ticket_count} Pax)`,
        amount: amt,
        status: 'Menunggu Transfer Batch',
      });
    }

    let pendingCrewCompensation = '0.00';
    if (crewRows.length > 0) {
      const crewMap = new Map<
        string,
        { total: string; categories: Set<string>; count: number }
      >();
      for (const c of crewRows) {
        pendingCrewCompensation = MoneyHelper.add(
          pendingCrewCompensation,
          c.amount,
        );
        totalLiab = MoneyHelper.add(totalLiab, c.amount);

        const existing = crewMap.get(c.crew_name) || {
          total: '0.00',
          categories: new Set<string>(),
          count: 0,
        };
        existing.total = MoneyHelper.add(existing.total, c.amount);
        let catLabel = c.payment_category;
        if (c.payment_category === 'TRIP_INCENTIVE') catLabel = 'Premi Ritase';
        else if (c.payment_category === 'PERPAL_ALLOWANCE')
          catLabel = 'Uang Perpal';
        else if (c.payment_category === 'CARGO_COMMISSION')
          catLabel = 'Komisi Kargo';
        else if (c.payment_category === 'MEAL_ALLOWANCE')
          catLabel = 'Uang Makan';
        else if (c.payment_category === 'FULL_SEAT_BONUS')
          catLabel = 'Bonus Full Seat';
        existing.categories.add(catLabel);
        existing.count += 1;
        crewMap.set(c.crew_name, existing);
      }

      for (const [crewName, data] of crewMap.entries()) {
        const catStr = Array.from(data.categories).join(', ');
        liabilityItems.push({
          partnerName: crewName,
          category: `Hak Kompensasi (${catStr})`,
          amount: data.total,
          status: 'Menunggu Payroll Transfer Bank',
        });
      }
    }

    // 4. Outstanding Receivables (Hanya menampilkan piutang yang masih terbuka / belum lunas)
    const receivableItems: TripBookkeepingLedger['outstandingReceivables']['items'] =
      [];
    let totalRecv = '0.00';

    for (const ar of arRows) {
      if (ar.status === 'PAID') continue;

      const remainingAmount = MoneyHelper.sub(
        ar.total_amount,
        ar.paid_amount || 0,
      );
      if (MoneyHelper.isLessOrEqual(remainingAmount, 0)) continue;

      const amt = MoneyHelper.toAmount(remainingAmount);
      totalRecv = MoneyHelper.add(totalRecv, amt);

      let statusLabel = 'Belum Lunas';
      if (ar.status === 'PARTIALLY_PAID') statusLabel = 'Sebagian Lunas';
      else if (ar.status === 'CANCELLED') statusLabel = 'Dibatalkan';
      else if (ar.status === 'DRAFT') statusLabel = 'Draf';

      let catLabel = 'Penjualan Tiket Online (OTA)';
      let debtorName = ar.customer_name || 'Mitra Agen';

      if (
        ar.source_type === 'CHARTER_CONTRACT' ||
        mainSpj.serviceType === TripServiceType.WISATA
      ) {
        catLabel = 'Piutang Sewa Bus Pariwisata (Charter B2B)';
        debtorName = ar.customer_name || 'Klien Sewa Wisata';
      } else if (ar.settlement_type === 'CASH_TO_CREW') {
        catLabel = 'Kas Titipan Tiket di Kru (Menunggu Setor Kasir)';
        debtorName = `${ar.customer_name || 'Agen Loket'} (Fisik di Tangan Kru)`;
        if (ar.status !== 'PAID') {
          statusLabel = 'Menunggu Setoran Kasir Pool';
        }
      } else if (ar.settlement_type === 'CASH_TO_OFFICE') {
        catLabel = 'Piutang Agen Offline (Tempo Kantor)';
      } else if (ar.settlement_type === 'BANK_TRANSFER') {
        catLabel = 'Piutang Tiket Online (OTA / Transfer Bank)';
      }

      receivableItems.push({
        debtorName,
        category: catLabel,
        amount: amt,
        status: statusLabel,
        dueDate: ar.due_date ? String(ar.due_date).split('T')[0] : undefined,
        invoiceNo: ar.invoice_no,
      });
    }

    // Untuk sewa wisata: jika termin pelunasan belum diterbitkan faktur AR
    if (
      mainSpj.serviceType === TripServiceType.WISATA &&
      mainSpj.financialStatus !== SpjFinancialStatus.SETTLED
    ) {
      const packagePrice = Number(mainSpj.tripSchedule?.totalPackagePrice || 0);
      const dpTotal =
        (arReceiptRows || [])
          ?.filter((r: any) => r.isDownPayment)
          ?.reduce(
            (acc: number, curr: any) => acc + Number(curr.amount || 0),
            0,
          ) || 0;
      const invoicedTotal =
        (arRows || [])
          ?.filter((r: any) => r.status !== 'CANCELLED')
          ?.reduce(
            (acc: number, curr: any) => acc + Number(curr.total_amount || 0),
            0,
          ) || 0;

      const remainingUnbilled = packagePrice - dpTotal - invoicedTotal;
      if (remainingUnbilled > 0) {
        const unbilledAmt = MoneyHelper.toAmount(remainingUnbilled);
        totalRecv = MoneyHelper.add(totalRecv, unbilledAmt);
        receivableItems.push({
          debtorName:
            mainSpj.tripSchedule?.customer?.institutionName ||
            mainSpj.tripSchedule?.picName ||
            'Klien Wisata',
          category: 'Sisa Kontrak Belum Ditagih (Termin Pelunasan)',
          amount: unbilledAmt,
          status: 'Menunggu Penerbitan Faktur Pelunasan',
        });
      }
    }

    const physicalCashDisb = MoneyHelper.toAmount(
      ujDisbSummaryRows?.[0]?.physical_cash_disbursed || 0,
    );
    const rolloverDisb = MoneyHelper.toAmount(
      ujDisbSummaryRows?.[0]?.rollover_in_disbursed || 0,
    );
    const totalUjDisb = MoneyHelper.toAmount(
      ujDisbSummaryRows?.[0]?.total_disbursed ||
        ujRows?.[0]?.total_disbursed ||
        0,
    );
    const totalUjSpent = MoneyHelper.toAmount(ujRows?.[0]?.total_spent || 0);

    // Cegah Double Deduction:
    // Jika biaya kru sudah dibukukan/diakrualkan di GL (info.crewCost > 0) atau SPJ sudah SETTLED,
    // contributionMargin sudah memperhitungkan hak kru. Hanya kurangkan sisa kompensasi kru yang belum tercatat di GL.
    const unaccruedCrewCompensation = MoneyHelper.isGreaterThan(
      pendingCrewCompensation,
      info.crewCost,
    )
      ? MoneyHelper.sub(pendingCrewCompensation, info.crewCost)
      : '0.00';

    const netMarginAfterAllCrew = MoneyHelper.sub(
      info.contributionMargin,
      unaccruedCrewCompensation,
    );
    info.pendingCrewCompensation = pendingCrewCompensation;
    info.netMarginAfterAllCrew = netMarginAfterAllCrew;
    info.operationalStatus = mainSpj.operationalStatus;

    const bookkeeping: TripBookkeepingLedger = {
      cashInflow: {
        totalInflow: MoneyHelper.toAmount(
          MoneyHelper.sum(inflowItems.map((i) => i.amount)),
        ),
        totalCashDesk: latestSettlement?.total_cash_received
          ? MoneyHelper.toAmount(latestSettlement.total_cash_received)
          : calcCashDesk,
        totalGrossRevenue: info.grossRevenue,
        items: inflowItems,
      },
      cashOutflow: {
        totalUjDisbursed: totalUjDisb,
        totalCashDisbursedFromDrawer: physicalCashDisb,
        totalRolloverDisbursed: rolloverDisb,
        totalSpentOnRoad: totalUjSpent,
        totalUjReturned: ujReturned,
        totalCashReturnedToDrawer,
        totalRolloverReturned,
        items: outflowItems,
      },
      outstandingLiabilities: {
        totalLiabilities: totalLiab,
        items: liabilityItems,
      },
      outstandingReceivables: {
        totalReceivables: totalRecv,
        items: receivableItems,
      },
      summary: {
        netCashierDeskCash: MoneyHelper.sub(
          latestSettlement?.total_cash_received
            ? MoneyHelper.toAmount(latestSettlement.total_cash_received)
            : calcCashDesk,
          physicalCashDisb, // Hanya mengurangkan kas riil yang dicairkan kasir pool (Rp 3.5jt), bukan penambahan rollover internal
        ),
        realizedOperatingMargin: info.contributionMargin,
        pendingCrewPayroll: pendingCrewCompensation,
        netMarginAfterCrew: netMarginAfterAllCrew,
      },
    };

    const relatedSpjs =
      mainSpj.parentSpj ||
      (mainSpj.replacementSpjs && mainSpj.replacementSpjs.length > 0)
        ? [
            ...(mainSpj.parentSpj
              ? [
                  {
                    id: mainSpj.parentSpj.id,
                    spjNo: mainSpj.parentSpj.spjNo,
                    vehicleCode: mainSpj.parentSpj.vehicle?.code || 'ARMADA',
                    role: 'PARENT' as const,
                  },
                ]
              : []),
            {
              id: mainSpj.id,
              spjNo: mainSpj.spjNo,
              vehicleCode: mainSpj.vehicle?.code || 'ARMADA',
              role: (mainSpj.parentSpjId ? 'REPLACEMENT' : 'PARENT') as
                | 'PARENT'
                | 'REPLACEMENT',
            },
            ...(mainSpj.replacementSpjs?.map((r) => ({
              id: r.id,
              spjNo: r.spjNo,
              vehicleCode: r.vehicle?.code || 'ARMADA',
              role: 'REPLACEMENT' as const,
            })) || []),
          ]
        : undefined;

    return {
      info,
      relatedSpjs,
      revenueDetails,
      costDetails,
      journalEntries: Array.from(journalMap.values()),
      bookkeeping,
    };
  }
}
