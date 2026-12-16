import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import {
  PublicHolidaySource,
  PublicHolidayType,
} from '../../@models/master-rules/public-holiday.entity';

export class CreatePublicHolidayDto {
  @ApiProperty({
    example: '2026-08-17',
    description: 'Tanggal hari libur format YYYY-MM-DD',
  })
  @IsNotEmpty({ message: 'Tanggal libur wajib diisi' })
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'Format tanggal harus YYYY-MM-DD',
  })
  holidayDate!: string;

  @ApiProperty({
    example: 'Hari Kemerdekaan Republik Indonesia',
    description: 'Nama hari libur / peringatan',
  })
  @IsNotEmpty({ message: 'Nama hari libur wajib diisi' })
  @IsString()
  @MaxLength(150, { message: 'Nama hari libur maksimal 150 karakter' })
  name!: string;

  @ApiPropertyOptional({
    enum: PublicHolidayType,
    default: PublicHolidayType.NATIONAL_HOLIDAY,
    description: 'Kategori hari libur',
  })
  @IsOptional()
  @IsEnum(PublicHolidayType, { message: 'Tipe hari libur tidak valid' })
  type?: PublicHolidayType;

  @ApiPropertyOptional({
    example: false,
    description: 'Apakah termasuk cuti bersama resmi',
  })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => value === true || value === 'true')
  isLeave?: boolean;

  @ApiPropertyOptional({
    example: 'Libur kantor pusat & operasional armada beroperasi normal',
    description: 'Keterangan tambahan',
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({
    example: true,
    description: 'Status keaktifan hari libur',
  })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => value === true || value === 'true')
  isActive?: boolean;
}

export class UpdatePublicHolidayDto {
  @ApiPropertyOptional({
    example: '2026-08-17',
    description: 'Tanggal hari libur format YYYY-MM-DD',
  })
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'Format tanggal harus YYYY-MM-DD',
  })
  holidayDate?: string;

  @ApiPropertyOptional({
    example: 'Hari Kemerdekaan RI Ke-81',
    description: 'Nama hari libur',
  })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  name?: string;

  @ApiPropertyOptional({
    enum: PublicHolidayType,
    description: 'Kategori hari libur',
  })
  @IsOptional()
  @IsEnum(PublicHolidayType)
  type?: PublicHolidayType;

  @ApiPropertyOptional({ description: 'Apakah termasuk cuti bersama resmi' })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => value === true || value === 'true')
  isLeave?: boolean;

  @ApiPropertyOptional({ description: 'Keterangan tambahan' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: 'Status keaktifan hari libur' })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => value === true || value === 'true')
  isActive?: boolean;
}

export class QueryPublicHolidayDto {
  @ApiPropertyOptional({
    example: 2026,
    description: 'Filter tahun kalender (YYYY)',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  year?: number;

  @ApiPropertyOptional({
    example: '2026-01-01',
    description: 'Tanggal awal rentang (YYYY-MM-DD)',
  })
  @IsOptional()
  @IsString()
  startDate?: string;

  @ApiPropertyOptional({
    example: '2026-12-31',
    description: 'Tanggal akhir rentang (YYYY-MM-DD)',
  })
  @IsOptional()
  @IsString()
  endDate?: string;

  @ApiPropertyOptional({
    example: 'Idul Fitri',
    description: 'Pencarian nama atau tanggal libur',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    enum: PublicHolidayType,
    description: 'Filter kategori hari libur',
  })
  @IsOptional()
  @IsString()
  type?: string;

  @ApiPropertyOptional({ description: 'Filter apakah cuti bersama' })
  @IsOptional()
  @Transform(({ value }) =>
    value === 'true' || value === true
      ? true
      : value === 'false' || value === false
      ? false
      : undefined,
  )
  isLeave?: boolean;

  @ApiPropertyOptional({ description: 'Filter status aktif' })
  @IsOptional()
  @Transform(({ value }) =>
    value === 'true' || value === true
      ? true
      : value === 'false' || value === false
      ? false
      : undefined,
  )
  isActive?: boolean;
}

export class SyncPublicHolidayDto {
  @ApiPropertyOptional({
    example: 2026,
    default: 2026,
    description: 'Tahun yang akan disinkronkan dari server libur nasional',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  year?: number;
}
