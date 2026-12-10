import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TransactionTemplatesService } from './transaction-templates.service';
import { TransactionTemplateEntity } from '../../@models/finance/transaction-template.entity';
import { TemplateDocumentType } from '../../@models/finance/finance.enums';
import { NotFoundException, BadRequestException } from '@nestjs/common';

describe('TransactionTemplatesService', () => {
  let service: TransactionTemplatesService;
  let repo: jest.Mocked<Repository<TransactionTemplateEntity>>;

  const mockTemplate: Partial<TransactionTemplateEntity> = {
    id: 'tmpl-1',
    code: 'AP_WORKSHOP',
    name: 'Bengkel & Sparepart Armada',
    documentType: TemplateDocumentType.AP_INVOICE,
    category: 'WORKSHOP',
    requiresVehicle: true,
    requiresTrip: false,
    requiresCostCenter: true,
    requiresRecipientOrVendor: true,
    isSystem: true,
    isActive: true,
    sequence: 1,
  };

  const mockQueryBuilder = {
    leftJoinAndSelect: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    addOrderBy: jest.fn().mockReturnThis(),
    getMany: jest.fn().mockResolvedValue([mockTemplate]),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TransactionTemplatesService,
        {
          provide: getRepositoryToken(TransactionTemplateEntity),
          useValue: {
            createQueryBuilder: jest.fn().mockReturnValue(mockQueryBuilder),
            findOne: jest.fn(),
            create: jest.fn(),
            save: jest.fn(),
            remove: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<TransactionTemplatesService>(TransactionTemplatesService);
    repo = module.get(getRepositoryToken(TransactionTemplateEntity));
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return all templates matching filters', async () => {
      const result = await service.findAll({
        documentType: TemplateDocumentType.AP_INVOICE,
        search: 'bengkel',
      });
      expect(result).toHaveLength(1);
      expect(result[0].code).toBe('AP_WORKSHOP');
      expect(mockQueryBuilder.andWhere).toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('should return a template by ID', async () => {
      repo.findOne.mockResolvedValue(mockTemplate as TransactionTemplateEntity);
      const result = await service.findOne('tmpl-1');
      expect(result.id).toBe('tmpl-1');
      expect(result.code).toBe('AP_WORKSHOP');
    });

    it('should throw NotFoundException if template not found', async () => {
      repo.findOne.mockResolvedValue(null);
      await expect(service.findOne('invalid-id')).rejects.toThrow(NotFoundException);
    });
  });

  describe('create', () => {
    it('should create a new template successfully', async () => {
      repo.findOne.mockResolvedValue(null);
      repo.create.mockReturnValue({
        ...mockTemplate,
        code: 'AP_CUSTOM',
        name: 'Custom AP',
      } as TransactionTemplateEntity);
      repo.save.mockResolvedValue({
        ...mockTemplate,
        id: 'new-id',
        code: 'AP_CUSTOM',
      } as TransactionTemplateEntity);

      const result = await service.create({
        code: 'ap_custom',
        name: 'Custom AP',
        documentType: TemplateDocumentType.AP_INVOICE,
        requiresVehicle: false,
        requiresTrip: false,
        requiresCostCenter: true,
        requiresRecipientOrVendor: true,
      });

      expect(result.code).toBe('AP_CUSTOM');
      expect(repo.create).toHaveBeenCalled();
    });

    it('should throw BadRequestException if code already exists', async () => {
      repo.findOne.mockResolvedValue(mockTemplate as TransactionTemplateEntity);
      await expect(
        service.create({
          code: 'AP_WORKSHOP',
          name: 'Bengkel',
          documentType: TemplateDocumentType.AP_INVOICE,
          requiresVehicle: true,
          requiresTrip: false,
          requiresCostCenter: true,
          requiresRecipientOrVendor: true,
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('toggleStatus', () => {
    it('should invert isActive flag', async () => {
      repo.findOne.mockResolvedValue({
        ...mockTemplate,
        isActive: true,
      } as TransactionTemplateEntity);
      repo.save.mockImplementation(async (entity) => entity as TransactionTemplateEntity);

      const result = await service.toggleStatus('tmpl-1');
      expect(result.isActive).toBe(false);
    });
  });

  describe('remove', () => {
    it('should prevent deleting system template', async () => {
      repo.findOne.mockResolvedValue({
        ...mockTemplate,
        isSystem: true,
      } as TransactionTemplateEntity);

      await expect(service.remove('tmpl-1')).rejects.toThrow(BadRequestException);
    });

    it('should allow deleting custom template', async () => {
      repo.findOne.mockResolvedValue({
        ...mockTemplate,
        isSystem: false,
      } as TransactionTemplateEntity);
      repo.remove.mockResolvedValue({} as any);

      const result = await service.remove('tmpl-1');
      expect(result.success).toBe(true);
      expect(repo.remove).toHaveBeenCalled();
    });
  });
});
