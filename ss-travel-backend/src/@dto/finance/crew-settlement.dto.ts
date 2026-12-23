import {
  IsString,
  IsNotEmpty,
  IsArray,
  IsOptional,
  IsEnum,
  IsDateString,
  IsIn,
  IsNumber,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CrewMealPaymentCategory } from '../../@models/trips/trip.enums';

export class CrewSettlementFilterDto {
  @ApiPropertyOptional({ description: 'Tanggal awal inklusif (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  dateFrom?: string;

  @ApiPropertyOptional({ description: 'Tanggal akhir inklusif (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  dateTo?: string;

  @ApiPropertyOptional({
    description: 'Urutan tanggal',
    enum: ['ASC', 'DESC'],
    default: 'DESC',
  })
  @IsOptional()
  @IsIn(['ASC', 'DESC'])
  sortDirection?: 'ASC' | 'DESC';

  @ApiPropertyOptional({ description: 'Filter by specific crew user ID' })
  @IsOptional()
  @IsString()
  crewId?: string;

  @ApiPropertyOptional({ description: 'Filter by specific SPJ ID' })
  @IsOptional()
  @IsString()
  spjId?: string;

  @ApiPropertyOptional({
    description: 'Filter by payment category',
    enum: CrewMealPaymentCategory,
  })
  @IsOptional()
  @IsEnum(CrewMealPaymentCategory)
  paymentCategory?: CrewMealPaymentCategory;

  @ApiPropertyOptional({
    description: 'Search term for crew name, SPJ number, or vehicle code',
  })
  @IsOptional()
  @IsString()
  search?: string;
}

export class CreateCrewSettlementBatchDto {
  @ApiProperty({ description: 'Array of CrewMealPayment IDs to be settled' })
  @IsArray()
  @IsNotEmpty()
  crewPaymentIds!: string[];

  @ApiProperty({
    description: 'Bank Account ID or Cash Account ID used for payment',
  })
  @IsString()
  @IsNotEmpty()
  bankAccountId!: string;

  @ApiProperty({ description: 'Payment date (YYYY-MM-DD)' })
  @IsString()
  @IsNotEmpty()
  paymentDate!: string;

  @ApiPropertyOptional({
    description: 'Bank transfer reference number (e.g. TRF-BCA-12345)',
  })
  @IsOptional()
  @IsString()
  referenceNumber?: string;

  @ApiPropertyOptional({ description: 'Additional notes' })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({
    description:
      'Biaya administrasi transfer bank (BI-Fast / Realtime Online) - Opsional',
    example: 2500,
  })
  @IsOptional()
  @IsNumber()
  adminFee?: number;
}
