import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TransactionTemplateEntity } from '../../@models/finance/transaction-template.entity';
import {
  CreateTransactionTemplateDto,
  UpdateTransactionTemplateDto,
  FilterTransactionTemplateDto,
} from '../../@dto/finance/transaction-template.dto';

@Injectable()
export class TransactionTemplatesService {
  constructor(
    @InjectRepository(TransactionTemplateEntity)
    private readonly templateRepo: Repository<TransactionTemplateEntity>,
  ) {}

  /**
   * Mengambil seluruh template transaksi berdasarkan filter
   */
  async findAll(
    filter?: FilterTransactionTemplateDto,
  ): Promise<TransactionTemplateEntity[]> {
    const qb = this.templateRepo
      .createQueryBuilder('t')
      .leftJoinAndSelect('t.defaultAccount', 'defAcc')
      .leftJoinAndSelect('t.defaultOffsetAccount', 'defOffsetAcc')
      .leftJoinAndSelect('t.defaultCostCenter', 'defCc');

    if (filter?.documentType) {
      qb.andWhere('t.documentType = :docType', {
        docType: filter.documentType,
      });
    }

    if (filter?.category) {
      qb.andWhere('t.category = :category', { category: filter.category });
    }

    if (filter?.isActive !== undefined) {
      qb.andWhere('t.isActive = :isActive', { isActive: filter.isActive });
    }

    if (filter?.search) {
      const search = `%${filter.search.toLowerCase()}%`;
      qb.andWhere(
        '(LOWER(t.name) LIKE :search OR LOWER(t.code) LIKE :search OR LOWER(t.description) LIKE :search)',
        {
          search,
        },
      );
    }

    return await qb
      .orderBy('t.documentType', 'ASC')
      .addOrderBy('t.sequence', 'ASC')
      .addOrderBy('t.createdAt', 'ASC')
      .getMany();
  }

  /**
   * Mengambil detail template transaksi berdasarkan ID
   */
  async findOne(id: string): Promise<TransactionTemplateEntity> {
    const template = await this.templateRepo.findOne({
      where: { id },
      relations: [
        'defaultAccount',
        'defaultOffsetAccount',
        'defaultCostCenter',
      ],
    });

    if (!template) {
      throw new NotFoundException(
        `Template transaksi dengan ID '${id}' tidak ditemukan.`,
      );
    }

    return template;
  }

  /**
   * Membuat template transaksi baru
   */
  async create(
    dto: CreateTransactionTemplateDto,
    companyId?: string,
  ): Promise<TransactionTemplateEntity> {
    const normalizedCode = dto.code.trim().toUpperCase();
    const existing = await this.templateRepo.findOne({
      where: { code: normalizedCode },
    });

    if (existing) {
      throw new BadRequestException(
        `Kode template '${normalizedCode}' sudah digunakan.`,
      );
    }

    const template = this.templateRepo.create({
      code: normalizedCode,
      name: dto.name,
      documentType: dto.documentType,
      category: dto.category,
      description: dto.description,
      iconName: dto.iconName || 'Sliders',
      badgeColor:
        dto.badgeColor || 'bg-slate-50 text-slate-700 border-slate-200',
      defaultAccountId: dto.defaultAccountId,
      defaultOffsetAccountId: dto.defaultOffsetAccountId,
      defaultCostCenterId: dto.defaultCostCenterId,
      requiresVehicle: !!dto.requiresVehicle,
      requiresTrip: !!dto.requiresTrip,
      requiresCostCenter: !!dto.requiresCostCenter,
      requiresRecipientOrVendor: !!dto.requiresRecipientOrVendor,
      lineDescriptionPlaceholder: dto.lineDescriptionPlaceholder,
      notesPlaceholder: dto.notesPlaceholder,
      sequence: dto.sequence || 1,
      isActive: dto.isActive !== undefined ? dto.isActive : true,
      companyId,
    });

    return await this.templateRepo.save(template);
  }

  /**
   * Memperbarui template transaksi
   */
  async update(
    id: string,
    dto: UpdateTransactionTemplateDto,
  ): Promise<TransactionTemplateEntity> {
    const template = await this.findOne(id);

    if (dto.name !== undefined) template.name = dto.name;
    if (dto.category !== undefined) template.category = dto.category;
    if (dto.description !== undefined) template.description = dto.description;
    if (dto.iconName !== undefined) template.iconName = dto.iconName;
    if (dto.badgeColor !== undefined) template.badgeColor = dto.badgeColor;
    if (dto.defaultAccountId !== undefined)
      template.defaultAccountId = dto.defaultAccountId;
    if (dto.defaultOffsetAccountId !== undefined)
      template.defaultOffsetAccountId = dto.defaultOffsetAccountId;
    if (dto.defaultCostCenterId !== undefined)
      template.defaultCostCenterId = dto.defaultCostCenterId;
    if (dto.requiresVehicle !== undefined)
      template.requiresVehicle = dto.requiresVehicle;
    if (dto.requiresTrip !== undefined)
      template.requiresTrip = dto.requiresTrip;
    if (dto.requiresCostCenter !== undefined)
      template.requiresCostCenter = dto.requiresCostCenter;
    if (dto.requiresRecipientOrVendor !== undefined)
      template.requiresRecipientOrVendor = dto.requiresRecipientOrVendor;
    if (dto.lineDescriptionPlaceholder !== undefined)
      template.lineDescriptionPlaceholder = dto.lineDescriptionPlaceholder;
    if (dto.notesPlaceholder !== undefined)
      template.notesPlaceholder = dto.notesPlaceholder;
    if (dto.sequence !== undefined) template.sequence = dto.sequence;
    if (dto.isActive !== undefined) template.isActive = dto.isActive;

    return await this.templateRepo.save(template);
  }

  /**
   * Mengubah status aktif template (toggle)
   */
  async toggleStatus(id: string): Promise<TransactionTemplateEntity> {
    const template = await this.findOne(id);
    template.isActive = !template.isActive;
    return await this.templateRepo.save(template);
  }

  /**
   * Menghapus template
   */
  async remove(id: string): Promise<{ success: boolean; message: string }> {
    const template = await this.findOne(id);

    if (template.isSystem) {
      throw new BadRequestException(
        'Template standar sistem tidak dapat dihapus, namun dapat dinonaktifkan.',
      );
    }

    await this.templateRepo.remove(template);
    return {
      success: true,
      message: `Template '${template.name}' berhasil dihapus.`,
    };
  }
}
