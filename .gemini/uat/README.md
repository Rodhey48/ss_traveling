# 🧪 Katalog Skenario User Acceptance Testing (UAT)
## PT SS Travelink Official — ERP Transportasi Bus & Keuangan Terintegrasi

Direktori ini memuat seluruh panduan dan skenario pengujian penerimaan pengguna (**User Acceptance Testing / UAT**) berbasis fitur (*feature-based*). Setiap dokumen dirancang sebagai panduan operasional interaktif di browser, dilengkapi dengan kredensial aktor, alur klik UI, poin validasi sistem, serta query verifikasi data ke database PostgreSQL.

---

### 📑 Standar Penamaan File UAT
Penamaan file menggunakan format modular berbasis kode fitur:
`uat-feat-[nomor]-[nama-fitur-kebab-case].md`

Contoh:
- `uat-feat-01-spj-operasional-akap-pp.md`
- `uat-feat-02-spj-wisata-charter-multiday.md`
- `uat-feat-03-spj-breakdown-armada-rollover.md`
- `uat-feat-04-kasir-settlement-discrepancy.md`
- `uat-feat-05-ar-ap-settlement-restoran-korlap.md`

---

### 📋 Daftar Skenario UAT per Fitur

| Kode UAT | Nama Fitur / Modul | Status | Fokus Pengujian Utama | Dokumen Panduan |
| :---: | :--- | :---: | :--- | :---: |
| **UAT-FEAT-01** | **SPJ Operasional AKAP Pulang-Pergi (PP) & Siklus Keuangan Penuh** | 🟢 **PASSED (100% Lulus)** | Penjadwalan, penerbitan SPJ 2 Leg, snapshot hak kru, pencairan UJ kasir, input pengeluaran jalan, tiket agen multi-class, kargo dinamis, rekonsiliasi kasir 2 kantong (anti-netting), auto-sync AR, posting jurnal GL atomik. | [`uat-feat-01-spj-operasional-akap-pp.md`](./uat-feat-01-spj-operasional-akap-pp.md) |
| **UAT-FEAT-01-ADV** | **Siklus Kompleks AKAP PP Multi-Channel, AP/AR Bank, Batch Transfer & Audit Profitabilitas** | 🟢 **PASSED (100% Lulus)** | Multi-channel tiket (Fisik, Agen Offline, OTA), pelunasan AR/AP OTA, 8 nota UJ bertingkat, 4 kargo resi, 2 RM, uang perpal, rekonsiliasi kasir BKM Rp 12.744jt, 3 batch transfer bank kantor, dan audit profitabilitas (44 pax PP & margin 46.77%). | [`uat-feat-01-advanced-akap-pp-multichannel.md`](./uat-feat-01-advanced-akap-pp-multichannel.md) |
| **UAT-FEAT-02** | **SPJ Sewa Pariwisata / Charter Multi-Day & B2B Partner** | 🟢 **PASSED (100% Lulus)** | Booking charter B2B, DP 30% akun `24101`, SPJ wisata N-hari, UJ awal + tambahan di jalan, early payout transfer bank kru, pelunasan AR 70%, settlement kasir pendapatan `42101`, audit profitabilitas. | [`uat-feat-02-spj-wisata-charter-multiday.md`](./uat-feat-02-spj-wisata-charter-multiday.md) |
| **UAT-FEAT-02B** | **Modernisasi Kontrak Dinamis & Direct 1-Click Settlement (Kasus B + Cashback)** | 🟢 **PASSED (100% Lulus)** | DP bebas/bulat (33%), dinamisasi termin, show/hide kondisional cashback rekanan B2B, dan eksekusi pelunasan sisa kontrak 1-klik (*Direct In-Place Settlement*) langsung di tempat tanpa membuka modul AR. | [`uat-feat-02b-kontrak-dinamis-1click-settlement.md`](./uat-feat-02b-kontrak-dinamis-1click-settlement.md) |
| **UAT-FEAT-03** | **Anomali AKAP: Emergency Breakdown & Penggantian Armada (Rollover UJ)** | 🟢 **PASSED (100% Lulus)** | Bus mogok di tol, penerbitan SPJ pengganti (`parent_spj_id`), estafet sisa UJ (*rollover*), proteksi anti-double revenue, pencatatan beban derek/bengkel ke aset bus rusak, laporan laba rugi ganda. | [`uat-feat-03-spj-breakdown-armada-rollover.md`](./uat-feat-03-spj-breakdown-armada-rollover.md) |
| **UAT-FEAT-04** | **Rekonsiliasi Kasir Bermasalah: Selisih Kas & Kemerdekaan Tutup Buku** | ⚪ *Planned* | Musyawarah kru di meja kasir (talangan tiket), investigasi selisih nota BBM hilang (`crew_cash_discrepancies`), otorisasi Finance Manager dispensasi `58101` vs klaim `12901`, tutup buku unblocked via akun `11999`. | `uat-feat-04-kasir-settlement-discrepancy.md` |
| **UAT-FEAT-05** | **Gelondongan Mitra: Servis Makan Restoran & Uang Koordinasi Lapangan** | ⚪ *Planned* | Akrual kupon makan per leg SPJ, fee korlap arah Barat/Timur, batch transfer bank kantor, generator pesan WhatsApp, proteksi anti-double billing modul AP Invoices. | `uat-feat-05-ar-ap-settlement-restoran-korlap.md` |

---

### 🔑 Matriks Aktor & Kredensial Akun Pengujian
Semua akun pengujian menggunakan password standar seragam: **`Asd123`**

| Role Sistem | Email Pengguna | Nama Personel | Tupoksi Pengujian |
| :--- | :--- | :--- | :--- |
| **`SUPER_ADMIN`** | `superadmin@sstravel.com` | Super Admin | Akses konfigurasi master sistem, manajemen user, role, dan menu |
| **`DIRECTOR`** | `director@sstravel.com` | Pak Wira (Direksi) | Monitoring dashboard eksekutif & review laporan finansial |
| **`FINANCE_MANAGER`** | `finance.manager@sstravel.com` | Pak Hendro (FM) | Otorisasi transfer treasury, resolusi selisih kasir, tutup buku fiskal |
| **`ACCOUNTANT`** | `accountant@sstravel.com` | Mbak Dewi (Akuntan) | Audit jurnal GL, rekonsiliasi bank, buku besar, laba rugi trip |
| **`FINANCE_AR_AP`** | `finance.arap@sstravel.com` | Staff AR/AP | Pengelolaan faktur piutang agen/klien & utang vendor |
| **`POOL_CASHIER`** | `cashier.ciputat@sstravel.com` | Mas Deni (Kasir Pool) | Pencairan fisik UJ, verifikasi setoran supir, rekonsiliasi 2 kantong |
| **`OPS_ADMIN`** | `ops.admin@sstravel.com` | Dispatcher Operasional | Input jadwal perjalanan, penugasan armada/kru, penerbitan SPJ |
| **`FIELD_COORDINATOR`** | `field.coordinator@sstravel.com` | Korlap Barat | Monitoring jadwal & koordinasi lapangan terminal |
| **`CREW_DRIVER`** | `driver.budi@sstravel.com` | Pak Budi (Supir 1) | Personel supir utama perjalanan bus SS-01 |
| **`CREW_DRIVER`** | `driver.joko@sstravel.com` | Pak Joko (Supir 2) | Personel supir cadangan perjalanan bus SS-01 |
| **`CREW_CONDUCTOR`** | `conductor.anto@sstravel.com` | Mas Anto (Kondektur) | Personel kondektur / asisten perjalanan bus SS-01 |
