import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class UploadFileQueryDto {
  @ApiPropertyOptional({
    description:
      'Sub-folder target di dalam bucket (contoh: vehicles, receipts, avatars, general)',
    example: 'vehicles',
    default: 'general',
  })
  @IsOptional()
  @IsString()
  folder?: string;
}

export class DeleteFileDto {
  @ApiProperty({
    description: 'Key storage atau URL lengkap file yang ingin dihapus',
    example: 'vehicles/1781200000000-sample.webp',
  })
  @IsNotEmpty()
  @IsString()
  fileKeyOrUrl!: string;
}
