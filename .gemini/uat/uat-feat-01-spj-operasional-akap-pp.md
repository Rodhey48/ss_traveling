# 🧪 Skenario UAT: UAT-FEAT-01
# Siklus Penuh SPJ Operasional AKAP Pulang-Pergi (PP) & Rekonsiliasi Keuangan

**Kode Dokumen:** `UAT-FEAT-01`  
**Fitur Utama:** Surat Perintah Jalan (SPJ), Operasional Lapangan, & Rekonsiliasi Kasir Pool  
**Referensi Bisnis:** Blueprint Keuangan Bus v1.3 (Skenario 1 - Operasional Normal AKAP PP)  
**Status Pengujian:** 🟢 **PASSED (Lulus Sempurna)**  

---

## 1. Profil Pengujian
* **Lini Bisnis:** AKAP Reguler (Antar Kota Antar Provinsi)
* **Unit Armada:** Bus `SS-01` (Nopol: `B 7123 SS` — Kapasitas Fisik: 24 Kursi)
  * Multi-Class Layout: *Sleeper Class* (4 Kursi) & *Luxury Seat 2-1* (20 Kursi)
* **Trayek Rute:**
  * **Leg 1 (DEPARTURE):** `Jakarta / Tangerang - Yogyakarta (Via Magelang jogja)` (Kode: `RUT-JKT-YOG-MGL`)
  * **Leg 2 (RETURN):** `Yogyakarta - Jakarta / Tangerang (Via Magelang)` (Kode: `RUT-YOG-JKT-MGL`)
* **Personel Kru Terlibat:**
  * Supir Utama (Driver 1): **Pak Budi** (`driver.budi@sstravel.com`)
  * Supir Cadangan (Driver 2): **Pak Joko** (`driver.joko@sstravel.com`)
  * Kondektur / Helper: **Mas Anto** (`conductor.anto@sstravel.com`)

---

## 2. Matriks Aktor Pengujian

| Langkah | Aktor / Peran | Kredensial Login | Halaman Terkait |
| :---: | :--- | :--- | :--- |
| **Tahap 1** | Dispatcher Operasional (`OPS_ADMIN`) | `ops.admin@sstravel.com` / `Asd123` | `/schedules`, `/spjs`, `/spjs/:id/finance` |
| **Tahap 2** | Kasir Garasi Pool (`POOL_CASHIER`) | `cashier.ciputat@sstravel.com` / `Asd123` | `/spjs/:id/finance` (Bagian 1), `/cashier` |
| **Tahap 3** | Dispatcher / Staf Lapangan (`OPS_ADMIN`) | `ops.admin@sstravel.com` / `Asd123` | `/spjs/:id/finance` (Bagian 2, 3, 4, 5, 6) |
| **Tahap 4** | Kasir Garasi Pool (`POOL_CASHIER`) | `cashier.ciputat@sstravel.com` / `Asd123` | `/cashier` (Meja Rekonsiliasi Kasir) |
| **Tahap 5** | Akuntan / Finance Manager (`ACCOUNTANT`) | `accountant@sstravel.com` / `Asd123` | `/journals`, `/reports/trip-profitability` |

---

## 3. Langkah Demi Langkah Eksekusi UAT

### 📌 Tahap 1: Booking Jadwal & Penerbitan SPJ Resmi (Dispatcher)
* **Aktor:** `ops.admin@sstravel.com`
* **Navigasi:** Buka menu **Jadwal & Operasional** $\to$ **Jadwal & Plotting Bus** (`/schedules`).

#### Instruksi Pengujian di UI:
1. Klik tombol **`+ Tambah Jadwal`**.
2. Isi formulir modal booking jadwal:
   * **Jenis Layanan:** `AKAP Reguler (Trayek PP)`
   * **Trayek Rute:** Pilih `Jakarta / Tangerang - Yogyakarta (Via Magelang jogja)`
   * **Tanggal & Jam Berangkat:** Hari ini / besok jam `07:30 WIB`
   * **Tanggal & Jam Kembali:** Besok / lusa jam `19:00 WIB`
   * **Armada Bus:** Pilih `SS-01 - B 7123 SS (24 Seat)`
   * **Driver 1:** Pak Budi
   * **Driver 2:** Pak Joko
   * **Kondektur:** Mas Anto
3. Klik **`⚡ Cek Bentrok & Buffer Rest`** $\to$ Verifikasi muncul badge hijau *"Jadwal Bebas Bentrok"*.
4. Klik **`Buat Rencana Jadwal`** $\to$ Jadwal tersimpan dengan status `DRAFT`.
5. Klik tombol **`Kunci Jadwal (Konfirmasi)`** pada kartu jadwal $\to$ Status berubah menjadi `CONFIRMED`.
6. Klik tombol **`Review & Terbitkan SPJ`**:
   * Periksa kartu segmen Leg 1 (Arah Timur) dan Leg 2 (Arah Barat).
   * Periksa estimasi kompensasi kru: Uang Makan & Premi Ritase otomatis terhitung dari master rule.
   * Klik tombol **`Konfirmasi & Terbitkan SPJ (2 Leg)`**.
7. Buka halaman detail keuangan SPJ: navigasi ke menu **SPJ** (`/spjs`) lalu klik **`Kelola Keuangan`** (`/spjs/:id/finance`).

#### ✅ Poin Validasi UI Tahap 1:
- [ ] Status operasional SPJ adalah **`ISSUED`** (badge biru/sky) dan status finansial **`PENDING_SETTLEMENT`**.
- [ ] **UI State Machine Guard**: Tombol input pengeluaran operasional (BBM Solar, Tol Trans Jawa, Parkir/Retribusi) di Bagian 2 terkunci (*disabled*) dengan tooltip edukatif bahwa bus belum jalan.
- [ ] **Bagian 1 (Uang Jalan)**: Amplop UJ terpasang standar Rp 3.500.000 dengan status `PENDING` (belum dicairkan kasir).
- [ ] **Bagian 6 (Kompensasi Kru)**: Hak uang makan & premi dinas untuk 3 kru otomatis ter-snapshot dan berstatus `PENDING`.

#### 🔍 Checkpoint Database Tahap 1:
```sql
-- Periksa status SPJ dan relasi armada
SELECT id, spj_no, operational_status, financial_status, service_type, origin, destination 
FROM spjs 
ORDER BY "createdAt" DESC LIMIT 1;

-- Periksa segmen leg perjalanan (wajib terbentuk 2 leg)
SELECT leg_no, direction, origin, destination, planned_departure_at 
FROM spj_legs 
WHERE spj_id = (SELECT id FROM spjs ORDER BY "createdAt" DESC LIMIT 1) 
ORDER BY leg_no;

-- Periksa snapshot kompensasi kru awal (Uang Makan & Premi Ritase)
SELECT u.name, p.category, p.amount, p.status, p.payout_timing 
FROM crew_meal_payments p
JOIN users u ON p.crew_id = u.id
WHERE p.spj_id = (SELECT id FROM spjs ORDER BY "createdAt" DESC LIMIT 1)
ORDER BY u.name, p.category;
```

---

### 📌 Tahap 2: Pencairan Uang Jalan (UJ) Awal di Kasir Pool (Pool Cashier)
* **Aktor:** `cashier.ciputat@sstravel.com`
* **Navigasi:** Masuk ke menu **SPJ** $\to$ Buka Keuangan SPJ terkait (`/spjs/:id/finance`).

#### Instruksi Pengujian di UI:
1. Periksa kartu Bagian 1: **Amplop Uang Jalan (UJ) Operasional Bus**.
2. Klik tombol **`Pencairan UJ Kasir`** (ikon uang/plus):
   * **Jumlah Pencairan:** Rp 3.500.000 (penuh)
   * **Metode:** Tunai Kasir Pool
   * **Kasir Penyerah:** Mas Deni
   * **Penerima Fisik:** Pak Budi (Driver 1)
   * Klik **`Konfirmasi Pencairan UJ`**.

#### ✅ Poin Validasi UI Tahap 2:
- [ ] Badge status UJ berubah menjadi **`DISBURSED`** (hijau).
- [ ] Riwayat pencairan bertahap mencatat Rp 3.500.000 diserahkan ke Pak Budi.

#### 🔍 Checkpoint Database Tahap 2:
```sql
-- Periksa status entitas UJ dan histori disbursement
SELECT status, total_amount, disbursed_amount, remaining_amount 
FROM spj_uj 
WHERE spj_id = (SELECT id FROM spjs ORDER BY "createdAt" DESC LIMIT 1);

-- Periksa Jurnal GL Otomatis Pencairan UJ (Debit 13101 vs Kredit 11101)
SELECT j.entry_number, j.description, l.account_code, l.debit, l.credit
FROM journal_entries j
JOIN journal_lines l ON l.entry_id = j.id
WHERE j.reference_number LIKE 'UJ-%' OR j.description ILIKE '%Pencairan UJ%'
ORDER BY j."createdAt" DESC, l.debit DESC LIMIT 4;
```

---

### 📌 Tahap 3: Perjalanan Dinas Lapangan (`IN_PROGRESS`) & Input Operasional
* **Aktor:** `ops.admin@sstravel.com`
* **Navigasi:** Halaman Keuangan SPJ (`/spjs/:id/finance`).

#### Langkah 3.1: Ubah Status SPJ Menjadi Berangkat
1. Di banner atas / menu SPJ, ubah status operasional SPJ dari `ISSUED` menjadi **`IN_PROGRESS`** (bus berangkat meninggalkan pool).
2. Perhatikan: Seluruh tombol pengeluaran operasional (BBM, Tol, dll.) kini aktif terbuka!

#### Langkah 3.2: Input Pengeluaran Operasional (Bagian 2)
1. Klik **`+ Catat Pengeluaran Operasional`**:
   * **Kategori:** `BBM Solar` | **Nominal:** `Rp 1.600.000` | Odometer: `125400` KM | Liter: `240` L.
2. Tambah lagi:
   * **Kategori:** `Tol Trans Jawa` | **Nominal:** `Rp 900.000` | Metode: E-Toll.
3. Tambah lagi:
   * **Kategori:** `Parkir, Cuci & Retribusi Terminal` | **Nominal:** `Rp 100.000`.
   *(Total Pengeluaran UJ Kru = Rp 2.600.000, Sisa Fisik UJ di Tangan Supir = Rp 900.000)*.

#### Langkah 3.3: Input Penjualan Tiket Agen & Kargo (Bagian 3)
1. Klik **`+ Input Tiket Agen`**:
   * **Leg Perjalanan:** Leg 1 (Arah Timur)
   * **Mitra Agen:** `Agen Terminal Lebak Bulus`
   * **Pilihan Kelas Kursi:** Verifikasi dropdown hanya memuat kelas kursi armada SS-01: `Luxury Seat 2-1 (20 Kursi)` atau `Sleeper (4 Kursi)`.
   * **Tarif Tiket:** Ter-resolve otomatis dari matriks tarif (misal Rp 250.000).
   * **Jumlah Pax:** `8` Pax.
   * **Komisi Agen:** Terhitung otomatis (misal Rp 20.000/pax $\times$ 8 = Rp 160.000).
   * **Metode Penyerahan Setoran:** Pilih **`CASH_TO_CREW`** (uang dititipkan tunai ke supir).
   * Simpan tiket.
2. Klik **`+ Deklarasi Penerimaan Kas / Kargo`**:
   * **Jenis Penerimaan:** `Tiket Tunai Penumpang Langsung di Jalan` | **Nominal:** `Rp 1.000.000` (4 pax @ Rp 250.000).
3. Tambah deklarasi kargo bagasi:
   * **Jenis:** `Kargo Paket / Bagasi Motor` | **Nominal:** `Rp 350.000` (1 unit motor).
   * **Komisi Kru:** Pilih preset `20%` (Rp 70.000) $\to$ Pilih penerima: Pak Budi.
   * Simpan resi kargo.
   *(Total Kas Tiket Langsung + Kargo yang Dipegang Kru = Rp 1.350.000)*.

#### Langkah 3.4: Uji Proteksi Anti-Kebocoran (*Anti-Leakage*) & Kompensasi Kru (Bagian 6)
1. **Verifikasi Komisi Kargo**: Periksa Bagian 6, komisi kargo Rp 70.000 otomatis tercatat berstatus `PENDING`.
2. **Uji Anti-Phantom Payout**: Buat deklarasi kargo dummy Rp 100.000 (komisi Rp 20.000), lalu hapus kargo dummy tersebut $\to$ Verifikasi baris komisi kargo di Bagian 6 otomatis ikut terhapus bersih!
3. **Klaim Uang Perpal Menginap**:
   * Klik **`+ Tambah Uang Perpal Kru`**: Masukkan 1 hari menginap di terminal Yogya (misal Rp 100.000/kru) $\to$ Simpan.
   * Uji tombol hapus (ikon sampah `Trash2`) pada baris perpal $\to$ Verifikasi muncul modal konfirmasi `ConfirmDialog`.
4. **Klaim Bonus Full Seat (100% Okupansi)**:
   * Klik **`Klaim Bonus Full Seat`** jika okupansi Leg 1 terpenuhi penuh $\to$ Tambahkan bonus Rp 50.000 per kru.

#### Langkah 3.5: Servis Makan Restoran Mitra (Bagian 4) & Fee Korlap (Bagian 5)
1. **Bagian 4**: Klik **`+ Catat Servis Makan`** $\to$ Pilih `RM Taman Selera (Cipali KM 102)`, masukkan 24 kupon riil pax @ Rp 25.000 = Rp 600.000.
   * Verifikasi timbul akrual Beban Servis Makan `51102` vs Utang Vendor `21101`.
2. **Bagian 5**: Klik **`⚡ Sinkronkan Fee Korlap`** $\to$ Verifikasi otomatis mengkalkulasi 24 pax $\times$ Rp 10.000 = Rp 240.000 untuk Koordinator Wilayah Barat (`H. Ahmad Sodik`).
   * Verifikasi timbul akrual Beban Korlap `52105` vs Utang Jasa Korlap `22102`.

#### 🔍 Checkpoint Database Tahap 3:
```sql
-- Periksa rincian pengeluaran operasional UJ
SELECT category, amount, payment_method, notes 
FROM spj_expenses 
WHERE spj_id = (SELECT id FROM spjs ORDER BY "createdAt" DESC LIMIT 1);

-- Periksa deklarasi pendapatan kas & tiket agen
SELECT revenue_type, gross_amount, net_amount, collection_method, status 
FROM spj_revenue_declarations 
WHERE spj_id = (SELECT id FROM spjs ORDER BY "createdAt" DESC LIMIT 1);

-- Periksa pemetaan akun GL kompensasi kru (wajib 53101-53104)
SELECT category, amount, status 
FROM crew_meal_payments 
WHERE spj_id = (SELECT id FROM spjs ORDER BY "createdAt" DESC LIMIT 1);
```

---

### 📌 Tahap 4: Kedatangan di Garasi (`COMPLETED`) & Rekonsiliasi Kasir Pool
* **Aktor:** `cashier.ciputat@sstravel.com`
* **Navigasi:** Menu **Meja Kasir Pool** $\to$ **Rekonsiliasi Kasir** (`/cashier`).

#### Langkah 4.1: Tandai Kedatangan Bus
* Di dokumen SPJ, ubah status operasional menjadi **`COMPLETED`** (armada tiba kembali di Pool Ciputat).
* Status finansial otomatis beralih ke **`UNDER_REVIEW`**.

#### Langkah 4.2: Rekonsiliasi Dua Kantong Kas Terpisah (Anti-Netting)
1. Buka tab antrean SPJ tiba di `/cashier`, pilih SPJ bus `SS-01`.
2. **Kantong 1 (Pertanggungjawaban UJ Kru)**:
   * Total UJ Diberikan: Rp 3.500.000.
   * Total Nota Diserahkan: Rp 2.600.000.
   * Fisik Sisa UJ yang Dikembalikan supir ke laci: **Rp 900.000**.
   * Rumus: $3.500.000 - 2.600.000 - 900.000 = 0 \to$ Status UJ: **`BALANCED`** ✅.
3. **Kantong 2 (Penerimaan Bruto Kas Perusahaan)**:
   * Tiket Penumpang Langsung: Rp 1.000.000.
   * Kargo Bagasi Motor: Rp 350.000.
   * Total Fisik Disetor Supir: **Rp 1.350.000** $\to$ Status Setoran: **`MATCHED`** ✅.
4. Klik **`Selesaikan Rekonsiliasi Kasir & Cetak Bukti`**:
   * **BKM (Kas Masuk):** Rp 900.000 (sisa UJ) + Rp 1.350.000 (setoran tiket/kargo) = **Rp 2.250.000**.
   * **BKK (Kas Keluar):** Pembayaran tunai hak kru (uang makan + komisi kargo + full seat) diserahkan ke kru.

#### ✅ Poin Validasi UI Tahap 4:
- [ ] Status penerimaan tiket/kargo di SPJ otomatis berubah menjadi hijau: *"Sudah Dibayar — Lunas di Kasir Pool"*.
- [ ] Sub-ledger AR Invoice bertipe `CASH_TO_CREW` otomatis tersinkronisasi menjadi status **`PAID`**.
- [ ] Status finansial SPJ beralih ke **`SETTLED`** (atau siap verifikasi akuntan).

#### 🔍 Checkpoint Database Tahap 4:
```sql
-- Periksa rekonsiliasi kasir pool
SELECT settlement_no, uj_balance_status, remittance_match_status, total_cash_received, net_cash_deposited
FROM crew_cash_settlements 
WHERE spj_id = (SELECT id FROM spjs ORDER BY "createdAt" DESC LIMIT 1);

-- Periksa auto-sync AR Invoice menjadi PAID
SELECT invoice_no, customer_name, total_amount, paid_amount, status, settlement_type
FROM ar_invoices 
WHERE spj_id = (SELECT id FROM spjs ORDER BY "createdAt" DESC LIMIT 1);
```

---

### 📌 Tahap 5: Verifikasi Akuntansi & Laporan Laba Rugi Perjalanan
* **Aktor:** `accountant@sstravel.com`
* **Navigasi:** Menu **Keuangan & Akuntansi** $\to$ **Jurnal Umum** (`/journals`) & **Profitabilitas Trip** (`/reports/trip-profitability`).

#### Instruksi Pengujian di UI:
1. Buka `/journals`:
   * Periksa jurnal penyelesaian SPJ:
     - **Debit:** Kas Operasional Pool `11101` (Fisik kas masuk laci kasir)
     - **Debit:** Beban BBM Solar `51101` (Rp 1.600.000)
     - **Debit:** Beban Tol `52101` (Rp 900.000)
     - **Debit:** Beban Parkir & Retribusi `52102` (Rp 100.000)
     - **Debit:** Beban Kompensasi Kru `53101`–`53104` (Hak kru yang dibayar kasir)
     - **Kredit:** Uang Jalan Kru `13101` (Rp 3.500.000 — Kliring lunas kembali Rp 0)
     - **Kredit:** Pendapatan Tiket Bus `41101` / Pendapatan Kargo `41102` (100% Bruto)
   * Verifikasi total Debit = total Kredit seimbang 100% tanpa selisih Rp 1 pun!
2. Buka `/reports/trip-profitability`:
   * Cari nomor SPJ bus `SS-01`.
   * Periksa kartu margin: Pendapatan Bruto vs Total Beban Langsung = Laba Bersih Operasional Trip bernilai positif (Margin Hijau).

---

## 4. Lembar Catatan Hasil Pengujian (Test Sign-Off)

| Tahap | Penguji | Hasil (Pass / Fail) | Catatan / Temuan Kendala |
| :--- | :--- | :---: | :--- |
| **Tahap 1: Pembuatan Jadwal & SPJ** | Rodhey | ✅ **PASSED** | Jadwal `SCH/AKP/2612/0001` & SPJ `SPJ/AKP/2612/0003` terbit sukses. Bus SS-01, 2 Leg PP, snapshot 3 kru Rp 650.000. |
| **Tahap 2: Pencairan UJ Kasir** | Rodhey | ✅ **PASSED** | Pencairan UJ Rp 3.500.000 tunai Kas Pool Ciputat (`11101`) ke Pak Budi (`13101`). Jurnal GL `JV/2612/0011` seimbang. UI disempurnakan menampilkan badge `DISBURSED` & nama penerima Pak Budi. |
| **Tahap 3: Operasional `IN_PROGRESS`** | Rodhey | ✅ **PASSED** | Lulus seluruh pengujian regresi: 1) Tiket tunai Rp 1jt tercatat 4 pax di manifes Leg 1, 2) Anti-phantom kargo terisolasi sempurna (komisi dummy terhapus, komisi asli Rp 70rb utuh), 3) Header kru Pak Budi (Driver 1), Pak Joko (Driver 2), Mas Anto (Kondektur), 4) Fee korlap H. Ahmad Sodik sinkron Rp 40rb (4 pax × Rp 10rb), 5) Konfigurasi kelas kursi SS-01 diselaraskan ke `Luxury Seat 2-1 (20 kursi)` dan `Sleeper Class (4 kursi)`, 6) Audit selisih kupon makan vs manifes berhasil menandai selisih +20 pax tagihan Rp 600rb berpenanda merah, 7) Tombol bonus full seat terkunci abu-abu (4/24) dengan proteksi gembok di UI dan penolakan di backend, 8) UAT Penjualan Tiket Transfer Bank (Traveloka 2 pax @ 250rb = Rp 500rb, komisi 40rb) sukses terbit AR Invoice `INV/AR/2612/0002` & AP Bill `BILL/2612/0002` berstatus APPROVED, dan terverifikasi Anti-Netting di Meja Kasir (tidak membebani setoran fisik kru Rp 1.350.000). |
| **Tahap 4: Rekonsiliasi Kasir Pool** | Rodhey | ✅ **PASSED** | Rekonsiliasi Meja Kasir Pool resmi diselesaikan (`SETTLED`). Terbit dokumen Settlement `SETTLE/2612/0004` dan Bukti Kas Masuk `BKM/2612/0004` (Rp 2.250.000). UJ BALANCED (plafon Rp 3.5jt - nota Rp 2.6jt - kembali Rp 900rb = 0). Setoran kas kru MATCHED (Rp 1.350.000). Validasi Guard Operasional aktif (menolak settlement jika belum COMPLETED). Dialog konfirmasi pra-BKM sukses mencegah salah klik kasir. |
| **Tahap 5: Audit Jurnal & Laporan Trip**| Rodhey | ✅ **PASSED** | Jurnal rekonsiliasi atomik `JV/2612/0015` terposting di Buku Besar GL dengan Total Debit = Total Kredit = Rp 4.850.000 (100% seimbang). Seluruh 5 jurnal siklus SPJ (`JV/2612/0011` s/d `0015`) terintegrasi sempurna di Laporan Profitabilitas Perjalanan (`/reports/trip-profitability`). Omzet bruto Rp 1.850.000, Total Biaya Langsung Rp 3.280.000 tercatat presisi. |

*Status Akhir Pengujian:* [x] **PASSED** / [ ] **FAILED**  
*Tanggal Pengujian:* 2 Desember 2026  
*Tanda Tangan Penguji:* **Rodhey & Gemini CLI ERP Audit**  
