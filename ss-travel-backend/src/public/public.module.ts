import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CompanyEntity } from '../@models/organization/company.entity';
import { RouteEntity } from '../@models/master-rules/route.entity';
import { VehicleEntity } from '../@models/fleet/vehicle.entity';
import { SeatClassEntity } from '../@models/fleet/seat-class.entity';
import { PublicController } from './public.controller';
import { PublicService } from './public.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      CompanyEntity,
      RouteEntity,
      VehicleEntity,
      SeatClassEntity,
    ]),
  ],
  controllers: [PublicController],
  providers: [PublicService],
  exports: [PublicService],
})
export class PublicModule {}
