# 🧪 Skenario UAT: UAT-FEAT-03
# Anomali AKAP: Emergency Breakdown di Tol, Penggantian Armada & Estafet Rollover UJ

**Kode Dokumen:** `UAT-FEAT-03`  
**Fitur Utama:** Emergency Breakdown Bus, Pergantian Armada Lapangan (`parent_spj_id`), Estafet Rollover Sisa UJ, Pembebanan Derek/Bengkel ke Bus Rusak, Rekonsiliasi Kasir Ganda, & Audit Margin Multi-Dimensi (Per Bus vs Per Kelompok Perjalanan)  
**Referensi Bisnis:** Blueprint Keuangan Bus v1.3 (Bab 7.2, Bab 9.1; Skenario 3; Addendum v1.1, v1.2, v1.10)  
**Status Pengujian:** 🟡 **IN PROGRESS (Siap Diuji)**  

---

## 1. Profil Pengujian & Narasi Bisnis
* **Lini Bisnis:** AKAP Reguler Keberangkatan (Leg 1: Pool Ciputat $\to$ Terminal Giwangan Yogyakarta)
* **Kasus Darurat:** Armada awal Bus `SS-08` mengalami kerusakan teknis fatal (radiator pecah & overheat mesin) di KM 214 Tol Cipali saat mengangkut 24 penumpang.
* **Armada Terlibat:**
  1. **Armada Asal (Mogok):** Bus `SS-08` (Nopol: `B 7890 SS`, Big Bus 24 Pax — 4 Sleeper & 20 Luxury 2-1)
  2. **Armada Pengganti (Storing):** Bus `SS-10` (Nopol: `B 7012 SS`, Big Bus 28 Pax — Executive 2-2)
* **Personel Kru Terlibat:**
  * Supir Utama (Driver 1): **Pak Agus Riyadi** (`driver.agus@sstravel.com`)
  * Supir Cadangan (Driver 2): **Pak Slamet** (`driver.slamet@sstravel.com`)
  * Kondektur / Helper: **Mas Bayu** (`conductor.bayu@sstravel.com`)
  * Mekanik / Driver Storing Garasi: **Mas Eko** (`superadmin@sstravel.com` / Staf Garasi)
* **Karakteristik Penumpang & Kargo (Manifes 24 Pax — 100% Okupansi Awal):**
  * Tiket Online OTA (RedBus/Traveloka): 12 Pax @ Rp 250.000 = Rp 3.000.000 (Piutang AR OTA `12102`)
  * Tiket Agen Offline Terminal: 8 Pax @ Rp 250.000 = Rp 2.000.000 (Piutang Agen Offline `12101`)
  * Tiket Tunai Langsung Dipegang Kru: 4 Pax @ Rp 250.000 = Rp 1.000.000 (Kas tunai dipegang kru)
  * Kargo Bagasi Motor (`CARGO_MOTORCYCLE`): 1 Unit = Rp 350.000 (Kas tunai dipegang kru; komisi kru 20% = Rp 70.000)
  * **Total Omzet Bruto Muatan:** **Rp 6.350.000**
  * **Uang Tunai Perusahaan di Tangan Kru:** Rp 1.000.000 + Rp 350.000 = **Rp 1.350.000**

---

## 2. Matriks Aktor Pengujian

| Langkah | Aktor / Peran | Kredensial Login | Halaman Terkait |
| :---: | :--- | :--- | :--- |
| **Tahap 1 s.d. 3** | Dispatcher & Kasir Pool | `ops.admin@sstravel.com` / `cashier.ciputat@sstravel.com` | `/schedules`, `/spjs`, `/spjs/:id/finance` |
| **Tahap 4** | Dispatcher Operasional | `ops.admin@sstravel.com` / `Asd123` | `/spjs` (Modal Emergency Replace Bus) |
| **Tahap 5** | Kasir / Finance Lapangan | `ops.admin@sstravel.com` / `superadmin@sstravel.com` | `/spjs/:id/finance` (Bagian 1: Rollover UJ) |
| **Tahap 6** | Finance Kas Kecil & AP | `superadmin@sstravel.com` / `accountant@sstravel.com` | `/petty-cash` & `/ap-invoices` |
| **Tahap 7** | Staf Operasional Lapangan | `ops.admin@sstravel.com` / `superadmin@sstravel.com` | `/spjs/:id/finance` (Bus SS-10) |
| **Tahap 8** | Kasir Garasi Pool | `cashier.ciputat@sstravel.com` / `Asd123` | `/cashier` (Meja Rekonsiliasi Kasir) |
| **Tahap 9** | Finance Manager / Direksi | `finance.manager@sstravel.com` / `Asd123` | `/reports/trip-profitability` & `/reports/general-ledger` |

---

## 3. Langkah Demi Langkah Eksekusi UAT

### 📌 Tahap 1: Booking Jadwal & Penerbitan SPJ Awal Bus SS-08
* **Aktor:** `ops.admin@sstravel.com`
* **Navigasi:** Buka menu **Jadwal & Operasional** $\to$ **Jadwal & Plotting Bus** (`/schedules`).

#### Instruksi Pengujian di UI:
1. Klik tombol **`+ Tambah Jadwal`**.
2. Isi formulir modal jadwal keberangkatan AKAP:
   * **Jenis Layanan:** `AKAP Reguler (Trayek PP)`
   * **Trayek Rute:** `Jakarta / Tangerang - Yogyakarta (Via Magelang jogja)`
   * **Tanggal & Jam Berangkat:** `2026-12-08 07:30 WIB`
   * **Tanggal & Jam Kembali:** `2026-12-09 19:00 WIB`
   * **Armada Bus:** Pilih **SS-08 - B 7890 SS (24 Seat)**
   * **Driver 1:** Pak Agus Riyadi
   * **Driver 2:** Pak Slamet
   * **Kondektur:** Mas Bayu
3. Klik **`⚡ Cek Bentrok & Buffer Rest`** $\to$ Status bebas bentrok.
4. Klik **`Buat Rencana Jadwal`** $\to$ Klik **`Kunci Jadwal (Konfirmasi)`** $\to$ Status `CONFIRMED`.
5. Klik **`Review & Terbitkan SPJ`** $\to$ Klik **`Konfirmasi & Terbitkan SPJ (2 Leg)`**.
6. Buka **SPJ** (`/spjs`) dan catat nomor SPJ asal (misal: `SPJ/AKP/2612/0017`).

---

### 📌 Tahap 2: Pencairan UJ Awal Rp 3.500.000 & Keberangkatan Bus SS-08
* **Aktor:** `cashier.ciputat@sstravel.com` (Kasir Pool) / `ops.admin@sstravel.com`
* **Navigasi:** Buka `/spjs/:id/finance` untuk SPJ `SS-08`.

#### Instruksi Pengujian di UI:
1. Pada Bagian 1 (**Amplop Uang Jalan**), klik tombol **`[Cairkan UJ]`**.
2. Masukkan nominal: **Rp 3.500.000**.
3. Pilih metode: **Tunai (Kas Operasional Pool Ciputat)**.
4. Penerima Fisik: **Pak Agus Riyadi**. Ref: `BKK-UJ-SS08-01`.
5. Klik **`[Konfirmasi Pencairan UJ]`**.
   * Jurnal Terposting: `(Debit) 13101 UJ Rp 3.500.000` vs `(Kredit) 11101 Kas Pool Rp 3.500.000`.
6. Klik banner atas **`[⚡ Berangkatkan Bus (Mulai Perjalanan)]`** $\to$ Status operasional berubah menjadi **`IN_PROGRESS`**.

---

### 📌 Tahap 3: Pengeluaran Operasional Bus SS-08 Sebelum Mogok
* **Aktor:** `ops.admin@sstravel.com` / `cashier.ciputat@sstravel.com`
* **Navigasi:** `/spjs/:id/finance` (SPJ `SS-08`), Bagian 2 (**Pengeluaran Operasional**).

#### Instruksi Pengujian di UI:
1. **Input Nota BBM Solar Awal:**
   * Klik **`[+ Catat Pengeluaran Nota]`**.
   * Kategori: **Bahan Bakar Minyak (Solar Bus)** (`FUEL`).
   * Nominal: **Rp 1.100.000**.
   * Liter Solar: `162 Liter`, Odometer: `124500 KM`.
   * Sumber Dana: **Uang Jalan Kru (UJ)**.
   * Catatan: `Solar full tank Rest Area KM 57 Tol Japek`.
   * Klik Simpan $\to$ Klik **`[Verifikasi & Setujui]`**.
2. **Input Nota Tol Awal:**
   * Klik **`[+ Catat Pengeluaran Nota]`**.
   * Kategori: **Tol Trans Jawa** (`TOLL`).
   * Nominal: **Rp 400.000**.
   * Sumber Dana: **Uang Jalan Kru (UJ)**.
   * Catatan: `Top-up E-Toll Gerbang Tol Cikampek Utama s.d. Palimanan`.
   * Klik Simpan $\to$ Klik **`[Verifikasi & Setujui]`**.

#### ✅ Poin Validasi UI Tahap 3:
- [ ] Total UJ Dicairkan: `Rp 3.500.000`.
- [ ] Total Terpakai: `Rp 1.500.000` (BBM Rp 1.1jt + Tol Rp 400rb).
- [ ] Sisa Saldo UJ di Tangan Supir: **Rp 2.000.000** (Badge biru).

---

### 📌 Tahap 4: Insiden Mogok di KM 214 & Eksekusi Penggantian Armada (Bus SS-10)
* **Aktor:** `ops.admin@sstravel.com` (Dispatcher Operasional)
* **Navigasi:** Buka menu **SPJ** (`/spjs`).

#### Instruksi Pengujian di UI:
1. Cari baris SPJ Bus `SS-08` di tabel SPJ.
2. Klik ikon menu aksi titik tiga `[...]` pada baris tersebut, pilih **`🚨 Penggantian Armada (Breakdown)`**.
   *(Atau buka modal detail SPJ dan klik tombol emergency breakdown)*.
3. Pada modal **Emergency Breakdown: Penggantian Armada di Tol (Skenario 3)**:
   * **Pilih Armada Pengganti (Storing):** Pilih **`SS-10 - B 7012 SS (28 Seat - Executive)`**.
   * **Lokasi Kerusakan:** `KM 214 Tol Cipali` (Default terisi).
   * **Catatan Insiden:** `Radiator pecah dan overheat mesin` (Default terisi).
   * **Jumlah Penumpang Dialihkan:** `24 Pax`.
   * **Lanjutkan dengan Kru yang Sama:** Pastikan tercentang `[✓]`.
4. Klik tombol **`[⚡ Eksekusi Penggantian Armada]`**.

#### ✅ Poin Validasi UI Tahap 4:
- [ ] Muncul toast sukses: *"SPJ Pengganti 'SPJ/AKP/...' berhasil diterbitkan dengan armada 'SS-10'"*.
- [ ] Pada daftar SPJ:
  * SPJ Lama Bus `SS-08`: Status operasional otomatis **`COMPLETED`** dan status finansial **`UNDER_REVIEW`**. Terdapat catatan `[Breakdown di KM 214 Tol Cipali: Radiator pecah dan overheat mesin. Digantikan oleh SS-10]`.
  * SPJ Baru Bus `SS-10`: Terbit dengan status operasional **`IN_PROGRESS`** dan finansial **`PENDING_SETTLEMENT`**, memiliki badge **`PENGGANTI (STORING)`**, dan tertaut `parent_spj_id`.

---

### 📌 Tahap 5: Estafet Rollover Sisa Fisik UJ (Rp 2.000.000) dari SS-08 ke SS-10
* **Aktor:** `cashier.ciputat@sstravel.com` / `ops.admin@sstravel.com`
* **Navigasi:** Buka `/spjs/:id/finance` untuk SPJ Lama Bus `SS-08`.

#### Instruksi Pengujian di UI:
1. Pada Bagian 1 (**Amplop Uang Jalan**), perhatikan Sisa Saldo: **Rp 2.000.000**.
2. Klik tombol merah/outline **`[⇄ Estafet Rollover]`**.
3. Pada modal dialog **Estafet Rollover UJ (Skenario 3 Breakdown)**:
   * **Pilih SPJ Armada Pengganti:** Pilih SPJ baru Bus **SS-10** yang baru saja diterbitkan di Tahap 4.
   * **Nominal Sisa UJ Diestafetkan:** Masukkan **`2000000`** (Rp 2.000.000).
   * **Keterangan / Berita Acara:** `Handover sisa fisik UJ di KM 214 Tol Cipali ke Bus Pengganti SS-10`.
4. Klik **`[Konfirmasi Estafet UJ]`**.

#### ✅ Poin Validasi UI Tahap 5:
- [ ] Muncul toast sukses: *"Sisa saldo UJ berhasil diestafetkan ke SPJ armada pengganti!"*.
- [ ] **Pada SPJ Lama Bus SS-08:**
  * Pengembalian Fisik bertambah: `Rp 2.000.000` (Ref: `ROLLOVER-TO-SPJ/AKP/...`).
  * Sisa Saldo UJ menjadi **Rp 0**! Badge berubah menjadi **`BALANCED (Selesai Kasir)`** ber-badge biru.
- [ ] **Buka SPJ Baru Bus SS-10 (`/spjs/:id/finance`):**
  * Pada Bagian 1, otomatis tercatat penerimaan UJ masuk: **Rp 2.000.000** ber-metode `ROLLOVER` (Ref: `ROLLOVER-FROM-SPJ/AKP/...`).
  * Status UJ Bus SS-10 langsung **`DISBURSED (Tercairkan)`** dengan saldo awal **Rp 2.000.000** tanpa perlu kasir garasi mengeluarkan uang fisik baru!

---

### 📌 Tahap 6: Biaya Derek Tol & Servis Radiator Bengkel Cirebon (Beban Bus Rusak SS-08)
* **Aktor:** `superadmin@sstravel.com` / `accountant@sstravel.com`

#### Sub-Tahap 6A: Biaya Derek Resmi Tol Jasamarga Rp 1.500.000 (Kas Kecil Pool)
1. Buka menu **Kas & Bank** $\to$ **Kas Kecil Pool** (`/petty-cash`).
2. Klik **`[+ Catat Pengeluaran BKK]`**.
3. Isi formulir BKK Kas Kecil:
   * Kategori: Pilih preset **`Derek & Emergency Tol (55101)`**.
   * Akun Beban: Terisi otomatis **`55101 Beban Perawatan, Perbaikan, & Derek Armada`**.
   * Nominal: **Rp 1.500.000**.
   * Penerima: `Derek Resmi Jasamarga Tol Cipali`.
   * **Pilih Armada Bus Terkait:** Pilih **`SS-08 - B 7890 SS`** *(Kunci: Beban dialokasikan ke aset bus yang rusak!)*.
   * Keterangan: `Biaya derek resmi tol KM 214 ke gerbang tol Cirebon Barat pasca radiator pecah`.
4. Klik **`[Simpan Pengeluaran BKK]`** $\to$ Klik tombol **`[Verifikasi & Posting GL]`**.
   * Jurnal Terposting: `(Debit) 55101 Beban Derek Rp 1.500.000 (Dimensi: SS-08)` vs `(Kredit) 11103 Kas Kecil Pool Rp 1.500.000`.

#### Sub-Tahap 6B: Tagihan Servis Radiator Bengkel Cirebon Rp 2.500.000 (AP Invoices Tempo)
1. Buka menu **Utang Vendor (AP)** $\to$ **Tagihan Masuk (AP)** (`/ap-invoices`).
2. Klik **`[+ Buat Tagihan Vendor]`**.
3. Isi formulir tagihan AP:
   * **Kategori Tagihan:** `Bengkel & Servis Armada (WORKSHOP)`
   * **Nama Vendor:** `Cirebon Diesel Motor` (atau buat vendor mitra)
   * **No. Faktur Vendor:** `INV-CDM-2612-0042`
   * **Tanggal Jatuh Tempo:** `2026-12-25`
   * **Armada Bus:** Pilih **`SS-08 - B 7890 SS`**
   * **Item Tagihan:**
     * Keterangan: `Servis radiator bocor, las kisi alumunium & kuras coolant bus SS-08`
     * Akun Beban: **`55101 Beban Perawatan, Perbaikan, & Derek Armada`**
     * Jumlah / Nominal: **Rp 2.500.000**
4. Klik **`[Simpan Tagihan AP]`** $\to$ Verifikasi invoice berstatus `APPROVED` / `POSTED`.
   * Jurnal Terposting: `(Debit) 55101 Beban Servis Rp 2.500.000 (Dimensi: SS-08)` vs `(Kredit) 21102 Utang Vendor Suku Cadang Rp 2.500.000`.

---

### 📌 Tahap 7: Perjalanan Lanjutan Bus SS-10, Pengeluaran & Manifes Pendapatan
* **Aktor:** `ops.admin@sstravel.com` / `cashier.ciputat@sstravel.com`
* **Navigasi:** Buka `/spjs/:id/finance` untuk SPJ Pengganti Bus `SS-10`.

#### Sub-Tahap 7A: Pengeluaran Riil Lanjutan Bus SS-10 (dari Modal UJ Rp 2.000.000)
1. **Top-up E-Toll Lanjutan (Tol Kanci s.d. Bawen):**
   * Klik **`[+ Catat Pengeluaran Nota]`** $\to$ Kategori: `TOLL`, Nominal: **Rp 500.000**, Sumber: `UJ`, Verifikasi.
2. **BBM Solar Lanjutan (Rest Area Batang/Semarang):**
   * Klik **`[+ Catat Pengeluaran Nota]`** $\to$ Kategori: `FUEL`, Nominal: **Rp 600.000** (88 Liter), Sumber: `UJ`, Verifikasi.
3. **Parkir & Retribusi Terminal Giwangan:**
   * Klik **`[+ Catat Pengeluaran Nota]`** $\to$ Kategori: `PARKING`, Nominal: **Rp 50.000**, Sumber: `UJ`, Verifikasi.

*Rekap Pengeluaran SS-10:* Rp 500.000 + Rp 600.000 + Rp 50.000 = **Rp 1.150.000**.  
*Sisa Fisik UJ di Tangan Kru:* Rp 2.000.000 - Rp 1.150.000 = **Rp 850.000** *(Wajib kembali ke kasir pool)*.

#### Sub-Tahap 7B: Deklarasi Manifes Pendapatan Sah pada Bus SS-10
1. **Tiket Tunai Kru (4 Pax @ Rp 250.000 = Rp 1.000.000):**
   * Di Bagian 3, klik **`[+ Catat Penerimaan Tambahan]`** $\to$ Tipe: `TICKET_CASH`, Nominal: **Rp 1.000.000**, Tiket: `4`, Settlement: `CASH_TO_CREW`, Simpan.
2. **Kargo Motor (1 Unit = Rp 350.000, Komisi Kru 20% = Rp 70.000):**
   * Di Bagian 3, klik **`[+ Catat Penerimaan Tambahan]`** $\to$ Tipe: `CARGO_MOTORCYCLE`, Nominal: **Rp 350.000**, Settlement: `CASH_TO_CREW`, Komisi Kru: `Rp 70.000`, Simpan.
3. **Tiket Online OTA RedBus/Traveloka (12 Pax @ Rp 250.000 = Rp 3.000.000):**
   * Di Bagian 3, klik **`[+ Catat Penjualan Tiket Agen]`** $\to$ Pilih OTA RedBus, 12 Pax @ 250rb = **Rp 3.000.000**, Settlement: `TRANSFER_TO_OFFICE` (AR OTA), Simpan.
4. **Tiket Agen Offline Terminal (8 Pax @ Rp 250.000 = Rp 2.000.000):**
   * Di Bagian 3, klik **`[+ Catat Penjualan Tiket Agen]`** $\to$ Pilih Agen Loket, 8 Pax @ 250rb = **Rp 2.000.000**, Settlement: `INVOICE_BILLING` (Piutang Agen), Simpan.

*Total Omzet Muatan Diakui 1x Sah di Bus SS-10:* **Rp 6.350.000**.  
*Fisik Kas Perusahaan di Tangan Kru:* Rp 1.000.000 + Rp 350.000 = **Rp 1.350.000**.

#### Sub-Tahap 7C: Koordinasi Lapangan & Penyelesaian Operasional SS-10
1. Di Bagian 5 (**Beban Koordinasi Lapangan**), klik **`[⚡ Sinkronkan Uang Koordinasi]`** $\to$ Terbentuk akrual fee korlap Barat 24 Pax @ Rp 10.000 = **Rp 240.000**.
2. Di Bagian 6 (**Hak Kompensasi Kru**), klik **`[⚡ Sinkronkan Hak Kompensasi]`** $\to$ Muncul Uang Makan Kru Leg 1 Rp 200.000, Premi Ritase Rp 325.000, dan Komisi Kargo Rp 70.000.
3. Tambahkan Bonus Full Seat (24 Pax): Klik **`[+ Klaim Bonus Full Seat]`** $\to$ 24 Pax (100% okupansi) = **Rp 150.000**.
4. Klik tombol atas **`[✓ Tandai Selesai Operasional]`** $\to$ Status operasional Bus `SS-10` resmi **`COMPLETED`**.

---

### 📌 Tahap 8: Rekonsiliasi Kasir Pool di Garasi (Anti-Netting)
* **Aktor:** `cashier.ciputat@sstravel.com` (Kasir Pool)
* **Navigasi:** Buka menu **Kasir Pool** (`/cashier`).

#### Sub-Tahap 8A: Rekonsiliasi & Penutupan SPJ Lama Bus SS-08
1. Pada antrean SPJ kepulangan, pilih SPJ Bus **SS-08** (Status: `UNDER_REVIEW`).
2. Klik **`[⚡ Rekonsiliasi & Settlement]`**.
3. Verifikasi kondisi Dua Kantong:
   * **Kantong 1 (UJ):** Dicairkan Rp 3.500.000, Nota Rp 1.500.000, Rollover Kembali Rp 2.000.000 $\to$ Saldo: **Rp 0 (BALANCED)**!
   * **Kantong 2 (Penerimaan):** Rp 0 (Semua muatan dialihkan ke SS-10) $\to$ Status: **MATCHED**!
   * **Fisik Masuk Laci Kasir:** Rp 0 (karena dana sisa UJ telah dialihkan di tol via rollover).
4. Klik tombol **`[✓ Verifikasi & Posting Rekonsiliasi SPJ]`**.
   * SPJ `SS-08` resmi berstatus **`SETTLED`**!
   * Jurnal Terposting:
     * `(Debit) 51101 Beban BBM Rp 1.100.000 (SS-08)`
     * `(Debit) 52101 Beban Tol Rp 400.000 (SS-08)`
     * `(Debit) 13101 UJ Kru Rp 2.000.000 (Alokasi Rollover ke SS-10)`
     * `(Kredit) 13101 UJ Kru Rp 3.500.000 (Tutup UJ Awal SS-08)`
     * *Status: Invariant Seimbang Rp 3.500.000 = Rp 3.500.000 (BALANCED)* ✅.

#### Sub-Tahap 8B: Rekonsiliasi SPJ Pengganti Bus SS-10
1. Pada antrean kasir pool, pilih SPJ Bus **SS-10** (Status: `PENDING_SETTLEMENT`).
2. Klik **`[⚡ Rekonsiliasi & Settlement]`**.
3. Verifikasi kondisi Dua Kantong:
   * **Kantong 1 (UJ):** Plafon Modal Rp 2.000.000, Nota Diserahkan Rp 1.150.000, Target Sisa Fisik Kembali: **Rp 850.000**.
     * Pada input formulir pengembalian fisik UJ, masukkan **`850000`** (atau klik tombol **`[Pas]`**).
     * Saldo UJ menjadi **Rp 0 (BALANCED)**!
   * **Kantong 2 (Setoran Kas Bruto Perusahaan):**
     * Target setoran: Tiket Tunai Rp 1.000.000 + Kargo Motor Rp 350.000 = **Rp 1.350.000**.
     * Pada formulir setoran, klik **`[Setor Penuh]`** $\to$ Setor Rp 1.350.000 $\to$ Status: **MATCHED**!
   * **Ringkasan Laci Kasir:**
     * Total Fisik Kas Masuk (BKM): Rp 850.000 + Rp 1.350.000 = **Rp 2.200.000**.
     * Centang opsi: **`[✓] Kasir Membayar Tunai Hak Kru di Pool (BKK)`** $\to$ Uang Makan Rp 200.000 + Bonus Full Seat Rp 150.000 + Komisi Kargo Rp 70.000 = **Rp 420.000**.
     * Net Kas Bertambah di Pool: **Rp 1.780.000**.
4. Klik tombol **`[✓ Verifikasi & Posting Rekonsiliasi SPJ]`**.
   * SPJ `SS-10` resmi berstatus **`SETTLED`**!
   * Menerbitkan nomor bukti kas **`BKM/2612/...`** dan **`BKK/2612/...`**.
   * Jurnal Terposting Seimbang: Total Debit **Rp 8.915.000** = Total Kredit **Rp 8.915.000** (BALANCED) ✅.

---

### 📌 Tahap 9: Verifikasi Jurnal GL & Audit Laporan Margin Multi-Dimensi
* **Aktor:** `finance.manager@sstravel.com` / `accountant@sstravel.com`
* **Navigasi:** Buka menu **Laporan Finansial** $\to$ **Profitabilitas Trip** (`/reports/trip-profitability`).

#### Instruksi Pengujian di UI:
1. **Audit Sudut Pandang Per Armada Bus (`viewMode = BY_BUS`):**
   * Pada toolbar, pastikan toggle sudut pandang memilih **`Per Bus`**.
   * Periksa baris **Bus SS-08 (Bus Rusak)**:
     * Pendapatan: **Rp 0**.
     * Beban Langsung: BBM (1.1jt) + Tol (400rb) + Derek Kas Kecil (1.5jt) + Servis Radiator AP (2.5jt) = **Rp 5.500.000**.
     * Margin: **-Rp 5.500.000 (DEFISIT)** *(Tercatat transparan pada riwayat pemeliharaan aset SS-08!)*.
   * Periksa baris **Bus SS-10 (Bus Pengganti)**:
     * Pendapatan: **Rp 6.350.000**.
     * Beban Langsung: BBM (600k) + Tol (500k) + Parkir (50k) + Hak Kru (870k) + Korlap (240k) = **Rp 2.720.000**.
     * Margin Kontribusi: **+Rp 3.630.000 (Margin 57,17%)**.

2. **Audit Sudut Pandang Per Kelompok Perjalanan (`viewMode = BY_JOURNEY_GROUP`):**
   * Klik tombol toggle **`Per Kelompok Perjalanan`**.
   * Periksa baris perjalanan konsolidasi (ditandai badge **`SPJ Konsolidasi Breakdown`**):
     * Total Omzet Perjalanan: **Rp 6.350.000** (Diakui persis 1 kali, anti-double revenue!).
     * Beban Langsung Operasional Normal: BBM (1.7jt) + Tol (900rb) + Parkir (50rb) + Kru (870rb) + Korlap (240rb) = **Rp 4.220.000**.
     * **Trip Operating Margin Normal:** **+Rp 2.130.000 (Margin 33,54%)**!
     * Beban Insidental Kerusakan Derek & Bengkel: **(Rp 4.000.000)**.
     * **Hasil Bersih Perjalanan Pasca-Insiden (Total Beban Rp 8.220.000):** **-Rp 1.870.000 (-29,45%)**.
   * Klik tombol **`[Detail & Audit]`** pada baris perjalanan konsolidasi $\to$ Buka modal audit $\to$ Verifikasi kedua armada bus (`SS-08` & `SS-10`) tertaut harmonis dalam 1 pohon perjalanan ekonomi!
   * Di tab **Buku Pembukuan**, pastikan ringkasan **Margin Bersih (Biaya Kru Sudah Termasuk)** menampilkan **-Rp 1.870.000** tanpa pengurangan ganda hak kru.

---

## 4. Query Verifikasi Database PostgreSQL

Eksekusi kueri SQL berikut untuk memvalidasi integritas data:

```sql
-- 1. Verifikasi penautan parent_spj_id dan status ganda kedua SPJ
SELECT id, spj_no, parent_spj_id, vehicle_id, operational_status, financial_status, notes 
FROM spjs 
WHERE spj_no LIKE 'SPJ/AKP/2612/%' 
ORDER BY "createdAt" DESC LIMIT 2;

-- 2. Verifikasi estafet rollover pada tabel spj_ujs
SELECT id, spj_id, rollover_from_spj_id, rollover_to_spj_id, total_disbursed, total_spent, total_returned, balance, status 
FROM spj_ujs 
WHERE spj_id IN (SELECT id FROM spjs ORDER BY "createdAt" DESC LIMIT 2);

-- 3. Verifikasi transaksi pengembalian rollover dan disbursement rollover_in
SELECT id, spj_uj_id, amount, payment_method, receipt_ref, notes 
FROM spj_uj_returns 
WHERE payment_method = 'ROLLOVER';

SELECT id, spj_uj_id, amount, disbursement_type, payment_method, receipt_ref, notes 
FROM spj_uj_disbursements 
WHERE disbursement_type = 'ROLLOVER_IN';

-- 4. Verifikasi pembebanan biaya derek & bengkel ke vehicle_id SS-08
SELECT l.id, a.code as account_code, a.name as account_name, l.debit, l.credit, v.code as bus_code, l.description 
FROM journal_lines l 
JOIN accounts a ON a.id = l.account_id 
LEFT JOIN vehicles v ON v.id = l.vehicle_id 
WHERE a.code = '55101' 
ORDER BY l."createdAt" DESC LIMIT 5;

-- 5. Verifikasi saldo akun UJ (13101) di Buku Besar GL wajib tuntas Rp 0
SELECT a.code, a.name, SUM(l.debit) as total_debit, SUM(l.credit) as total_credit, (SUM(l.debit) - SUM(l.credit)) as net_balance 
FROM journal_lines l 
JOIN accounts a ON a.id = l.account_id 
WHERE a.code = '13101' 
GROUP BY a.code, a.name;
```

---

## 5. Kriteria Kelulusan UAT (Acceptance Criteria)

| No. | Poin Pengujian | Hasil yang Diharapkan | Status |
| :---: | :--- | :--- | :---: |
| 1. | **Penerbitan SPJ Pengganti** | SPJ pengganti Bus `SS-10` terbit dengan `parent_spj_id = spj_ss08.id`, mewarisi rute, leg, dan kru dinas. SPJ lama `SS-08` berstatus `COMPLETED` & `UNDER_REVIEW`. | ⬜ |
| 2. | **Estafet Rollover UJ Fisik** | Sisa UJ Rp 2.000.000 sukses dialihkan dari `SS-08` ke `SS-10`. Saldo UJ `SS-08` tuntas `BALANCED` (Rp 0), saldo modal awal `SS-10` terisi Rp 2.000.000 tanpa transfer kasir baru. | ⬜ |
| 3. | **Pemisahan Dimensi Biaya Perbaikan** | Beban derek Rp 1.500.000 dan servis radiator Rp 2.500.000 terikat dimensi `vehicle_id = SS-08` (bukan beban bus `SS-10`). | ⬜ |
| 4. | **Anti-Double Revenue** | 100% omzet tiket 24 Pax (Rp 6.000.000) dan kargo motor (Rp 350.000) diakui 1 kali sah pada bus penyelesai perjalanan `SS-10`. Nol duplikasi di GL. | ⬜ |
| 5. | **Rekonsiliasi Kasir Anti-Netting** | Kasir pool menerima sisa fisik UJ Rp 850.000 + setoran kas muatan Rp 1.350.000 = BKM Rp 2.200.000. Hak kru dibayar tunai BKK Rp 420.000. Net kas bertambah di garasi Rp 1.780.000. | ⬜ |
| 6. | **Integritas Jurnal GL** | Jurnal rekonsiliasi kedua SPJ seimbang sempurna (Debit = Kredit). Saldo akun UJ `13101` tuntas Rp 0. | ⬜ |
| 7. | **Laporan Profitabilitas Multi-Dimensi** | Menyajikan analisis ganda tanpa distorsi: Per Bus (`SS-08` defisit -Rp 5.5jt vs `SS-10` margin +Rp 4.215jt) dan Per Kelompok Perjalanan (Trip Margin Operasional +Rp 2.715jt / 42.75%). | ⬜ |
