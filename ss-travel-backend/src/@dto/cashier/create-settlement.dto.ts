import {
  IsUUID,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsBoolean,
  IsArray,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CreateRemittanceDto } from './create-remittance.dto';

export class CreateSettlementDto {
  @ApiProperty({ description: 'ID SPJ yang diselesaikan' })
  @IsNotEmpty()
  @IsUUID()
  spjId!: string;

  @ApiProperty({ description: 'ID Akun Kas Pool Kasir penerima fisik kas' })
  @IsNotEmpty()
  @IsUUID()
  cashAccountId!: string;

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
      'Nominal sisa fisik UJ yang diserahkan supir ke kasir pool (Rp)',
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
