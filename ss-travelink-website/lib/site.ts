const rawWhatsappNumber =
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.replace(/\D/g, '') || '6282299943700';

export const site = {
  name: 'SS Travelink Official',
  url: process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.sstravelink.id',
  apiUrl:
    process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1',
  bookingUrl: process.env.NEXT_PUBLIC_AKAP_BOOKING_URL,
  whatsappNumber: rawWhatsappNumber,
  hotline: '082299943700',
  email: 'admin@sstravelink.id',
  poolAddress:
    'Jl Pahlawan Gerbang No 08 Rempoa Ciputat Timur, Tangerang Selatan, Banten',
  poolGmaps: 'https://maps.google.com/?q=SS+Travelink+Rempoa+Ciputat',
  operatingHours: 'Setiap Hari 06:00 - 22:00 WIB',
};

export function whatsappLink(message: string) {
  if (!site.whatsappNumber) return '#kontak';
  return `https://wa.me/${site.whatsappNumber}?text=${encodeURIComponent(message)}`;
}

export const akapInquiry = whatsappLink(
  'Halo SS Travelink, saya ingin bertanya tentang jadwal & pemesanan tiket bus AKAP.',
);

export const charterInquiry = whatsappLink(
  'Halo SS Travelink, saya ingin konsultasi & reservasi sewa bus pariwisata.',
);

export interface CompanyInfo {
  name: string;
  code: string;
  brand: string;
  tagline: string;
  phone: string;
  whatsapp: string;
  email: string;
  website: string;
  address: string;
  poolLocation: {
    name: string;
    address: string;
    gmapsUrl: string;
  };
  operatingHours: string;
}

export interface PublicRoute {
  id: string;
  code: string;
  name: string;
  origin: string;
  destination: string;
  via: string;
  distanceKm?: number;
  estimatedHours?: number;
  serviceType: string;
}

export interface PublicSeatClass {
  id: string;
  code: string;
  name: string;
  defaultLayout?: string;
  description?: string;
  features?: string[];
}

export interface PublicFleetItem {
  id: string;
  code: string;
  nickname: string;
  plateNumber: string;
  vehicleType: string;
  chassisModel?: string;
  bodyModel?: string;
  capacity: number;
  year?: number;
  seatClasses: Array<{
    className: string;
    seatCapacity: number;
    layout?: string;
    description?: string;
  }>;
  images: Array<{
    url: string;
    caption?: string;
    isPrimary?: boolean;
  }>;
}

export interface PublicOverview {
  company: CompanyInfo;
  routes: PublicRoute[];
  fleet: PublicFleetItem[];
  seatClasses: PublicSeatClass[];
}

export const fallbackOverview: PublicOverview = {
  company: {
    name: 'PT SS Travelink Official',
    code: 'SS-TRAVEL',
    brand: 'SS Travelink Official',
    tagline: 'Perjalanan nyaman, sampai tujuan',
    phone: '082299943700',
    whatsapp: '6282299943700',
    email: 'admin@sstravelink.id',
    website: 'https://www.sstravelink.id',
    address:
      'Jl Pahlawan Gerbang No 08 Rempoa Ciputat Timur, South Tangerang',
    poolLocation: {
      name: 'Pool SS Travelink Rempoa Ciputat',
      address:
        'Jl Pahlawan Gerbang No 08 Rempoa Ciputat Timur, Tangerang Selatan, Banten',
      gmapsUrl:
        'https://maps.google.com/?q=SS+Travelink+Rempoa+Ciputat',
    },
    operatingHours: 'Setiap Hari 06:00 - 22:00 WIB',
  },
  routes: [
    {
      id: 'r-tng-yog-01',
      code: 'R-TNG-YOG-01',
      name: 'Tangerang - Yogyakarta (Jalur Selatan)',
      origin: 'TANGERANG',
      destination: 'YOGYAKARTA',
      via: 'Pool Rempoa - BSD - Pondok Pinang - Gombong - Kebumen - Purworejo - Wates - Giwangan',
      distanceKm: 550,
      estimatedHours: 9,
      serviceType: 'AKAP',
    },
    {
      id: 'r-yog-tng-01',
      code: 'R-YOG-TNG-01',
      name: 'Yogyakarta - Tangerang (Jalur Selatan)',
      origin: 'YOGYAKARTA',
      destination: 'TANGERANG',
      via: 'Giwangan - Wates - Purworejo - Kebumen - Gombong - Pondok Pinang - BSD - Pool Rempoa',
      distanceKm: 550,
      estimatedHours: 9,
      serviceType: 'AKAP',
    },
    {
      id: 'r-charter-wisata',
      code: 'R-WST-NASIONAL',
      name: 'Sewa Bus Pariwisata Rombongan',
      origin: 'JABODETABEK',
      destination: 'JAWA - BALI - LOMBOK',
      via: 'Fleksibel door-to-door antar jemput sesuai rundown agenda wisata rombongan',
      serviceType: 'WISATA',
    },
  ],
  seatClasses: [
    {
      id: 'sc-sleeper',
      code: 'SLEEPER',
      name: 'Sleeper Capsule Class',
      defaultLayout: '1-1',
      description:
        'Reclining 180° Flat Bed Capsule dengan tirai privasi maksimal, AVOD screen per seat, selimut tebal, bantal, colokan fast-charging, dan servis makan prasmanan.',
      features: [
        'Reclining 180° Full Flat Bed',
        'Tirai Penutup Privasi',
        'Personal Audio Video Screen',
        'Bantal & Selimut Premium',
        'Servis Makan & Snack',
      ],
    },
    {
      id: 'sc-luxury-2-1',
      code: 'LUXURY_2_1',
      name: 'Luxury Seat 2-1 (Combi)',
      defaultLayout: '2-1',
      description:
        'Kabin lapang dengan konfigurasi bangku 2-1 ekstra lebar, double legrest elektrik, sandaran tangan berbalut kulit sintetis, cup holder, dan fasilitas hiburan sentral.',
      features: [
        'Konfigurasi Bangku Lega 2-1',
        'Double Electric Legrest',
        'Reclining Seat Ergonomis',
        'USB Charger & Meja Lipat',
        'Servis Makan Malam Terjamin',
      ],
    },
    {
      id: 'sc-executive',
      code: 'EXECUTIVE',
      name: 'Executive / SE Class',
      defaultLayout: '2-2',
      description:
        'Pilihan ideal untuk perjalanan reguler dan rombongan wisata besar dengan jarak antar bangku lapang, sandaran kaki empuk, suspensi udara halus, dan AC dingin merata.',
      features: [
        'Konfigurasi 2-2 Luas & Bersih',
        'Pijakan Kaki Empuk (Footrest)',
        'Suspensi Udara Lembut (Air Sus)',
        'Bagasi Kabin & Bawah Luas',
        'Dispenser Air & Toilet Bersih',
      ],
    },
  ],
  fleet: [
    {
      id: 'fc9d62ab-9b6a-4212-b48b-e982224b7532',
      code: 'SS-01',
      nickname: 'Executive Combi',
      plateNumber: 'B 7123 SS',
      vehicleType: 'BIG_BUS',
      capacity: 24,
      seatClasses: [
        {
          className: 'LUXURY_2_1',
          seatCapacity: 16,
          layout: '2-1',
          description: 'Luxury Seat 2-1',
        },
        {
          className: 'SLEEPER',
          seatCapacity: 8,
          layout: '1-1',
          description: 'Sleeper Pods Capsule',
        },
      ],
      images: [
        {
          url: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=1200&q=80',
          caption: 'Tampak Eksterior Jetbus 5 Combi SS-01',
          isPrimary: true,
        },
        {
          url: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=1200&q=80',
          caption: 'Kabin Sleeper 1-1 & Luxury 2-1 SS-01',
          isPrimary: false,
        },
      ],
    },
    {
      id: 'ea2335be-f275-44d9-8e75-f4437d14edda',
      code: 'SS-02',
      nickname: 'Luxury Pariwisata',
      plateNumber: 'B 7234 SS',
      vehicleType: 'BIG_BUS',
      capacity: 30,
      seatClasses: [
        {
          className: 'LUXURY_2_1',
          seatCapacity: 30,
          layout: '2-1',
          description: 'Captain Seat 2-1',
        },
      ],
      images: [
        {
          url: 'https://images.unsplash.com/photo-1570125909232-eb263c188f7e?auto=format&fit=crop&w=1200&q=80',
          caption: 'Eksterior Luxury Pariwisata SS-02',
          isPrimary: true,
        },
        {
          url: 'https://images.unsplash.com/photo-1517649763962-0c623266ddc0?auto=format&fit=crop&w=1200&q=80',
          caption: 'Interior Kursi Kapten Luxury 2-1 SS-02',
          isPrimary: false,
        },
      ],
    },
    {
      id: '6775a173-3dad-42d2-8ce9-6e92e972977b',
      code: 'SS-03',
      nickname: 'Executive Royal',
      plateNumber: 'B 7345 SS',
      vehicleType: 'BIG_BUS',
      capacity: 28,
      seatClasses: [
        {
          className: 'EXECUTIVE',
          seatCapacity: 28,
          layout: '2-2',
          description: 'Executive Class Reclining',
        },
      ],
      images: [
        {
          url: 'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?auto=format&fit=crop&w=1200&q=80',
          caption: 'Armada Executive Royal Avante H8 SS-03',
          isPrimary: true,
        },
        {
          url: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&q=80',
          caption: 'Legrest & AVOD Entertainment SS-03',
          isPrimary: false,
        },
      ],
    },
    {
      id: '76b5438f-a13f-44e5-89d4-c46555f03f7e',
      code: 'SS-04',
      nickname: 'Super Executive',
      plateNumber: 'B 7456 SS',
      vehicleType: 'BIG_BUS',
      capacity: 28,
      seatClasses: [
        {
          className: 'EXECUTIVE',
          seatCapacity: 28,
          layout: '2-2',
          description: 'Super Executive Seat',
        },
      ],
      images: [
        {
          url: 'https://images.unsplash.com/photo-1557223562-6c77ef16210f?auto=format&fit=crop&w=1200&q=80',
          caption: 'Double Decker Super Suite SS-04',
          isPrimary: true,
        },
        {
          url: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=1200&q=80',
          caption: 'First Class Sleeper Pods SS-04',
          isPrimary: false,
        },
      ],
    },
    {
      id: 'b3171666-3556-4cd1-804f-b24229edb857',
      code: 'SS-05',
      nickname: 'Dream Sleeper',
      plateNumber: 'B 7567 SS',
      vehicleType: 'BIG_BUS',
      capacity: 22,
      seatClasses: [
        {
          className: 'SLEEPER',
          seatCapacity: 22,
          layout: '1-1',
          description: 'Full Sleeper Class Capsule',
        },
      ],
      images: [
        {
          url: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=1200&q=80',
          caption: 'Sultan Class 2-1 Tourista SS-05',
          isPrimary: true,
        },
        {
          url: 'https://images.unsplash.com/photo-1517649763962-0c623266ddc0?auto=format&fit=crop&w=1200&q=80',
          caption: 'Kabin Eksklusif Sultan SS-05',
          isPrimary: false,
        },
      ],
    },
    {
      id: '06644952-42d9-443a-9849-313976b15359',
      code: 'SS-07',
      nickname: 'Medium Pariwisata',
      plateNumber: 'B 7789 SS',
      vehicleType: 'MEDIUM_BUS',
      capacity: 33,
      seatClasses: [
        {
          className: 'EXECUTIVE',
          seatCapacity: 33,
          layout: '2-2',
          description: 'Medium Bus Pariwisata',
        },
      ],
      images: [
        {
          url: 'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?auto=format&fit=crop&w=1200&q=80',
          caption: 'Combi Dreamliner Skylander SS-07',
          isPrimary: true,
        },
        {
          url: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=1200&q=80',
          caption: 'Kombinasi Sleeper & Captain Seat SS-07',
          isPrimary: false,
        },
      ],
    },
  ],
};

export async function getPublicOverview(): Promise<PublicOverview> {
  const apiUrl = site.apiUrl;
  try {
    const res = await fetch(`${apiUrl}/public/overview`, {
      next: { revalidate: 60 },
      headers: { Accept: 'application/json' },
    });

    if (!res.ok) {
      return fallbackOverview;
    }

    const json = await res.json();
    if (json?.status && json?.data) {
      const data = json.data;
      return {
        company: {
          ...fallbackOverview.company,
          ...(data.company || {}),
        },
        routes:
          data.routes && data.routes.length > 0
            ? data.routes
            : fallbackOverview.routes,
        fleet:
          data.fleet && data.fleet.length > 0
            ? data.fleet
            : fallbackOverview.fleet,
        seatClasses:
          data.seatClasses && data.seatClasses.length > 0
            ? data.seatClasses.map((sc: PublicSeatClass) => {
                const matchedFallback = fallbackOverview.seatClasses.find(
                  (f) => f.code === sc.code,
                );
                return {
                  ...sc,
                  features:
                    matchedFallback?.features || [
                      'Air Conditioner (AC)',
                      'Reclining Seat Nyaman',
                      'USB Charger Device',
                      'Servis Makan Perjalanan',
                    ],
                };
              })
            : fallbackOverview.seatClasses,
      };
    }

    return fallbackOverview;
  } catch {
    return fallbackOverview;
  }
}
