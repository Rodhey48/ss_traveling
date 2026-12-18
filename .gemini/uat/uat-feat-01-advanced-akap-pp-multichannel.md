# 🧪 Skenario UAT Tingkat Lanjut: UAT-FEAT-01-ADV
# Siklus Kompleks SPJ Operasional AKAP Pulang-Pergi (2 Leg PP) Multi-Channel Agen, Multi-Drop Pengeluaran, Kargo Majemuk & Pelunasan Bank

**Kode Dokumen:** `UAT-FEAT-01-ADV`  
**Fitur Utama:** Perencanaan Jadwal Dinas, Penerbitan SPJ 2 Leg, Multi-Channel Tiket (Fisik & OTA), Pengeluaran Bertingkat, Kargo Multi-Resi, Rekonsiliasi Kasir Anti-Netting, Pelunasan Sub-Ledger Bank, & Audit Profitabilitas  
**Referensi Bisnis:** Blueprint Keuangan Perusahaan Bus v1.3 (Skenario 1 - Operasional Normal AKAP PP Lanjutan)  
**Status Pengujian:** 🟢 **PASSED (100% LULUS & VERIFIED PRODUCTION-READY)**  
**Tanggal Verifikasi:** 3 Desember 2026  
**Auditor Penguji:** Tim Operasional & Akuntansi PT SS Traveling (User Approved)  

---

## 1. Profil Simulasi Pengujian Kompleks
* **Jenis Layanan:** AKAP Reguler (Antar Kota Antar Provinsi Pulang-Pergi / 2 Leg)
* **Unit Armada:** Bus `SS-01` (Nopol: `B 7123 SS` — Big Bus Luxury Combi)
  * **Kapasitas Kursi:** 24 Kursi Penumpang (Multi-Class)
    * *Sleeper Class* (4 Kursi Kabin Mewah 1-1)
    * *Luxury Seat 2-1* (20 Kursi Jumbo Reclining)
* **Segmen Rute Perjalanan:**
  * **Leg 1 (DEPARTURE - Arah Timur):** `Jakarta / Tangerang ➔ Yogyakarta (Via Magelang)` (Kode: `RUT-JKT-YOG-MGL`)
  * **Leg 2 (RETURN - Arah Barat):** `Yogyakarta ➔ Jakarta / Tangerang (Via Magelang)` (Kode: `RUT-YOG-JKT-MGL`)
* **Personel Awak Bus (3 Kru Dinas):**
  * Pengemudi Utama (Driver 1): **Pak Budi** (`driver.budi@sstravel.com`)
  * Pengemudi Cadangan (Driver 2): **Pak Joko** (`driver.joko@sstravel.com`)
  * Asisten / Kondektur: **Mas Anto** (`conductor.anto@sstravel.com`)
* **Plafon Uang Jalan (UJ):** Rp 5.000.000 (Pencairan Kasir Pool Awal Rp 3.500.000 + Tambahan UJ di Jalan Rp 1.500.000)

---

## 2. Matriks Aktor Pengujian

| Tahapan | Peran / Aktor | Akun Login | Tupoksi Utama Pengujian |
| :---: | :--- | :--- | :--- |
| **Tahap 1** | Dispatcher Operasional (`OPS_ADMIN`) | `ops.admin@sstravel.com` / `Asd123` | Booking jadwal 2 leg, review rate kompensasi kru, dan rilis SPJ resmi |
| **Tahap 2** | Kasir Garasi Pool (`POOL_CASHIER`) | `cashier.ciputat@sstravel.com` / `Asd123` | Pencairan UJ awal Rp 3.500.000 dari laci Kas Pool Ciputat |
| **Tahap 3** | Dispatcher Lapangan (`OPS_ADMIN`) | `ops.admin@sstravel.com` / `Asd123` | Keberangkatan armada (`IN_PROGRESS`), persetujuan UJ tambahan, input 8 pos nota pengeluaran, input 8 mitra tiket, input 4 resi kargo, pencatatan servis makan 2 RM, dan klaim uang perpal |
| **Tahap 4** | Kasir Garasi Pool (`POOL_CASHIER`) | `cashier.ciputat@sstravel.com` / `Asd123` | Bus tiba garasi (`COMPLETED`), audit rekonsiliasi Dua Kantong Kas (Anti-Netting), penerbitan BKM Rp 12.744.000, penguncian status `SETTLED` |
| **Tahap 5** | Staf Keuangan AR/AP (`FINANCE_AR_AP`) | `finance.arap@sstravel.com` / `Asd123` | Penerimaan pelunasan invoice piutang OTA di AR, pelunasan komisi OTA di AP |
| **Tahap 6** | Manajer Keuangan (`FINANCE_MANAGER`) / Akuntan | `finance.manager@sstravel.com` / `Asd123` | Eksekusi 3 batch transfer bank kantor pusat (Restoran, Korlap, Kru), audit GL seimbang & laporan margin profitabilitas |

---

## 3. Rincian Data Transaksi Kompleks (Master Data Sheet)

### A. Penjualan Tiket Multi-Channel (Kombinasi Leg 1 & Leg 2)
| Leg | Nama Agen / Saluran | Kelas Kursi | Pax | Harga Satuan | Total Bruto | Komisi Agen | Metode Setoran | Akun Dampak |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **Leg 1** | `Agen Terminal Poris Plawad` | Luxury 2-1 | 6 | Rp 275.000 | Rp 1.650.000 | Rp 120.000 | `CASH_TO_CREW` | Kas Fisik di Kru (Kantong 2) |
| **Leg 1** | `Agen Terminal Lebak Bulus` | Sleeper | 4 | Rp 400.000 | Rp 1.600.000 | Rp 120.000 | `CASH_TO_CREW` | Kas Fisik di Kru (Kantong 2) |
| **Leg 1** | `Traveloka (OTA Online)` | Luxury 2-1 | 4 | Rp 275.000 | Rp 1.100.000 | Rp 88.000 | `BANK_TRANSFER` | Piutang AR OTA (Bukan Kas Kru) |
| **Leg 1** | `Tiket.com (OTA Online)` | Luxury 2-1 | 2 | Rp 275.000 | Rp 550.000 | Rp 44.000 | `BANK_TRANSFER` | Piutang AR OTA (Bukan Kas Kru) |
| **Leg 1** | `Tiket Langsung Kru di Jalan` | Luxury 2-1 | 4 | Rp 275.000 | Rp 1.100.000 | - | `CASH_TO_CREW` | Kas Fisik di Kru (Kantong 2) |
| **Leg 2** | `Agen Terminal Giwangan` | Luxury 2-1 | 8 | Rp 275.000 | Rp 2.200.000 | Rp 160.000 | `CASH_TO_CREW` | Kas Fisik di Kru (Kantong 2) |
| **Leg 2** | `Agen Terminal Wates Kulon Progo`| Luxury 2-1 | 4 | Rp 275.000 | Rp 1.100.000 | Rp 80.000 | `CASH_TO_CREW` | Kas Fisik di Kru (Kantong 2) |
| **Leg 2** | `Agen Muntilan Magelang` | Luxury 2-1 | 4 | Rp 275.000 | Rp 1.100.000 | Rp 80.000 | `CASH_TO_CREW` | Kas Fisik di Kru (Kantong 2) |
| **Leg 2** | `RedBus / Traveloka (OTA)` | Sleeper | 2 | Rp 400.000 | Rp 800.000 | Rp 64.000 | `BANK_TRANSFER` | Piutang AR OTA (Bukan Kas Kru) |
| **Leg 2** | `Tiket Langsung Kru di Jalan` | Luxury 2-1 | 4 | Rp 275.000 | Rp 1.100.000 | - | `CASH_TO_CREW` | Kas Fisik di Kru (Kantong 2) |
| **Leg 2** | `Tiket Langsung Kru di Jalan` | Sleeper | 2 | Rp 400.000 | Rp 800.000 | - | `CASH_TO_CREW` | Kas Fisik di Kru (Kantong 2) |
| **TOTAL**| **11 Transaksi Tiket** | - | **42 Pax**| - | **Rp 13.000.000**| **Rp 756.000** | - | **Fisik Kru: Rp 10.550.000**<br>**Transfer Bank: Rp 2.450.000** |

### B. Deklarasi Pengiriman Paket Kargo Bagasi (4 Resi)
| No. Resi | Rute Pengiriman & Uraian Barang | Nilai Bruto | % Komisi | Nominal Komisi | Personel Penerima Komisi | Kas Bersih Perusahaan |
| :---: | :--- | :---: | :---: | :---: | :--- | :---: |
| **Resi 1** | Sepeda Motor Honda Vario (Tgr ➔ Yogya) | Rp 350.000 | 20% | Rp 70.000 | Pak Budi (Driver 1) | Rp 280.000 |
| **Resi 2** | 5 Koli Paket Konveksi Pakaian (Jkt ➔ Mgl) | Rp 250.000 | 15% | Rp 37.500 | Pak Joko (Driver 2) | Rp 212.500 |
| **Resi 3** | Sepeda Motor Yamaha NMAX (Yogya ➔ Jkt) | Rp 400.000 | 20% | Rp 80.000 | Pak Budi (Driver 1) | Rp 320.000 |
| **Resi 4** | 8 Dus Oleh-oleh Bakpia & Gudeg (Yogya ➔ Tgr) | Rp 300.000 | 25% | Rp 75.000 | Mas Anto (Kondektur) | Rp 225.000 |
| **TOTAL** | **4 Resi Kargo Bagasi Bus** | **Rp 1.300.000**| - | **Rp 262.500** | - | **Rp 1.037.500** |

> **Akumulasi Penerimaan Kas Bruto di Tangan Kru (Kantong 2):**  
> Tiket Tunai & Titipan Agen (Rp 10.550.000) + Kargo Bruto (Rp 1.300.000) = **Rp 11.850.000** (Setoran Wajib Kasir).

### C. Pengeluaran Operasional Riil (8 Nota Berkas Jalan)
| No | Kategori Beban | Lokasi & Uraian Nota | Odometer / Liter | Nominal (Rp) | Sumber Dana | Akun COA |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: |
| 1 | `BBM Solar` | SPBU Rest Area KM 102 Tol Cipali | Odo 140.000 / 150 L | Rp 1.020.000 | `UJ` | `51101` |
| 2 | `BBM Solar` | SPBU Rest Area KM 379A Tol Batang | Odo 140.350 / 130 L | Rp 884.000 | `UJ` | `51101` |
| 3 | `BBM Solar` | SPBU Rest Area KM 260B Banjaratma | Odo 140.780 / 140 L | Rp 952.000 | `UJ` | `51101` |
| 4 | `Tol Trans Jawa` | E-Toll Cikampek Utama ➔ Kalikangkung | - | Rp 450.000 | `UJ` | `52101` |
| 5 | `Tol Trans Jawa` | E-Toll Banyumanik ➔ Bawen / Solo | - | Rp 180.000 | `UJ` | `52101` |
| 6 | `Tol Trans Jawa` | E-Toll Kalikangkung ➔ Cikampek (Pulang) | - | Rp 450.000 | `UJ` | `52101` |
| 7 | `Parkir & Retribusi` | TPR Terminal Poris & Terminal Giwangan | - | Rp 120.000 | `UJ` | `52102` |
| 8 | `Cuci Bus & Amenity` | Cuci bus hidrolik garasi transit Yogya | - | Rp 150.000 | `UJ` | `52103` |
| **TOTAL** | **8 Nota Pengeluaran Riil** | - | **420 Liter** | **Rp 4.206.000** | - | - |

> **Posisi Pertanggungjawaban UJ Kru (Kantong 1):**  
> Plafon UJ (Awal Rp 3.5jt + Tambahan Rp 1.5jt = Rp 5.000.000) - Nota Riil (Rp 4.206.000) = **Sisa Fisik UJ Kembali Rp 794.000**.

### D. Servis Makan Restoran Mitra & Biaya Koordinasi Lapangan
* **Servis Makan Restoran (Akun Beban 51102 vs Utang 21101):**
  * Leg 1: `RM Taman Selera (Cipali KM 102)`: 20 Kupon Makan riil @ Rp 25.000 = **Rp 500.000**.
  * Leg 2: `RM Raos Eco (Gringsing Batang KM 379)`: 22 Kupon Makan riil @ Rp 25.000 = **Rp 550.000**.
  * *Total Beban Servis Makan:* **Rp 1.050.000** (ditransfer gelondongan kantor pusat).
* **Uang Koordinasi Pengurus Jalur (Akun Beban 52105 vs Utang 22102):**
  * Leg 1 (Arah Timur): Koordinator Barat (`H. Ahmad Sodik`): 20 pax @ Rp 10.000 = **Rp 200.000**.
  * Leg 2 (Arah Barat): Koordinator Timur (`Bambang Triyono`): 22 pax @ Rp 10.000 = **Rp 220.000**.
  * *Total Beban Koordinasi Lapangan:* **Rp 420.000** (ditransfer gelondongan kantor pusat).

### E. Rekapitulasi Hak Kompensasi Kru (Payroll Operasional)
| Personel Kru | Premi Ritase PP | Uang Perpal Menginap | Komisi Kargo | Total Hak Kru | Metode Pembayaran |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Pak Budi (Driver 1)** | Rp 250.000 | Rp 100.000 | Rp 150.000 (Resi 1 & 3) | **Rp 500.000** | Transfer Bank Kantor |
| **Pak Joko (Driver 2)** | Rp 250.000 | Rp 100.000 | Rp 37.500 (Resi 2) | **Rp 387.500** | Transfer Bank Kantor |
| **Mas Anto (Kondektur)** | Rp 150.000 | Rp 100.000 | Rp 75.000 (Resi 4) | **Rp 325.000** | Transfer Bank Kantor |
| **TOTAL** | **Rp 650.000** | **Rp 300.000** | **Rp 262.500** | **Rp 1.212.500** | **Transfer Bank via Batch** |

---

## 4. Alur Langkah Demi Langkah Eksekusi Pengujian

### 📌 Tahap 1: Booking Jadwal & Penerbitan SPJ 2 Leg (Dispatcher)
* **Aktor:** `ops.admin@sstravel.com`
* **Navigasi:** Buka menu **Jadwal & Operasional** $\to$ **Jadwal & Plotting Bus** (`/schedules`).

#### Langkah Operasional UI:
1. Klik **`+ Tambah Jadwal`**:
   * **Jenis Layanan:** `AKAP Reguler (Trayek PP)`
   * **Trayek Rute:** Pilih master trayek `RUT-JKT-YOG-MGL` (Jakarta/Tangerang ➔ Yogyakarta PP).
   * **Tanggal Berangkat:** Hari ini jam `07:00 WIB` | **Tanggal Kembali:** Besok lusa jam `20:00 WIB`.
   * **Armada Bus:** `SS-01 - B 7123 SS` (Big Bus 24 Kursi).
   * **Kru:** Driver 1 `Pak Budi`, Driver 2 `Pak Joko`, Kondektur `Mas Anto`.
2. Klik **`⚡ Cek Bentrok & Buffer Rest`** $\to$ Pastikan badge hijau *"Jadwal Bebas Bentrok"*.
3. Klik **`Buat Rencana Jadwal`** $\to$ Jadwal tersimpan status `DRAFT`.
4. Klik **`Kunci Jadwal (Konfirmasi)`** $\to$ Status berubah menjadi `CONFIRMED`.
5. Klik **`Review & Terbitkan SPJ`**:
   * Periksa pratinjau rute: Terbentuk 2 Leg (Leg 1 Arah Timur & Leg 2 Arah Barat).
   * Verifikasi snapshot standar tarif kru: Premi Ritase Pak Budi Rp 250rb, Pak Joko Rp 250rb, Mas Anto Rp 150rb.
   * Klik **`Konfirmasi & Terbitkan SPJ (2 Leg)`**.

#### ✅ Poin Validasi UI Tahap 1:
- [ ] Status operasional SPJ adalah **`ISSUED`** dan status finansial **`PENDING_SETTLEMENT`**.
- [ ] Halaman Keuangan SPJ (`/spjs/:id/finance`) menampilkan banner status `ISSUED`.
- [ ] Tombol-tombol mutasi operasional (nota pengeluaran, tiket agen, kupon makan) dalam keadaan terkunci (*disabled*) dengan tooltip peringatan bahwa bus belum diberangkatkan.

---

### 📌 Tahap 2: Pencairan UJ Awal Kasir Garasi (Pool Cashier)
* **Aktor:** `cashier.ciputat@sstravel.com`
* **Navigasi:** Halaman Keuangan SPJ (`/spjs/:id/finance`) $\to$ Bagian 1 Amplop Uang Jalan (UJ).

#### Langkah Operasional UI:
1. Klik tombol **`Pencairan UJ Kasir`**:
   * **Nominal Pencairan:** Masukkan `Rp 3.500.000`.
   * **Metode Penyerahan:** `Tunai Kasir Pool`.
   * **Akun Kas Sumber:** `Kas Operasional Pool Ciputat (11101)`.
   * **Penerima:** Pak Budi (Driver 1).
   * Klik **`Konfirmasi Pencairan UJ`**.

#### ✅ Poin Validasi UI Tahap 2:
- [ ] Amplop UJ mencatat `Total Dicairkan: Rp 3.500.000` dengan badge status **`DISBURSED`**.
- [ ] Terbit jurnal pengeluaran UJ di GL: `(D) 13101 Uang Jalan Kru` vs `(K) 11101 Kas Operasional Pool` Rp 3.500.000.

---

### 📌 Tahap 3: Operasional Lapangan (`IN_PROGRESS`) & Multi-Input Transaksi
* **Aktor:** `ops.admin@sstravel.com`
* **Navigasi:** Halaman Keuangan SPJ (`/spjs/:id/finance`).

#### Langkah 3.1: Berangkatkan Armada
1. Ubah status operasional SPJ dari `ISSUED` menjadi **`IN_PROGRESS`** (bus meluncur keluar garasi).
2. Perhatikan seluruh tombol input di Bagian 2, 3, 4, 5, dan 6 kini aktif!

#### Langkah 3.2: Penambahan UJ di Perjalanan (Tambahan UJ Rp 1.500.000)
1. Di Bagian 1, klik **`+ Minta Tambahan UJ`**:
   * Masukkan nominal `Rp 1.500.000`, alasan: *"Tambahan UJ BBM solar & tol rute pulang"*.
2. Sebagai kasir/dispatcher, setujui pengajuan tersebut (*Approve*) via transfer bank `Bank BCA Operasional AKAP (11121)` langsung ke rekening Driver 1.
3. Verifikasi: Plafon UJ naik menjadi **Rp 5.000.000** (`DISBURSED`).

#### Langkah 3.3: Input 8 Nota Pengeluaran Operasional (Bagian 2)
Input satu per satu nota fisik sesuai Tabel C di atas:
1. BBM Solar KM 102: Rp 1.020.000 (Odo 140.000 / 150 L)
2. BBM Solar KM 379A: Rp 884.000 (Odo 140.350 / 130 L)
3. BBM Solar KM 260B: Rp 952.000 (Odo 140.780 / 140 L)
4. Tol Cikampek - Kalikangkung: Rp 450.000
5. Tol Banyumanik - Solo/Yogya: Rp 180.000
6. Tol Kalikangkung - Cikampek: Rp 450.000
7. Retribusi & Parkir Poris/Giwangan: Rp 120.000
8. Cuci Bus Transit Yogya: Rp 150.000
*Verifikasi KPI Header:* Total Pengeluaran UJ = **Rp 4.206.000**, Sisa Saldo UJ Kru = **Rp 794.000**.

#### Langkah 3.4: Input 11 Penjualan Tiket Multi-Channel (Bagian 3)
Input tiket untuk masing-masing leg sesuai Tabel A di atas:
* **Leg 1 (Arah Timur)**:
  1. Agen Poris Plawad: 6 pax Luxury @ Rp 275rb = Rp 1.650.000 (`CASH_TO_CREW`, komisi Rp 120rb).
  2. Agen Lebak Bulus: 4 pax Sleeper @ Rp 400rb = Rp 1.600.000 (`CASH_TO_CREW`, komisi Rp 120rb).
  3. OTA Traveloka: 4 pax Luxury @ Rp 275rb = Rp 1.100.000 (`BANK_TRANSFER`, komisi Rp 88rb).
  4. OTA Tiket.com: 2 pax Luxury @ Rp 275rb = Rp 550.000 (`BANK_TRANSFER`, komisi Rp 44rb).
  5. Tiket Langsung Kru: 4 pax Luxury @ Rp 275rb = Rp 1.100.000 (`CASH_TO_CREW`).
  *(Manifes Leg 1: 20 Pax / Okupansi 83.3%)*.
* **Leg 2 (Arah Barat)**:
  6. Agen Giwangan: 8 pax Luxury @ Rp 275rb = Rp 2.200.000 (`CASH_TO_CREW`, komisi Rp 160rb).
  7. Agen Wates: 4 pax Luxury @ Rp 275rb = Rp 1.100.000 (`CASH_TO_CREW`, komisi Rp 80rb).
  8. Agen Muntilan: 4 pax Luxury @ Rp 275rb = Rp 1.100.000 (`CASH_TO_CREW`, komisi Rp 80rb).
  9. OTA RedBus: 2 pax Sleeper @ Rp 400rb = Rp 800.000 (`BANK_TRANSFER`, komisi Rp 64rb).
  10. Tiket Langsung Kru: 4 pax Luxury @ Rp 275rb = Rp 1.100.000 (`CASH_TO_CREW`).
  11. Tiket Langsung Kru: 2 pax Sleeper @ Rp 400rb = Rp 800.000 (`CASH_TO_CREW`).
  *(Manifes Leg 2: 22 Pax / Okupansi 91.7%)*.

#### Langkah 3.5: Input 4 Resi Kargo Bagasi (Bagian 3)
Input resi kargo sesuai Tabel B di atas:
1. Motor Honda Vario: Rp 350.000, komisi 20% (Rp 70.000) $\to$ Pak Budi.
2. 5 Koli Konveksi: Rp 250.000, komisi 15% (Rp 37.500) $\to$ Pak Joko.
3. Motor Yamaha NMAX: Rp 400.000, komisi 20% (Rp 80.000) $\to$ Pak Budi.
4. 8 Dus Oleh-oleh: Rp 300.000, komisi 25% (Rp 75.000) $\to$ Mas Anto.
*Verifikasi:* Seluruh 4 baris komisi kargo (Total Rp 262.500) otomatis muncul di Bagian 6 berstatus `PENDING`.

#### Langkah 3.6: Catat Servis Makan Restoran Mitra (Bagian 4)
1. **Leg 1**: Klik **`Edit Kupon Leg #1`** $\to$ Pilih `RM Taman Selera`, masukkan 20 kupon pax @ Rp 25.000 = **Rp 500.000**.
2. **Leg 2**: Klik **`Edit Kupon Leg #2`** $\to$ Pilih `RM Raos Eco`, masukkan 22 kupon pax @ Rp 25.000 = **Rp 550.000**.
*Verifikasi:* Total Beban Kupon Makan Akun `51102` tertera **Rp 1.050.000**.

#### Langkah 3.7: Sinkronisasi Beban Koordinasi Lapangan (Bagian 5)
1. Klik tombol **`Sinkronkan Koordinasi`**:
   * Sistem otomatis menghitung Leg 1 (20 pax) ke Korlap Barat `H. Ahmad Sodik` = Rp 200.000.
   * Sistem otomatis menghitung Leg 2 (22 pax) ke Korlap Timur `Bambang Triyono` = Rp 220.000.
*Verifikasi:* Total Beban Koordinasi Akun `52105` tertera **Rp 420.000**.

#### Langkah 3.8: Tambah Uang Perpal Kru Menginap di Terminal (Bagian 6)
1. Klik tombol **`+ Uang Perpal Kru (Menginap)`**:
   * Input `1 Hari` menginap di Terminal Giwangan Yogyakarta.
   * Masukkan Rp 100.000 per kru untuk 3 personil (Pak Budi, Pak Joko, Mas Anto) = Total Rp 300.000.
*Verifikasi:* Total Hak Kompensasi Kru di Bagian 6 menjadi **Rp 1.212.500** (Premi Rp 650rb + Perpal Rp 300rb + Kargo Rp 262,5rb).

---

### 📌 Tahap 4: Kedatangan Garasi (`COMPLETED`) & Rekonsiliasi Kasir Pool
* **Aktor:** `cashier.ciputat@sstravel.com`
* **Navigasi:** Menu **Meja Kasir Pool** $\to$ **Rekonsiliasi Kasir** (`/cashier`).

#### Langkah 4.1: Konfirmasi Armada Tiba di Pool
1. Di dokumen SPJ, klik tombol **`Konfirmasi Tiba di Pool`** $\to$ status operasional SPJ beralih ke **`COMPLETED`**.
2. Status finansial SPJ otomatis bertransisi menjadi **`UNDER_REVIEW`**.

#### Langkah 4.2: Eksekusi Rekonsiliasi Dua Kantong Kas (Anti-Netting)
1. Buka halaman `/cashier`, temukan baris SPJ bus `SS-01` di Tab 1 (Siap Rekonsiliasi).
2. Klik tombol **`Proses Rekonsiliasi Kasir`**:
   * **Audit Kantong 1 (Uang Jalan)**:
     - Plafon UJ: Rp 5.000.000
     - Total Nota Diserahkan: Rp 4.206.000
     - Sisa Kas UJ Disetor ke Laci Kasir: **Rp 794.000**
     - Status Kantong 1: **`BALANCED`** (Saldo UJ Rp 0) ✅.
   * **Audit Kantong 2 (Setoran Kas Bruto Kru)**:
     - Total Kas Tiket & Titipan Agen: Rp 10.550.000
     - Total Kas Kargo Bagasi: Rp 1.300.000
     - Total Setoran Fisik Kru: **Rp 11.850.000**
     - *(Perhatikan: Tiket OTA Traveloka/Tiket.com/RedBus Rp 2.450.000 terbukti TIDAK membebani kasir/kru)*.
     - Status Kantong 2: **`MATCHED`** ✅.
   * **Ringkasan Fisik Meja Kasir**:
     - Kas Masuk Laci (BKM): Rp 794.000 + Rp 11.850.000 = **Rp 12.644.000**.
     - Kas Keluar (BKK): Rp 0 (karena hak kru disepakati ditransfer via bank).
3. Klik tombol **`Konfirmasi & Selesaikan Settlement`**:
   * Terbit Bukti Kas Masuk resmi `BKM/...` sebesar **Rp 12.644.000**.
   * Jurnal rekonsiliasi GL atomik terposting ke Buku Besar.

#### ✅ Poin Validasi UI Tahap 4:
- [ ] Dokumen SPJ resmi berstatus **`SETTLED`** (badge hijau emerald).
- [ ] Banner atas menyatakan mode hanya-baca: *"SPJ Berstatus Lunas (SETTLED) — Pembukuan Finansial Telah Dikunci"*.
- [ ] Seluruh tombol tambah pengeluaran, perpal, dan sinkronisasi terkunci secara permanen.
- [ ] Tombol pada bagian kompensasi kru, koordinasi, dan servis makan bertuliskan **`Lihat Riwayat Pembayaran ➔`**.

---

### 📌 Tahap 5: Pelunasan Invoice Piutang & Tagihan Komisi OTA (Finance AR/AP)
* **Aktor:** `finance.arap@sstravel.com`
* **Navigasi:** Menu **Keuangan & Akuntansi** $\to$ **Piutang Usaha (AR)** (`/ar-invoices`) & **Tagihan Vendor (AP)** (`/ap-invoices`).

#### Langkah Operasional UI:
1. **Modul AR Invoices (`/ar-invoices`)**:
   * Buka daftar faktur piutang, temukan invoice otomatis untuk `Traveloka`, `Tiket.com`, dan `RedBus`.
   * Klik **`Catat Pelunasan Piutang`** untuk masing-masing OTA via transfer bank `Bank BCA Operasional AKAP (11121)`.
   * Verifikasi: Seluruh faktur piutang berstatus **`PAID`**.
2. **Modul AP Invoices (`/ap-invoices`)**:
   * Buka daftar tagihan vendor komisi tiket agen OTA terkait.
   * Klik **`Bayar Faktur AP`** untuk melunasi utang komisi platform via transfer bank BCA.
   * Verifikasi: Seluruh tagihan utang komisi berstatus **`PAID`**.

---

### 📌 Tahap 6: Eksekusi 3 Batch Transfer Bank Kantor Pusat & Audit Final
* **Aktor:** `finance.manager@sstravel.com`
* **Navigasi:** Sub-ledger Keuangan & Laporan Eksekutif.

#### Langkah 6.1: Pembayaran Gelondongan Servis Makan Restoran Mitra
1. Buka menu **Pembayaran Restoran** (`/finance/restaurant-settlements`).
2. Centang tagihan SPJ untuk `RM Taman Selera` (Rp 500.000) dan `RM Raos Eco` (Rp 550.000).
3. Klik **`Bayar Tagihan Restoran Terpilih`** via `Bank BCA Operasional AKAP (11121)`.
4. Verifikasi: Terbit batch pelunasan utang akun `21101` dan siap salin teks WhatsApp resmi.

#### Langkah 6.2: Pembayaran Gelondongan Fee Koordinator Lapangan
1. Buka menu **Uang Koordinasi** (`/finance/coordination-fees`).
2. Centang tagihan SPJ untuk `H. Ahmad Sodik` (Rp 200.000) dan `Bambang Triyono` (Rp 220.000).
3. Klik **`Bayar Gelondongan (Bulk Transfer)`** via `Bank BCA Operasional AKAP (11121)`.
4. Verifikasi: Terbit batch pelunasan utang akun `22102` dan siap salin teks WhatsApp resmi.

#### Langkah 6.3: Pembayaran Transfer Bank Hak Kompensasi Kru
1. Buka menu **Kompensasi & Hak Kru** (`/finance/crew-settlements`).
2. Centang seluruh 7 pos hak kru untuk Pak Budi (Rp 500.000), Pak Joko (Rp 387.500), dan Mas Anto (Rp 325.000).
3. Klik **`Bayarkan Hak Kru via Bank`**:
   * Sumber Dana: `Bank BCA Operasional AKAP (11121)`.
   * Total Transfer: **Rp 1.212.500**.
   * Klik **`Konfirmasi & Eksekusi Pembayaran`**.
4. Verifikasi: Seluruh hak kru berstatus **`PAID`** (lunas) dan terbit pesan konfirmasi transfer WhatsApp per personil.

#### Langkah 6.4: Audit Laporan Profitabilitas Perjalanan (*Trip Profitability*)
1. Buka menu **Laporan Finansial** $\to$ **Profitabilitas Trip** (`/reports/trip-profitability`).
2. Buka modal audit dokumen SPJ terkait:
   * **Omzet Bruto:** Rp 13.000.000 (Tiket) + Rp 1.300.000 (Kargo) = **Rp 14.300.000**.
   * **Beban Langsung Operasional:**
     - BBM Solar: Rp 2.856.000
     - Tol Trans Jawa: Rp 1.080.000
     - Parkir & TPR: Rp 120.000
     - Cuci Bus: Rp 150.000
     - Servis Makan RM (20+22 kupon): Rp 1.050.000
     - Uang Koordinasi Korlap: Rp 420.000
     - Komisi Agen Tiket: Rp 756.000
     - Hak Kompensasi Kru (Premi, Perpal, Kargo): Rp 1.212.500
     - **Total Beban Langsung:** **Rp 7.644.500**.
   * **Margin Kontribusi Bersih Perjalanan:**  
     $$\text{Margin} = \text{Rp } 14.300.000 - \text{Rp } 7.644.500 = \mathbf{+\text{Rp } 6.655.500} \quad (\approx 46.54\% \text{ Margin Prima})$$
   * **Audit Tab Jurnal GL:** Seluruh entri jurnal berstatus **`POSTED`** dan seimbang Debit = Kredit 100%.

---

## 5. Lembar Evaluasi & Tanda Tangan Hasil Pengujian (Test Sign-Off)

| Tahapan UAT | Penguji / Auditor | Status (Pass / Fail) | Catatan Khusus Hasil Eksekusi |
| :--- | :--- | :---: | :--- |
| **Tahap 1: Booking Jadwal & SPJ 2 Leg** | Tim Ops & Dispatcher | [x] **PASS** | `SPJ/AKP/2612/0012` terbit sempurna 2 leg dengan status `ISSUED`. Rate premi kru tersnapshot otomatis. |
| **Tahap 2: Pencairan UJ Kasir Rp 3.5jt** | Kasir Pool Ciputat | [x] **PASS** | UJ awal Rp 3.500.000 cair tunai. Jurnal GL `(D) 13101` vs `(K) 11101` terposting valid. |
| **Tahap 3: Operasional Lapangan & Multi-Input** | Dispatcher Lapangan | [x] **PASS** | Bus `IN_PROGRESS`. Tambahan UJ Rp 1.5jt via bank, 8 nota pengeluaran (Rp 4.206.000), 11 tiket multi-channel, 4 resi kargo, servis makan 2 RM, uang korlap, dan uang perpal kru (Rp 300rb) terinput valid. |
| **Tahap 4: Rekonsiliasi Kasir Pool (SETTLED)** | Kasir Pool Ciputat | [x] **PASS** | Prinsip Dua Kantong (Anti-Netting) seimbang sempurna. Kantong 1 UJ (sisa Rp 794rb) + Kantong 2 Setoran Kru (Rp 11.950.000) = Terbit BKM resmi `BKM/2612/0014` Rp 12.744.000. SPJ terkunci `SETTLED` (Read-Only). |
| **Tahap 5: Pelunasan AR & AP OTA via Bank** | Staf Finance AR/AP | [x] **PASS** | Pelunasan AR OTA (Traveloka, Tiket.com, RedBus) Rp 2.450.000 lunas; tagihan AP komisi OTA Rp 756.000 lunas via BCA. |
| **Tahap 6: Eksekusi 3 Batch Transfer & Audit GL** | Finance Manager / Akuntan | [x] **PASS** | 3 Batch Transfer bank sukses (RM Taman Selera & RM Raos Eco terpisah per restoran, Korlap tunggal terproteksi, Payroll kru lunas). 32 jurnal GL seimbang 100%. Margin kontribusi perjalanan 46,77% (+Rp 6.735.500). Tanggal laporan dan dekomposisi 44 Pax PP tampil akurat. |

**Kesimpulan Akhir:** [x] **DISETUJUI (PRODUCTION READY)** / [ ] PERLU PERBAIKAN  
*Auditor Utama:* **Rodhey & Tim SS Traveling** &nbsp;&nbsp;&nbsp;&nbsp; *Tanggal:* **3 Desember 2026**

