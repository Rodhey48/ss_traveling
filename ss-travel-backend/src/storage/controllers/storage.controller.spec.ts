import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { StorageController } from './storage.controller';
import { StorageService } from '../services/storage.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';

describe('StorageController', () => {
  let controller: StorageController;
  let service: StorageService;

  const mockStorageService = {
    uploadFile: jest.fn(),
    uploadMultipleFiles: jest.fn(),
    deleteFile: jest.fn(),
  };

  const mockFile: Express.Multer.File = {
    fieldname: 'file',
    originalname: 'bus-ss-01.jpg',
    encoding: '7bit',
    mimetype: 'image/jpeg',
    size: 2048,
    buffer: Buffer.from('test buffer'),
    destination: '',
    filename: '',
    path: '',
    stream: null as any,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [StorageController],
      providers: [
        {
          provide: StorageService,
          useValue: mockStorageService,
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<StorageController>(StorageController);
    service = module.get<StorageService>(StorageService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('uploadSingle', () => {
    it('should throw BadRequestException if file is undefined', async () => {
      await expect(
        controller.uploadSingle(undefined as any, { folder: 'vehicles' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should call storageService.uploadFile and return ResponseInterface', async () => {
      const mockResult = {
        url: 'https://storage.googleapis.com/ss-travel-media-bucket/vehicles/bus-123.jpg',
        key: 'vehicles/bus-123.jpg',
        originalName: 'bus-ss-01.jpg',
        mimeType: 'image/jpeg',
        size: 2048,
        driver: 'gcs' as const,
      };

      mockStorageService.uploadFile.mockResolvedValue(mockResult);

      const response = await controller.uploadSingle(mockFile, {
        folder: 'vehicles',
      });

      expect(mockStorageService.uploadFile).toHaveBeenCalledWith(mockFile, {
        folder: 'vehicles',
      });
      expect(response.status).toBe(true);
      expect(response.data).toEqual(mockResult);
    });
  });

  describe('uploadMultiple', () => {
    it('should throw BadRequestException if files array is empty or undefined', async () => {
      await expect(
        controller.uploadMultiple([], { folder: 'receipts' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should call storageService.uploadMultipleFiles and return ResponseInterface', async () => {
      const mockResults = [
        {
          url: 'https://storage.googleapis.com/ss-travel-media-bucket/receipts/r1.jpg',
          key: 'receipts/r1.jpg',
          originalName: 'bus-ss-01.jpg',
          mimeType: 'image/jpeg',
          size: 2048,
          driver: 'gcs' as const,
        },
      ];

      mockStorageService.uploadMultipleFiles.mockResolvedValue(mockResults);

      const response = await controller.uploadMultiple([mockFile], {
        folder: 'receipts',
      });

      expect(mockStorageService.uploadMultipleFiles).toHaveBeenCalledWith(
        [mockFile],
        { folder: 'receipts' },
      );
      expect(response.status).toBe(true);
      expect(response.data).toEqual(mockResults);
    });
  });

  describe('deleteFile', () => {
    it('should call storageService.deleteFile and return deletion response', async () => {
      mockStorageService.deleteFile.mockResolvedValue(true);

      const response = await controller.deleteFile({
        fileKeyOrUrl: 'vehicles/bus-123.jpg',
      });

      expect(mockStorageService.deleteFile).toHaveBeenCalledWith(
        'vehicles/bus-123.jpg',
      );
      expect(response.status).toBe(true);
      expect(response.data.deleted).toBe(true);
    });
  });
});
