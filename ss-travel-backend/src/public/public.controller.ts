import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { PublicService } from './public.service';
import { ResponseInterface } from '../@interfaces/response/response.interface';

@ApiTags('Public')
@Controller('public')
export class PublicController {
  constructor(private readonly publicService: PublicService) {}

  @Get('overview')
  @ApiOperation({
    summary:
      'Mendapatkan seluruh data publik landing page (perusahaan, rute, armada, kelas)',
  })
  async getOverview(): Promise<ResponseInterface> {
    const data = await this.publicService.getPublicOverview();
    return {
      status: true,
      message: 'Data publik berhasil diambil.',
      data,
    };
  }

  @Get('company')
  @ApiOperation({ summary: 'Mendapatkan profil dan kontak resmi perusahaan' })
  async getCompany(): Promise<ResponseInterface> {
    const data = await this.publicService.getCompanyInfo();
    return {
      status: true,
      message: 'Informasi perusahaan berhasil diambil.',
      data,
    };
  }

  @Get('routes')
  @ApiOperation({
    summary: 'Mendapatkan daftar trayek / rute operasional aktif',
  })
  async getRoutes(): Promise<ResponseInterface> {
    const data = await this.publicService.getPublicRoutes();
    return {
      status: true,
      message: 'Daftar rute aktif berhasil diambil.',
      data,
    };
  }

  @Get('fleet')
  @ApiOperation({ summary: 'Mendapatkan katalog armada bus aktif' })
  async getFleet(): Promise<ResponseInterface> {
    const data = await this.publicService.getPublicFleet();
    return {
      status: true,
      message: 'Katalog armada berhasil diambil.',
      data,
    };
  }

  @Get('seat-classes')
  @ApiOperation({ summary: 'Mendapatkan daftar kelas kursi dan fasilitas' })
  async getSeatClasses(): Promise<ResponseInterface> {
    const data = await this.publicService.getPublicSeatClasses();
    return {
      status: true,
      message: 'Daftar kelas kursi berhasil diambil.',
      data,
    };
  }
}
