import { BadRequestException, ConflictException, NotFoundException, RequestTimeoutException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import {
  PublicHolidayEntity,
  PublicHolidaySource,
  PublicHolidayType,
} from '../../@models/master-rules/public-holiday.entity';
import { PublicHolidaysService } from './public-holidays.service';

describe('PublicHolidaysService', () => {
  let service: PublicHolidaysService;
  let mockRepo: any;

  const mockHoliday: PublicHolidayEntity = {
    id: 'hol-1',
    holidayDate: '2026-08-17',
    name: 'Hari Kemerdekaan RI',
    type: PublicHolidayType.NATIONAL_HOLIDAY,
    isLeave: false,
    source: PublicHolidaySource.MANUAL,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as PublicHolidayEntity;

  beforeEach(async () => {
    mockRepo = {
      createQueryBuilder: jest.fn().mockReturnValue({
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([mockHoliday]),
      }),
      findOne: jest.fn(),
      create: jest.fn().mockImplementation((dto) => ({ ...dto, id: 'hol-new' })),
      save: jest.fn().mockImplementation((entity) => Promise.resolve(entity)),
      remove: jest.fn().mockImplementation((entity) => Promise.resolve(entity)),
      upsert: jest.fn().mockResolvedValue({}),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PublicHolidaysService,
        {
          provide: getRepositoryToken(PublicHolidayEntity),
          useValue: mockRepo,
        },
      ],
    }).compile();

    service = module.get<PublicHolidaysService>(PublicHolidaysService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return public holidays list', async () => {
      const result = await service.findAll({ year: 2026 });
      expect(result).toHaveLength(1);
      expect(result[0].name).toBe('Hari Kemerdekaan RI');
    });
  });

  describe('findOne', () => {
    it('should return holiday if found', async () => {
      mockRepo.findOne.mockResolvedValue(mockHoliday);
      const result = await service.findOne('hol-1');
      expect(result.id).toBe('hol-1');
    });

    it('should throw NotFoundException if not found', async () => {
      mockRepo.findOne.mockResolvedValue(null);
      await expect(service.findOne('invalid')).rejects.toThrow(NotFoundException);
    });
  });

  describe('create', () => {
    it('should create holiday successfully', async () => {
      mockRepo.findOne.mockResolvedValue(null);
      const result = await service.create({
        holidayDate: '2026-12-25',
        name: 'Hari Raya Natal',
        type: PublicHolidayType.NATIONAL_HOLIDAY,
      });

      expect(result.holidayDate).toBe('2026-12-25');
      expect(mockRepo.save).toHaveBeenCalled();
    });

    it('should throw ConflictException if date already exists', async () => {
      mockRepo.findOne.mockResolvedValue(mockHoliday);
      await expect(
        service.create({
          holidayDate: '2026-08-17',
          name: 'Duplikat Kemerdekaan',
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('update', () => {
    it('should update holiday successfully', async () => {
      mockRepo.findOne.mockImplementation(({ where }: any) => {
        if (where.id === 'hol-1') return Promise.resolve({ ...mockHoliday });
        return Promise.resolve(null);
      });

      const result = await service.update('hol-1', {
        name: 'Hari Kemerdekaan RI Ke-81',
      });
      expect(result.name).toBe('Hari Kemerdekaan RI Ke-81');
    });
  });

  describe('remove', () => {
    it('should remove holiday successfully', async () => {
      mockRepo.findOne.mockResolvedValue(mockHoliday);
      const result = await service.remove('hol-1');
      expect(result.deleted).toBe(true);
      expect(mockRepo.remove).toHaveBeenCalledWith(mockHoliday);
    });
  });

  describe('syncFromExternalApi', () => {
    it('should sync holidays from API and upsert into database', async () => {
      const mockApiResponse = {
        success: true,
        data: [
          { date: '2026-01-01', name: 'Tahun Baru 2026 Masehi', type: 'holiday' },
          { date: '2026-03-20', name: 'Cuti Bersama Idul Fitri', type: 'leave' },
        ],
      };

      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: jest.fn().mockResolvedValue(mockApiResponse),
      } as any);

      const result = await service.syncFromExternalApi(2026);
      expect(result.syncedCount).toBe(2);
      expect(mockRepo.upsert).toHaveBeenCalledTimes(2);
    });

    it('should throw RequestTimeoutException when request exceeds timeout / aborts', async () => {
      const abortError = new Error('The user aborted a request.');
      abortError.name = 'AbortError';

      global.fetch = jest.fn().mockRejectedValue(abortError);

      await expect(service.syncFromExternalApi(2026)).rejects.toThrow(
        RequestTimeoutException,
      );
    });

    it('should throw BadRequestException when API returns non-ok response', async () => {
      global.fetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 500,
      } as any);

      await expect(service.syncFromExternalApi(2026)).rejects.toThrow(
        BadRequestException,
      );
    });
  });
});
