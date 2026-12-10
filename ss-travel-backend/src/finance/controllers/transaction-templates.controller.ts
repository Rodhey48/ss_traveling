import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../@guards/roles/roles.guard';
import { PermissionsGuard } from '../../@guards/permissions/permissions.guard';
import { RequirePermissions } from '../../@guards/permissions/permissions.decorator';
import { TransactionTemplatesService } from '../services/transaction-templates.service';
import {
  CreateTransactionTemplateDto,
  UpdateTransactionTemplateDto,
  FilterTransactionTemplateDto,
} from '../../@dto/finance/transaction-template.dto';
import { ResponseInterface } from '../../@interfaces';

@ApiTags('Finance - Transaction Templates (Template Transaksi Keuangan)')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
@Controller('finance/transaction-templates')
export class TransactionTemplatesController {
  constructor(
    private readonly templatesService: TransactionTemplatesService,
  ) {}

  @Get()
  @RequirePermissions('Finance:read')
  @ApiOperation({ summary: 'Daftar template transaksi (AP, AR, BKK, BKM)' })
  async findAll(
    @Query() filter: FilterTransactionTemplateDto,
  ): Promise<ResponseInterface> {
    const data = await this.templatesService.findAll(filter);
    return {
      status: true,
      message: 'Berhasil memuat daftar template transaksi.',
      data,
    };
  }

  @Get(':id')
  @RequirePermissions('Finance:read')
  @ApiOperation({ summary: 'Detail template transaksi berdasarkan ID' })
  async findOne(@Param('id') id: string): Promise<ResponseInterface> {
    const data = await this.templatesService.findOne(id);
    return {
      status: true,
      message: 'Berhasil memuat detail template transaksi.',
      data,
    };
  }

  @Post()
  @RequirePermissions('Finance:create')
  @ApiOperation({ summary: 'Buat template transaksi baru' })
  async create(
    @Body() dto: CreateTransactionTemplateDto,
  ): Promise<ResponseInterface> {
    const data = await this.templatesService.create(dto);
    return {
      status: true,
      message: `Template '${data.name}' (${data.code}) berhasil dibuat.`,
      data,
    };
  }

  @Put(':id')
  @RequirePermissions('Finance:update')
  @ApiOperation({ summary: 'Perbarui data template transaksi' })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateTransactionTemplateDto,
  ): Promise<ResponseInterface> {
    const data = await this.templatesService.update(id, dto);
    return {
      status: true,
      message: `Template '${data.name}' berhasil diperbarui.`,
      data,
    };
  }

  @Put(':id/toggle-status')
  @RequirePermissions('Finance:update')
  @ApiOperation({ summary: 'Aktifkan / nonaktifkan template transaksi' })
  async toggleStatus(@Param('id') id: string): Promise<ResponseInterface> {
    const data = await this.templatesService.toggleStatus(id);
    return {
      status: true,
      message: `Status template '${data.name}' diubah menjadi ${data.isActive ? 'AKTIF' : 'NON-AKTIF'}.`,
      data,
    };
  }

  @Delete(':id')
  @RequirePermissions('Finance:delete')
  @ApiOperation({ summary: 'Hapus template transaksi (khusus non-sistem)' })
  async remove(@Param('id') id: string): Promise<ResponseInterface> {
    const result = await this.templatesService.remove(id);
    return {
      status: true,
      message: result.message,
    };
  }
}
