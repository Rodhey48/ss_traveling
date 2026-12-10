# 📋 Blueprint Proyek: ERP SS Travelink (PT SS Travelink Official)

## 1. Visi Proyek
Transformasi operasional manual (Excel/kertas) menjadi sistem ERP berbasis web yang terintegrasi, *auditable*, dan *scalable* untuk mengelola bisnis utama (Bus Pariwisata & AKAP) serta bisnis penunjang (Karoseri, Pom Bensin, Gudang) milik **PT SS Travelink Official**.

## 2. Arsitektur Sistem
*   **Pola Pengembangan:** Monorepo Workspace (Backend & Frontend).
*   **Gaya Arsitektur:** Monolithic Backend Architecture dengan Single-Entry General Ledger (Blueprint v1.3).
*   **Database Strategy:** PostgreSQL dengan TypeORM Data Mapper Pattern dan transaksi atomik.
*   **Komunikasi:** REST API standar dengan global prefix `/api/v1` dan Swagger Docs di `/api/v1/docs`.
*   **Auth & Security:** Triple-Lock Auth (JWT Access + Refresh Token di HttpOnly Cookie untuk Web dan Bearer Header untuk Mobile, Single Device Login / SDL, Stateless Device Fingerprinting `x-device-id`).
*   **Authorization:** Granular RBAC (Roles + Nested Set, Menus Adjacency Tree, Custom Permissions Actions JSONB).

## 3. Tech Stack (Teknologi)
*   **Backend (`ss-travel-backend`):** NestJS v10, TypeORM, PostgreSQL, class-validator, decimal.js (`MoneyHelper`).
*   **Frontend (`ss-travel-frontend`):** React 19, Vite, Tailwind CSS v4, Shadcn UI, TanStack Query, Axios, Lucide Icons.
*   **Package Manager:** Yarn (`yarn.lock` strictly enforced).

## 4. Struktur Modul ERP Inti (Telah Selesai & Teruji 100%)
1.  **Identity, Auth & RBAC:** Single Device Login, Hierarki Menu Dinamis, Matriks Hak Akses Peran, Audit Trail.
2.  **Master Organisasi & Armada:** Multi-Entitas, 5 Cost Center, Kelas Kursi (`seat_classes`), Galeri Multi-Image Bus, CRM Leads.
3.  **Master Aturan Bisnis & Tarif:** Dynamic Pricing Musiman/Tuslah, Mitra Agen Terminal & OTA, Komisi Berjenjang, Rate Kru Snapshot, RM Mitra & Korlap.
4.  **Accounting Core Engine & Jurnal:** Single entry posting atomik, proteksi idempotensi, Buku Jurnal GL, Reversal abadi, 11 Preset Jurnal Memorial.
5.  **Perencanaan Jadwal & Operasional SPJ:** Validasi anti-bentrok armada/kru, buffer istirahat 3 jam, Gantt Chart, Dokumen SPJ resmi, Emergency Breakdown rollover, dan proteksi mutlak Read-Only jadwal yang ber-SPJ aktif.
6.  **Keuangan SPJ Full-Page (`/spjs/:id/finance`):** Amplop UJ, biaya solar/odometer & tol, tiket agen 100% bruto, tiket tunai, komisi kargo dinamis, uang perpal kru (`53101`), bonus full seat 100% (`53103`), early payout transfer bank, UI State Machine alur operasional per fase dinas, serta penegakan Separation of Duties (SoD) dengan RBAC OR Logic.
7.  **Meja Kasir Pool (`/cashier`):** Rekonsiliasi Dua Kantong Kas Kru (Anti-Netting), Musyawarah Lapis 1 vs Investigasi FM Lapis 2, Dispensasi Perusahaan (`58101`) vs Klaim Kru (`12901`), Kemerdekaan Tutup Buku unblocked via akun `11999`, Voucher BKM/BKK.
8.  **Utang (AP) & Piutang (AR):** Servis makan restoran berkala anti-double bill, tagihan vendor bengkel/derek, DP wisata 30% (`24101`), pelunasan invoice wisata 70% (`12101`), Bukti Bayar AP & Kwitansi Terima AR.
9.  **Kas Kecil Pool (`/petty-cash`) & Treasury (`/treasury`):** 8 preset SOP pengeluaran non-SPJ garasi, mutasi dropping antar-rekening ber-approval Maker-Checker, rekening koran digital GL.
10. **Layanan Gelondongan Mitra:** Uang koordinasi lapangan per leg (`/finance/coordination-fees`) dan servis makan restoran gelondongan (`/finance/restaurant-settlements`) dengan bulk bank transfer dan generator pesan WhatsApp.
11. **Laporan & Tutup Buku:** Trip Profitability dual-view (Per Bus vs Per Kelompok Perjalanan Skenario 3), General Ledger 4-Tab (GL, Neraca Saldo, Laba Rugi Komprehensif, Neraca Keuangan), Meja Tutup Buku Bulanan 6-point audit checklist.
12. **Template Transaksi Dinamis & Guardrails Dimensi (`/finance/transaction-templates`):** Engine template transaksi untuk AP, AR, dan Kas Kecil dengan seeding 16 template standar operasional bus, penegakan dimensi akuntansi wajib (`vehicleId`, `tripId`, `costCenterId`, `recipient/vendor`), auto-populate COA, dan integrasi modal input.

---

## 5. Status Verifikasi Kualitas
*   **Backend Unit Tests:** 38 Test Suites, 312 Tests Passing 100%.
*   **Backend E2E Tests:** 6 Test Suites, 44 Tests Passing 100%.
*   **Backend Build:** `yarn build` NestJS sukses 100%.
*   **Frontend Build:** `yarn build` Vite React sukses 100% (0 errors, 0 warnings).

---

## 6. Langkah Eksekusi Berikutnya (Next Steps)
1.  **Pengujian User / QA Terhadap Modul Template Transaksi**: Verifikasi penginputan tagihan AP, faktur AR, dan Kas Kecil menggunakan template dinamis di browser.
2.  **Formula Parser Service**: Evaluasi parser rumus/formula matematika dinamis pada template transaksi untuk kalkulasi variabel nominal otomatis.
3.  **Simulasi End-to-End Lanjutan**: Pengujian komprehensif skenario lanjutan operasional bus & pelaporan akuntansi.

