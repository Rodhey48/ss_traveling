import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../@guards/roles/roles.guard';
import { PermissionsGuard } from '../../@guards/permissions/permissions.guard';
import { RequireAnyPermissions } from '../../@guards/permissions/permissions.decorator';
import { ResponseInterface } from '../../@interfaces/response/response.interface';
import {
  CreatePublicHolidayDto,
  QueryPublicHolidayDto,
  SyncPublicHolidayDto,
  UpdatePublicHolidayDto,
} from '../../@dto/master-rules/public-holiday.dto';
import { PublicHolidaysService } from '../services/public-holidays.service';

@ApiTags('Master Tanggal Merah & Libur Nasional')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
@Controller('public-holidays')
export class PublicHolidaysController {
  constructor(private readonly holidaysService: PublicHolidaysService) {}

  @Get()
  @RequireAnyPermissions('Fares:read', 'TripSchedules:read')
  @ApiOperation({ summary: 'Ambil daftar hari libur nasional & cuti bersama' })
  async findAll(@Query() query: QueryPublicHolidayDto): Promise<ResponseInterface> {
    const data = await this.holidaysService.findAll(query);
    return {
      status: true,
      message: 'Daftar hari libur berhasil dimuat.',
      data,
    };
  }

  @Get(':id')
  @RequireAnyPermissions('Fares:read', 'TripSchedules:read')
  @ApiOperation({ summary: 'Ambil detail hari libur berdasarkan ID' })
  async findOne(@Param('id') id: string): Promise<ResponseInterface> {
    const data = await this.holidaysService.findOne(id);
    return {
      status: true,
      message: 'Detail hari libur berhasil dimuat.',
      data,
    };
  }

  @Post()
  @RequireAnyPermissions('Fares:create', 'TripSchedules:update')
  @ApiOperation({ summary: 'Tambah hari libur secara manual' })
  async create(@Body() dto: CreatePublicHolidayDto): Promise<ResponseInterface> {
    const data = await this.holidaysService.create(dto);
    return {
      status: true,
      message: `Hari libur '${data.name}' (${data.holidayDate}) berhasil ditambahkan.`,
      data,
    };
  }

  @Put(':id')
  @RequireAnyPermissions('Fares:update', 'TripSchedules:update')
  @ApiOperation({ summary: 'Perbarui data hari libur' })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdatePublicHolidayDto,
  ): Promise<ResponseInterface> {
    const data = await this.holidaysService.update(id, dto);
    return {
      status: true,
      message: `Hari libur '${data.name}' berhasil diperbarui.`,
      data,
    };
  }

  @Delete(':id')
  @RequireAnyPermissions('Fares:delete', 'TripSchedules:update')
  @ApiOperation({ summary: 'Hapus data hari libur' })
  async remove(@Param('id') id: string): Promise<ResponseInterface> {
    const result = await this.holidaysService.remove(id);
    return {
      status: true,
      message: result.message,
    };
  }

  @Post('sync')
  @RequireAnyPermissions('Fares:create', 'Fares:update', 'TripSchedules:update')
  @ApiOperation({
    summary:
      'Sinkronisasi hari libur nasional & cuti bersama dari API eksternal (Timeout 5 detik, Opsional)',
  })
  async sync(
    @Body() dto: SyncPublicHolidayDto,
  ): Promise<ResponseInterface> {
    const year = dto.year || new Date().getFullYear();
    const result = await this.holidaysService.syncFromExternalApi(year);
    return {
      status: true,
      message: result.message,
      data: result,
    };
  }
}
