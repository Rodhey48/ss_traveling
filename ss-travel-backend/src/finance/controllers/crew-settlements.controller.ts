import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../@guards/roles/roles.guard';
import { PermissionsGuard } from '../../@guards/permissions/permissions.guard';
import { RequirePermissions } from '../../@guards/permissions/permissions.decorator';
import { RequestInterface } from '../../@interfaces';
import { CrewSettlementsService } from '../services/crew-settlements.service';
import {
  CreateCrewSettlementBatchDto,
  CrewSettlementFilterDto,
} from '../../@dto/finance/crew-settlement.dto';

@ApiTags('Finance - Crew Settlements (Pembayaran Kompensasi Kru)')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
@Controller('finance/crew-settlements')
export class CrewSettlementsController {
  constructor(
    private readonly crewSettlementsService: CrewSettlementsService,
  ) {}

  @Get('pending')
  @RequirePermissions('Finance:read')
  @ApiOperation({
    summary: 'Daftar hak kompensasi kru SPJ siap bayar via bank',
  })
  async getPendingPayments(@Query() query: CrewSettlementFilterDto) {
    const data = await this.crewSettlementsService.getPendingPayments(query);
    return {
      status: true,
      message: 'Daftar kompensasi kru siap bayar berhasil dimuat',
      data,
    };
  }

  @Post('batches')
  @RequirePermissions('Finance:create')
  @ApiOperation({
    summary: 'Bayar hak kompensasi beberapa kru secara batch via Transfer Bank',
  })
  async createBatch(
    @Body() dto: CreateCrewSettlementBatchDto,
    @Req() req: RequestInterface,
  ) {
    const data = await this.crewSettlementsService.createBatchSettlement(
      dto,
      req.user.id,
    );
    return {
      status: true,
      message: 'Pembayaran batch kompensasi kru berhasil dieksekusi',
      data,
    };
  }

  @Get('batches')
  @RequirePermissions('Finance:read')
  @ApiOperation({ summary: 'Riwayat batch transfer pembayaran kompensasi kru' })
  async getBatches(@Query() query: CrewSettlementFilterDto) {
    const data = await this.crewSettlementsService.getBatches(query);
    return {
      status: true,
      message: 'Riwayat batch pembayaran kompensasi kru berhasil diambil',
      data,
    };
  }

  @Get('batches/:batchNo')
  @RequirePermissions('Finance:read')
  @ApiOperation({
    summary: 'Rincian batch pembayaran kru & teks WhatsApp bukti transfer',
  })
  async getBatchDetail(@Param('batchNo') batchNo: string) {
    const data = await this.crewSettlementsService.getBatchDetail(batchNo);
    return {
      status: true,
      message: 'Rincian batch pembayaran kru berhasil diambil',
      data,
    };
  }
}
