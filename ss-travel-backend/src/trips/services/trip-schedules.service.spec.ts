import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { TripSchedulesService } from './trip-schedules.service';
import {
  TripScheduleEntity,
  TripServiceType,
  TripScheduleStatus,
} from '../../@models/trips';
import { VehicleEntity } from '../../@models/fleet/vehicle.entity';
import { CustomerEntity } from '../../@models/customer/customer.entity';
import { UsersEntity } from '../../@models/user/user.entity';
import { BusinessUnitEntity } from '../../@models/organization/business-unit.entity';
import { CostCenterEntity } from '../../@models/organization/cost-center.entity';
import { DocumentSequenceService } from '../../finance/services/document-sequence.service';

describe('TripSchedulesService', () => {
  let service: TripSchedulesService;
  let scheduleRepo: any;
  let vehicleRepo: any;
  let customerRepo: any;
  let userRepo: any;
  let businessUnitRepo: any;
  let costCenterRepo: any;
  let sequenceService: any;

  const mockSchedule = {
    id: 'mock-sched-id',
    scheduleNo: 'SCH/AKP/2610/0001',
    status: TripScheduleStatus.DRAFT,
  };

  beforeEach(async () => {
    scheduleRepo = {
      findOne: jest.fn().mockImplementation((args: any) => {
        if (args?.where?.scheduleNo) return Promise.resolve(null);
        return Promise.resolve(mockSchedule);
      }),
      create: jest.fn((dto) => ({ id: 'mock-sched-id', ...dto })),
      save: jest.fn((entity) => Promise.resolve({ id: 'mock-sched-id', ...entity })),
      remove: jest.fn().mockResolvedValue(true),
      createQueryBuilder: jest.fn(),
    };

    vehicleRepo = {
      findOne: jest.fn().mockResolvedValue({ id: 'bus-1', code: 'SS-01', plateNumber: 'B 7123 SS' }),
    };

    customerRepo = {
      findOne: jest.fn().mockResolvedValue({ id: 'cust-1', institutionName: 'PT Mitra Sejahtera', totalTripsCount: 2 }),
      save: jest.fn().mockResolvedValue(true),
    };

    userRepo = {
      findOne: jest.fn().mockImplementation(({ where }) => {
        if (where.id === 'driver-1') return Promise.resolve({ id: 'driver-1', name: 'Pak Budi' });
        if (where.id === 'driver-2') return Promise.resolve({ id: 'driver-2', name: 'Pak Joko' });
        return Promise.resolve({ id: where.id, name: 'Kru Lapangan' });
      }),
    };

    businessUnitRepo = {
      findOne: jest.fn().mockResolvedValue({ id: 'bu-akap', code: 'AKAP' }),
    };

    costCenterRepo = {
      findOne: jest.fn().mockResolvedValue({ id: 'cc-ops-akap', code: 'CC-OPS-AKAP' }),
    };

    sequenceService = {
      getNextDocumentNumber: jest.fn().mockResolvedValue('SCH/AKP/2610/0001'),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TripSchedulesService,
        { provide: getRepositoryToken(TripScheduleEntity), useValue: scheduleRepo },
        { provide: getRepositoryToken(VehicleEntity), useValue: vehicleRepo },
        { provide: getRepositoryToken(CustomerEntity), useValue: customerRepo },
        { provide: getRepositoryToken(UsersEntity), useValue: userRepo },
        { provide: getRepositoryToken(BusinessUnitEntity), useValue: businessUnitRepo },
        { provide: getRepositoryToken(CostCenterEntity), useValue: costCenterRepo },
        { provide: DocumentSequenceService, useValue: sequenceService },
      ],
    }).compile();

    service = module.get<TripSchedulesService>(TripSchedulesService);
  });

  describe('checkConflictsAndBuffer', () => {
    it('harus melempar BadRequestException jika waktu keberangkatan >= kepulangan', async () => {
      await expect(
        service.checkConflictsAndBuffer({
          departureAt: '2026-10-20T10:00:00Z',
          returnAt: '2026-10-20T08:00:00Z',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('harus mendeteksi bentrok jadwal armada bus (overlap conflict)', async () => {
      const qbMock: any = {
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([
          { id: 'sched-overlap', scheduleNo: 'SCH/AKP/2610/0099' },
        ]),
        getOne: jest.fn().mockResolvedValue(null),
      };
      scheduleRepo.createQueryBuilder.mockReturnValue(qbMock);

      const result = await service.checkConflictsAndBuffer({
        vehicleId: 'bus-1',
        departureAt: '2026-10-20T08:00:00Z',
        returnAt: '2026-10-21T18:00:00Z',
      });

      expect(result.hasConflict).toBe(true);
      expect(result.conflictDetails[0]).toContain('SCH/AKP/2610/0099');
    });

    it('harus mengeluarkan alert warning jika jeda istirahat (buffer rest time) armada < 3 jam', async () => {
      const qbMock: any = {
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([]), // tidak ada bentrok
        getOne: jest.fn().mockResolvedValue({
          id: 'prev-sched',
          scheduleNo: 'SCH/AKP/2610/0005',
          plannedReturnAt: new Date('2026-10-20T07:00:00Z'), // Selesai jam 07:00
        }),
      };
      scheduleRepo.createQueryBuilder.mockReturnValue(qbMock);

      // Jadwal baru jam 08:30 (jeda 90 menit < 180 menit)
      const result = await service.checkConflictsAndBuffer({
        vehicleId: 'bus-1',
        departureAt: '2026-10-20T08:30:00Z',
        returnAt: '2026-10-21T18:00:00Z',
      });

      expect(result.hasConflict).toBe(false);
      expect(result.warnings.length).toBeGreaterThan(0);
      expect(result.warnings[0].type).toBe('VEHICLE');
      expect(result.warnings[0].message).toContain('90 menit');
    });
  });

  describe('create', () => {
    it('harus berhasil membuat rencana jadwal bus DRAFT dengan nomor unik', async () => {
      const qbMock: any = {
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([]),
        getOne: jest.fn().mockResolvedValue(null),
      };
      scheduleRepo.createQueryBuilder.mockReturnValue(qbMock);

      scheduleRepo.findOne.mockResolvedValue({
        id: 'mock-sched-id',
        scheduleNo: 'SCH/AKP/2610/0001',
        status: TripScheduleStatus.DRAFT,
      });

      const res = await service.create({
        serviceType: TripServiceType.AKAP,
        routeId: 'route-1',
        vehicleId: 'bus-1',
        plannedDepartureAt: '2026-10-20T08:00:00Z',
        plannedReturnAt: '2026-10-21T18:00:00Z',
        origin: 'Pool Ciputat / Tangerang',
        destination: 'Terminal Giwangan Yogyakarta',
        plannedDriver1Id: 'driver-1',
      });

      expect(res.schedule).toBeDefined();
      expect(sequenceService.getNextDocumentNumber).toHaveBeenCalled();
      expect(scheduleRepo.save).toHaveBeenCalled();
    });

    it('harus menolak pembuatan jadwal AKAP jika tidak memilih master trayek', async () => {
      await expect(
        service.create({
          serviceType: TripServiceType.AKAP,
          vehicleId: 'bus-1',
          plannedDepartureAt: '2026-10-20T08:00:00Z',
          plannedReturnAt: '2026-10-21T18:00:00Z',
          origin: 'Pool Ciputat',
          destination: 'Yogyakarta',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('harus menolak pembuatan jadwal AKAP jika tidak menugaskan armada bus', async () => {
      await expect(
        service.create({
          serviceType: TripServiceType.AKAP,
          routeId: 'route-1',
          plannedDepartureAt: '2026-10-20T08:00:00Z',
          plannedReturnAt: '2026-10-21T18:00:00Z',
          origin: 'Pool Ciputat',
          destination: 'Yogyakarta',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('harus menolak pembuatan jadwal Wisata jika tidak menugaskan armada bus', async () => {
      await expect(
        service.create({
          serviceType: TripServiceType.WISATA,
          plannedDepartureAt: '2026-10-20T08:00:00Z',
          plannedReturnAt: '2026-10-21T18:00:00Z',
          origin: 'Pool Ciputat',
          destination: 'Yogyakarta',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('harus menolak pembuatan jadwal jika terjadi bentrok operasional', async () => {
      const qbMock: any = {
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([
          { id: 'sched-bentrok', scheduleNo: 'SCH/AKP/2610/0010' },
        ]),
        getOne: jest.fn().mockResolvedValue(null),
      };
      scheduleRepo.createQueryBuilder.mockReturnValue(qbMock);

      await expect(
        service.create({
          serviceType: TripServiceType.AKAP,
          routeId: 'route-1',
          vehicleId: 'bus-1',
          plannedDepartureAt: '2026-10-20T08:00:00Z',
          plannedReturnAt: '2026-10-21T18:00:00Z',
          origin: 'Pool Ciputat',
          destination: 'Yogyakarta',
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('confirm', () => {
    it('harus mengubah status DRAFT menjadi CONFIRMED dan memperbarui statistik pelanggan CRM', async () => {
      scheduleRepo.findOne.mockResolvedValue({
        id: 'sched-1',
        status: TripScheduleStatus.DRAFT,
        serviceType: TripServiceType.WISATA,
        totalPackagePrice: '15000000',
        vehicleId: 'bus-1',
        plannedDriver1Id: 'driver-1',
        customerId: 'cust-1',
        plannedDepartureAt: new Date('2026-10-20T08:00:00Z'),
      });

      const confirmed = await service.confirm('sched-1');

      expect(scheduleRepo.save).toHaveBeenCalled();
      expect(customerRepo.save).toHaveBeenCalled();
    });

    it('harus menolak konfirmasi jika jadwal belum memiliki armada bus', async () => {
      scheduleRepo.findOne.mockResolvedValue({
        id: 'sched-no-bus',
        status: TripScheduleStatus.DRAFT,
        vehicleId: null,
        plannedDriver1Id: 'driver-1',
      });

      await expect(service.confirm('sched-no-bus')).rejects.toThrow(BadRequestException);
    });

    it('harus menolak konfirmasi jika jadwal belum menugaskan Driver 1', async () => {
      scheduleRepo.findOne.mockResolvedValue({
        id: 'sched-no-driver',
        status: TripScheduleStatus.DRAFT,
        vehicleId: 'bus-1',
        plannedDriver1Id: null,
      });

      await expect(service.confirm('sched-no-driver')).rejects.toThrow(BadRequestException);
    });

    it('harus menolak konfirmasi jika jadwal AKAP belum memiliki master trayek', async () => {
      scheduleRepo.findOne.mockResolvedValue({
        id: 'sched-akap-no-route',
        status: TripScheduleStatus.DRAFT,
        serviceType: TripServiceType.AKAP,
        vehicleId: 'bus-1',
        plannedDriver1Id: 'driver-1',
        routeId: null,
      });

      await expect(service.confirm('sched-akap-no-route')).rejects.toThrow(BadRequestException);
    });

    it('harus menolak konfirmasi jika jadwal wisata belum memiliki nilai kontrak sewa > 0', async () => {
      scheduleRepo.findOne.mockResolvedValue({
        id: 'sched-wisata-0',
        status: TripScheduleStatus.DRAFT,
        serviceType: TripServiceType.WISATA,
        totalPackagePrice: '0',
        vehicleId: 'bus-1',
        plannedDriver1Id: 'driver-1',
      });

      await expect(service.confirm('sched-wisata-0')).rejects.toThrow(BadRequestException);
    });
  });

  describe('reopen', () => {
    it('harus membuka kembali kunci jadwal CONFIRMED ke DRAFT jika belum memiliki SPJ', async () => {
      scheduleRepo.findOne.mockResolvedValue({
        id: 'sched-1',
        scheduleNo: 'SCH/AKP/2610/0001',
        status: TripScheduleStatus.CONFIRMED,
        spjId: null,
        spj: null,
        customerId: 'cust-1',
        notes: 'Catatan awal',
      });

      customerRepo.findOne.mockResolvedValue({
        id: 'cust-1',
        totalTripsCount: 2,
      });

      const reopened = await service.reopen('sched-1', 'Pergantian armada bus di garasi');
      expect(scheduleRepo.save).toHaveBeenCalled();
      expect(customerRepo.save).toHaveBeenCalled();
    });

    it('harus menolak reopen jika status jadwal bukan CONFIRMED', async () => {
      scheduleRepo.findOne.mockResolvedValue({
        id: 'sched-draft',
        status: TripScheduleStatus.DRAFT,
      });

      await expect(service.reopen('sched-draft')).rejects.toThrow(BadRequestException);
    });

    it('harus menolak keras reopen jika jadwal telah menerbitkan SPJ resmi', async () => {
      scheduleRepo.findOne.mockResolvedValue({
        id: 'sched-with-spj',
        scheduleNo: 'SCH/AKP/2610/0002',
        status: TripScheduleStatus.CONFIRMED,
        spjId: 'spj-1',
        spj: { id: 'spj-1', spjNo: 'SPJ/AKP/2610/0002' },
      });

      await expect(
        service.reopen('sched-with-spj', 'Membuka kunci yang sudah ber-SPJ'),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('cancel', () => {
    it('harus membatalkan jadwal yang belum berjalan', async () => {
      scheduleRepo.findOne.mockResolvedValue({
        id: 'sched-1',
        status: TripScheduleStatus.CONFIRMED,
        notes: 'Sewa wisata',
      });

      await service.cancel('sched-1', 'Dibatalkan oleh pihak pemesan');
      expect(scheduleRepo.save).toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('harus mengembalikan daftar jadwal dengan paginasi dan filter', async () => {
      const qbMock: any = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        addOrderBy: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([
          [{ id: 'sched-1', scheduleNo: 'SCH/AKP/2610/0001', serviceType: TripServiceType.AKAP }],
          1,
        ]),
      };
      scheduleRepo.createQueryBuilder.mockReturnValue(qbMock);

      const result = await service.findAll({
        serviceType: TripServiceType.AKAP,
        status: TripScheduleStatus.CONFIRMED,
        page: 1,
        limit: 10,
      });

      expect(result.data.length).toBe(1);
      expect(result.total).toBe(1);
      expect(result.page).toBe(1);
      expect(result.limit).toBe(10);
      expect(qbMock.orderBy).toHaveBeenCalledWith('s.plannedDepartureAt', 'DESC');
      expect(qbMock.addOrderBy).toHaveBeenCalledWith('s.createdAt', 'DESC');
    });

    it('harus mendukung custom sorting ASC', async () => {
      const qbMock: any = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        addOrderBy: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([[], 0]),
      };
      scheduleRepo.createQueryBuilder.mockReturnValue(qbMock);

      await service.findAll({
        sortBy: 'scheduleNo',
        sortOrder: 'ASC',
      });

      expect(qbMock.orderBy).toHaveBeenCalledWith('s.scheduleNo', 'ASC');
    });
  });

  describe('update', () => {
    it('harus menolak pembaruan jika jadwal telah memiliki dokumen SPJ', async () => {
      scheduleRepo.findOne.mockResolvedValue({
        id: 'sched-with-spj',
        scheduleNo: 'SCH/AKP/2611/0001',
        status: TripScheduleStatus.CONFIRMED,
        spjId: 'spj-123',
        spj: { spjNo: 'SPJ/AKP/2611/0009' },
      });

      await expect(
        service.update('sched-with-spj', { notes: 'Ubah catatan' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('harus menolak pembaruan jika status jadwal IN_PROGRESS', async () => {
      scheduleRepo.findOne.mockResolvedValue({
        id: 'sched-in-progress',
        scheduleNo: 'SCH/AKP/2611/0001',
        status: TripScheduleStatus.IN_PROGRESS,
        spjId: null,
      });

      await expect(
        service.update('sched-in-progress', { notes: 'Ubah catatan' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('harus menolak pembaruan jika status jadwal COMPLETED atau CANCELLED', async () => {
      scheduleRepo.findOne.mockResolvedValue({
        id: 'sched-completed',
        scheduleNo: 'SCH/AKP/2611/0001',
        status: TripScheduleStatus.COMPLETED,
        spjId: null,
      });

      await expect(
        service.update('sched-completed', { notes: 'Ubah catatan' }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('delete', () => {
    it('harus menghapus jadwal berstatus DRAFT tanpa SPJ', async () => {
      scheduleRepo.findOne.mockResolvedValue({
        id: 'sched-draft',
        scheduleNo: 'SCH/AKP/2612/0001',
        status: TripScheduleStatus.DRAFT,
        spjId: null,
        spj: null,
      });

      const res = await service.delete('sched-draft');
      expect(scheduleRepo.remove).toHaveBeenCalled();
      expect(res.success).toBe(true);
    });

    it('harus menghapus jadwal berstatus CANCELLED tanpa SPJ', async () => {
      scheduleRepo.findOne.mockResolvedValue({
        id: 'sched-cancelled',
        scheduleNo: 'SCH/WIS/2612/0002',
        status: TripScheduleStatus.CANCELLED,
        spjId: null,
        spj: null,
      });

      const res = await service.delete('sched-cancelled');
      expect(scheduleRepo.remove).toHaveBeenCalled();
      expect(res.success).toBe(true);
    });

    it('harus menolak hapus jadwal berstatus CONFIRMED', async () => {
      scheduleRepo.findOne.mockResolvedValue({
        id: 'sched-confirmed',
        scheduleNo: 'SCH/AKP/2612/0003',
        status: TripScheduleStatus.CONFIRMED,
        spjId: null,
        spj: null,
      });

      await expect(service.delete('sched-confirmed')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('harus menolak hapus jadwal jika sudah memiliki SPJ resmi', async () => {
      scheduleRepo.findOne.mockResolvedValue({
        id: 'sched-with-spj',
        scheduleNo: 'SCH/AKP/2612/0004',
        status: TripScheduleStatus.CANCELLED,
        spjId: 'spj-123',
        spj: { id: 'spj-123', spjNo: 'SPJ/AKP/2612/0001' },
      });

      await expect(service.delete('sched-with-spj')).rejects.toThrow(
        BadRequestException,
      );
    });
  });
});
