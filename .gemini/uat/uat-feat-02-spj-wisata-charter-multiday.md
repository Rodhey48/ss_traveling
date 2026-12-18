# 🧪 Skenario UAT: UAT-FEAT-02
# Siklus Penuh SPJ Sewa Pariwisata / Charter Multi-Day (5 Hari) & Rekonsiliasi Keuangan Terpadu

**Kode Dokumen:** `UAT-FEAT-02`  
**Fitur Utama:** Booking Charter B2B, Penerimaan DP Sewa 30% (Akun 24101), Penerbitan SPJ Wisata N-Hari (*Rate Snapshotting* Harian), Pencairan UJ Awal Kasir, Input Pengeluaran Tour Lapangan, Top-Up UJ di Jalan, *Mid-Trip Early Payout* Premi Kru via Transfer Bank, Penerbitan & Pelunasan Invoice AR 70% (Akun 12101), Rekonsiliasi Kasir Pool Anti-Netting (BKM Sisa UJ), Realisasi Pendapatan Sewa Final (Akun 42101), & Audit Laporan Profitabilitas Sewa Wisata  
**Referensi Bisnis:** Blueprint Keuangan Perusahaan Bus v1.3 (Skenario 2 - Operasional Wisata Charter Multi-Day & Addendum v1.1 – v1.11)  
**Status Pengujian:** 🟢 **PASSED & VERIFIED (Lulus Penuh & Tervalidasi)**  
**Tanggal Penyusunan:** 4 Desember 2026  
**Auditor Penguji:** Tim Pengembang & Staf Keuangan PT SS Traveling  

---

## 1. Profil Simulasi Pengujian
* **Lini Bisnis:** Pariwisata / Sewa Kontrak Charter (*Multi-Day Tour*)
* **Durasi Penugasan:** 5 Hari 4 Malam (5-Day Tour)
* **Unit Armada:** Bus `SS-02` (Nopol: `B 7234 SS` — Big Bus Pariwisata Luxury)
  * Konfigurasi Kursi: *Luxury Seat 2-1* (30 Kursi Penumpang)
* **Trayek Rute Tour:**
  * Pool Garasi Ciputat ➔ Jawa Tengah & DIY (Candi Borobudur, Malioboro, Candi Prambanan, Tebing Breksi, Solo) ➔ Kembali ke Pool Ciputat
* **Pelanggan / Klien Korporat (B2B):**
  * Nama Instansi: **PT Mitra Sejahtera Abadi** (`CUST-0001`)
  * PIC Rombongan: Bpk. Aris Setiawan (081234567890)
  * Nilai Kontrak Sewa Paket (5 Hari): **Rp 17.500.000** (Rp 3.500.000 / hari)
  * Ketentuan Pembayaran:
    * **Uang Muka (DP) 30%:** Rp 5.250.000 (disetor saat booking via Transfer Bank)
    * **Pelunasan 70%:** Rp 12.250.000 (dilunasi via Transfer Bank sebelum armada pulang)
* **Personel Awak Bus (3 Kru Penugasan):**
  * Supir Utama (Driver 1): **Pak Hendra (Driver Wisata)** (`driver.hendra@sstravel.com`)
  * Supir Cadangan (Driver 2): **Pak Triyanto (Driver Wisata)** (`driver.yanto@sstravel.com`)
  * Helper / Kondektur: **Mas Anto** (`conductor.anto@sstravel.com`)
* **Plafon Uang Jalan (UJ):** Rp 7.000.000 (Pencairan Kasir Pool Awal Rp 6.000.000 + Tambahan UJ di Jalan Rp 1.000.000 via Transfer Bank BCA)

---

## 2. Matriks Aktor Pengujian

| Tahapan | Peran / Aktor | Akun Login | Tupoksi Utama Pengujian |
| :---: | :--- | :--- | :--- |
| **Tahap 1** | Dispatcher / Sales Operasional (`OPS_ADMIN`) & Staf AR | `ops.admin@sstravel.com` / `Asd123` | Booking jadwal charter 5 hari di `/schedules`, penerbitan SPJ Wisata resmi, dan pencatatan Uang Muka DP 30% (Rp 5.250.000) ke akun `24101` via kartu kontrak di `/spjs/:id/finance`. |
| **Tahap 2** | Kasir Garasi Pool (`POOL_CASHIER`) | `cashier.ciputat@sstravel.com` / `Asd123` | Pencairan Uang Jalan (UJ) Awal Rp 6.000.000 tunai di `/spjs/:id/finance` atau `/cashier`. Status SPJ berubah menjadi `IN_PROGRESS`. |
| **Tahap 3** | Dispatcher Lapangan (`OPS_ADMIN`) & Staf Keuangan AR/AP | `ops.admin@sstravel.com` / `accountant@sstravel.com` | Input 5 nota operasional UJ (Solar, Tol, Parkir Wisata, Cuci, Homestay), request & approve Tambahan UJ Rp 1jt, eksekusi *Mid-Trip Early Payout* premi kru Rp 800rb via transfer bank, dan penerbitan/pelunasan Invoice AR 70% Rp 12,25jt di `/ar-invoices`. |
| **Tahap 4** | Kasir Garasi Pool (`POOL_CASHIER`) | `cashier.ciputat@sstravel.com` / `Asd123` | Penyelesaian dua kantong kas kasir: pengembalian fisik sisa UJ Rp 1.400.000 (BKM), matching penerimaan sewa fisik Rp 0, dan pembayaran sisa hak kru via kasir pool / payroll. |
| **Tahap 5** | Akuntan / Finance Manager (`ACCOUNTANT`) | `accountant@sstravel.com` / `Asd123` | Verifikasi settlement SPJ (`SETTLED`), validasi realisasi DP `24101` ke Pendapatan `42101` (Rp 17,5jt), dan audit Laporan Profitabilitas Sewa Wisata di `/reports/trip-profitability` (Margin ~48,71%). |

---

## 3. Langkah Demi Langkah Eksekusi UAT

### 📌 Tahap 1: Booking Charter B2B, Penerbitan SPJ Wisata & Penerimaan DP 30%

#### 1.1 Booking Jadwal Charter Wisata (H-7 Keberangkatan)
1. Buka browser dan login sebagai Dispatcher: `ops.admin@sstravel.com` / `Asd123`.
2. Masuk ke menu **Jadwal & Penugasan Armada** (`/schedules`).
3. Klik tombol **`+ Booking Jadwal Baru`**.
4. Isi form penjadwalan dengan data berikut:
   * **Tipe Layanan:** Pilih **`Pariwisata / Charter Wisata`**.
   * **Pelanggan B2B:** Pilih **`PT Mitra Sejahtera Abadi (CUST-0001)`**.
   * **Armada Bus:** Pilih **`SS-02` (B 7234 SS - Big Bus Pariwisata)**.
   * **Durasi & Waktu:** Pilih preset cepat **`5 Hari (5D4N)`** (misal: Keberangkatan `2026-12-04 06:00` s/d Kepulangan `2026-12-08 22:00`).
   * **Rute Perjalanan:**
     * Asal (*Origin*): `Pool Ciputat / Tangerang Selatan`
     * Tujuan (*Destination*): `Wisata DIY & Jawa Tengah (Borobudur - Malioboro - Solo)`
   * **Awak Kru Penugasan:**
     * Supir 1: `Pak Hendra (Driver Wisata)`
     * Supir 2: `Pak Triyanto (Driver Wisata)`
     * Kondektur: `Mas Anto (Kondektur SS-01)`
   * **Total Nilai Kontrak Paket:** Masukkan **`Rp 17.500.000`**.
   * **PIC Rombongan:** `Bpk. Aris Setiawan` / HP: `081234567890`.
5. Klik **`Simpan Jadwal`**.
6. Pada baris jadwal berstatus `DRAFT`, klik tombol **`Kunci`** untuk mengubah status jadwal menjadi **`CONFIRMED`**.

#### 1.2 Rilis Dokumen Resmi SPJ Wisata (*Rate Snapshotting* Harian)
1. Pada jadwal `CONFIRMED`, klik tombol **`Rilis SPJ`** (`ReviewPublishSpjModal`).
2. Periksa ringkasan snapshot hak kru otomatis berbasis harian (**`PER_DAY`**, 5 Hari):
   * **Premi Wisata Kru (5 Hari):**
     * Driver 1: 5 hari $\times$ Rp 150.000 = **Rp 750.000**
     * Driver 2: 5 hari $\times$ Rp 150.000 = **Rp 750.000**
     * Kondektur: 5 hari $\times$ Rp 100.000 = **Rp 500.000**
     * *Total Plafon Premi Kru:* **Rp 2.000.000**
3. Klik tombol **`Konfirmasi & Terbitkan SPJ`**.
4. Sistem menghasilkan dokumen SPJ baru bertipe wisata: **`SPJ/WIS/2612/0003`**.

#### 1.3 Pencatatan Penerimaan Uang Muka DP 30% (Rp 5.250.000)
> **Pemisahan Wewenang (Segregation of Duties / SOD):**  
> Pencatatan Uang Muka (DP) yang menghasilkan mutasi bank masuk dan jurnal liabilitas (`24101`) adalah tupoksi **Divisi Keuangan (Finance Manager / Staff AR)**. Akun Dispatcher (`OPS_ADMIN`) hanya dapat melihat status kontrak.

1. Beralih akun: Login sebagai **Finance Manager** (`finance.manager@sstravel.com` / `Asd123`) atau **Staff AR** (`accountant@sstravel.com` / `Asd123`).
2. Buka menu **Surat Perintah Jalan** (`/spjs`) $\to$ pilih **`SPJ/WIS/2612/0003`** dan klik **`Keuangan SPJ`** (`/spjs/:id/finance`).
3. Gulir ke **Bagian 3: Kontrak Sewa Wisata & Penagihan (Charter Billing)**:
   * Klien: **PT Mitra Sejahtera Abadi**
   * Total Kontrak: **Rp 17.500.000**
   * Termin 1 Uang Muka (30%): Target **Rp 5.250.000** (Status: `BELUM DIBAYAR`).
4. Klik tombol **`+ Catat Penerimaan DP (30%)`**.
5. Modal `CreateDownPaymentModal` terbuka dengan data SPJ dan Klien yang sudah terisi otomatis:
   * **Metode Penerimaan:** `Transfer Bank`
   * **Rekening Tujuan:** Wajib dipilih secara eksplisit dari dropdown: **`Bank BCA Operasional Wisata`** (No. Rek: `8830192822` — akun `11122`).
   * **Tanggal Penerimaan:** `2026-12-04`
   * **No. Bukti / Ref Bank:** `TRF-BCA-DP-MITRA01`
   * **Jumlah DP:** Terisi otomatis **`Rp 5.250.000`**
   * **Keterangan:** `DP 30% sewa bus pariwisata 5 hari tour Jateng PT Mitra Sejahtera`
6. Klik **`Terima Uang Muka (DP)`**.
7. Kartu Termin 1 berubah status menjadi **`✓ LUNAS`** dan jurnal liabilitas DP akun `24101` berhasil diposting.

* **Verifikasi Jurnal GL #1 (Penerimaan DP Sewa Wisata):**
  | No. Akun | Nama Akun | Posisi | Nominal (Rp) | Keterangan & Dimensi |
  | :--- | :--- | :---: | :---: | :--- |
  | **`11122`** | Bank BCA Operasional Wisata | **DEBIT** | **5.250.000** | Mutasi Bank Masuk DP PT Mitra Sejahtera |
  | **`24101`** | Pendapatan Diterima di Muka (DP Sewa Wisata) | **KREDIT** | **5.250.000** | Liabilitas Kontrak Charter SS-02 |

* **Query Audit Database (Tahap 1):**
  ```sql
  SELECT r.receipt_no, r.customer_name, r.amount, r.is_down_payment, r.status,
         j.journal_no, jl.account_id, a.code, a.name, jl.debit, jl.credit
  FROM ar_receipts r
  JOIN journal_entries j ON r.journal_entry_id = j.id
  JOIN journal_lines jl ON jl.journal_entry_id = j.id
  JOIN accounts a ON jl.account_id = a.id
  WHERE r.is_down_payment = true
    AND r.down_payment_trip_id = (SELECT id FROM spjs WHERE spj_no = 'SPJ/WIS/2612/0003')
  ORDER BY jl.debit DESC;
  ```

---

### 📌 Tahap 2: Pencairan Uang Jalan (UJ) Awal Rp 6.000.000 & Keberangkatan Bus

#### 2.1 Pencairan Fisik UJ oleh Kasir Pool
1. Login sebagai Kasir Pool: `cashier.ciputat@sstravel.com` / `Asd123`.
2. Masuk ke halaman keuangan SPJ (`/spjs/:id/finance`).
3. Pada Bagian 1 (**1. Uang Jalan (UJ) & Modal Kas Operasional Armada**), klik tombol **`+ Cairkan UJ Awal`**.
4. Isi form pencairan kas modal jalan:
   * **Nominal UJ Awal:** Masukkan **`Rp 6.000.000`**
   * **Metode:** `Kas Tunai Pool` (dari akun `11102 Kas Operasional Wisata`)
   * **No. Bukti BKK:** `UJ-WIS-SS02-001`
   * **Keterangan:** `Pencairan modal jalan awal tour 5 hari Jogja SS-02`
5. Klik **`Konfirmasi Pencairan UJ`**.
6. Status UJ berubah menjadi **`DISBURSED`** (Kas di tangan kru: Rp 6.000.000).

* **Verifikasi Jurnal GL #2 (Pencairan UJ Awal Kasir — JV/2612/0094):**
  | No. Akun | Nama Akun | Posisi | Nominal (Rp) | Keterangan & Dimensi |
  | :--- | :--- | :---: | :---: | :--- |
  | **`13101`** | Uang Jalan (UJ) Kru Perjalanan Bus | **DEBIT** | **6.000.000** | UJ Awal Tour Wisata SS-02, Driver Pak Hendra (BU: `WISATA`, CC: `CC-OPS-WISATA`) |
  | **`11102`** | Kas Operasional Wisata | **KREDIT** | **6.000.000** | Pengeluaran Fisik Kasir Pool Wisata (BU: `WISATA`, CC: `CC-OPS-WISATA`) |

#### 2.2 Konfirmasi Keberangkatan Armada Bus (Gerbang Keluar Pool)
> **Pemisahan Wewenang & Kontrol Operasional:**  
> Pencairan modal jalan (keuangan) dan pergerakan armada keluar garasi (operasional) adalah dua gerbang kendali terpisah. Bus yang telah memegang UJ tetap berstatus `ISSUED` di pool hingga armada bus secara fisik bergerak keluar garasi.

1. Buka kembali halaman keuangan SPJ sebagai Dispatcher atau Admin (`canManageSpj`).
2. Pada banner status `ISSUED`, klik tombol hijau: **`Berangkatkan Bus (IN_PROGRESS) 🚀`** (atau via menu Jadwal & Operasional).
3. Status operasional SPJ resmi berubah menjadi **`IN_PROGRESS`**.
4. Seluruh fitur pencatatan operasional di rute perjalanan (Nota BBM, Tol, Homestay, dll) otomatis terbuka.

---

### 📌 Tahap 3: Operasional Lapangan, Klaim Nota UJ, Top-up UJ, Early Payout & Pelunasan AR

Status Operasional SPJ: **`IN_PROGRESS`**.

#### 3.1 Input 5 Nota Pengeluaran Riil UJ Lapangan (Total: Rp 5.600.000)
Akses `/spjs/:id/finance` $\to$ Bagian 2 (**Pengeluaran Operasional Perjalanan**), klik **`+ Catat Pengeluaran`** untuk setiap nota:

1. **Nota 1 — BBM Solar Bus (Pertamina Dex Industri):**
   * Jenis: `BBM (Solar)` (`FUEL`)
   * Nominal: **Rp 3.200.000** (Volume: 470 Liter, Odometer: 145.200 km)
   * Sumber Dana: `Uang Jalan (UJ Kru)`
   * Keterangan: `Pengisian solar full tank rest area KM 207 & KM 429`
2. **Nota 2 — E-Toll Trans Jawa (PP):**
   * Jenis: `Tol` (`TOLL`)
   * Nominal: **Rp 1.500.000**
   * Sumber Dana: `Uang Jalan (UJ Kru)`
   * Keterangan: `Top-up E-Toll Trans Jawa ruas Jakarta - Solo - Jogja PP`
3. **Nota 3 — Karcis Parkir Objek Wisata (`PARKING_TOURISM`):**
   * Jenis: `Parkir` (`PARKING`)
   * Nominal: **Rp 450.000**
   * Sumber Dana: `Uang Jalan (UJ Kru)`
   * Keterangan: `Retribusi parkir bus khusus Candi Borobudur, Malioboro, & Prambanan`
4. **Nota 4 — Cuci Bus & Fasilitas Armada:**
   * Jenis: `Lainnya` (`OTHER`)
   * Nominal: **Rp 150.000**
   * Sumber Dana: `Uang Jalan (UJ Kru)`
   * Keterangan: `Cuci bus eksterior & interior 2x selama tour`
5. **Nota 5 — Homestay / Penginapan Kru (`CREW_LODGING`):**
   * Jenis: `Lainnya` (`OTHER`)
   * Nominal: **Rp 300.000**
   * Sumber Dana: `Uang Jalan (UJ Kru)`
   * Keterangan: `Sewa kamar penginapan kru 2 malam di Jogja (panitia tidak sediakan)`

> **Total Pengeluaran Terverifikasi dari UJ:** **Rp 5.600.000**.  
> Dispatcher menyetujui seluruh nota sehingga status berubah menjadi **`APPROVED`**.

---

#### 3.2 Penambahan UJ Darurat di Jalan Rp 1.000.000 (Hari ke-3)
1. Di Bagian 1 UJ, klik tombol **`+ Pengajuan Tambahan UJ`**.
2. Masukkan permohonan dana tambahan:
   * **Jumlah:** **Rp 1.000.000**
   * **Alasan:** `Permintaan penambahan rute rute wisata ke Tebing Breksi & Solo oleh panitia`
3. Klik **`Ajukan Tambahan UJ`**.
4. Dispatcher / Keuangan menyetujui pengajuan tersebut (**`APPROVED`**).
5. Tim Finance mencairkan dana tambahan via transfer bank korporat ke rekening supir Pak Hendra:
   * **Metode:** `Transfer Bank`
   * **Rekening Sumber:** `Bank BCA Operasional Wisata` (`11104`)

* **Verifikasi Jurnal GL #3 (Pencairan Tambahan UJ di Jalan):**
  | No. Akun | Nama Akun | Posisi | Nominal (Rp) | Keterangan & Dimensi |
  | :--- | :--- | :---: | :---: | :--- |
  | **`13101`** | Uang Jalan (UJ) Kru Perjalanan Bus | **DEBIT** | **1.000.000** | Tambahan UJ Darurat SS-02 via Bank BCA |
  | **`11104`** | Bank BCA Operasional Wisata | **KREDIT** | **1.000.000** | Transfer Bank ke Rekening Driver |

> **Posisi Total UJ Kru:** Plafon UJ menjadi **Rp 7.000.000** (Awal 6jt + Tambahan 1jt).  
> **Sisa Fisik UJ di Tangan Supir:** $\text{Rp } 7.000.000 - \text{Rp } 5.600.000 = \mathbf{Rp\ 1.400.000}$ *(wajib disetor ke kasir saat pulang)*.

---

#### 3.3 Fitur Khusus Wisata: Pencairan Sebagian Premi Kru di Jalan (*Mid-Trip Early Payout*)
1. Masuk ke Bagian 6 (**Hak Kompensasi Kru**).
2. Terdapat baris premi ritase kru berstatus `PENDING`:
   * Pak Hendra (Driver 1): Plafon Hak Rp 750.000
   * Pak Triyanto (Driver 2): Plafon Hak Rp 750.000
3. Pada baris Pak Hendra, klik aksi **`Cairkan di Jalan`** (`EarlyPayoutModal`):
   * **Jumlah Dicairkan:** Masukkan **`Rp 400.000`**
   * **Metode:** `Transfer Bank` (`11104 Bank BCA Operasional Wisata`)
   * **Keterangan:** `Pencairan sebagian premi wisata di jalan untuk nafkah keluarga`
   * Klik **`Cairkan Sekarang`**.
4. Ulangi untuk Pak Triyanto (Driver 2): cairkan **`Rp 400.000`** via Transfer Bank BCA.
5. **Total Early Payout Ditransfer:** **Rp 800.000**.
6. **Proteksi Anti-Dobel Bayar:** Status pembayaran otomatis terupdate, sisa hak premi kru yang belum dibayar berkurang menjadi:
   $$\text{Sisa Hak Premi Kru} = \text{Rp } 2.000.000 - \text{Rp } 800.000 = \mathbf{Rp\ 1.200.000}$$

* **Verifikasi Jurnal GL #4 (Pencairan Sebagian Premi di Jalan):**
  | No. Akun | Nama Akun | Posisi | Nominal (Rp) | Keterangan & Dimensi |
  | :--- | :--- | :---: | :---: | :--- |
  | **`53102`** | Beban Premi / Insentif Ritase Kru (SPJ) | **DEBIT** | **800.000** | Early Payout Premi Wisata SS-02 (Hendra 400k + Yanto 400k) |
  | **`11104`** | Bank BCA Operasional Wisata | **KREDIT** | **800.000** | Transfer Bank Operasional |

---

#### 3.4 Penerbitan & Pelunasan Invoice AR 70% (H-1 Kepulangan)
1. Pada Bagian 3 (**Kontrak Sewa Wisata & Penagihan**), Termin 2 Pelunasan menunjukkan status `BELUM TERBIT`.
2. Klik tombol **`+ Terbitkan Pelunasan (70%)`** (`CreateCharterPelunasanModal`):
   * SPJ dan Klien PT Mitra Sejahtera Abadi terisi otomatis.
   * Nilai Sisa Pelunasan otomatis terhitung: **`Rp 12.250.000`** ($\text{Rp } 17.500.000 - \text{Rp } 5.250.000$).
   * Tanggal Invoice: `2026-12-07` / Jatuh Tempo: `2026-12-08`.
   * Klik **`Terbitkan Invoice Pelunasan`**.
3. Sistem menerbitkan invoice resmi: misal **`INV/WIS/2612/0001`** berstatus `APPROVED` di akun `12101`.
4. Masuk ke modul Piutang (`/ar-invoices`), cari invoice `INV/WIS/2612/0001`, lalu klik tombol **`Pelunasan`** (`CreateArReceiptModal`):
   * **Jumlah Pelunasan:** **`Rp 12.250.000`**
   * **Metode:** `Transfer Bank` (`Bank BCA Operasional Wisata`)
   * **No. Referensi:** `TRF-BCA-PELUNASAN-MITRA`
   * Klik **`Simpan Penerimaan Pembayaran`**.
5. Status invoice berubah menjadi **`PAID`** (Lunas 100%).

* **Verifikasi Jurnal GL #5 (Pelunasan Piutang Sewa Charter Wisata):**
  | No. Akun | Nama Akun | Posisi | Nominal (Rp) | Keterangan & Dimensi |
  | :--- | :--- | :---: | :---: | :--- |
  | **`11104`** | Bank BCA Operasional Wisata | **DEBIT** | **12.250.000** | Pelunasan 70% Sewa Wisata PT Mitra Sejahtera |
  | **`12101`** | Piutang Sewa Charter Bus Wisata (AR) | **KREDIT** | **12.250.000** | Penutupan Saldo Invoice `INV/WIS/2612/0001` |

---

#### 3.5 Pembayaran Komisi / Cashback Rekanan Wisata B2B (Opsi B / Transfer Bank Langsung)
> **Sinergi Opsi B & AP:**  
> Fitur ini dapat dieksekusi secara instan via tombol transfer bank langsung di Bagian 3 Keuangan SPJ (`PayCharterCashbackModal`) maupun melalui pencatatan tagihan di modul AP Invoices (`54103`/`22103`).

1. Buka kembali halaman Keuangan SPJ (`/spjs/:id/finance`) dan gulir ke **Bagian 3: Kontrak Sewa Wisata & Penagihan (Charter Billing)**.
2. Periksa kartu ketiga: **Termin 3: Komisi / Cashback Rekanan B2B** (Status awal: `BELUM DITRANSFER`).
3. Klik tombol **`+ Bayar Cashback`** (`PayCharterCashbackModal`):
   * **Nama Penerima:** `PT Mitra Sejahtera Abadi / Bpk. Aris Setiawan`
   * **Bank & No. Rekening Tujuan:** `BCA` / `8877665544`
   * **Nominal:** Masukkan **`Rp 500.000`**
   * **Tanggal Pembayaran:** `2026-12-05`
   * **Rekening Bank Kantor:** `Bank BCA Operasional Wisata` (No. Rek: `8830192822` — akun `11122`)
   * **No. Bukti / Referensi:** `TRF-CASHBACK-MITRA01`
   * **Catatan:** `Fee kemitraan B2B sewa pariwisata 5 hari tour Jawa Tengah`
4. Klik **`Eksekusi Transfer Cashback`**.
5. Kartu Termin 3 otomatis berubah status menjadi **`✓ LUNAS DITRANSFER`** menampilkan nomor jurnal GL yang diterbitkan.
6. Beban cashback Rp 500.000 ini secara otomatis terikat ke SPJ dan terserap ke pos **Komisi Agen & Rekanan** pada Laporan Profitabilitas Perjalanan sebagai pengurang margin operasional.

* **Verifikasi Jurnal GL (Pembayaran Komisi / Cashback Rekanan Wisata B2B):**
  | No. Akun | Nama Akun | Posisi | Nominal (Rp) | Keterangan & Dimensi |
  | :--- | :--- | :---: | :---: | :--- |
  | **`54103`** | Beban Komisi / Cashback Agen Rekanan Wisata | **DEBIT** | **500.000** | Fee kemitraan sewa pariwisata PT Mitra Sejahtera |
  | **`11122`** | Bank BCA Operasional Wisata | **KREDIT** | **500.000** | Mutasi transfer bank kantor ke rekanan |

---

### 📌 Tahap 4: Kedatangan di Garasi & Rekonsiliasi Kas Kasir Pool (Hari ke-5)

1. Armada bus `SS-02` tiba kembali di Pool Garasi Ciputat dengan selamat.
2. Dispatcher membuka `/spjs/:id/finance` dan mengklik **`Selesaikan SPJ (COMPLETED)`**.
3. Status operasional SPJ menjadi **`COMPLETED`**, status finansial menjadi **`UNDER_REVIEW`**.
4. Login sebagai Kasir Pool: `cashier.ciputat@sstravel.com` / `Asd123` dan buka **Meja Rekonsiliasi Kasir** (`/cashier`).
5. Pilih SPJ Wisata `SS-02` yang siap diselesaikan:
   * **Pemeriksaan Dua Kantong Kas (Anti-Netting):**
     * **Kantong 1 (Uang Jalan):**
       * Total Plafon UJ: Rp 7.000.000
       * Total Nota Pengeluaran Disetujui: Rp 5.600.000
       * Fisik Pengembalian Sisa UJ diserahkan supir: **Rp 1.400.000**
       * Rumus UJ: $7.000.000 - 5.600.000 - 1.400.000 = \mathbf{0} \to$ Status UJ: **`BALANCED`** ✅.
     * **Kantong 2 (Penerimaan Sewa Fisik Kru):**
       * Pada sewa wisata, seluruh dana disetor non-tunai via transfer bank langsung ke kantor.
       * Fisik Kas Tiket di tangan kru: **Rp 0** (Target Setoran: Rp 0) $\to$ Status Setoran: **`MATCHED`** ✅.
6. **Penerbitan Bukti Kas:**
   * **Bukti Kas Masuk (BKM):** Kasir mencetak **`BKM/2612/...`** sebesar **`Rp 1.400.000`** atas fisik pengembalian sisa UJ yang masuk ke laci kasir pool.
   * **Bukti Kas Keluar (BKK / Hak Kru):**
     * Uang Makan Kru 5 Hari tunai: **Rp 1.375.000** (Pak Hendra 500k, Pak Yanto 500k, Mas Anto 375k) via kasir pool / rekap klaim.
     * Sisa Premi Wisata Kru: **Rp 1.200.000** bersih (Pak Hendra 350k, Pak Yanto 350k, Mas Anto 500k) siap dialokasikan ke payroll/transfer bank kantor.
7. Kasir menyetujui rekonsiliasi kasir: SPJ siap diverifikasi akhir oleh Akuntan.

---

### 📌 Tahap 5: Verifikasi Akuntansi, Jurnal Realisasi & Audit Profitabilitas

1. Login sebagai Akuntan / Finance Manager: `accountant@sstravel.com` / `Asd123`.
2. Buka menu **Surat Perintah Jalan** (`/spjs`) atau `/cashier`, buka SPJ terkait, lalu setujui penutupan buku.
3. Status finansial SPJ resmi terkunci menjadi **`SETTLED`** (Immutable & Tidak Dapat Diedit Lagi).
4. **Prinsip Akrual Pengakuan Pendapatan Sewa:**  
   Karena penugasan wisata telah tuntas selesai, liabilitas titipan DP akun `24101` (Rp 5.250.000) dan pelunasan piutang diakui secara sah 100% menjadi **`42101 Pendapatan Sewa Bus Pariwisata / Charter`** sebesar **`Rp 17.500.000`**.

* **Verifikasi Jurnal GL #6 (Settlement Rekonsiliasi Akhir SPJ Wisata):**
  | No. Akun | Nama Akun | Posisi | Nominal (Rp) | Keterangan & Dimensi |
  | :--- | :--- | :---: | :---: | :--- |
  | **`11101`** | Kas Operasional Pool | **DEBIT** | **1.400.000** | Fisik sisa UJ masuk laci kasir pool (BKM) |
  | **`24101`** | Pendapatan Diterima di Muka (DP Wisata) | **DEBIT** | **5.250.000** | Pembebasan DP 30% menjadi pendapatan sah |
  | **`12101`** | Piutang Sewa Charter Bus Wisata (AR) | **DEBIT** | **12.250.000** | Pengakuan hak tagih kontrak sewa 70% |
  | **`51101`** | Beban Bahan Bakar Minyak (Solar Bus) | **DEBIT** | **3.200.000** | BBM Wisata SS-02 (Dimensi: BU Wisata & CC-OPS-WISATA) |
  | **`52101`** | Beban Tol / Top-up E-Toll Perjalanan | **DEBIT** | **1.500.000** | Tol Trans Jawa PP SS-02 |
  | **`52102`** | Beban Parkir, TPR, & Penyeberangan | **DEBIT** | **750.000** | Parkir Wisata 450k + Homestay Kru 300k |
  | **`52103`** | Beban Cuci Bus & Perlengkapan Armada | **DEBIT** | **150.000** | Cuci Bus SS-02 |
  | **`53101`** | Beban Uang Makan Kru Bus (SPJ) | **DEBIT** | **1.375.000** | Uang Makan 5 Hari x 3 Kru Penugasan |
  | **`53102`** | Beban Premi / Insentif Ritase Kru (SPJ)| **DEBIT** | **1.200.000** | Sisa hak premi bersih setelah early payout |
  | | | | | |
  | **`13101`** | Uang Jalan (UJ) Kru Perjalanan Bus | **KREDIT**| **7.000.000** | **Saldo UJ Tuntas Lunas Menjadi Rp 0** |
  | **`42101`** | Pendapatan Sewa Bus Pariwisata / Charter| **KREDIT**| **17.500.000**| **Pengakuan Omzet Bruto 100% Sesuai Kontrak** |
  | **`11101`** | Kas Operasional Pool (BKK Uang Makan) | **KREDIT**| **1.375.000** | Pembayaran Kasir Uang Makan Tunai |
  | **`23101`** | Utang Kompensasi Kru (Sisa Premi) | **KREDIT**| **1.200.000** | Alokasi ke Rekap Payroll Kru Kantor |

* **Invariant Keseimbangan Jurnal GL Akhir:**
  * **Total Debit:** $\text{Rp } 1.400.000 + 5.250.000 + 12.250.000 + 3.200.000 + 1.500.000 + 750.000 + 150.000 + 1.375.000 + 1.200.000 = \mathbf{Rp\ 27.075.000}$
  * **Total Kredit:** $\text{Rp } 7.000.000 + 17.500.000 + 1.375.000 + 1.200.000 = \mathbf{Rp\ 27.075.000}$
  * **Status Keseimbangan:** **SEIMBANG (BALANCED - Selisih Rp 0)** ✅
  * **Saldo Akun UJ (`13101`):** Saldo Awal Debit Rp 7.000.000 dikredit Rp 7.000.000 $\to$ **Saldo Akhir Menjadi Rp 0** ✅.
  * **Saldo Akun DP (`24101`):** Saldo Awal Kredit Rp 5.250.000 didebit Rp 5.250.000 $\to$ **Saldo DP Menjadi Rp 0** ✅.

---

## 4. Evaluasi Laporan Profitabilitas Sewa Wisata (*Trip Profitability*)

Buka menu **Laporan Finansial** $\to$ **Profitabilitas Perjalanan Bus** (`/reports/trip-profitability`):
* Filter: Service Type: **`WISATA`** atau Armada: **`SS-02`**.
* **Struktur Laba Rugi Perjalanan Wisata:**
  * **Pendapatan Bruto Sewa (Akun 42101):** **Rp 17.500.000**
  * **Beban Langsung Operasional Trip:**
    * Beban Bahan Bakar Solar: (Rp 3.200.000)
    * Beban Tol Trans Jawa: (Rp 1.500.000)
    * Beban Parkir Objek Wisata & Homestay: (Rp 750.000)
    * Beban Cuci Bus: (Rp 150.000)
    * Beban Kompensasi Kru (Uang Makan Rp 1.375jt + Premi Full Rp 2.000jt): (Rp 3.375.000)
  * **Total Beban Langsung Trip Wisata:** **Rp 8.975.000**
  * **Kontribusi Laba Bersih Perjalanan (*Trip Contribution Margin*):**  
    $$\text{Laba Bersih} = \text{Rp } 17.500.000 - \text{Rp } 8.975.000 = \mathbf{+\text{Rp } 8.525.000} \quad (\mathbf{48,71\%})$$

---

## 5. Query Audit SQL Verifikasi Database PostgreSQL

Eksekusi script SQL berikut untuk memvalidasi seluruh siklus Skenario 2:

```sql
-- 1. Verifikasi Status SPJ Wisata & Dimensi
SELECT spj_no, service_type, operational_status, financial_status,
       business_unit_id, cost_center_id, vehicle_id
FROM spjs
WHERE spj_no LIKE 'SPJ/WIS/%'
ORDER BY "createdAt" DESC LIMIT 1;

-- 2. Verifikasi Uang Jalan (Plafon 7jt, Realisasi 5.6jt, Kembali 1.4jt, Saldo 0)
SELECT status, total_disbursed, total_spent, total_returned, balance
FROM spj_uj
WHERE spj_id = (SELECT id FROM spjs WHERE spj_no LIKE 'SPJ/WIS/%' ORDER BY "createdAt" DESC LIMIT 1);

-- 3. Verifikasi Subledger Piutang AR (Faktur Pelunasan Lunas & DP Terkonfirmasi)
SELECT invoice_no, customer_name, total_amount, paid_amount, status
FROM ar_invoices
WHERE trip_id = (SELECT id FROM spjs WHERE spj_no LIKE 'SPJ/WIS/%' ORDER BY "createdAt" DESC LIMIT 1);

SELECT receipt_no, customer_name, amount, is_down_payment, status
FROM ar_receipts
WHERE down_payment_trip_id = (SELECT id FROM spjs WHERE spj_no LIKE 'SPJ/WIS/%' ORDER BY "createdAt" DESC LIMIT 1);

-- 4. Verifikasi Seluruh Jurnal GL Terkait SPJ Wisata
SELECT j.journal_no, j.journal_date, j.status, j.description,
       a.code as account_code, a.name as account_name,
       jl.debit, jl.credit, jl.business_unit_id, jl.cost_center_id
FROM journal_lines jl
JOIN journal_entries j ON jl.journal_entry_id = j.id
JOIN accounts a ON jl.account_id = a.id
WHERE jl.trip_id = (SELECT id FROM spjs WHERE spj_no LIKE 'SPJ/WIS/%' ORDER BY "createdAt" DESC LIMIT 1)
ORDER BY j.journal_no ASC, jl.debit DESC;

-- 5. Verifikasi Saldo Buku Besar DP (24101) & UJ (13101) Harus Nol (Nihil)
SELECT a.code, a.name,
       SUM(jl.debit) as total_debit,
       SUM(jl.credit) as total_credit,
       SUM(jl.debit - jl.credit) as net_balance
FROM journal_lines jl
JOIN accounts a ON jl.account_id = a.id
WHERE a.code IN ('13101', '24101')
  AND jl.trip_id = (SELECT id FROM spjs WHERE spj_no LIKE 'SPJ/WIS/%' ORDER BY "createdAt" DESC LIMIT 1)
GROUP BY a.code, a.name;
```

---

## 6. Lembar Pengesahan Auditor UAT

### 6.1 Hasil Rekonsiliasi & Audit Finansial Final
* **Status Pengujian:** 🟢 **PASSED & VERIFIED (Lulus Penuh & Tervalidasi)**
* **Tanggal Penyelesaian UAT:** 4 Desember 2026
* **Ringkasan Temuan & Solusi:**
  1. **Kompensasi Kru:** 3 batch transfer bank (`BATCH-KRU-2612-0007`, `BATCH-KRU-2612-0008`, `BATCH-KRU-2612-0009`) berhasil membukukan jurnal `JV/2612/0100`, `JV/2612/0101`, dan `JV/2612/0102`. Utang kompensasi kru akun `23101` lunas nihil (**Rp 0,00**).
  2. **Isolasi Akun Kas/Bank Divisi Wisata:** Penerimaan & pengeluaran kas terisolasi sempurna pada akun `11102` (Kas Wisata Rp 5.400.000) dan `11122` (BCA Wisata Rp 33.125.000), tanpa tercampur dengan unit AKAP (`11103`/`11121`).
  3. **Laba Rugi & Margin:** Pendapatan Rp 17.500.000, Beban Langsung Rp 8.975.000, Laba Kontribusi Rp 8.525.000 (**48,71%**), presisi sesuai target blueprint.
  4. **Keseimbangan Buku Besar & Neraca:** Total Aset (Rp 112.790.500) = Liabilitas (Rp 0,00) + Ekuitas (Rp 112.790.500). Double-entry GL balance dengan selisih Rp 0,00.
  5. **Resolusi Konsistensi Tanggal Keberangkatan:** Tanggal keberangkatan pada `spj_legs` dan pemetaan laporan profitabilitas telah disinkronkan memprioritaskan `plannedDepartureAt` jadwal operasional dalam zona waktu WIB (`Asia/Jakarta`), sehingga laporan konsisten menampilkan tanggal **5 Desember 2026** (sesuai rencana keberangkatan pukul 06.00 WIB).
  6. **Sinkronisasi Data Seeder:** Master user seeder dinetralkan dari nama armada (`Mas Anto (Kondektur Bus)`), akun COA `52106` didaftarkan, dan standar uang makan harian pariwisata telah ditambahkan ke seeder master rules.

| Peran Auditor | Nama Lengkap | Status Verifikasi | Catatan Evaluasi |
| :--- | :--- | :---: | :--- |
| **Dispatcher / Operasional** | Tim Operasional Bus Wisata | 🟢 *Approved* | Jadwal, plotting bus SS-02, dan SPJ/WIS/2612/0003 terbit sempurna. |
| **Kasir Garasi Pool** | Kasir Pool Ciputat | 🟢 *Approved* | UJ Rp 7jt, BKM sisa UJ Rp 1,4jt seimbang, anti-netting terpenuhi. |
| **Finance & AR/AP Staff** | Staf Keuangan Piutang | 🟢 *Approved* | DP 30% dan Pelunasan AR 70% lunas via BCA Wisata (11122). |
| **Accounting Manager** | Kepala Akuntansi & GL | 🟢 *Approved* | 10 Jurnal GL POSTED & balanced (Rp 55jt). Saldo 12101, 24101, 13101, 23101 nihil. |
| **Product Owner** | User Approved | 🟢 *Approved* | Skenario UAT-FEAT-02 tuntas dan disahkan 100%. |

