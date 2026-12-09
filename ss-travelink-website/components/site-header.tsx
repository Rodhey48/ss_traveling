import Image from 'next/image';
import Link from 'next/link';
import { akapInquiry } from '@/lib/site';
import { Icon } from './icons';

const navItems = [
  { href: '#beranda', label: 'Beranda' },
  { href: '#layanan', label: 'Layanan' },
  { href: '#rute', label: 'Rute AKAP' },
  { href: '#fasilitas', label: 'Kelas Armada' },
  { href: '#tentang', label: 'Tentang' },
  { href: '#kontak', label: 'Pool & Kontak' },
];

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="header-inner page-shell">
        <Link href="#beranda" className="brand" aria-label="SS Travelink, beranda">
          <Image
            src="/images/ss-travelink-wordmark.webp"
            alt="SS Travelink"
            width={260}
            height={68}
            priority
          />
        </Link>
        <nav aria-label="Navigasi utama" className="desktop-nav">
          {navItems.map((item, index) => (
            <a
              key={item.href}
              href={item.href}
              className={index === 0 ? 'nav-link active' : 'nav-link'}
            >
              {item.label}
            </a>
          ))}
        </nav>
        <a className="header-contact" href={akapInquiry}>
          <Icon name="whatsapp" size={18} />
          <span>Hubungi Admin</span>
        </a>
        <details className="mobile-menu">
          <summary aria-label="Buka menu navigasi">
            <span />
            <span />
            <span />
          </summary>
          <nav aria-label="Navigasi seluler">
            {navItems.map((item) => (
              <a key={item.href} href={item.href}>
                {item.label}
              </a>
            ))}
            <a href={akapInquiry} className="mobile-contact">
              <Icon name="whatsapp" size={18} /> Hubungi Admin
            </a>
          </nav>
        </details>
      </div>
    </header>
  );
}
