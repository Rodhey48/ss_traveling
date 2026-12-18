import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { PublicService } from './public.service';
import { CompanyEntity } from '../@models/organization/company.entity';
import { RouteEntity } from '../@models/master-rules/route.entity';
import { VehicleEntity, VehicleType } from '../@models/fleet/vehicle.entity';
import { SeatClassEntity } from '../@models/fleet/seat-class.entity';
import { TripServiceType } from '../@models/trips/trip.enums';

describe('PublicService', () => {
  let service: PublicService;

  const mockCompanyRepo = {
    findOne: jest.fn(),
  };

  const mockRouteRepo = {
    find: jest.fn(),
  };

  const mockVehicleRepo = {
    find: jest.fn(),
  };

  const mockSeatClassRepo = {
    find: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PublicService,
        {
          provide: getRepositoryToken(CompanyEntity),
          useValue: mockCompanyRepo,
        },
        {
          provide: getRepositoryToken(RouteEntity),
          useValue: mockRouteRepo,
        },
        {
          provide: getRepositoryToken(VehicleEntity),
          useValue: mockVehicleRepo,
        },
        {
          provide: getRepositoryToken(SeatClassEntity),
          useValue: mockSeatClassRepo,
        },
      ],
    }).compile();

    service = module.get<PublicService>(PublicService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getCompanyInfo', () => {
    it('should return company info with fallback if db record not found', async () => {
      mockCompanyRepo.findOne.mockResolvedValue(null);
      const res = await service.getCompanyInfo();

      expect(res.name).toBe('PT SS Travelink Official');
      expect(res.phone).toBe('082299943700');
      expect(res.poolLocation.name).toContain('Pool SS Travelink');
    });

    it('should return database company info if available', async () => {
      mockCompanyRepo.findOne.mockResolvedValue({
        name: 'PT SS Travelink Test',
        code: 'SS-TEST',
        phone: '0812345678',
        email: 'info@sstravelink.id',
        website: 'https://sstravelink.id',
        address: 'Jl Test Pool No 1',
      });
      const res = await service.getCompanyInfo();

      expect(res.name).toBe('PT SS Travelink Test');
      expect(res.phone).toBe('0812345678');
      expect(res.address).toBe('Jl Test Pool No 1');
    });
  });

  describe('getPublicRoutes', () => {
    it('should return active routes mapped cleanly', async () => {
      mockRouteRepo.find.mockResolvedValue([
        {
          id: 'route-1',
          code: 'R-TNG-YOG',
          name: 'Tangerang - Yogyakarta',
          origin: 'TANGERANG',
          destination: 'YOGYAKARTA',
          via: 'Gombong - Kebumen - Purworejo',
          distanceKm: 550,
          estimatedHours: 9,
          serviceType: TripServiceType.AKAP,
        },
      ]);

      const res = await service.getPublicRoutes();
      expect(res).toHaveLength(1);
      expect(res[0].code).toBe('R-TNG-YOG');
      expect(res[0].via).toBe('Gombong - Kebumen - Purworejo');
    });
  });

  describe('getPublicFleet', () => {
    it('should return active vehicles with seat classes and sorted images', async () => {
      mockVehicleRepo.find.mockResolvedValue([
        {
          id: 'v-1',
          code: 'SS-01',
          nickname: 'Luxury Combi',
          plateNumber: 'B 7123 SS',
          vehicleType: VehicleType.BIG_BUS,
          capacity: 28,
          seatClasses: [
            {
              className: 'LUXURY_2_1',
              seatCapacity: 28,
              seatLayout: '2-1',
              seatClass: { defaultLayout: '2-1', description: 'Reclining Luxury' },
            },
          ],
          images: [
            { imageUrl: '/img2.jpg', caption: 'Kabin', isPrimary: false, sequence: 2 },
            { imageUrl: '/img1.jpg', caption: 'Depan', isPrimary: true, sequence: 1 },
          ],
        },
      ]);

      const res = await service.getPublicFleet();
      expect(res).toHaveLength(1);
      expect(res[0].code).toBe('SS-01');
      expect(res[0].images[0].isPrimary).toBe(true);
      expect(res[0].seatClasses[0].className).toBe('LUXURY_2_1');
    });
  });

  describe('getPublicOverview', () => {
    it('should return combined overview payload', async () => {
      mockCompanyRepo.findOne.mockResolvedValue(null);
      mockRouteRepo.find.mockResolvedValue([]);
      mockVehicleRepo.find.mockResolvedValue([]);
      mockSeatClassRepo.find.mockResolvedValue([]);

      const overview = await service.getPublicOverview();
      expect(overview).toHaveProperty('company');
      expect(overview).toHaveProperty('routes');
      expect(overview).toHaveProperty('fleet');
      expect(overview).toHaveProperty('seatClasses');
    });
  });
});
