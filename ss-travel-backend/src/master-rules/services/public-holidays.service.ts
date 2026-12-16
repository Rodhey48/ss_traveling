import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  RequestTimeoutException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  CreatePublicHolidayDto,
  QueryPublicHolidayDto,
  UpdatePublicHolidayDto,
} from '../../@dto/master-rules/public-holiday.dto';
import {
  PublicHolidayEntity,
  PublicHolidaySource,
  PublicHolidayType,
} from '../../@models/master-rules/public-holiday.entity';

@Injectable()
export class PublicHolidaysService {
  private readonly logger = new Logger(PublicHolidaysService.name);

  constructor(
    @InjectRepository(PublicHolidayEntity)
    private readonly holidayRepo: Repository<PublicHolidayEntity>,
  ) {}

  /**
   * Mengambil daftar hari libur nasional / cuti bersama berdasarkan query filter
   */
  async findAll(query: QueryPublicHolidayDto = {}): Promise<PublicHolidayEntity[]> {
    const qb = this.holidayRepo.createQueryBuilder('holiday');

    if (query.year) {
      const yearStart = `${query.year}-01-01`;
      const yearEnd = `${query.year}-12-31`;
      qb.andWhere('holiday.holiday_date BETWEEN :yearStart AND :yearEnd', {
        yearStart,
        yearEnd,
      });
    }

    if (query.startDate && query.endDate) {
      qb.andWhere('holiday.holiday_date BETWEEN :startDate AND :endDate', {
        startDate: query.startDate,
        endDate: query.endDate,
      });
    } else if (query.startDate) {
      qb.andWhere('holiday.holiday_date >= :startDate', {
        startDate: query.startDate,
      });
    } else if (query.endDate) {
      qb.andWhere('holiday.holiday_date <= :endDate', {
        endDate: query.endDate,
      });
    }

    if (query.search) {
      qb.andWhere(
        '(holiday.name ILIKE :search OR CAST(holiday.holiday_date AS text) ILIKE :search)',
        { search: `%${query.search.trim()}%` },
      );
    }

    if (query.type) {
      qb.andWhere('holiday.type = :type', { type: query.type });
    }

    if (typeof query.isLeave === 'boolean') {
      qb.andWhere('holiday.is_leave = :isLeave', { isLeave: query.isLeave });
    }

    if (typeof query.isActive === 'boolean') {
      qb.andWhere('holiday.is_active = :isActive', { isActive: query.isActive });
    }

    qb.orderBy('holiday.holiday_date', 'ASC');

    return qb.getMany();
  }

  /**
   * Mengambil detail hari libur berdasarkan ID
   */
  async findOne(id: string): Promise<PublicHolidayEntity> {
    const holiday = await this.holidayRepo.findOne({ where: { id } });
    if (!holiday) {
      throw new NotFoundException(`Hari libur dengan ID '${id}' tidak ditemukan`);
    }
    return holiday;
  }

  /**
   * Tambah hari libur secara manual
   */
  async create(
    dto: CreatePublicHolidayDto,
    companyId?: string,
  ): Promise<PublicHolidayEntity> {
    const existing = await this.holidayRepo.findOne({
      where: { holidayDate: dto.holidayDate },
    });

    if (existing) {
      throw new ConflictException(
        `Hari libur pada tanggal ${dto.holidayDate} sudah terdaftar: '${existing.name}'. Silakan edit data tersebut atau pilih tanggal lain.`,
      );
    }

    const holiday = this.holidayRepo.create({
      holidayDate: dto.holidayDate,
      name: dto.name,
      type: dto.type || PublicHolidayType.NATIONAL_HOLIDAY,
      isLeave: Boolean(dto.isLeave),
      source: PublicHolidaySource.MANUAL,
      description: dto.description,
      isActive: dto.isActive !== undefined ? dto.isActive : true,
      companyId,
    });

    return this.holidayRepo.save(holiday);
  }

  /**
   * Perbarui hari libur
   */
  async update(
    id: string,
    dto: UpdatePublicHolidayDto,
  ): Promise<PublicHolidayEntity> {
    const holiday = await this.findOne(id);

    if (dto.holidayDate && dto.holidayDate !== holiday.holidayDate) {
      const conflict = await this.holidayRepo.findOne({
        where: { holidayDate: dto.holidayDate },
      });
      if (conflict && conflict.id !== id) {
        throw new ConflictException(
          `Hari libur pada tanggal ${dto.holidayDate} sudah digunakan oleh '${conflict.name}'.`,
        );
      }
      holiday.holidayDate = dto.holidayDate;
    }

    if (dto.name !== undefined) holiday.name = dto.name;
    if (dto.type !== undefined) holiday.type = dto.type;
    if (dto.isLeave !== undefined) holiday.isLeave = dto.isLeave;
    if (dto.description !== undefined) holiday.description = dto.description;
    if (dto.isActive !== undefined) holiday.isActive = dto.isActive;

    return this.holidayRepo.save(holiday);
  }

  /**
   * Hapus hari libur
   */
  async remove(id: string): Promise<{ deleted: boolean; message: string }> {
    const holiday = await this.findOne(id);
    await this.holidayRepo.remove(holiday);
    return {
      deleted: true,
      message: `Hari libur '${holiday.name}' (${holiday.holidayDate}) berhasil dihapus.`,
    };
  }

  /**
   * Sinkronisasi data hari libur nasional resmi dari Public API eksternal
   * Batas waktu timeout: MAKSIMAL 5 DETIK (5000ms).
   * Bersifat opsional, gagal tidak merusak sistem manual.
   */
  async syncFromExternalApi(
    year: number = new Date().getFullYear(),
    companyId?: string,
  ): Promise<{ syncedCount: number; message: string; holidays: PublicHolidayEntity[] }> {
    const controller = new AbortController();
    const timeoutMs = 5000; // Mandat batas maksimal 5 detik
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    this.logger.log(
      `Memulai sinkronisasi hari libur tahun ${year} dari API eksternal (Timeout: ${timeoutMs}ms)...`,
    );

    try {
      const apiUrl = `https://tanggalmerah.upset.dev/api/holidays?year=${year}`;
      const response = await fetch(apiUrl, {
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          'User-Agent': 'SSTravelink-ERP/1.0',
        },
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(
          `Server libur nasional mengembalikan status HTTP ${response.status}`,
        );
      }

      const payload = await response.json();

      if (!payload.success || !Array.isArray(payload.data)) {
        throw new Error(
          payload.error || 'Format respons dari API libur nasional tidak valid',
        );
      }

      const holidayItems = payload.data;
      let syncedCount = 0;

      for (const item of holidayItems) {
        if (!item.date || !item.name) continue;

        const isLeave = item.type === 'leave';
        const holidayType = isLeave
          ? PublicHolidayType.JOINT_LEAVE
          : PublicHolidayType.NATIONAL_HOLIDAY;

        await this.holidayRepo.upsert(
          {
            holidayDate: item.date,
            name: item.name,
            type: holidayType,
            isLeave,
            source: PublicHolidaySource.SYNC,
            isActive: true,
            companyId,
          },
          ['holidayDate'],
        );
        syncedCount++;
      }

      this.logger.log(
        `Sukses menyinkronkan ${syncedCount} hari libur nasional untuk tahun ${year}.`,
      );

      const updatedList = await this.findAll({ year });

      return {
        syncedCount,
        message: `Berhasil menyinkronkan ${syncedCount} hari libur nasional & cuti bersama resmi tahun ${year}.`,
        holidays: updatedList,
      };
    } catch (err: any) {
      clearTimeout(timeoutId);

      if (err.name === 'AbortError' || err.message?.includes('aborted')) {
        this.logger.warn(
          `Sinkronisasi hari libur timeout setelah ${timeoutMs}ms untuk tahun ${year}`,
        );
        throw new RequestTimeoutException(
          'Permintaan ke server libur nasional melebihi batas waktu 5 detik. Sinkronisasi dibatalkan. Anda tetap dapat menginput hari libur secara manual.',
        );
      }

      this.logger.error(
        `Gagal menghubungi API libur nasional: ${err.message}`,
        err.stack,
      );
      throw new BadRequestException(
        `Gagal menyinkronkan hari libur nasional: ${err.message || 'Koneksi terputus'}. Anda tetap dapat menginput hari libur secara manual.`,
      );
    }
  }
}
