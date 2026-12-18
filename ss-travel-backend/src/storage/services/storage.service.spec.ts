import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { BadRequestException } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { StorageService } from './storage.service';

describe('StorageService', () => {
  let service: StorageService;
  let configService: ConfigService;
  const testUploadDir = path.resolve(__dirname, '../../test-uploads-temp');

  const mockFile = (
    originalname = 'foto bus ss 01.JPG',
    mimetype = 'image/jpeg',
    size = 1024,
    content = 'dummy binary content',
  ): Express.Multer.File => ({
    fieldname: 'file',
    originalname,
    encoding: '7bit',
    mimetype,
    size,
    buffer: Buffer.from(content),
    destination: '',
    filename: '',
    path: '',
    stream: null as any,
  });

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        StorageService,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string) => {
              if (key === 'STORAGE_DRIVER') return 'local';
              if (key === 'LOCAL_UPLOAD_DIR') return testUploadDir;
              if (key === 'GCS_BUCKET_NAME') return 'ss-travel-media-bucket';
              if (key === 'GCP_PROJECT_ID') return 'ss-travel-project';
              return null;
            }),
          },
        },
      ],
    }).compile();

    service = module.get<StorageService>(StorageService);
    configService = module.get<ConfigService>(ConfigService);
    service.onModuleInit();
  });

  afterAll(() => {
    if (fs.existsSync(testUploadDir)) {
      fs.rmSync(testUploadDir, { recursive: true, force: true });
    }
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
    expect(service.getDriver()).toBe('local');
    expect(service.getBucketName()).toBe('ss-travel-media-bucket');
  });

  describe('generateUniqueFileName & extractKeyFromUrl', () => {
    it('should generate a sanitized, collision-free filename', () => {
      const generated = service.generateUniqueFileName('Foto Jetbus 5 (Official)!.PNG');
      expect(generated).toMatch(/foto-jetbus-5-official-\d+-[a-z0-9]+\.png/);
    });

    it('should correctly extract storage key from standard GCS URL', () => {
      const url =
        'https://storage.googleapis.com/ss-travel-media-bucket/vehicles/ss-01-front.webp';
      const key = service.extractKeyFromUrl(url);
      expect(key).toBe('vehicles/ss-01-front.webp');
    });

    it('should strip query params and decode URL properly', () => {
      const url =
        'https://storage.googleapis.com/ss-travel-media-bucket/receipts%2Fnota%20bbm.pdf?v=12345';
      const key = service.extractKeyFromUrl(url);
      expect(key).toBe('receipts/nota bbm.pdf');
    });

    it('should handle local upload URL and raw keys', () => {
      expect(service.extractKeyFromUrl('/uploads/avatars/user.jpg')).toBe(
        'avatars/user.jpg',
      );
      expect(service.extractKeyFromUrl('general/doc.pdf')).toBe('general/doc.pdf');
      expect(service.extractKeyFromUrl('')).toBe('');
    });
  });

  describe('uploadFile validations', () => {
    it('should throw BadRequestException if file is null or has empty buffer', async () => {
      await expect(service.uploadFile(null as any)).rejects.toThrow(
        BadRequestException,
      );
      await expect(
        service.uploadFile({ buffer: null } as any),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException if file size exceeds maxSizeBytes', async () => {
      const file = mockFile('large.png', 'image/png', 5 * 1024 * 1024); // 5MB
      await expect(
        service.uploadFile(file, { maxSizeBytes: 2 * 1024 * 1024 }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException if MIME type is not allowed', async () => {
      const file = mockFile('script.sh', 'application/x-sh', 500);
      await expect(
        service.uploadFile(file, {
          allowedMimeTypes: ['image/jpeg', 'image/png'],
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('Local upload & delete lifecycle', () => {
    it('should upload single file to local storage and return result', async () => {
      const file = mockFile('armada-jetbus.jpg', 'image/jpeg', 1024);
      const result = await service.uploadFile(file, { folder: 'vehicles' });

      expect(result).toBeDefined();
      expect(result.driver).toBe('local');
      expect(result.key).toMatch(/^vehicles\/armada-jetbus-\d+-[a-z0-9]+\.jpg$/);
      expect(result.url).toBe(`/uploads/${result.key}`);
      expect(result.originalName).toBe('armada-jetbus.jpg');
      expect(result.mimeType).toBe('image/jpeg');

      // Verify file exists on disk
      const filePathOnDisk = path.join(testUploadDir, result.key);
      expect(fs.existsSync(filePathOnDisk)).toBe(true);

      // Test delete
      const deleted = await service.deleteFile(result.url);
      expect(deleted).toBe(true);
      expect(fs.existsSync(filePathOnDisk)).toBe(false);
    });

    it('should upload multiple files successfully', async () => {
      const files = [
        mockFile('foto1.jpg', 'image/jpeg', 500),
        mockFile('foto2.png', 'image/png', 600),
      ];

      const results = await service.uploadMultipleFiles(files, {
        folder: 'receipts',
      });
      expect(results).toHaveLength(2);
      expect(results[0].key).toContain('receipts/');
      expect(results[1].key).toContain('receipts/');

      // Cleanup
      await Promise.all(results.map((r) => service.deleteFile(r.key)));
    });

    it('should throw BadRequestException when uploading empty multiple files array', async () => {
      await expect(service.uploadMultipleFiles([])).rejects.toThrow(
        BadRequestException,
      );
    });
  });
});
