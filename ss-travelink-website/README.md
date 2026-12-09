# SS Travelink Public Website

Landing page publik SS Travelink, terpisah dari aplikasi ERP React/Vite. Dibuat dengan Next.js App Router, TypeScript, dan Tailwind CSS. Konten sementara bersifat statis; backend NestJS tidak diubah dan belum dihubungkan.

## Menjalankan lokal

```bash
yarn install
cp .env.example .env.local
yarn dev
```

Buka `http://localhost:3000`.

## Konfigurasi sebelum publikasi

Isi `.env.local` dengan nilai resmi:

- `NEXT_PUBLIC_WHATSAPP_NUMBER`: nomor WhatsApp bisnis, format internasional tanpa tanda `+` atau spasi, misalnya `62812...`.
- `NEXT_PUBLIC_AKAP_BOOKING_URL`: tautan pemesanan tiket mitra.
- `NEXT_PUBLIC_SITE_URL`: domain publik website.

Jika tautan WhatsApp atau tiket belum diisi, tombol akan mengarah ke bagian kontak atau percakapan WhatsApp admin sesuai konfigurasi yang tersedia.

## Aset dan konten

Logo serta foto di `public/images` disalin dari `ss-travel-frontend/src/assets/ss_travel`. Kartu layanan tidak memuat kapasitas armada atau fasilitas yang belum diverifikasi. Konfirmasikan teks dan seluruh foto dengan perusahaan sebelum publikasi.

## Build dan jalankan produksi

```bash
yarn build
yarn start
```

Halaman utama, `robots.txt`, dan `sitemap.xml` dirender statis oleh Next.js. Integrasi katalog armada, formulir inquiry, dan data publik backend dapat ditambahkan kemudian melalui endpoint khusus tanpa membuka endpoint ERP internal.
