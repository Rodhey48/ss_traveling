import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEnum,
  IsBoolean,
  IsInt,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TemplateDocumentType } from '../../@models/finance/finance.enums';

export class CreateTransactionTemplateDto {
  @ApiProperty({ example: 'AP_WORKSHOP', description: 'Kode unik template' })
  @IsString()
  @IsNotEmpty()
  code!: string;

  @ApiProperty({
    example: 'Bengkel & Sparepart Armada',
    description: 'Nama template',
  })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiProperty({
    enum: TemplateDocumentType,
    example: TemplateDocumentType.AP_INVOICE,
  })
  @IsEnum(TemplateDocumentType)
  documentType!: TemplateDocumentType;

  @ApiPropertyOptional({ example: 'WORKSHOP' })
  @IsString()
  @IsOptional()
  category?: string;

  @ApiPropertyOptional({
    example: 'Pengeluaran perawatan rutin mesin, overhaul, dll.',
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ example: 'Wrench' })
  @IsString()
  @IsOptional()
  iconName?: string;

  @ApiPropertyOptional({ example: 'bg-blue-50 text-blue-700 border-blue-200' })
  @IsString()
  @IsOptional()
  badgeColor?: string;

  @ApiPropertyOptional({ example: 'uuid-account-beban-atau-pendapatan' })
  @IsString()
  @IsOptional()
  defaultAccountId?: string;

  @ApiPropertyOptional({ example: 'uuid-account-utang-atau-piutang' })
  @IsString()
  @IsOptional()
  defaultOffsetAccountId?: string;

  @ApiPropertyOptional({ example: 'uuid-cost-center' })
  @IsString()
  @IsOptional()
  defaultCostCenterId?: string;

  @ApiProperty({ example: true, description: 'Wajib memilih armada bus' })
  @IsBoolean()
  requiresVehicle!: boolean;

  @ApiProperty({ example: false, description: 'Wajib memilih SPJ perjalanan' })
  @IsBoolean()
  requiresTrip!: boolean;

  @ApiProperty({ example: true, description: 'Wajib memilih Cost Center' })
  @IsBoolean()
  requiresCostCenter!: boolean;

  @ApiProperty({
    example: true,
    description: 'Wajib mengisi vendor / penerima / pelanggan',
  })
  @IsBoolean()
  requiresRecipientOrVendor!: boolean;

  @ApiPropertyOptional({
    example: 'Overhaul pendingin radiator & servis berkala mesin',
  })
  @IsString()
  @IsOptional()
  lineDescriptionPlaceholder?: string;

  @ApiPropertyOptional({ example: 'No. SPK bengkel atau nota sparepart...' })
  @IsString()
  @IsOptional()
  notesPlaceholder?: string;

  @ApiPropertyOptional({ example: 1 })
  @IsInt()
  @Min(1)
  @IsOptional()
  @Type(() => Number)
  sequence?: number;

  @ApiPropertyOptional({ example: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

export class UpdateTransactionTemplateDto {
  @ApiPropertyOptional({ example: 'Bengkel & Sparepart Armada' })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({ example: 'WORKSHOP' })
  @IsString()
  @IsOptional()
  category?: string;

  @ApiPropertyOptional({ example: 'Pengeluaran perawatan rutin...' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ example: 'Wrench' })
  @IsString()
  @IsOptional()
  iconName?: string;

  @ApiPropertyOptional({ example: 'bg-blue-50 text-blue-700 border-blue-200' })
  @IsString()
  @IsOptional()
  badgeColor?: string;

  @ApiPropertyOptional({ example: 'uuid-account' })
  @IsString()
  @IsOptional()
  defaultAccountId?: string;

  @ApiPropertyOptional({ example: 'uuid-account-offset' })
  @IsString()
  @IsOptional()
  defaultOffsetAccountId?: string;

  @ApiPropertyOptional({ example: 'uuid-cost-center' })
  @IsString()
  @IsOptional()
  defaultCostCenterId?: string;

  @ApiPropertyOptional({ example: true })
  @IsBoolean()
  @IsOptional()
  requiresVehicle?: boolean;

  @ApiPropertyOptional({ example: false })
  @IsBoolean()
  @IsOptional()
  requiresTrip?: boolean;

  @ApiPropertyOptional({ example: true })
  @IsBoolean()
  @IsOptional()
  requiresCostCenter?: boolean;

  @ApiPropertyOptional({ example: true })
  @IsBoolean()
  @IsOptional()
  requiresRecipientOrVendor?: boolean;

  @ApiPropertyOptional({ example: 'Servis berkala mesin...' })
  @IsString()
  @IsOptional()
  lineDescriptionPlaceholder?: string;

  @ApiPropertyOptional({ example: 'Catatan SPK...' })
  @IsString()
  @IsOptional()
  notesPlaceholder?: string;

  @ApiPropertyOptional({ example: 1 })
  @IsInt()
  @Min(1)
  @IsOptional()
  @Type(() => Number)
  sequence?: number;

  @ApiPropertyOptional({ example: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

export class FilterTransactionTemplateDto {
  @ApiPropertyOptional({ enum: TemplateDocumentType })
  @IsEnum(TemplateDocumentType)
  @IsOptional()
  documentType?: TemplateDocumentType;

  @ApiPropertyOptional({ example: 'WORKSHOP' })
  @IsString()
  @IsOptional()
  category?: string;

  @ApiPropertyOptional({ example: true })
  @IsBoolean()
  @IsOptional()
  @Type(() => Boolean)
  isActive?: boolean;

  @ApiPropertyOptional({ example: 'Bengkel' })
  @IsString()
  @IsOptional()
  search?: string;
}
