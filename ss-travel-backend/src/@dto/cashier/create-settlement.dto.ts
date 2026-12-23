import {
  IsUUID,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsBoolean,
  IsEnum,
  IsArray,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { RemittancePaymentMethod } from '../../@models/cashier/cashier.enums';
import { CreateRemittanceDto } from './create-remittance.dto';

export class CreateSettlementDto {
  @ApiProperty({ description: 'ID SPJ yang diselesaikan' })
  @IsNotEmpty()
  @IsUUID()
  spjId!: string;

  @ApiPropertyOptional({
    description: 'ID Akun Kas Pool Kasir penerima fisik kas (wajib jika tunai)',
  })
  @IsOptional()
  @IsUUID()
  cashAccountId?: string;

  @ApiPropertyOptional({
    description: 'Metode penerimaan dana: CASH (default) atau BANK_TRANSFER',
    enum: RemittancePaymentMethod,
    default: RemittancePaymentMethod.CASH,
  })
  @IsOptional()
  @IsEnum(RemittancePaymentMethod)
  paymentMethod?: RemittancePaymentMethod;

  @ApiPropertyOptional({
    description:
      'ID Rekening Bank Perusahaan penerima transfer non-tunai (wajib jika transfer bank)',
  })
  @IsOptional()
  @IsUUID()
  bankAccountId?: string;

  @ApiPropertyOptional({
    description: 'Nomor referensi / bukti transfer bank supir (jika non-tunai)',
    example: 'TRF-BCA-20261223-0192',
  })
  @IsOptional()
  @IsString()
  transferReference?: string;

  @ApiPropertyOptional({ description: 'Catatan proses penyelesaian kas' })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({
    description:
      'Apakah hak kas kru (Uang makan / komisi kargo) dibayarkan tunai oleh kasir saat ini?',
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  cashPaidToCrew?: boolean;

  @ApiPropertyOptional({
    description:
      'Nominal sisa UJ yang dikembalikan supir (tunai/transfer bank) (Rp)',
    example: 900000,
  })
  @IsOptional()
  ujReturnAmount?: number;

  @ApiPropertyOptional({
    type: [CreateRemittanceDto],
    description: 'Setoran kas aktual kru (jika diinput bersamaan)',
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateRemittanceDto)
  remittances?: CreateRemittanceDto[];

  @ApiPropertyOptional({
    description:
      'Tanggal pembukuan jurnal akuntansi SPJ (YYYY-MM-DD). Default: tanggal operasional selesai SPJ / hari ini',
    example: '2026-11-30',
  })
  @IsOptional()
  @IsString()
  journalDate?: string;
}

