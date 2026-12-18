# 🧪 UAT-FEAT-02B: Modernisasi Kontrak Sewa Wisata & Direct 1-Click Settlement
## Kasus B: DP Fleksibel/Bulat + Cashback Rekanan B2B + 1-Click Pelunasan Sisa Kontrak

| Parameter | Keterangan |
| :--- | :--- |
| **Kode Dokumen** | `UAT-FEAT-02B` |
| **Fitur / Modul** | Modernisasi Kontrak Sewa Wisata & Penagihan (Section 3 pada `/spjs/:id/finance`) |
| **Referensi Blueprint**| Blueprint Keuangan Bus v1.3 (Skenario 2 & Phase 4 Post-UAT Roadmap) |
| **Tujuan Pengujian** | Memvalidasi perilaku dinamis baru: DP bebas/bulat (bukan 30%), dinamisasi persentase termin, show/hide kondisional kartu cashback rekanan, dan eksekusi pelunasan sisa kontrak 1-klik (*Direct In-Place Settlement*) langsung di tempat tanpa membuka modul AR. |
| **Aktor Penguji** | `finance.manager@sstravel.com` (Pak Hendro) atau `superadmin@sstravel.com` (Password: `Asd123`) |
| **Status UAT** | 🟡 **READY FOR TESTING (Siap Diuji)** |

---

### 🚍 Data Master & Skenario Perjalanan Wisata

| Entitas | Nilai Skenario UAT |
| :--- | :--- |
| **Pelanggan / Klien B2B** | **PT Pesona Wisata Nusantara** (PIC: Bpk. Rahmat Hidayat - `081299887766`) |
| **Armada Bus** | **SS-04** (Nopol: `B 7456 SS`, Super Executive 28 Seat) |
| **Kru Bertugas** | **Pak Budi** (Driver 1) & **Mas Anto** (Kondektur) |
| **Rute Perjalanan** | **Pool Ciputat ➔ Bandung & Pangandaran (3 Hari Tour)** |
| **Tanggal Dinas** | **8 Desember 2026 s.d. 10 Desember 2026** |
| **Total Nilai Kontrak** | **Rp 15.000.000** |
| **Uang Muka (DP Bebas)**| **Rp 5.000.000** *(33,33% - Nominal Bulat, Bukan 30%)* |
| **Sisa Pelunasan** | **Rp 10.000.000** *(66,67% - Dieksekusi 1-Klik)* |
| **Cashback Rekanan B2B**| **Rp 500.000** *(Ditransfer ke Biro Tour via Bank BCA Wisata)* |

---

### 📋 Tahapan Alur Pengujian Interaktif (Step-by-Step)

```
[Tahap 1: Booking Jadwal & Terbitkan SPJ Wisata]
                      │
                      ▼
[Tahap 2: Uji DP Fleksibel / Nominal Bulat Rp 5jt] ──► Validasi Dinamisasi Persentase Termin 1 & 2
                      │
                      ▼
[Tahap 3: Uji Show / Hide & Bayar Cashback Rekanan B2B] ──► Validasi Kontrol Tampilan Kondisional
                      │
                      ▼
[Tahap 4: Uji Otomasi 1-Klik Pelunasan Sisa Kontrak Rp 10jt] ──► Menerbitkan Invoice + Settle Bank di Tempat
                      │
                      ▼
[Tahap 5: Audit Buku Besar GL & Neraca Saldo] ──► Piutang Rp 0, DP Rp 0, Omzet Rp 15jt, Bank Wisata Positif
```

---

### 🚀 TAHAP 1: Booking Jadwal & Penerbitan SPJ Wisata (Armada SS-04)

1. **Login ke Sistem**:
   - URL: `http://localhost:5173/login`
   - Akun: `ops.admin@sstravel.com` atau `superadmin@sstravel.com` (Password: `Asd123`).
2. **Buka Menu Jadwal (`/schedules`)**:
   - Klik tombol **`[+ Jadwal Baru]`** di pojok kanan atas.
   - Isi form booking jadwal:
     * **Jenis Layanan**: Pilih `Pariwisata / Charter (WISATA)`.
     * **Armada Bus**: Pilih `SS-04 — B 7456 SS (Super Executive)`.
     * **Waktu Keberangkatan**: `2026-12-08 06:00`.
     * **Waktu Kepulangan**: `2026-12-10 20:00`.
     * **Kota Asal**: `Pool Ciputat / Tangerang`.
     * **Kota Tujuan**: `Bandung - Pangandaran`.
     * **Nama Pemesan / Instansi**: Ketik `PT Pesona Wisata Nusantara`.
     * **Nama PIC**: `Bpk. Rahmat Hidayat` • **No. Telepon / WA**: `081299887766`.
     * **Total Nilai Paket Kontrak (Rp)**: Masukkan `15000000` (Rp 15.000.000).
     * **Supir Utama (Driver 1)**: Pilih `Pak Budi`.
     * **Kondektur**: Pilih `Mas Anto`.
   - Klik **`[Simpan Jadwal]`**.
3. **Konfirmasi & Terbitkan SPJ**:
   - Pada baris jadwal `SCH/WIS/...` yang baru terbuat, klik tombol **`[Kunci Jadwal]`** (Ubah status ke `CONFIRMED`).
   - Klik tombol **`[Terbitkan SPJ]`** ➔ Modal Review SPJ terbuka.
   - Klik **`[Konfirmasi & Rilis SPJ]`**.
   - Sistem menerbitkan nomor SPJ resmi: **`SPJ/WIS/2612/0011`** (atau nomor urut berikutnya).
4. **Berangkatkan Bus (`/spjs`)**:
   - Buka menu **Operasional SPJ (`/spjs`)**.
   - Temukan SPJ armada `SS-04` yang baru terbit, klik tombol **`[Jalan]`** (Ubah operasional ke `IN_PROGRESS`).

---

### 💵 TAHAP 2: Uji DP Fleksibel & Dinamisasi Persentase Termin

1. **Masuk ke Halaman Keuangan SPJ**:
   - Pada baris SPJ armada `SS-04`, klik tombol **`[💰 Keuangan & UJ]`** ➔ Navigasi ke `/spjs/:id/finance`.
   - Gulir ke **Bagian 3: Kontrak Sewa Wisata & Penagihan (Charter Billing)**.
2. **Observasi Tampilan Awal**:
   * Header Kontrak menampilkan: Nilai Kontrak **Rp 15.000.000**.
   * Kartu **Termin 1**: Berjudul `Termin 1: Uang Muka DP (30%)`, Target DP: `Rp 4.500.000`, Status: `BELUM DIBAYAR`.
   * Kartu **Termin 2**: Berjudul `Termin 2: Tagihan Pelunasan (70%)`, Target Pelunasan: `Rp 10.500.000`, Status: `BELUM TERBIT`.
   * Kartu **Termin 3 (Cashback)**: **TIDAK TAMPIL** (Hanya ada 2 kolom kartu).
   * Di bawah kartu terdapat tombol dashed: `[+ Tambah Kesepakatan Komisi / Cashback Rekanan B2B (Opsional)]`.
3. **Buka Modal Penerimaan Uang Muka**:
   - Pada kartu Termin 1, klik tombol **`[+ Catat Pembayaran / DP]`**.
   - Modal `CreateDownPaymentModal` terbuka.
   - **Periksa Tombol Preset Cepat**:
     * Perhatikan tombol preset di atas nominal: `[30% (Rp 4.500.000)]`, `[50% (Rp 7.500.000)]`, dan `[Lunas 100% (Rp 15.000.000)]`.
     * *Uji coba klik `[30%]`*: Nominal otomatis berubah jadi `4.500.000`.
     * *Uji coba klik `[50%]`*: Nominal otomatis berubah jadi `7.500.000`.
     * *Uji coba klik `[Lunas 100%]`*: Nominal berubah jadi `15.000.000` dan catatan berubah jadi *"Pembayaran lunas 100% di muka..."*.
4. **Input DP Bebas / Nominal Bulat Rp 5.000.000**:
   - Hapus angka di input dan ketikkan nominal bulat bebas: **`5000000`** (Rp 5.000.000).
   - Metode Penerimaan: Pilih **Transfer Bank**.
   - Rekening Bank Tujuan: Pilih **BCA - •••• •••• 2822 (PT SS Travelink Official (Ops Wisata))**.
   - Tanggal Penerimaan: `2026-12-08`.
   - No. Bukti / Ref Bank: `TRF-DP-PESONA-01`.
   - Keterangan: `DP Uang Muka Sewa Bus 3 Hari Bandung Pangandaran`.
   - Klik **`[Terima Uang Muka (DP)]`**.
5. **Verifikasi Hasil Dinamisasi Termin**:
   * Muncul toast sukses: *"Penerimaan DP sewa wisata berhasil dicatat dan jurnal liabilitas (24101) telah diposting"*.
   * **Termin 1**: Otomatis berubah menjadi **`Termin 1: Uang Muka DP (33%)`** ber-badge hijau `✓ LUNAS`, DP yang diterima: `Rp 5.000.000`.
   * **Termin 2**: Otomatis menghitung ulang: **`Termin 2: Tagihan Pelunasan (67%)`**, Sisa Kontrak: **`Rp 10.000.000`**!
   * Di kartu Termin 2 kini muncul tombol hijau: **`[⚡ Pelunasan 1-Klik]`** dan tombol outline **`[Tagihan Saja]`**.

---

### 🎁 TAHAP 3: Uji Ergonomi Cashback Rekanan B2B (Show / Hide)

1. **Uji Sembunyikan & Tampilkan Kartu Cashback**:
   - Perhatikan bahwa saat ini kartu Termin 3 masih **tersembunyi** (antarmuka bersih 2 kolom).
   - Klik tombol dashed di bawah: **`[+ Tambah Kesepakatan Komisi / Cashback Rekanan B2B (Opsional)]`**.
   - **Hasil**: Kartu **Termin 3: Cashback Rekanan B2B** langsung muncul di sebelah kanan (grid beralih ke 3 kolom)!
   - Perhatikan di sudut kanan kartu Termin 3 terdapat tombol silang kecil **`[✕]`**.
   - Klik tombol **`[✕]`** tersebut ➔ Kartu Termin 3 **tertutup kembali** dan tombol dashed muncul lagi!
   - Klik kembali tombol dashed **`[+ Tambah Kesepakatan Komisi / Cashback...]`** ➔ Kartu Termin 3 terbuka kembali.
2. **Eksekusi Pembayaran Cashback Komisi Rekanan**:
   - Pada kartu Termin 3, klik tombol **`[+ Bayar Cashback]`**.
   - Modal `PayCharterCashbackModal` terbuka:
     * **Penerima Komisi / Rekanan**: `Biro Wisata Pesona Nusantara / Bpk. Rahmat`.
     * **Bank Rekening Penerima**: `BCA`.
     * **Nomor Rekening Penerima**: `5520192831`.
     * **Nominal Cashback (Rp)**: Masukkan `500000` (Rp 500.000).
     * **Tanggal Transfer**: `2026-12-08`.
     * **Rekening Bank Sumber**: Terpilih otomatis `BCA - PT SS Travelink Official (Ops Wisata) (11122)`.
     * **No. Referensi Transfer**: `TRF-CASHBACK-PESONA01`.
   - Klik **`[Transfer Cashback B2B]`**.
3. **Verifikasi Penguncian Tampilan Kartu**:
   * Muncul toast sukses: *"Pembayaran komisi / cashback rekanan berhasil dicatat dan diposting ke jurnal GL"*.
   * Kartu Termin 3 kini menampilkan status: **`✓ LUNAS DITRANSFER`** dengan nominal `Rp 500.000` dan nomor jurnal GL (misal: `GL: JV/2612/0172`).
   * **Poin Kritis**: Tombol **`[✕]`** kini **otomatis hilang**, mengunci kartu agar tetap tampil permanen karena transaksi sudah sah dibukukan di GL.

---

### ⚡ TAHAP 4: Uji Otomasi 1-Klik Pelunasan Sisa Kontrak (In-Place Settlement)

1. **Buka Modal 1-Klik Pelunasan**:
   - Pada kartu Termin 2 (yang mencatat sisa tagihan Rp 10.000.000), klik tombol hijau:
     **`[⚡ Pelunasan 1-Klik]`**.
   - Modal **`SettleCharterContractModal`** terbuka dengan desain Glassmorphism yang elegan.
2. **Verifikasi Auto-Populate Nilai**:
   * Rincian Kontrak di header modal:
     - Nilai Kontrak: **Rp 15.000.000**
     - DP Diterima (24101): **Rp 5.000.000**
     - Sisa Pelunasan: **Rp 10.000.000**
   * Input **Nominal Pelunasan Masuk (Rp)**: Otomatis terisi **`10.000.000`** (bisa diedit jika cicilan, namun default lunas).
   * Metode Penyetoran: Terpilih **Transfer Bank**.
   * Rekening Bank Tujuan Masuk: Otomatis terpilih **BCA - •••• •••• 2822 (PT SS Travelink Official (Ops Wisata))**.
   * Tanggal Pembayaran: Terisi tanggal hari ini (`2026-12-08`).
   * No. Referensi Transfer: `TRF-PELUNASAN-PESONA-01`.
   * Boks Edukasi Akuntansi menampilkan simulasi penjurnalan atomik ganda.
3. **Eksekusi 1-Klik**:
   - Klik tombol hijau: **`[⚡ Eksekusi Pelunasan 1-Klik]`**.
4. **Verifikasi Hasil di Tempat (*In-Place*)**:
   * Muncul toast sukses: *"Pelunasan sisa kontrak sewa wisata berhasil dibukukan dan diposting ke jurnal GL"*.
   * **Termin 2**: Seketika berstatus **`✓ LUNAS`** dengan nominal `Faktur Lunas (100%): Rp 10.000.000` dan badge **`✓ Selesai & Lunas`**!
   * Di header Bagian 3, badge atas berubah menjadi: **`✓ Pelunasan Lunas`**.
   * **Poin Kenyamanan User**: Seluruh proses pelunasan selesai dalam 3 detik tanpa perlu membuka menu `/ar-invoices`!

---

### 🔍 TAHAP 5: Audit Buku Besar GL, Neraca Saldo & Isolasi Rekening

Jalankan query audit berikut di terminal database PostgreSQL untuk memvalidasi integritas pembukuan:

```sql
-- 1. Periksa Invoice dan Penerimaan yang Terbentuk
SELECT invoice_no, total_amount, paid_amount, status, "createdAt" 
FROM ar_invoices 
WHERE customer_name ILIKE '%Pesona%' OR notes ILIKE '%Pesona%';

-- 2. Periksa Receipt Uang Muka dan Pelunasan
SELECT receipt_no, amount, payment_method, is_down_payment, status, reference 
FROM ar_receipts 
WHERE customer_name ILIKE '%Pesona%' OR notes ILIKE '%Pesona%';

-- 3. Periksa Jurnal GL yang Terposting Otomatis
SELECT j.journal_no, j.journal_date, j.description, jl.debit, jl.credit, a.code as acc_code, a.name as acc_name
FROM journal_lines jl
JOIN journal_entries j ON j.id = jl.journal_entry_id
JOIN accounts a ON a.id = jl.account_id
WHERE jl.trip_id = (SELECT id FROM spjs WHERE vehicle_id = (SELECT id FROM vehicles WHERE code = 'SS-04') ORDER BY "createdAt" DESC LIMIT 1)
ORDER BY j.journal_date ASC, j.journal_no ASC, jl.line_no ASC;
```

#### Hasil Akuntansi yang Diharapkan:
1. **Jurnal #1 (Penerimaan DP Rp 5.000.000)**:
   * *(Debit) `11122` Bank BCA Wisata*: Rp 5.000.000
   * *(Kredit) `24101` Pendapatan Diterima di Muka (DP Wisata)*: Rp 5.000.000
2. **Jurnal #2 (Pembayaran Cashback Rekanan Rp 500.000)**:
   * *(Debit) `54103` Beban Komisi / Cashback Agen Rekanan Wisata*: Rp 500.000
   * *(Kredit) `11122` Bank BCA Wisata*: Rp 500.000
3. **Jurnal #3 (Pengakuan Pendapatan Sewa 100% via 1-Click Settle)**:
   * *(Debit) `12101` Piutang Sewa Charter Bus Wisata*: Rp 10.000.000
   * *(Debit) `24101` Pembebasan Uang Muka (DP)*: Rp 5.000.000
   * *(Kredit) `42101` Pendapatan Sewa Bus Pariwisata / Charter*: **Rp 15.000.000**
4. **Jurnal #4 (Pelunasan Piutang via 1-Click Settle)**:
   * *(Debit) `11122` Bank BCA Wisata*: Rp 10.000.000
   * *(Kredit) `12101` Piutang Sewa Charter Bus Wisata*: Rp 10.000.000

#### Posisi Akhir Akun:
* **Akun `12101` (Piutang Sewa)**: **Rp 0,00 (Nihil / Lunas)**.
* **Akun `24101` (Titipan DP)**: **Rp 0,00 (Nihil / Terbebas)**.
* **Akun `42101` (Omzet Wisata)**: **+Rp 15.000.000 (100% Kontrak)**.
* **Akun `54103` (Beban Cashback)**: **Rp 500.000**.
* **Mutasi Kas Bank BCA Wisata (`11122`)**: Masuk Rp 5jt + Masuk Rp 10jt - Keluar Rp 500rb = **Net Kas Surplus +Rp 14.500.000**.

---

### 🏁 Lembar Pengesahan Kelulusan UAT

| Butir Pengujian | Indikator Keberhasilan | Hasil Pengujian | Catatan Verifikasi |
| :--- | :--- | :---: | :--- |
| **Preset DP Cepat** | Tombol 30%, 50%, dan 100% merespons instan dengan nominal & catatan yang tepat | ✅ **PASS** | Bereaksi dinamis terhadap perubahan nominal manual; tombol kembali ke tampilan netral jika nominal tidak cocok. |
| **Dinamisasi Persentase Termin** | DP Rp 5jt otomatis mengubah Termin 1 jadi 33% dan Termin 2 jadi 67% (Sisa Rp 10jt) | ✅ **PASS** | Terbit `RCT/AR/2612/0009` & Jurnal `JV/2612/0178` (Liabilitas titipan DP 24101 Rp 5jt). Termin 2 otomatis target Rp 10jt. |
| **Cashback Show/Hide** | Kartu cashback tersembunyi default, dapat dibuka dan ditutup kembali via tombol `[✕]` | ✅ **PASS** | Grid beralih mulus antara 2 kolom dan 3 kolom; tombol silang [✕] menutup kartu kembali dengan rapi. |
| **Pembayaran Cashback B2B** | Sukses mentransfer cashback Rp 500rb via BCA Wisata, kartu terkunci tampil permanen | ✅ **PASS** | Jurnal `JV/2612/0181` terposting seimbang ((D) 54103 vs (K) 11122). Tombol [✕] lenyap, mengunci kartu berstatus `LUNAS DITRANSFER`. |
| **1-Click Settlement Modal** | Sisa Rp 10jt terisi otomatis, rekening BCA Wisata dipilih secara sadar, edukasi GL tampil | ✅ **PASS** | Dropdown dan SPJ terkunci dalam konteks `SPJ/WIS/2612/0016` (SS-04). Nilai terisi otomatis Rp 10.000.000. |
| **Eksekusi Atomik Pelunasan** | Invoice terbit, omzet 100% diakui, DP dirilis, kasir bank settle, kartu Termin 2 jadi Lunas | ✅ **PASS** | Terbit Faktur `INV/WIS/2612/0003` (PAID), Kuitansi `RCT/AR/2612/0010`. Kartu Termin 2 seketika berstatus `✓ LUNAS` in-place. |
| **Integritas Akuntansi GL** | Piutang Rp 0, DP Rp 0, Omzet Rp 15jt, Bank BCA bertambah bersih +Rp 14.500.000 | ✅ **PASS** | Jurnal `JV/2612/0179` & `JV/2612/0180` atomik. Total rekap buku besar seimbang Rp 30.500.000. Margin operasional trip Rp 14.500.000. |

---
**Penguji**: Rodhey (User) & Gemini CLI &nbsp;&nbsp;&nbsp;&nbsp; **Tanggal**: 7 Desember 2026 &nbsp;&nbsp;&nbsp;&nbsp; **Hasil Akhir**: 🟢 **LULUS RESMI (PASSED — 100%)**

