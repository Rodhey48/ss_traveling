import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CompanyEntity } from '../@models/organization/company.entity';
import { RouteEntity } from '../@models/master-rules/route.entity';
import { VehicleEntity } from '../@models/fleet/vehicle.entity';
import { SeatClassEntity } from '../@models/fleet/seat-class.entity';

@Injectable()
export class PublicService {
  constructor(
    @InjectRepository(CompanyEntity)
    private readonly companyRepo: Repository<CompanyEntity>,
    @InjectRepository(RouteEntity)
    private readonly routeRepo: Repository<RouteEntity>,
    @InjectRepository(VehicleEntity)
    private readonly vehicleRepo: Repository<VehicleEntity>,
    @InjectRepository(SeatClassEntity)
    private readonly seatClassRepo: Repository<SeatClassEntity>,
  ) {}

  async getCompanyInfo() {
    const company = await this.companyRepo.findOne({
      where: { isActive: true },
      order: { createdAt: 'ASC' },
    });

    return {
      name: company?.name || 'PT SS Travelink Official',
      code: company?.code || 'SS-TRAVEL',
      brand: 'SS Travelink Official',
      tagline: 'Perjalanan nyaman, sampai tujuan',
      phone: company?.phone || '082299943700',
      whatsapp: '6282299943700',
      email: company?.email || 'admin@sstravelink.id',
      website: company?.website || 'https://www.sstravelink.id',
      address:
        company?.address ||
        'Jl Pahlawan Gerbang No 08 Rempoa Ciputat Timur, South Tangerang',
      poolLocation: {
        name: 'Pool SS Travelink Rempoa Ciputat',
        address:
          'Jl Pahlawan Gerbang No 08 Rempoa Ciputat Timur, Tangerang Selatan, Banten',
        gmapsUrl:
          'https://maps.google.com/?q=SS+Travelink+Rempoa+Ciputat',
      },
      operatingHours: 'Setiap Hari 06:00 - 22:00 WIB',
    };
  }

  async getPublicRoutes() {
    const routes = await this.routeRepo.find({
      where: { isActive: true },
      order: { origin: 'ASC', destination: 'ASC' },
    });

    return routes.map((r) => ({
      id: r.id,
      code: r.code,
      name: r.name,
      origin: r.origin,
      destination: r.destination,
      via: r.via || '',
      distanceKm: r.distanceKm,
      estimatedHours: r.estimatedHours,
      serviceType: r.serviceType,
    }));
  }

  async getPublicFleet() {
    const vehicles = await this.vehicleRepo.find({
      where: { isActive: true },
      relations: ['seatClasses', 'seatClasses.seatClass', 'images'],
      order: { code: 'ASC' },
    });

    return vehicles.map((v) => ({
      id: v.id,
      code: v.code,
      nickname: v.nickname || v.code,
      plateNumber: v.plateNumber,
      vehicleType: v.vehicleType,
      chassisModel: v.chassisModel,
      bodyModel: v.bodyModel,
      capacity: v.capacity,
      year: v.year,
      seatClasses:
        v.seatClasses?.map((sc) => ({
          className: sc.className,
          seatCapacity: sc.seatCapacity,
          layout: sc.seatLayout || sc.seatClass?.defaultLayout || '',
          description: sc.seatClass?.description || '',
        })) || [],
      images:
        v.images
          ?.sort(
            (a, b) =>
              (b.isPrimary ? 1 : 0) - (a.isPrimary ? 1 : 0) ||
              a.sequence - b.sequence,
          )
          .map((img) => ({
            url: img.imageUrl,
            caption: img.caption,
            isPrimary: img.isPrimary,
          })) || [],
    }));
  }

  async getPublicSeatClasses() {
    const seatClasses = await this.seatClassRepo.find({
      where: { isActive: true },
      order: { code: 'ASC' },
    });

    return seatClasses.map((sc) => ({
      id: sc.id,
      code: sc.code,
      name: sc.name,
      defaultLayout: sc.defaultLayout,
      description: sc.description,
    }));
  }

  async getPublicOverview() {
    const [company, routes, fleet, seatClasses] = await Promise.all([
      this.getCompanyInfo(),
      this.getPublicRoutes(),
      this.getPublicFleet(),
      this.getPublicSeatClasses(),
    ]);

    return {
      company,
      routes,
      fleet,
      seatClasses,
    };
  }
}
