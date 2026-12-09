import Image from 'next/image';
import { SiteHeader } from '@/components/site-header';
import { WhatsAppFloat } from '@/components/whatsapp-float';
import { FleetGallery } from '@/components/fleet-gallery';
import { Icon } from '@/components/icons';
import {
  akapInquiry,
  charterInquiry,
  site,
  getPublicOverview,
  whatsappLink,
  fallbackOverview,
} from '@/lib/site';

export const revalidate = 60; // ISR revalidate every 60 seconds

export default async function Home() {
  const overview = await getPublicOverview();
  const { company, routes, seatClasses } = overview;
  const displayFleet =
    overview.fleet && overview.fleet.length > 0
      ? overview.fleet
      : fallbackOverview.fleet;

  return (
    <>
      <SiteHeader />
      <main>
        {/* 1. HERO SECTION */}
        <section id="beranda" className="hero-section">
          <Image
            src="/images/hero-bus.webp"
            alt="Bus SS Travelink melaju di jalan"
            fill
            priority
            sizes="100vw"
            className="hero-image"
          />
          <div className="hero-shade" />
          <div className="hero-inner page-shell">
            <div className="hero-copy">
              <p className="eyebrow hero-eyebrow">
                <span /> {company.brand.toUpperCase()}
              </p>
              <h1>
                Perjalanan nyaman,
                <br />
                sampai tujuan.
              </h1>
              <p className="hero-description">
                Layanan bus AKAP koridor Tangerang–Yogyakarta dan sewa bus pariwisata
                mewah dengan standar kenyamanan eksekutif terbaik.
              </p>
              <div className="hero-actions">
                <a
                  className="button button-gold"
                  href={site.bookingUrl || akapInquiry}
                >
                  Cari Tiket AKAP <Icon name="arrow" size={18} />
                </a>
                <a className="button button-outline" href={charterInquiry}>
                  Sewa Bus Pariwisata <Icon name="arrow" size={18} />
                </a>
              </div>
              <p className="hero-note">
                Hotline Resmi: {company.phone} • Titik Pool: Ciputat - Rempoa
              </p>
            </div>
          </div>
          <div className="hero-index">
            <span>01</span>
            <i /> PERJALANAN ANDA, CERITA KAMI
          </div>
          <div className="hero-curve" />
        </section>

        {/* 2. SERVICES SECTION */}
        <section
          id="layanan"
          className="services-section section-pad page-shell"
          aria-labelledby="services-heading"
        >
          <div className="section-heading">
            <p className="eyebrow">LAYANAN SS TRAVELINK</p>
            <h2 id="services-heading">Pilih perjalananmu</h2>
            <span className="heading-rule" />
            <p className="section-intro">
              Dua layanan utama kami untuk mobilitas darat Anda. Reguler antarkota atau
              charter rombongan pariwisata.
            </p>
          </div>
          <div className="service-grid">
            <article className="service-card" id="akap">
              <div className="service-icon">
                <Icon name="route" size={30} />
              </div>
              <div className="service-copy">
                <p className="card-kicker">PERJALANAN REGULER</p>
                <h3>Bus AKAP Reguler</h3>
                <p>
                  Jadwal harian Tangerang / Jakarta menuju Yogyakarta via Jalur
                  Selatan (Gombong, Kebumen, Purworejo).
                </p>
                <a className="text-link" href={site.bookingUrl || akapInquiry}>
                  {site.bookingUrl
                    ? 'Lihat pemesanan tiket'
                    : 'Tanya jadwal & tiket'}{' '}
                  <Icon name="arrow" size={17} />
                </a>
              </div>
              <span className="service-number">01</span>
            </article>
            <article className="service-card" id="pariwisata">
              <div className="service-icon">
                <Icon name="sun" size={30} />
              </div>
              <div className="service-copy">
                <p className="card-kicker">PERJALANAN ROMBONGAN</p>
                <h3>Bus Pariwisata</h3>
                <p>
                  Sewa bus pariwisata eksklusif untuk gathering kantor, study tour,
                  ziarah, dan wisata keluarga seluruh Nusantara.
                </p>
                <a className="text-link" href={charterInquiry}>
                  Konsultasi sewa bus <Icon name="arrow" size={17} />
                </a>
              </div>
              <span className="service-number">02</span>
            </article>
          </div>
        </section>

        {/* 3. NEW: ROUTE HIGHLIGHTS SECTION */}
        <section
          id="rute"
          className="routes-section section-pad page-shell"
          aria-labelledby="routes-heading"
        >
          <div className="section-heading">
            <p className="eyebrow">TRAYEK & KORIDOR OPERASIONAL</p>
            <h2 id="routes-heading">Rute Perjalanan Kami</h2>
            <span className="heading-rule" />
            <p className="section-intro">
              Koneksi langsung antara Jabodetabek dan Jawa Tengah / D.I. Yogyakarta
              dengan titik antar-jemput yang strategis dan nyaman.
            </p>
          </div>
          <div className="routes-grid">
            {routes.map((r) => (
              <article className="route-card" key={r.code}>
                <div>
                  <div className="route-card-header">
                    <span className="route-badge">
                      <Icon name="route" size={12} />
                      {r.serviceType === 'AKAP' ? 'RUTE REGULER AKAP' : 'CHARTER WISATA'}
                    </span>
                    {r.estimatedHours && (
                      <span className="route-time-est">
                        <Icon name="clock" size={13} />
                        ±{r.estimatedHours} Jam ({r.distanceKm} km)
                      </span>
                    )}
                  </div>

                  <div className="route-endpoints">
                    <span className="route-endpoint-pill">{r.origin}</span>
                    <span className="text-amber-600 font-bold">➔</span>
                    <span className="route-endpoint-pill">{r.destination}</span>
                  </div>

                  <h3 className="text-base font-bold text-slate-800 mb-2">
                    {r.name}
                  </h3>

                  <div className="route-via-box">
                    <p className="route-via-title">Titik Lintasan & Naik-Turun (Via):</p>
                    <p className="route-via-desc">{r.via}</p>
                  </div>
                </div>

                <div className="route-footer-action">
                  <span className="text-[11px] text-muted font-mono">Kode: {r.code}</span>
                  <a
                    className="button button-gold text-xs h-9 px-3"
                    href={whatsappLink(`Halo SS Travelink, saya ingin pesan tiket rute ${r.name}`)}
                  >
                    Pesan Rute Ini <Icon name="arrow" size={14} />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* 4. NEW: SEAT CLASSES & FACILITIES SHOWCASE */}
        <section
          id="fasilitas"
          className="classes-section section-pad page-shell"
          aria-labelledby="classes-heading"
        >
          <div className="section-heading">
            <p className="eyebrow">PILIHAN KELAS KURSI & FASILITAS</p>
            <h2 id="classes-heading">Kenyamanan Tanpa Kompromi</h2>
            <span className="heading-rule" />
            <p className="section-intro">
              Setiap armada SS Travelink dirancang untuk memberikan pengalaman perjalanan
              terbaik dengan konfigurasi tempat duduk ergonomis dan fasilitas kabin lengkap.
            </p>
          </div>
          <div className="classes-grid">
            {seatClasses.map((sc) => (
              <article className="class-card" key={sc.code}>
                <div>
                  <div className="class-header">
                    <div className="class-header-top">
                      <span className="eyebrow">{sc.code}</span>
                      {sc.defaultLayout && (
                        <span className="class-layout-tag">
                          Layout {sc.defaultLayout}
                        </span>
                      )}
                    </div>
                    <h3 className="class-title">{sc.name}</h3>
                    <p className="class-desc">{sc.description}</p>
                  </div>

                  {sc.features && sc.features.length > 0 && (
                    <ul className="class-features-list">
                      {sc.features.map((feat, idx) => (
                        <li className="class-feature-item" key={idx}>
                          <Icon name="check" size={14} />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <a
                  className="button button-outline text-xs h-9 text-slate-800 border-slate-300 hover:border-amber-500 w-full justify-between"
                  href={whatsappLink(`Halo SS Travelink, saya ingin tanya ketersediaan armada kelas ${sc.name}`)}
                >
                  <span>Cek Unit {sc.name}</span>
                  <Icon name="arrow" size={14} />
                </a>
              </article>
            ))}
          </div>
        </section>

        {/* 5. FLEET OVERVIEW SECTION - FROM DATABASE WITH POP-UP MODAL */}
        <section
          id="armada"
          className="fleet-section section-pad"
          aria-labelledby="fleet-heading"
        >
          <div className="page-shell">
            <div className="section-heading fleet-heading">
              <p className="eyebrow">KATALOG & GALERI ARMADA ASLI</p>
              <h2 id="fleet-heading">Armada Siap Meluncur</h2>
              <span className="heading-rule" />
              <p className="section-intro">
                Klik kartu armada untuk melihat foto lengkap eksterior, interior kabin sleeper / luxury,
                dan rincian spesifikasi unit kami.
              </p>
            </div>

            <FleetGallery fleet={displayFleet} />

            <p className="data-note">
              <span /> Seluruh data armada terhubung secara langsung dengan sistem
              manajemen operasional PT SS Travelink Official.
            </p>
          </div>
        </section>

        {/* 6. ABOUT SECTION */}
        <section className="about-section" id="tentang">
          <div className="about-image-wrap">
            <Image
              src="/images/fleet-garage.webp"
              alt="Armada bus SS Travelink di area pool"
              fill
              sizes="(max-width: 800px) 100vw, 50vw"
              className="about-image"
            />
            <div className="about-image-label">
              <span className="label-dot" /> {company.name.toUpperCase()}
            </div>
          </div>
          <div className="about-copy">
            <p className="eyebrow">TENTANG SS TRAVELINK</p>
            <h2>Setiap perjalanan punya tujuan. Kami siap menemani.</h2>
            <span className="heading-rule left-rule" />
            <p className="about-description">
              PT SS Travelink Official menghadirkan standar baru dalam transportasi
              darat. Dengan pemeliharaan armada yang disiplin, kru berpengalaman, dan
              komitmen tepat waktu, kami siap menjadi partner perjalanan terpercaya Anda.
            </p>
            <a className="button button-navy" href={charterInquiry}>
              Kenali layanan kami <Icon name="arrow" size={17} />
            </a>
            <div className="about-footnote">
              <Icon name="spark" size={18} />
              Pool dan kantor operasional kami berada di Rempoa Ciputat Timur, siap
              melayani inspeksi armada sebelum keberangkatan rombongan.
            </div>
          </div>
        </section>

        {/* 7. CONTACT & POOL SECTION */}
        <section className="contact-section" id="kontak">
          <div className="page-shell contact-inner">
            <div className="w-full">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
                <div>
                  <p className="eyebrow">ADA YANG INGIN DITANYAKAN?</p>
                  <h2>
                    Rencanakan perjalanan
                    <br />
                    bersama SS Travelink.
                  </h2>
                  <p className="contact-description">
                    Hubungi tim reservasi kami untuk informasi jadwal tiket AKAP,
                    ketersediaan bus pariwisata, atau kunjungi langsung pool kami.
                  </p>
                </div>
                <a
                  className="button button-gold contact-button"
                  href={charterInquiry}
                >
                  <Icon name="whatsapp" size={19} /> Chat WhatsApp Admin{' '}
                  <Icon name="arrow" size={18} />
                </a>
              </div>

              {/* POOL & OFFICE INFO CARDS */}
              <div className="pool-info-grid">
                <div className="pool-card">
                  <h4>
                    <Icon name="map-pin" size={16} /> Pool & Garasi Utama
                  </h4>
                  <p className="font-semibold text-white mb-1">
                    {company.poolLocation.name}
                  </p>
                  <p>{company.poolLocation.address}</p>
                  <a
                    href={company.poolLocation.gmapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="map-link"
                  >
                    Buka Petunjuk Arah di Google Maps ➔
                  </a>
                </div>

                <div className="pool-card">
                  <h4>
                    <Icon name="phone" size={16} /> Hotline & Operasional
                  </h4>
                  <p className="mb-1">
                    <strong>Telepon / WhatsApp:</strong> {company.phone}
                  </p>
                  <p className="mb-1">
                    <strong>Email Resmi:</strong> {company.email}
                  </p>
                  <p className="text-amber-200/90 text-xs mt-2">
                    <Icon name="clock" size={13} /> {company.operatingHours}
                  </p>
                </div>
              </div>
            </div>
            <div className="contact-watermark">SS</div>
          </div>
        </section>
      </main>

      {/* 8. FOOTER */}
      <footer className="site-footer">
        <div className="page-shell footer-inner">
          <div className="footer-main-grid">
            <div>
              <a className="footer-brand" href="#beranda" aria-label="Kembali ke atas">
                <Image
                  src="/images/ss-travelink-wordmark.webp"
                  alt="SS Travelink"
                  width={200}
                  height={52}
                />
              </a>
              <p className="footer-tagline">Perjalanan nyaman, sampai tujuan.</p>
              <p className="text-xs text-slate-400 mt-2 max-w-sm">
                Layanan Bus Antar Kota Antar Provinsi (AKAP) & Bus Pariwisata Mewah.
                Kenyamanan dan keselamatan penumpang adalah prioritas utama kami.
              </p>
            </div>

            <div className="footer-col">
              <h5>Navigasi Cepat</h5>
              <ul className="footer-links">
                <li><a href="#beranda">Beranda</a></li>
                <li><a href="#layanan">Layanan Bus</a></li>
                <li><a href="#rute">Rute & Trayek AKAP</a></li>
                <li><a href="#fasilitas">Pilihan Kelas Kursi</a></li>
                <li><a href="#tentang">Tentang Perusahaan</a></li>
                <li><a href="#kontak">Alamat Pool & Kontak</a></li>
              </ul>
            </div>

            <div className="footer-col">
              <h5>Hubungi Kami</h5>
              <ul className="footer-contact-list">
                <li>
                  <Icon name="map-pin" size={16} />
                  <span>{company.poolLocation.address}</span>
                </li>
                <li>
                  <Icon name="phone" size={16} />
                  <span>Hotline: {company.phone}</span>
                </li>
                <li>
                  <Icon name="whatsapp" size={16} />
                  <span>WA: {company.whatsapp}</span>
                </li>
                <li>
                  <Icon name="clock" size={16} />
                  <span>{company.operatingHours}</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="footer-bottom">
            <span>© {new Date().getFullYear()} {company.name}. Hak Cipta Dilindungi.</span>
            <span>Informasi jadwal dan fasilitas dapat berubah sewaktu-waktu. Konfirmasikan kepada admin.</span>
          </div>
        </div>
      </footer>
      <WhatsAppFloat />
    </>
  );
}
