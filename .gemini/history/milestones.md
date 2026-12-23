# Project Milestones: SS Traveling

## Phase 10: Production Cloud Infrastructure — GCP Cloud Run & Cloud SQL Deployment (Completed — 2026-12-14)

### 2026-12-23: Implementasi Beban Admin Transfer Bank pada Alur Keuangan
- **COA dan Skema Database**: Menambahkan akun `59103` (Beban Administrasi Transfer Bank) serta kolom `admin_fee` pada transfer dana, pembayaran AP, transaksi kasir, pembayaran kru, settlement restoran/korlap, dan pencairan UJ melalui dua migrasi TypeORM.
- **Posting Jurnal Backend**: Menerapkan pencatatan biaya admin sebagai debit beban dan menambahkan nilainya pada kredit rekening sumber untuk transaksi transfer bank di AP, cashback charter, transfer dana, settlement kru/restoran/korlap, pencairan UJ, dan settlement kasir.
- **Integrasi Frontend**: Menambahkan input biaya admin opsional dan ringkasan total penarikan di sejumlah form pembayaran. Pada halaman `/ap`, `PayApInvoiceModal` sudah menyediakan input manual/preset, mengirim `adminFee` ke API, dan backend menyimpan serta membukukannya ke jurnal.
- **Catatan Lanjutan**: `PayCharterCashbackModal` sudah memiliki state dan mengirim `adminFee`, tetapi belum memiliki kontrol input biaya admin di UI. Kolom database harus tersedia melalui migrasi sebelum alur dijalankan. Verifikasi test tidak dijalankan pada sesi ini.

### 2026-12-22: Pemisahan Siklus Operasional vs Finansial SPJ (Maker-Checker), Fitur Kunci/Buka Kunci Keuangan, & Restrukturisasi Toolbar SPJ Finance
- **Arsitektur Pemisahan Siklus Operasional & Finansial (Maker-Checker)**:
  - **Kepulangan Armada Bus Tanpa Penguncian Keuangan Prematur**:
    * Mengubah `SpjService.complete` agar murni memperbarui `operationalStatus` menjadi `COMPLETED` dan mencatat `operationallyCompletedAt`, tanpa mengubah `financialStatus`.
    * Status finansial tetap berada pada **`PENDING_SETTLEMENT`** saat armada tiba di pool garasi, sehingga tim admin/finance tetap memiliki hak akses penuh untuk menginput nota fisik susulan (BBM, Tol, Cuci, Parkir), kupon makan, dan tiket/kargo.
  - **Mekanisme Penguncian Keuangan Terpisah (`POST /api/v1/spjs/:id/finance/lock`)**:
    * Menambahkan method `lockFinancialReview` di `SpjService` dan endpoint di `SpjController`.
    * Mengubah status finansial dari `PENDING_SETTLEMENT` menjadi **`UNDER_REVIEW`** saat staf admin/finance selesai menginput nota dan siap mengajukan rekonsiliasi ke Meja Kasir Pool.
    * Seluruh form biaya, tiket, kupon, dan kompensasi otomatis dibekukan (*Freeze*) saat `UNDER_REVIEW` untuk mencegah perubahan angka di belakang layar saat kasir sedang menghitung fisik kas.
  - **Mekanisme Buka Kunci untuk Koreksi (`POST /api/v1/spjs/:id/finance/unlock`)**:
    * Menambahkan method `unlockFinancialReview` di `SpjService` dan endpoint di `SpjController`.
    * Memungkinkan staf admin atau kasir pool membuka kembali kunci keuangan (`UNDER_REVIEW` ➔ `PENDING_SETTLEMENT`) jika ditemukan nota tertinggal atau selisih yang harus direvisi sebelum closing akuntansi (`SETTLED`).
  - **Unit Testing**: Menambahkan unit test `lockFinancialReview` dan `unlockFinancialReview` di `spj.service.spec.ts` (17 tests passed 100%).
- **Restrukturisasi & Standardisasi Toolbar UI SPJ Finance (`/spjs/:id/finance`)**:
  - **Bagian 1 (Amplop Uang Jalan)**: Menata 4 tombol aksi (`Cairkan UJ`, `Kembalikan Sisa`, `Minta Tambahan UJ`, `Estafet Rollover`) sejajar di sisi kanan atas dengan grid 2x2 responsif di mobile, serta memindahkan 4 indikator saldo ke kartu sub-bar ringkas berlatar lembut.
  - **Bagian 2 (Biaya Operasional)**: Membuka tombol `+ Catat Pengeluaran` selama status `PENDING_SETTLEMENT`, dan menguncinya hanya saat status `UNDER_REVIEW` atau `SETTLED`.
  - **Bagian 3 (Deklarasi Kas & Tiket Agen)**: Merapikan tombol aksi `+ Input Tiket Agen` dan `+ Tiket Langsung / Kargo`, memindahkan metrik omzet bruto ke kartu sub-bar terpisah, dan mengunci form saat `UNDER_REVIEW` atau `SETTLED`.
  - **Bagian 6 (Hak Kompensasi Kru)**: Menampilkan tombol hak akomodasi secara kontekstual (`+ Uang Perpal Kru` untuk AKAP, `+ Uang Hotel Kru` untuk Wisata), menghilangkan tombol mati yang tidak relevan, dan memindahkan ringkasan kompensasi ke kartu sub-bar.
  - **Header & Banners**: Menambahkan tombol `[🔒 Kunci Keuangan & Siapkan Kasir]` dan `[🔓 Buka Kunci (Revisi Admin)]` serta banner informatif `UNDER_REVIEW`.
- **Pembersihan Teks Deskripsi Komisi Kargo (Zero UUID Noise)**:
  - Mengembangkan helper `formatCrewPaymentNotes` di `utils.ts` untuk membersihkan tag teknis `[DeclID: ...]` dari antarmuka pengguna.
  - Menerjemahkan enum mentah `CARGO_MOTORCYCLE` menjadi label ramah pengguna: **`Komisi Kargo: Paket Sepeda Motor (40%)`** tanpa merusak relasi internal database.
- **Penyelarasan Beban Koordinasi Lapangan ke Deferred Settlement Posting (`SETTLED` Only)**:
  - Mengubah `coordination-fees.service.ts` agar jurnal akrual GL (`52105` Beban Koordinasi vs `22102` Utang Koordinasi) **HANYA** diposting saat SPJ berstatus **`SETTLED`** di meja kasir pool, seragam dengan BBM, Tol, Tiket, Kargo, dan Servis Makan.
  - Menambahkan *self-healing reversal* otomatis yang membalikkan jurnal prematur yang sempat terbit sebelum `SETTLED`, sehingga Buku Besar GL tetap bersih dan bebas dari utang akrual palsu.
  - Unit test `coordination-fees.service.spec.ts` (8 passed 100%) memverifikasi bahwa jurnal tidak terbit selama SPJ masih `IN_PROGRESS` maupun `COMPLETED` (sebelum kasir pool).
- **Proteksi Immutability Transaksi Berjurnal di Seluruh Bagian SPJ**:
  - Menerapkan aturan integritas akuntansi mutlak: setiap baris transaksi yang telah memiliki jurnal GL (`journalId`) atau berstatus `VERIFIED`/`PAID` tidak dapat diedit atau dihapus.
  - Tombol aksi Edit dan Hapus di frontend otomatis disembunyikan dan digantikan dengan label **`🔒 Terkunci (GL)`** pada:
    1. Bagian 5: Beban Koordinasi Lapangan (jika ber-GL).
    2. Bagian 3: Deklarasi Tiket Agen & Kargo (jika ber-GL / verified).
    3. Bagian 4: Kupon Servis Makan Restoran Mitra (jika ber-GL).
    4. Bagian 2: Biaya Operasional BBM & Tol (jika approved / ber-GL).
    5. Bagian 6: Hak Kompensasi Kru (jika status `PAID` / early payout).
  - Guard di backend service (`coordination-fees`, `spj-revenue`, `restaurant-settlements`, `crew-meal-payments`) secara ketat melempar `BadRequestException` jika ada upaya modifikasi data yang sudah terikat jurnal GL.
- **Penyempurnaan Alur Operasional Daftar SPJ (`/spjs`)**:
  - Menghapus tombol ambigu *"Selesai"* dari tabel daftar SPJ untuk mencegah salah klik penutupan perjalanan.
  - Menambahkan tombol **`[📍 Tiba di Pool]`** berwarna sky-blue dengan modal konfirmasi edukatif yang menjelaskan bahwa aksi tersebut murni mencatat kepulangan fisik armada bus dan belum mengunci keuangan.
- **Verifikasi Kualitas Penuh**:
  - Backend NestJS build (`yarn build`): Sukses 100% tanpa error.
  - Backend unit tests (`spj.service`, `spj-revenue.service`, `coordination-fees.service`): Sukses 100%.
  - Frontend TypeScript & Vite build (`yarn build`): Sukses 100% tanpa error.

### 2026-12-21: Standardisasi COA Akomodasi Kru (52106), Penguncian Uang Perpal Khusus AKAP, dan Penambahan Hak Uang Hotel Kru Wisata
- **Arsitektur Akun COA & Klasifikasi Hak Kru**:
  - **Penyelarasan Akun COA Perpal (`52106`)**: Memindahkan pemetaan beban Uang Perpal Kru (`PERPAL_ALLOWANCE`) dari `53101` ke **`52106` (`Beban Akomodasi & Penginapan Kru Bus`)** di seluruh 3 touchpoint akuntansi:
    1. Early Payout Mid-Trip via Bank (`disburseEarly` di `CrewMealPaymentsService`).
    2. Rekonsiliasi Kasir Pool (baik saat dibayar tunai `totalCashPaid` maupun saat diakrualkan `unpaidCrewPayments` di `CashierSettlementService`).
    3. Pelunasan Payroll Kantor (`createBatchSettlement` di `CrewSettlementsService`).
  - **Penambahan Hak Uang Hotel Kru Wisata (`HOTEL_ALLOWANCE`)**:
    * Menambahkan nilai enum baru `HOTEL_ALLOWANCE` pada enum PostgreSQL `crew_meal_payment_category_enum` via migrasi TypeORM `1794530000000-AddHotelAllowanceToCrewMealPaymentCategory.ts`.
    * Memetakan `HOTEL_ALLOWANCE` ke akun COA yang sama: **`52106` (`Beban Akomodasi & Penginapan Kru Bus`)**.
- **Backend Service & Controller Layer**:
  - `CrewMealPaymentsService`:
    * Memvalidasi guard `addPerpalPayment`: Khusus layanan AKAP. Melempar `BadRequestException` jika dicoba pada SPJ Wisata.
    * Menambahkan method `addHotelPayment`: Khusus layanan Wisata (`TripServiceType.WISATA`). Melempar `BadRequestException` jika dicoba pada SPJ non-Wisata.
    * Memperbarui `disburseEarly` agar mendebit akun `52106` untuk kategori `PERPAL_ALLOWANCE` maupun `HOTEL_ALLOWANCE`.
  - `SpjFinanceController`:
    * Menambahkan endpoint baru `POST /api/v1/spjs/:id/crew-payments/hotel` dengan DTO `AddHotelPaymentDto`.
  - `CashierSettlementService`:
    * Mendukung pemetaan debit otomatis `52106` untuk `PERPAL_ALLOWANCE` dan `HOTEL_ALLOWANCE` saat settlement kasir pool.
  - `CrewSettlementsService`:
    * Mendukung pemetaan debit `52106` dan deskripsi `Uang Hotel Kru` pada saat batch payroll dieksekusi.
  - **Unit Testing**: 11 unit tests di `crew-meal-payments.service.spec.ts` dan 3 unit tests di `crew-settlements.service.spec.ts` lulus 100%.
- **Frontend UI & Interaksi Komponen (`/spjs/:id/finance` & `/finance/crew-settlements`)**:
  - `SectionCrewCompensations`:
    * **Lock Tombol Uang Perpal**: Khusus AKAP. Terkunci/disabled dengan tooltip informatif jika SPJ adalah `isWisata`.
    * **Tombol Baru Hak Uang Hotel Kru**: Khusus Wisata. Terkunci/disabled dengan tooltip informatif jika SPJ adalah AKAP. Berwarna teal modern (`bg-teal-600`) saat aktif pada SPJ Wisata.
    * **Badge Kategori**: Menampilkan badge `🚌 Uang Perpal Terminal (AKAP)` dan `🏨 Uang Hotel Kru (Wisata)` dengan tooltip COA `52106`.
  - `HotelModal`: Komponen dialog modal baru untuk menginput nama hotel/kota penginapan, jumlah malam, nominal per orang per malam, pilihan kru, dan jadwal pencairan (Rekonsiliasi Kasir vs Transfer Bank Segera).
  - `/finance/crew-settlements`: Menambahkan opsi filter dan badge `🏨 Uang Hotel Kru (52106)` pada tab tagihan siap bayar dan riwayat transfer.
- **Verifikasi Kualitas Penuh**:
  - Backend NestJS build (`yarn build`): Sukses 100% tanpa error.
  - Frontend TypeScript & Vite build (`yarn build`): Sukses 100% tanpa error.
  - Test suites (`crew` & `cashier`): 5 suites, 33 tests lulus 100%.

### 2026-12-21: Presisi Alur Beban Koordinasi Lapangan (Korlap), Fitur Edit Fleksibel UI & Proteksi Antrean Transfer Bank (Anti-Negative Liability)
- **Koreksi Presisi Penentuan Koordinator Lapangan Per-Leg Perjalanan PP**:
  - Mengeliminasi bug di mana leg kepulangan (Yogyakarta ➔ Jakarta) keliru dipetakan ke Koordinator Barat (`KOR-BRT-01`), karena pengecekan `spj.routeId` master trip menimpa arah leg.
  - Mengembangkan helper `isCityMatch` dua arah untuk mengenali koridor Barat (Jakarta, Tangerang, Ciputat, Pulo Gebang, dll.) dan koridor Timur (Yogyakarta, Giwangan, Jombor, Magelang, Solo, dll.) secara akurat.
  - Memperbarui data SPJ `SPJ/AKP/2612/0002` di database sehingga Leg 1 otomatis memegang `KOR-BRT-01` (H. Ahmad Sodik) dan Leg 2 memegang `KOR-TMR-01` (Bambang Triyono).
- **Fitur Penyesuaian Fleksibel (Edit) Uang Koordinasi dari UI**:
  - Menyediakan endpoint backend baru `PUT /api/v1/finance/coordination-fees/:id` dengan DTO `UpdateSpjCoordinationFeeDto` (koordinator, tarif pax, jumlah tiket, catatan) dan proteksi status `UNPAID` serta non-`SETTLED`.
  - Memperbaiki validasi query `CoordinatorFilterDto.isActive` dengan `@Transform` boolean parsing dan memperluas izin endpoint `GET /api/v1/partners/coordinators` mencakup `SPJ:read`.
  - Mengembangkan komponen dialog `EditCoordinationFeeModal` di frontend dan menambahkan tombol aksi `[✏️ Sesuaikan Uang Koordinasi]` di tabel Bagian 5 SPJ Finance.
- **Proteksi Akuntansi Antrean Transfer Bank Koordinasi (Anti-Negative Liability)**:
  - Selaras dengan modul Servis Makan Restoran, antrean transfer gelondongan di `CoordinationFeesService.getPendingCoordinationFees` kini **mewajibkan `spj.financialStatus = 'SETTLED'`**.
  - SPJ yang masih draf operasional (`IN_PROGRESS` / belum rekonsiliasi kasir) tidak akan muncul di antrean transfer `/finance/coordination-fees`, mencegah pembayaran prematur sebelum hutang diakui di Buku Besar.
  - Ditambahkan validasi penolakan di `createBatchSettlement` jika ada SPJ yang belum `SETTLED`.
  - **Siklus Status 3-Tahap pada Tabel Bagian 5 SPJ Finance**:
    * `⏳ Draf (Menunggu Rekonsiliasi Kasir)`: Saat SPJ masih dalam perjalanan / belum ditutup kasir pool.
    * `🟡 Terakrual (Siap Ditransfer Kantor)`: Setelah kasir pool menyelesaikan SPJ dan jurnal akrual GL terbit.
    * `✓ Lunas`: Setelah kantor pusat mentransfer dana via batch transfer bank (`/finance/coordination-fees`).
- **Pemisahan Alur Payroll Kompensasi Kru (Anti-Double Payout & Separation of Concerns)**:
  - Membedakan tegas antara transfer darurat di jalan (Early Payout perorangan via tombol `[💸 Transfer Bank]` di Bagian 6 SPJ) dengan antrean payroll gelondongan di `/finance/crew-settlements`.
  - Memperketat `CrewSettlementsService.getPendingPayments` agar kompensasi reguler (`AT_SETTLEMENT`) **hanya muncul setelah SPJ berstatus `SETTLED`** (kecuali kompensasi insidental yang spesifik bertipe `EARLY_DISBURSEMENT`).
  - Menambahkan validasi penolakan pada `createBatchSettlement` jika ada hak kru reguler pada SPJ yang belum `SETTLED`.
  - Menulis test suite komprehensif `crew-settlements.service.spec.ts` (3 tests passed 100%).
- **Verifikasi Kualitas Penuh**:
  - Backend NestJS build (`yarn build`): sukses 100% tanpa error.
  - Unit test `crew-settlements.service.spec.ts`, `coordination-fees.service.spec.ts`, `restaurant-settlements.service.spec.ts`, dan `partners.service.spec.ts`: lulus 100% (27/27 unit tests passed).
  - E2E test `coordinators.e2e-spec.ts`: lulus 100% (6/6 e2e tests passed).
  - Frontend TypeScript & Vite build (`yarn build`): sukses 100% (0 error TypeScript).

### 2026-12-18: Perbaikan Pemetaan COA Beban SPJ, Penyempurnaan Modul Servis Makan Restoran & Proteksi Antrean Transfer Bank
- **Perbaikan Presisi Pemetaan Akun COA Beban Operasional di Meja Kasir Pool (`CashierSettlementService`)**:
  - Mengeliminasi bug kritis di mana pengeluaran operasional non-tol/parkir secara keliru jatuh ke akun default Beban BBM (`51101`).
  - Memperluas query akun COA (`accountRepo.find`) dan memetakan setiap `SpjExpenseType` secara spesifik:
    * `FUEL` ➔ `51101` Beban Bahan Bakar Minyak (Solar Bus)
    * `RESTAURANT_MEAL_SERVICE` ➔ `51102` Beban Service Makan Penumpang Restoran Mitra
    * `TOLL` ➔ `52101` Beban Tol / Top-up E-Toll Perjalanan
    * `PARKING`, `PARKING_TOURISM`, `RETRIBUTION` ➔ `52102` Beban Parkir, TPR, & Penyeberangan Ferry
    * `OTHER` ➔ `52103` Beban Cuci Bus & Perlengkapan Armada
    * `COORDINATOR_FEE` ➔ `52105` Beban Koordinasi Lapangan & Pengurus Jalur
    * `CREW_LODGING` ➔ `52106` Beban Akomodasi & Penginapan Kru Bus
    * `EMERGENCY_REPAIR` ➔ `55104` Beban Ban Bus (Baru & Vulkanisir / Tambal Ban) atau `55101` Servis Darurat
    * `TOWING` ➔ `55101` Beban Servis & Perawatan Rutin Armada (Derek Resmi Tol)
- **Penyederhanaan Sumber Dana Beban & Isolasi Saldo UJ Supir**:
  - Menyederhanakan pilihan sumber dana pengeluaran operasional menjadi hanya `UJ` (Uang Jalan supir) dan `OFFICE_BANK` (Transfer Bank Kantor).
  - Biaya bersumber `OFFICE_BANK` dicatat murni sebagai log biaya ritase tanpa memotong saldo modal supir (Kantong 1) dan tanpa membebankan supir saat rekonsiliasi kasir.
  - Mengaktifkan tombol hapus nota pengeluaran operasional di frontend selama SPJ belum ditutup kasir (`!isSettled`), dengan pembalikan saldo `balance` UJ otomatis di backend.
- **Penyempurnaan Modul Servis Makan Penumpang & Proteksi Antrean Pelunasan Restoran**:
  - **Fitur Edit Kupon Makan Eksplisit**: Mengembangkan komponen `MealCouponModal` agar mendukung `existingRecord` secara in-place: memuat otomatis nama restoran, jumlah kupon aktual, tarif per pax, dan catatan selisih, serta mengubah tombol menjadi "Simpan Perubahan Kupon".
  - **Pemberantasan Kalkulasi Fiktif & Pembersihan Cache**: Leg yang belum dicatat kupon makannya kini menampilkan tanda `-` dan tagihan Rp 0 (bukan memaksakan kalkulasi tarif dikali manifes penumpang). Backend `deleteSpjMealRecord` kini otomatis membersihkan cache `mealPaxCount` pada tabel `spj_legs`.
  - **Proteksi Akuntansi Antrean Transfer Bank (Anti-Negative Liability)**:
    * Antrean pelunasan siap bayar di `RestaurantSettlementsService.getPendingMealRecords` dan penarikan SPJ di `ApService.findUnbilledSpjsForRestaurant` kini **mewajibkan `spj.financialStatus = 'SETTLED'`**.
    * SPJ yang masih draf operasional (`IN_PROGRESS`) tidak akan muncul di antrean transfer Finance, mencegah pembayaran prematur sebelum hutang diakui di Buku Besar.
    * Ditambahkan validasi penolakan di `createBatchSettlement` jika ada SPJ yang belum `SETTLED`.
  - **Siklus Status 3-Tahap pada Tabel Servis Makan SPJ**:
    * `⏳ Draf (Menunggu Settlement Kasir)`: Saat SPJ masih dalam perjalanan / belum ditutup kasir.
    * `🟡 Terakrual (Siap Ditransfer Kantor)`: Setelah kasir pool menyelesaikan SPJ dan jurnal akrual GL terbit.
    * `✓ Lunas`: Setelah kantor pusat mentransfer dana via batch transfer bank.
- **Penyempurnaan UI/UX Manifes Cepat, Formatting Mata Uang & Modal Kasir**:
  - Merapikan tabel `QuickAgentTicketModal` ke dalam 5 kolom padat tanpa scroll horizontal, tab segmented leg berkontras tinggi (sky-600 aktif), dan tombol tambah terpusat di header.
  - Memperbaiki bug parsing nominal rupiah pada database desimal PostgreSQL (`parseFloat` vs `replace(/\./g, '')`) yang sempat menyebabkan lonjakan harga tiket 100x.
  - Menambahkan guard proteksi operasional pada tombol *Reopen SPJ* di kasir pool.
  - Mengonsolidasikan aksi baris tabel SPJ menggunakan dropdown menu rapi.
- **Agenda Sesi Berikutnya**:
  - Menyelesaikan SPJ `SPJ/AKP/2612/0002`: Verifikasi dan finalisasi Bagian 5 (Beban Koordinasi Lapangan) dan Bagian 6 (Hak Kompensasi Kru).
  - Melakukan eksekusi penutupan perjalanan (COMPLETED) dan Settlement Kasir Pool hingga penerbitan bukti kas BKM dan jurnal GL atomik.
- **Verifikasi Kualitas Penuh**:
  - Backend NestJS build (`yarn build`): sukses 100% tanpa error.
  - Seluruh unit test modul cashier dan restaurant-settlements lulus 100% (20/20 unit tests passed).
  - Frontend TypeScript & Vite build (`yarn build`): sukses 100% (0 error TypeScript).

### 2026-12-17: Refactoring Keuangan SPJ ke Deferred Settlement Posting & Fitur Quick Input Manifes Tiket Operasional
- **Arsitektur Akuntansi Terpadu: Penundaan Jurnal Prematur ke Cashier Pool Settlement (*Deferred Settlement Posting*)**:
  - **Draf Kerja Operasional Mid-Trip Bebas Jurnal GL**:
    * Mengubah proses pencatatan tiket agen (`TICKET_AGENT`), tiket langsung (`TICKET_CASH`), kargo bagasi (`CARGO_MOTORCYCLE`, `CARGO_BOX`), dan kupon makan restoran mitra (`SpjMealRecordEntity`) di tengah perjalanan agar berstatus draf kerja operasional (`DECLARED` / `UNPAID`).
    * Menghapus posting otomatis jurnal akrual GL dan pembuatan faktur AR/AP prematur saat deklarasi dibuat di jalan (`SpjRevenueService.create` & `RestaurantSettlementsService.recordSpjMeal`), sehingga operasional di lapangan tidak lagi mengotori buku besar atau menyulitkan koreksi saat terjadi revisi jumlah penumpang/barang di tengah rute perjalanan.
  - **Endpoint Edit Draf Penerimaan (`PUT /api/v1/spjs/revenues/:id`)**:
    * Membangun `UpdateSpjRevenueDeclarationDto` dan endpoint `PUT /api/v1/spjs/revenues/:revenueId` di `SpjFinanceController`.
    * Memungkinkan staf operasional mengoreksi jumlah tiket (`ticketCount`), tarif per lembar (`ticketPrice`), total nominal bruto (`amount`), hak komisi agen (`agentCommissionAmount`), metode penyerahan setoran (`settlementType`), nomor resi manifes (`sourceReference`), kelas kursi (`seatClassId`), rekening bank tujuan, catatan, maupun pemindahan leg perjalanan.
    * Dilengkapi mekanisme sinkronisasi kuota penumpang otomatis pada tabel `spj_legs`: saat jumlah tiket atau leg diubah, kuota penumpang leg lama otomatis berkurang dan leg baru otomatis bertambah secara real-time.
    * Diproteksi guard: deklarasi yang sudah diverifikasi kasir (`VERIFIED`) atau SPJ yang telah tutup buku (`SETTLED`) tidak dapat diubah lagi (*tamper-proof*).
  - **Penyederhanaan Penghapusan Draf (`SpjRevenueService.delete`)**:
    * Penghapusan draf penerimaan kini menjadi operasi database bersih tanpa meninggalkan sampah pembalikan jurnal GL (*zero journal reversal noise*), tetap menjaga pembersihan komisi kargo kru di `crew_meal_payments` dan penyesuaian kuota penumpang leg.
  - **Pusat Finalisasi Jurnal & AR/AP di Meja Kasir Pool (`CashierSettlementService.processSettlement`)**:
    * Menempatkan titik potong resmi (*cut-off point*) pembukuan akuntansi pada saat kasir pool memproses settlement kepulangan bus.
    * Menginjeksi `SpjRevenueService` dan `RestaurantSettlementsService` ke dalam `CashierSettlementService`.
    * Saat settlement diverifikasi kasir:
      - Seluruh draf tiket agen (`TICKET_AGENT` / `AGENT_DEPOSIT`) yang belum memiliki jurnal otomatis difinalisasi via `finalizeAgentTicket`: memposting jurnal akrual resmi `SPJ-AGENT-REV-${id}` (Debit Piutang Agen `12102/12103` & Beban Komisi `54101` vs Kredit Pendapatan Tiket `41101` & Utang Komisi `22101`), menerbitkan faktur AR Invoice resmi (`INV/AR/YYMM/XXXX`) serta tagihan komisi AP Invoice (`BILL/YYMM/XXXX`).
      - Untuk tiket agen dengan setoran fisik supir (`CASH_TO_CREW`), faktur AR otomatis berstatus `PAID` saat kasir menerima uangnya.
      - Seluruh kupon servis makan restoran mitra (`SpjMealRecordEntity`) yang belum dijurnal otomatis difinalisasi via `syncSpjMealAccruals`: memposting jurnal akrual resmi `(D) 51102 Beban Servis Makan vs (K) 21101 Utang Usaha Restoran Mitra`.
      - Rekonsiliasi kasir pool di `postSettlementReconciliationJournal` mengkredit akun `12103` (Piutang Agen Offline) saat kas fisik supir diterima kasir, sehingga seluruh Buku Besar GL dan sub-ledger tetap 100% seimbang (*balanced double-entry*).
- **Fitur Quick Manifest Hub untuk User Operasional (Non-Finance)**:
  - **Komponen Modal `QuickAgentTicketModal` Berbasis List & In-Place Management**:
    * Dibangun khusus untuk dispatcher, checker, dan pengawas pool (non-finance) agar dapat melihat daftar manifes tiket agen untuk SPJ terkait serta mengelolanya langsung dari luar halaman keuangan SPJ.
    * **KPI Metrics Header**: Menampilkan ringkasan agregat seketika: Total Tiket Manifes (Pax & Transaksi), Total Omzet Bruto (Rp), Total Tagihan Komisi Agen Mitra (Rp), dan Total Kas Fisik Kru Kantong 2 yang wajib disetor ke Kasir Pool.
    * **Interactive Table & Filter Search**: Menampilkan seluruh transaksi tiket agen yang telah disuntikkan ke SPJ dengan detail mitra agen, rute leg, kelas kursi & pax, nominal bruto, komisi, metode setoran (`CASH_TO_CREW`, `BANK_TRANSFER`, `CASH_TO_OFFICE`), no. resi manifes fisik, catatan, serta badge status (Draf Operasional vs Terverifikasi). Dilengkapi pencarian instan (search filter).
    * **Form Tambah & Edit In-Place**: Tombol `[+ Tambah Tiket Agen]` dan `[✏️ Edit]` membuka form langsung di dalam modal (tanpa pop-up berlapis): pilihan rute/leg perjalanan SPJ, pilihan mitra agen loket/OTA, pilihan kelas kursi armada bus, jumlah penumpang (Pax) dengan tombol step `[- / +]`, auto-lookup tarif via `FareService.calculateFare`, auto-kalkulasi komisi agen via `AgentService.calculateCommission`, pemilihan metode penyerahan setoran uang, nomor resi manifes, dan catatan penumpang.
    * **Hapus Draf dengan Konfirmasi Aman**: Tombol `[🗑️]` memfasilitasi pembatalan draf tiket agen via `ConfirmDialog` terintegrasi, yang otomatis mengurangi kuota penumpang pada leg SPJ terkait.
    * Menyajikan banner edukasi ramah: menerangkan bahwa data tersimpan sebagai draf manifes operasional yang langsung menambah kuota manifes penumpang pada leg SPJ, dan pembukuan resmi akan difinalisasi kasir saat bus tiba di pool.
  - **Integrasi Tombol Aksi di Daftar SPJ (`/spjs`) & Detail Modal**:
    * Menambahkan tombol aksi **`[🎫 Manifes Tiket]`** (`Ticket` icon dengan aksen sky-blue) di setiap baris tabel dokumen SPJ yang sedang aktif di rute.
    * Menambahkan tombol aksi **`[🎫 Manifes Tiket Agen]`** di footer modal `SpjDetailModal`.
- **Dukungan Edit Draf di Halaman Keuangan SPJ (`/spjs/:id/finance`)**:
  - Pada Section 3 (Deklarasi Kas & Penjualan Tiket Agen), menambahkan tombol **`[✏️ Edit]`** di samping tombol hapus `[🗑️]` untuk setiap baris deklarasi yang belum diverifikasi kasir.
  - Modal `AgentTicketModal` dan `RevenueFormModal` kini mendukung mode edit (`editingDeclaration`): otomatis memuat nilai yang telah tersimpan, mengubah judul menjadi *"Edit Draf Penjualan Tiket/Penerimaan"*, dan memanggil endpoint `updateRevenue`.
  - Memperbarui badge status tiket agen yang belum diverifikasi menjadi badge sky-blue informatif: **`[📝 Draf Operasional]`** dengan penjelasan alur penyerahan kas ke kasir pool.
- **Verifikasi Kualitas Penuh**:
  - Backend unit tests: 42 test suites, 371 tests passed 100%.
  - Backend NestJS build (`yarn build`): sukses 100% tanpa error.
  - Frontend TypeScript & Vite build (`yarn build`): sukses 100% tanpa error maupun warning tipe.
  - E2E Lifecycle test (`spj-finance-lifecycle.e2e-spec.ts`): disesuaikan untuk menguji draf tiket mid-trip, verifikasi edit draf via `PUT`, dan penegasan finalisasi AR/AP serta jurnal GL pada saat rekonsiliasi kasir pool.

### 2026-12-17: API Estimasi Nomor Urut SPJ Riil (Preview Sequence) & Integrasi Refresh Pratinjau di Modal Review SPJ
- **Backend API & Service Penomoran Dokumen (`DocumentSequenceService` & `SpjService`)**:
  - **Dukungan Prefix Dinamis pada `DocumentSequenceService.previewNextNumber`**:
    * Menambahkan parameter opsional `prefix?: string` dan `padding = 4` agar kalkulasi estimasi sekuensial menghasilkan format dokumen yang tepat (misal `SPJ/AKP/2612/0006`) sekalipun baris counter periode tersebut belum pernah di-insert di tabel database.
  - **Service Method `SpjService.previewNextSpjNumber`**:
    * Mengkalkulasi `periodKey` (`YYMM`), prefix layanan (`AKP`, `WIS`, atau `SHT`), mengecek sekuensial terakhir dari database `document_sequences` tanpa meng-increment counter (*read-only*).
    * Dilengkapi algoritma *self-healing* yang memverifikasi nomor ke tabel `spjs` sehingga jika nomor pernah terpakai dari seeder/migrasi lama, nomor estimasi otomatis melompat ke nomor urut berikutnya yang unik.
  - **Endpoint Controller `GET /api/v1/spjs/preview-number`**:
    * Ditempatkan sebelum `@Get(':id')` untuk mencegah routing collision di NestJS.
    * Diproteksi hak akses `@RequireAnyPermissions('SPJ:read', 'SPJ:create', 'TripSchedules:read')` agar dispatcher dan staf operasional dapat melihat pratinjau nomor resmi tanpa memerlukan hak akses keuangan akuntansi (`Accounts:read`).
  - **Pengujian Unit Backend (`spj.service.spec.ts`)**:
    * Menambahkan test cases baru untuk memverifikasi estimasi sekuensial dan mekanisme self-healing duplikasi (21 tests passed, seluruh 42 suites / 369 tests backend lulus 100%).
- **Frontend Service & Dialog Konfirmasi SPJ (`ReviewPublishSpjModal.tsx`)**:
  - Menambahkan method `SpjService.previewNextNumber` di frontend service layer.
  - Mengintegrasikan state `estimatedSpjNo` dan `isFetchingPreview` di modal konfirmasi penerbitan SPJ.
  - Saat modal dibuka atau tanggal/layanan berubah, modal secara otomatis mengambil estimasi nomor urut riil dari server.
  - Ditambahkan tombol **Refresh** (`RotateCw` icon dengan animasi spin) dan badge **"Estimasi server"** berikon `Sparkles` agar dispatcher dapat memperbarui estimasi nomor SPJ secara interaktif sewaktu-waktu.
  - Memberikan fallback anggun (*graceful fallback*) ke format pola statis (`SPJ/AKP/YYMM/XXXX`) jika jaringan offline atau data belum termuat.
- **Verifikasi Kualitas Penuh**:
  - Backend unit tests: 42 test suites, 369 tests passed 100%.
  - Backend NestJS build (`yarn build`): sukses 100% tanpa error.
  - Frontend TypeScript & Vite build (`yarn build`): sukses 100% tanpa error maupun warning tipe.

### 2026-12-16: Master Data Tanggal Merah, Sinkronisasi API Libur Nasional (Timeout 5 Detik & Opsional) serta Integrasi Visual Kalender Dinas
- **Master Data Tanggal Merah & Libur Nasional (`public_holidays`)**:
  - **Tabel & Migrasi PostgreSQL (`CreatePublicHolidays1794520000000`)**:
    * Membuat tabel `public_holidays` lengkap dengan index unik pada `holiday_date` untuk menjaga integritas data dan efisiensi upsert.
    * Melakukan pre-seeding 23 hari libur nasional resmi dan cuti bersama tahun 2026 (SKB 3 Menteri) langsung di database sehingga sistem siap pakai secara mandiri (*ready out-of-the-box*) tanpa bergantung pada koneksi internet.
  - **Backend Service & Controller (`PublicHolidaysService` & `PublicHolidaysController`)**:
    * Menyediakan endpoints CRUD lengkap: `GET /api/v1/public-holidays`, `GET :id`, `POST` (manual create), `PUT :id`, `DELETE :id`, dan `POST /sync`.
    * **Safeguard Batas Waktu API Eksternal (Strict 5-Second Timeout)**: Pemanggilan API pihak ketiga (`tanggalmerah.upset.dev`) dibatasi secara ketat maksimal 5000 ms via `AbortController`.
    * **Sifat API Bersifat Opsional & Graceful Fallback**: Jika server libur nasional tidak merespons dalam 5 detik atau koneksi offline, sistem menangkap kegagalan secara anggun (*graceful timeout handling*) tanpa merusak aplikasi, serta memberikan pesan ramah bahwa user tetap dapat menginput/mengelola hari libur secara manual.
    * Menulis unit test komprehensif (`public-holidays.service.spec.ts`) yang memverifikasi CRUD, query filter, deteksi duplikasi tanggal, pengujian sukses sinkronisasi, dan pembuktian pembatalan request setelah timeout 5 detik (11/11 tests passed).
- **Antarmuka Frontend & Dialog Manajemen Libur (`ManagePublicHolidaysModal`)**:
  - Dibuat komponen modal `ManagePublicHolidaysModal` dengan Glassmorphism UI yang menyajikan:
    * Dropdown pemilihan tahun kalender (`currentYear - 1` s.d. `currentYear + 2`).
    * Filter pencarian cepat nama atau tanggal libur.
    * Tombol **`[⚡ Sinkronkan API ({year})]`** dengan spinner loading dan proteksi timeout maksimal 5 detik.
    * Tombol & form in-place **`[+ Tambah Libur Manual]`** menggunakan `DatePicker` (`DD/MM/YYYY`), pilihan kategori (`NATIONAL_HOLIDAY`, `JOINT_LEAVE`, `COMPANY_HOLIDAY`), dan catatan operasional.
    * Tabel daftar hari libur dengan badge kategori dan sumber data (`API Resmi` vs `Manual`), tombol edit in-place, serta tombol hapus dengan konfirmasi dialog.
- **Integrasi Visual Kalender Dinas & Tabel Jadwal**:
  - **Gantt Chart Timeline Plotting Armada (`TimelineGantt`)**:
    * Mengintegrasikan lookup cepat O(1) via `holidayMap`.
    * Kolom header tanggal yang bertepatan dengan tanggal merah / cuti bersama otomatis diberi warna aksen rose/merah, dot penanda merah, dan judul nama hari libur yang muncul langsung di kolom tanggal dan tooltip interaktif.
    * Background grid per armada ke bawah diberi tinting rose lembut untuk menandai hari libur nasional.
    * HoverCard detail jadwal bus secara dinamis menampilkan badge peringatan tanggal merah jika tanggal keberangkatan armada bertepatan dengan hari libur nasional.
    * Tombol pintas `[📅 Tanggal Merah]` ditambahkan di toolbar kalender untuk akses kilat dispatcher.
  - **Tabel Daftar Jadwal (`TableView` di `schedules/index.tsx`)**:
    * Menambahkan tombol aksi `[📅 Tanggal Merah ({count})]` di header halaman.
    * Pada kolom waktu dinas, jadwal yang berangkat pada hari libur nasional diberi badge rose khusus `[Libur: {nama_libur}]` di samping tanggal, memperjelas estimasi lonjakan penumpang bagi dispatcher dan bagian operasional.
  - **Legenda Visual (`ScheduleColorLegend`)**:
    * Menambahkan chip quick preview `Tanggal Merah` dan penjelasan rinci di legenda warna.
- **Verifikasi Kualitas Penuh**:
  - Backend NestJS build (`yarn build`): sukses 100%.
  - Backend unit test suites (`src/master-rules` & `src/trips`): 12 suites, 109 tests passed 100%.
  - Frontend TypeScript & Vite build (`yarn build`): sukses 100% tanpa error maupun warning tipe.

### 2026-12-16: Penguatan Alur Review SPJ (Armada/Kru Terkunci), Fitur Buka Kunci Jadwal (Reopen to DRAFT) & Pembedaan Visual Kolom Weekend
- **Penguncian Terpusat Armada & Kru pada Review SPJ (`ReviewPublishSpjModal`)**:
  - Mengubah pilihan armada bus dan kru dinas menjadi kartu ringkasan terkunci (*Locked Summary Cards*) berlabel "Terkunci dari Jadwal Dinas" demi menjaga konsistensi 100% antara dokumen SPJ resmi dengan master jadwal yang telah melalui validasi anti-bentrok dan jeda istirahat 3 jam.
  - Kartu armada menyajikan dot warna dinamis dari database (`getVehicleColorStyles`), kode lambung, plat nomor, kapasitas, jenis kendaraan, dan identitas klien B2B.
  - Kartu kru dinas menyajikan status supir 1 (utama), supir 2 (cadangan), dan kondektur/helper lengkap dengan badge verifikasi.
  - Pratinjau nomor dokumen SPJ dibuat dinamis berbasis bulan dan tahun keberangkatan dinas (`SPJ/AKP/YYMM/XXXX (Sekuensial Otomatis Server)`).
  - Tampilan jam dinas riil keberangkatan dan kepulangan diaktifkan pada kartu Leg 1 dan Leg 2.
  - Input kompensasi kru (Uang Makan & Premi) ditingkatkan ke format numerik Rupiah otomatis (`toLocaleString('id-ID')`) dengan sanitasi regex.
- **Fitur Buka Kunci Jadwal Terproteksi Ketat (`reopen` / CONFIRMED -> DRAFT)**:
  - **Backend API & Business Rules (`TripSchedulesService.reopen` & Controller `POST :id/reopen`)**:
    * Membuka kunci jadwal berstatus `CONFIRMED` yang belum menerbitkan SPJ (`!schedule.spjId`) kembali ke status `DRAFT` agar data armada, supir, rute, dan waktu dapat disesuaikan kembali.
    * Menolak keras pembukaan kunci jika jadwal telah menerbitkan SPJ resmi (`schedule.spjId` terisi) demi menjaga kepatuhan audit operasional.
    * Mewajibkan pencatatan alasan bisnis pembukaan kunci secara transparan ke dalam riwayat catatan jadwal (`schedule.notes`) bertanda waktu WIB.
    * Mengoreksi kembali counter pemakaian trip CRM pelanggan (`customer.totalTripsCount`) jika jadwal sewa wisata dibuka kuncinya.
    * Terproteksi RBAC `@RequirePermissions('TripSchedules:update')`.
  - **Frontend UI & Dual-Control Warnings (`ScheduleModal` & `SchedulesPage`)**:
    * Penambahan tombol aksi `[🔓 Buka Kunci (Draf)]` pada `LockedBanner` dan `FooterActions` modal jadwal dinas.
    * Penambahan tombol aksi cepat `[🔓 Buka Kunci]` pada baris jadwal `CONFIRMED` di tabel `/schedules`.
    * Mengintegrasikan modal `ConfirmDialog` (tema peringatan `warning`) dengan input wajib alasan pembukaan kunci sebelum status dikembalikan ke `DRAFT`.
    * Membuka kunci secara in-place di dalam modal jadwal tanpa menutup dialog, sehingga pengguna dapat langsung mengedit armada, kru, rute, atau waktu keberangkatan dan melakukan konfirmasi ulang seketika.
- **Pembedaan Visual Kolom & Jadwal Hari Weekend (Sabtu & Minggu)**:
  - **Gantt Chart Timeline (`TimelineGantt`)**:
    * Kolom header hari Minggu diberi warna latar rose lembut dengan dot merah, hari Sabtu diberi warna latar amber lembut dengan dot amber.
    * Seluruh lajur background grid per armada ke bawah diberi tinting halus untuk Sabtu dan Minggu, memudahkan pengenalan periode padat liburan.
  - **Tabel Jadwal (`TableView`)**:
    * Kolom 'Rute & Waktu Dinas' menampilkan nama hari keberangkatan dan kepulangan (contoh: 'Sab, 19 Des 07.30 s/d Min, 20 Des 19.00').
    * Tanggal keberangkatan akhir pekan diberi warna aksen amber/rose tebal dan badge penanda `[Sabtu]` / `[Minggu]`.
  - **Legenda Visual (`ScheduleColorLegend`)**:
    * Menambahkan panduan kolom weekend pada quick preview chips dan detail expanded legenda.
- **Verifikasi Kualitas Penuh**:
  - Kompilasi TypeScript frontend dan build produksi Vite (`yarn build`) sukses 100% (724 ms).
  - Seluruh unit test backend `TripSchedulesService` dan `SpjService` lulus 100% (62/62 tests passed).
  - Build produksi backend NestJS (`yarn build`) sukses 100%.

### 2026-12-16: Standardisasi Penuh Komponen DatePicker Seluruh Frontend & Pengetatan Validasi Jadwal
- **Standardisasi Input Tanggal Frontend (`@/components/ui/date-picker`)**:
  - Mengembangkan komponen terpadu `DatePicker` (`src/components/ui/date-picker.tsx`) dengan antarmuka lokal Indonesia (`DD/MM/YYYY`), kalender pop-up interaktif Radix Popover, auto-slashing saat pengetikan manual, tombol pintas "Hari Ini" dan "Kosongkan" (jika opsional), serta dukungan styling kustom tinggi `h-*`.
  - Memigrasikan 100% input tanggal native (`type="date"`) di seluruh modul frontend (40+ file komponen & halaman modal):
    * Modul Keuangan AP & AR (`ap-invoices/`, `ar-invoices/`): pembuatan tagihan, penerimaan uang muka DP 24101, pelunasan sisa sewa piutang 12101, cashback biro mitra 54103, dan pembayaran vendor AP 21101.
    * Modul Kasir Garasi (`cashier/`): filter kasir & settlement penutupan kasir meja.
    * Modul Petty Cash & Rekening Koran (`petty-cash/`, `treasury/`): pengajuan & pengisian kas kecil, filter mutasi rekening koran bank/kas.
    * Modul Jurnal Akuntansi (`journals/`): pembuatan jurnal memorial, pembalikan jurnal (reversal entry), filter tanggal jurnal umum.
    * Modul Settlement Biaya Lapangan (`finance/`): pending kupon makan resto, batch transfer gelondongan restoran 21101, batch transfer fee korlap 22102, serta pencairan hak kompensasi kru.
    * Modul Tarif & Periode Fiskal (`fares/`, `fiscal-periods/`): matriks tarif dinamis, kalender musim tarif, simulator dynamic pricing, pembukaan tahun buku fiskal.
    * Modul Pelaporan & Penjadwalan (`reports/`, `schedules/`, `spjs/`): profitabilitas perjalanan trip SPJ, Buku Besar (GL), Neraca Saldo (TB), Laba Rugi Komprehensif (P&L), Neraca (BS), filter SPJ, dan timing perencanaan jadwal keberangkatan bus.
  - State internal dan komunikasi HTTP API tetap terjaga konsisten pada format standar ISO `YYYY-MM-DD`.
  - Membersihkan seluruh unused imports pasca-migrasi.
- **Backend Pengetatan Validasi & Integritas Relasi Jadwal (`TripSchedulesService`)**:
  - Memperketat validasi konfirmasi jadwal: wajib menugaskan minimal Driver 1 utama, wajib memilih master trayek resmi untuk AKAP, dan nilai kontrak sewa > Rp 0 untuk pariwisata.
  - Memperluas deteksi bentrok armada & kru agar memeriksa status `DRAFT` selain `CONFIRMED` dan `IN_PROGRESS`.
  - Memperbaiki penanganan pembaruan relasi foreign key TypeORM saat update jadwal agar relasi lama dibersihkan secara eksplisit.
- **Verifikasi & Build**:
  - Pencarian sisa `type="date"` di seluruh frontend: 0 match.
  - Kompilasi TypeScript dan build produksi Vite (`yarn build`) sukses 100% tanpa error dalam 1.31 detik.
  - Seluruh unit test backend `TripSchedulesService` lulus 100% (23/23 tests passed).

### 2026-12-16: Penghapusan Jadwal Berproteksi Ketat & Penambahan Sorting Dinamis Tabel Jadwal
- **Business Rules & Proteksi Penghapusan Jadwal (`TripSchedulesService.delete`)**:
  - Penghapusan jadwal dibatasi ketat: hanya diperbolehkan untuk status `DRAFT` atau `CANCELLED`.
  - Jadwal berstatus `CONFIRMED`, `IN_PROGRESS`, atau `COMPLETED` dilarang keras dihapus (harus melalui alur pembatalan dinas).
  - Jadwal yang telah menerbitkan dokumen SPJ resmi (`spjId` atau relasi `spj` terisi) diblokir mutlak dari penghapusan demi menjaga integritas data audit dan jurnal akuntansi.
  - Menambahkan aksi `Hapus Draf` / `Hapus Jadwal Batal` pada modal detail jadwal (`ScheduleModal` / `FooterActions`) yang dapat diakses langsung dari tampilan Gantt Chart maupun Tabel, terhubung dengan `ConfirmDialog` danger theme.
  - Memperbarui tombol aksi baris pada tabel jadwal (`/schedules`) untuk memunculkan tombol hapus pada status `DRAFT` dan `CANCELLED` yang belum menerbitkan SPJ.
- **Sorting Dinamis Server-Side Tabel Jadwal (Default: Keberangkatan Terbaru)**:
  - Memperluas `TripScheduleQueryFilterDto` dengan opsi `sortBy` (`plannedDepartureAt`, `createdAt`, `scheduleNo`, `status`) dan `sortOrder` (`ASC` / `DESC`), dengan default keberangkatan terbaru (`plannedDepartureAt DESC, createdAt DESC`).
  - Menambahkan dropdown pemilih urutan jadwal di CardHeader tabel (Keberangkatan Terbaru/Terlama, Waktu Input Terbaru/Terlama, Nomor Jadwal A-Z/Z-A, Status A-Z/Z-A).
  - Menambahkan header tabel interaktif yang dapat diklik (`No. Jadwal`, `Rute & Waktu Dinas`, `Status`) dengan indikator arah panah `ArrowDown`, `ArrowUp`, atau `ArrowUpDown`.
- **Verifikasi & Build**:
  - Seluruh 41 unit test suites backend (347 unit tests) lulus 100% bebas error.
  - Kompilasi TypeScript frontend (`tsc -b`) dan build produksi Vite (`vite build`) sukses 100%.

### 2026-12-16: Pewarnaan Dinamis Armada Bus Database & Peningkatan Tajam Visual Jadwal/SPJ
- **Database & Backend Skalabilitas Armada (`VehicleEntity`)**:
  - Menambahkan kolom `color character varying(30) DEFAULT '#0284c7'` pada tabel `vehicles` via migrasi TypeORM `1794510000000-AddColorToVehicles.ts`.
  - Menginisialisasi 10 palet warna khas untuk armada existing (`SS-01` Sky `#0284c7`, `SS-02` Violet `#7c3aed`, `SS-03` Emerald `#059669`, `SS-04` Amber `#d97706`, `SS-05` Rose `#e11d48`, `SS-06` Indigo `#4f46e5`, `SS-07` Teal `#0d9488`, `SS-08` Orange `#ea580c`, `SS-09` Fuchsia `#c026d3`, `SS-10` Blue `#2563eb`).
  - Menambahkan field `color` di `VehicleEntity` dan `CreateVehicleDto`/`UpdateVehicleDto`.
- **Master Data Armada & Interactive Color Picker Frontend**:
  - Menambahkan Color Picker pada modal tambah/edit armada (`VehicleModal`) yang menyediakan 14 preset warna bus, native color picker `<input type="color">`, input Hex custom, dan live preview badge armada bus.
  - Memperbarui `VehicleDetailModal` dan `VehicleCard` untuk menampilkan badge warna identitas bus dari database.
- **Sistem Visual Utilitas Terpusat (`src/lib/fleet-colors.ts`)**:
  - Fungsi `getVehicleColorStyles(color, code)` untuk menghitung kontras WCAG, background soft, border solid, dan badge style.
  - Fungsi `getScheduleStatusVisual(status)`: `DRAFT` (border dashed, kuning lembut tentatif), `CONFIRMED` (border solid biru tegas terkunci), `IN_PROGRESS` (border hijau zamrud dengan animasi denyut pulse), `COMPLETED` (abu-abu tuntas), `CANCELLED` (merah pudar dicoret).
  - Fungsi `getSpjStatusVisual(scheduleStatus, spj)`: `Menunggu Rilis SPJ` (amber pulse peringatan operasional), `SPJ Terbit` (indigo), `SPJ Berdinas` (emerald), `SPJ Pulang` (teal).
- **Penyempurnaan Gantt Timeline & Tabel Jadwal (`/schedules`)**:
  - Kolom kiri bus sticky di Gantt memiliki border kiri aksen warna bus dan badge nomor lambung bernuansa warna armada database.
  - Bar jadwal di Gantt menampilkan aksen warna bus di sisi kiri (4px), tekstur/border sesuai status jadwal, badge nomor lambung armada, dan status ganda jadwal + SPJ.
  - Tombol aksi cepat `+ Rilis SPJ` pada jadwal `CONFIRMED` yang belum menerbitkan SPJ.
  - Komponen Legenda Interaktif (`ScheduleColorLegend`) di atas Gantt chart dan Tabel yang memetakan arti warna status jadwal, dokumen SPJ, dan palet seluruh armada.
  - Tabel Jadwal menampilkan badge warna dinamis pada kolom Armada Bus serta kartu status ganda yang tajam pada kolom Status.
  - Plotting bus di modal jadwal (`PlottingSection`) menampilkan dot warna armada pada dropdown pilihan bus.
- **Verifikasi & Build**:
  - Lulus uji kompilasi TypeScript penuh (`tsc -b`), bundle Vite produksi (`vite build`), unit test backend (`vehicles` & `trip-schedules`, 28/28 tests passed), dan E2E test suites (6/6 suites, 44/44 tests passed).

### 2026-12-15: Penguatan UX Form Modal & Pencegahan Submit Prematur Tombol Enter
- **Helper `preventEnterSubmit`**:
  - Dibuat fungsi helper `preventEnterSubmit` di `ss-travel-frontend/src/lib/utils.ts` untuk mencegat submit otomatis yang tidak disengaja saat pengguna menekan tombol Enter pada input teks atau angka.
  - Tetap mendukung input baris baru (`multiline`) pada elemen `<textarea>`.
- **Standardisasi Seluruh Form Modal Frontend**:
  - Diterapkan `onKeyDown={preventEnterSubmit}` secara menyeluruh ke lebih dari 45 form modal di aplikasi frontend (SPJ finance dialogs, AP/AR invoices & receipts, Kasir pool, Treasury transfer, Partner & Korlap, Master Rute, Master Tarif, Periode Fiskal, Bagan Akun COA, Struktur Organisasi, Manajemen Pengguna & RBAC Roles, serta Shared Modals).
  - Penyempurnaan penanganan input numerik (hari simulasi, nomor urut template, pax tiket) agar input dapat dikosongkan secara fleksibel tanpa mengalami reset instan.
- **Penyempurnaan Script Reset Data Operasional**:
  - Memperbarui `ss-travel-backend/scripts/reset-operational-data.sql` untuk memutus dependensi sirkular transaksi operasional (SPJ, jadwal, kasir, jurnal reversal) secara bersih dengan tetap mempertahankan master data dan saldo dropping kas/bank.
- **Verifikasi & Build**:
  - Berhasil lulus uji TypeScript kompilasi penuh (`tsc -b`), bundle produksi Vite (`vite build`), dan backend E2E test suite (6/6 suites, 44/44 tests passed).

### 2026-12-14: Deployment GCP Cloud Run (Serverless) & Restore Database Cloud SQL (BE + FE)
- **Google Cloud SQL PostgreSQL 17 (`ss-travel-db`)**:
  - Dibuat instance Cloud SQL PostgreSQL 17 di region Jakarta (`asia-southeast2-b`, IP: `34.101.210.190`) dengan tier hemat `db-f1-micro` (10GB SSD).
  - Berhasil membuat database `Staging-ss-travel-1` dan melakukan migrasi/restore 100% data riil lokal (25 pengguna, 11 armada bus, 7 SPJ, 119 akun COA, dan 98 entri jurnal GL).
- **Backend NestJS di Cloud Run (`ss-travel-api`)**:
  - Dibuat `Dockerfile` multi-stage (`node:22-alpine`) dan `.dockerignore`.
  - Build dan push ke Artifact Registry `ss-travel-repo` via Google Cloud Build.
  - Deploy ke Cloud Run dengan spesifikasi ringan: `min-instances=0` ($0 saat idle), `max-instances=2`, `memory=512Mi`, `cpu=1`.
  - Terkoneksi otomatis ke Cloud SQL via unix socket `--add-cloudsql-instances=ss-travel-project:asia-southeast2:ss-travel-db`.
  - URL Resmi Live: `https://ss-travel-api-831269165580.asia-southeast2.run.app`.
- **Frontend React 19 ERP di Cloud Run (`ss-travel-web`)**:
  - Dibuat `Dockerfile` multi-stage (`node:22-alpine` builder + `nginx:alpine` runner), `nginx.conf` dengan routing SPA dan gzip compression, serta `.dockerignore`.
  - Build dan push ke Artifact Registry via Google Cloud Build dengan parameter API `VITE_API_URL` mengarah ke `ss-travel-api`.
  - Deploy ke Cloud Run dengan spesifikasi ultra-ringan: `min-instances=0`, `max-instances=2`, `memory=256Mi`, `cpu=1`.
  - URL Resmi Live: `https://ss-travel-web-831269165580.asia-southeast2.run.app`.
- **Website Publik Landing Page Next.js di Cloud Run (`ss-travel-landing`)**:
  - Dibuat `Dockerfile` multi-stage Next.js standalone runner (`node:22-alpine`) dan `.dockerignore`.
  - Dikonfigurasi `next.config.ts` dengan `output: 'standalone'` serta remote patterns domain GCS `storage.googleapis.com`.
  - Injeksi build argument `NEXT_PUBLIC_API_URL` mengarah ke backend Cloud Run `https://ss-travel-api-831269165580.asia-southeast2.run.app/api/v1`.
  - Build dan push ke Artifact Registry via Google Cloud Build.
  - Deploy ke Cloud Run dengan spesifikasi hemat biaya: `min-instances=0`, `max-instances=2`, `memory=512Mi`, `cpu=1`.
  - URL Resmi Live: `https://ss-travel-landing-831269165580.asia-southeast2.run.app`.
- **Verifikasi Live & Integrasi Custom Domain (Cloudflare Edge Routing)**:
  - Sukses memetakan domain kustom `rodhey.id` ke seluruh layanan Cloud Run via Cloudflare Worker Router (`ss-travel-router`):
    - **Landing Page Publik**: `https://ss-travel.rodhey.id` (HTTP/2 200 OK)
    - **Web ERP Internal**: `https://ss-travel-app.rodhey.id` (HTTP/2 200 OK)
    - **Backend REST API**: `https://ss-travel-api.rodhey.id` (HTTP/2 200 OK)
  - Diperbarui konfigurasi CORS & env var backend `FRONTEND_URL=https://ss-travel-app.rodhey.id`.
  - Rebuild dan redeploy image frontend ERP dan landing page dengan target API `https://ss-travel-api.rodhey.id`.
  - Login via API live sukses 100% (`director@sstravel.com`).
  - Frontend web ERP dan Landing Page mengembalikan status HTTP/2 200 OK dengan sertifikat SSL resmi Google Cloud & Cloudflare Edge.

## Phase 9: Transactional Email Infrastructure & Resend Integration (Completed — 2026-12-14)

### 2026-12-14: Integrasi Resend Email Service & Desain Template Resmi (BE)
- **Backend Email Infrastructure (`ss-travel-backend`)**:
  - Mengintegrasikan package resmi `resend` via Yarn.
  - Menyiapkan variabel konfigurasi di `.env` dan `.env.example`: `MAIL_DRIVER=resend`, `RESEND_API_KEY`, `MAIL_FROM="PT SS Travelink Official <onboarding@resend.dev>"`, dan `FRONTEND_URL`.
  - Membangun `MailModule` dan `MailService` di `src/mail/`:
    * Multi-driver architecture: Mode `resend` (pengiriman live via Resend API) dan fallback otomatis ke `log` simulation (mencetak isi email di terminal konsol bila API key kosong atau mode offline dev).
    * `sendMail`: Pengiriman email HTML/teks umum dengan penanganan error terstruktur dan logging.
    * `sendPasswordResetEmail`: Pengiriman tautan atur ulang kata sandi dengan token terenkripsi dan batas kedaluwarsa 30 menit.
    * `sendPaymentConfirmationEmail`: Pengiriman tanda terima kuitansi/faktur pelunasan invoice berbadge LUNAS.
  - Membangun Template Email HTML Responsif (`src/mail/templates/email-templates.ts`):
    * Tema resmi PT SS Travelink Official (Obsidian & Emerald accent).
    * Template Reset Password: Sapaan personal, tombol aksi atur ulang kata sandi bergradien zamrud, kotak peringatan kedaluwarsa waktu, dan footer legalitas pool Rempoa.
    * Template Konfirmasi Pembayaran: Ringkasan tagihan (Nomor Faktur, Tanggal, Layanan, Armada Bus, Total Nominal Rupiah, Badge Status LUNAS), tombol tautan faktur, dan catatan akuntansi resmi.
  - Pengujian & Verifikasi:
    * 8 unit test di `mail.service.spec.ts` lulus 100%.
    * Seluruh 41 test suites backend (344 unit tests) lulus 100% bebas error.
    * Uji coba live API Resend sukses 100%:
      - Pengujian template reset password sukses terkirim ke `rodhey1908@gmail.com` [ID: `01a272ad-30c7-7bfc-9311-2514e54898ec`].
      - Pengujian template konfirmasi pembayaran faktur sukses terkirim ke `rodhey1908@gmail.com` [ID: `01a272ae-dbec-77fe-bbff-0b2c4a597310`].

## Phase 8: Cloud Infrastructure & Google Cloud Storage Media Engine (Completed — 2026-12-14)

### 2026-12-14: Integrasi Google Cloud Storage & Fitur Upload Galeri Foto Armada Bus (BE + FE)
- **Backend Google Cloud Storage Engine (`ss-travel-backend`)**:
  - Mengintegrasikan pustaka resmi `@google-cloud/storage` dan `@types/multer` via Yarn.
  - Menyiapkan variabel environment di `.env` dan `.env.example`: `STORAGE_DRIVER=gcs`, `GCP_PROJECT_ID=ss-travel-project`, `GCS_BUCKET_NAME=ss-travel-media-bucket`, dan `GCS_KEY_FILE_PATH=../.credentials/ss-travel-project-3d83a257d486.json`.
  - Mengamankan file key service account GCP di folder `.credentials/` dengan proteksi ketat `.gitignore`.
  - Membangun `StorageModule` dan `StorageService` modular di `src/storage/`:
    * `uploadFile`: Otomatis melakukan sanitasi nama berkas, menyematkan timestamp & UUID unik anti-tabrakan nama, upload ke bucket GCS dengan header cache CDN publik, serta return metadata lengkap (`url`, `key`, `originalName`, `mimeType`, `size`, `driver`).
    * `uploadMultipleFiles`: Mendukung batch upload banyak berkas dalam 1 transaksi.
    * `deleteFile`: Cerdas mengekstrak storage key dari URL lengkap GCS maupun key relatif, lalu menghapus file dari bucket.
    * Multi-driver architecture: Mendukung driver `gcs` dan fallback ke `local` (folder `./uploads/`) untuk fleksibilitas offline dev.
    * Guardrails keamanan: Validasi ukuran berkas (maksimal 10–15MB) dan pembatasan MIME type gambar yang diizinkan (JPEG, PNG, WebP, GIF).
  - Membangun `StorageController` di `src/storage/controllers/storage.controller.ts`:
    * `POST /api/v1/storage/upload` (Upload berkas tunggal).
    * `POST /api/v1/storage/upload-multiple` (Upload banyak berkas sekaligus).
    * `DELETE /api/v1/storage` (Hapus berkas dari cloud).
    * Terproteksi `JwtAuthGuard` dan terdokumentasi lengkap di Swagger OpenAPI (`/api/v1/docs`).
  - Memperluas `VehiclesModule`, `VehiclesService`, dan `VehiclesController`:
    * Menambahkan endpoint multipart `POST /api/v1/vehicles/:id/upload-image` yang mengunggah foto langsung ke GCS folder `vehicles` dan menyimpan entitas `VehicleImageEntity`.
    * Memperbarui `removeImage` agar otomatis menghapus file foto dari bucket Google Cloud Storage saat data foto dihapus dari database.
  - Pengujian & Kualitas Kode:
    * 17 unit test di modul storage (`storage.service.spec.ts` & `storage.controller.spec.ts`) lulus 100%.
    * 14 unit test di modul armada bus (`vehicles.service.spec.ts`) lulus 100%.
    * Seluruh 40 test suites backend (336 unit tests) lulus 100% bebas error.
    * Pengujian live integrasi langsung ke bucket GCS `ss-travel-media-bucket` sukses 100% (Upload URL & Delete OK).

- **Frontend Cloud Media & Dropzone (`ss-travel-frontend`)**:
  - Membangun API service client `src/services/storage.service.ts` (`uploadFile`, `uploadMultiple`, `deleteFile`).
  - Memperluas `src/services/vehicle.service.ts` dengan method `uploadImage(vehicleId, file, caption, isPrimary)`.
  - Membangun komponen UI modern `src/components/shared/image-upload-dropzone.tsx`:
    * Drag & drop berkas interaktif dengan animasi visual hover, ikon, dan indikator progres spinner `Loader2`.
    * Validasi tipe file & ukuran (maksimal 10MB) dengan notifikasi toast informatif via Sonner.
    * Tersedia mode compact dan normal untuk fleksibilitas pemakaian di berbagai modal/halaman.
  - Integrasi ke Form Manajemen Armada (`src/pages/vehicles/components/vehicle-modal.tsx`):
    * Section 3 Galeri Foto kini mendukung drag & drop berkas langsung ke Google Cloud Storage.
    * Thumbnail preview instan, input keterangan foto (caption), tombol jadikan cover utama (`isPrimary`), dan tombol hapus.
    * Tetap menyediakan tombol "Input URL Manual" bagi admin yang ingin memasukkan tautan eksternal.
  - Integrasi ke Detail Modal Armada (`src/pages/vehicles/components/vehicle-detail-modal.tsx`):
    * Menambahkan tombol interaktif `[+ Upload Foto]` pada hero banner foto armada bus untuk unggah foto langsung ke GCS tanpa perlu membuka form edit.
    * Menambahkan tombol `[Hapus Foto]` pada foto aktif yang terintegrasi dengan `ConfirmDialog` danger theme.
    * Propagasi refresh otomatis `onRefresh` ke tabel/kartu daftar armada di `src/pages/vehicles/index.tsx`.
  - Verifikasi: Kompilasi Vite + TypeScript (`yarn build`) sukses 100% bebas error (`built in 666ms`).

## Phase 7: Dynamic Transaction Template Engine & Accounting Dimension Guardrails (Completed — 2026-12-10)

### 2026-12-11: Modularisasi Frontend — Dekomposisi Halaman Buku Jurnal Umum GL (Tahap 11)
- **Dekomposisi Modul Buku Jurnal Umum (`src/pages/journals/index.tsx`)**:
  - Memecah file monolitik **1.114 baris** menjadi file container ringkas **396 baris** (-64%) dengan 5 sub-komponen terisolasi di `components/` dan 1 file utilitas `utils.ts`:
    * `components/journal-metrics.tsx` (94 baris): 3 KPI Summary Cards (Total Jurnal Terdata, Akumulasi Nominal Seimbang Debit = Kredit, dan Jurnal Dibalik / Reversed) lengkap dengan skeleton loading state.
    * `components/journal-sop-banner.tsx` (100 baris): Accordion interaktif panduan edukasi SOP Penggunaan Jurnal (95% Jurnal Dibuat Otomatis Sistem vs Larangan Input Biaya Operasional Bus via Jurnal Manual).
    * `components/journal-filter-bar.tsx` (362 baris): Toolbar filter 2-baris (debounced search 300ms, filter status POSTED/REVERSED, filter sumber transaksi SPJ/AR/AP/CASH/BANK/SETTLEMENT/PERIOD_CLOSING, filter unit bisnis AKAP/WISATA, tanggal mulai/selesai kalender bulan berjalan, pengurutan journalDate/createdAt ASC/DESC, reset filter bulan berjalan, dan tombol lihat semua).
    * `components/journal-table.tsx` (489 baris): Tabel utama jurnal GL dengan header sortable interaktif (tanggal transaksi & waktu input), kolom unit bisnis dinamis (AKAP, Wisata, Kantor Pusat), badge sumber transaksi, uraian baris, total nominal transaksi, status badge, tombol lihat detail, tombol reversal manual (khusus `MANUAL`), tooltip guard edukatif reversal non-manual (operasional), paginasi server-side lengkap (10, 15, 25, 50, 100 baris per halaman), skeleton rows, dan empty state.
    * `components/journal-detail-modal.tsx`: Diselaraskan untuk mengimpor helper `getNonManualReversalInfo` dari `utils.ts`.
    * `utils.ts` (76 baris): Helper terpusat `getCurrentMonthRange`, `getNonManualReversalInfo`, `formatRupiah`, dan `getSourceBadgeColor`.
  - Zero Business Logic Mutation: Seluruh aturan isolasi unit bisnis, perlindungan reversal jurnal operasional, audit trail GL, dan format modal 100% utuh dan identik.
  - Verifikasi: `yarn build` sukses 100% (`built in 1.16s`, chunk `journals-*.js` 71.41 kB / 15.92 kB gzip), seluruh 38 test suites backend (316 unit tests) lulus 100%.

### 2026-12-11: Modularisasi Frontend — Dekomposisi Halaman Meja Kasir Pool & Rekonsiliasi Kas Kru (Tahap 10)
- **Dekomposisi Modul Meja Kasir Pool (`src/pages/cashier/index.tsx`)**:
  - Memecah file monolitik **1.122 baris** menjadi file container ringkas **478 baris** (-57%) dengan 5 sub-komponen terisolasi di `components/` dan 1 file utilitas `utils.ts`:
    * `components/cashier-metrics.tsx` (125 baris): 4 KPI Summary Cards (SPJ Siap Rekonsiliasi, Temuan Selisih Kasus Investigasi FM, Settlement Terverifikasi, dan Kas Fisik Masuk BKM) lengkap dengan skeleton loading state.
    * `components/anti-netting-banner.tsx` (29 baris): Accordion interaktif SOP edukasi Prinsip Dua Kantong Kas Kru (Anti-Netting).
    * `components/cashier-filter-bar.tsx` (162 baris): Toolbar pencarian debounced (300ms) untuk no SPJ/settlement/bus, filter rentang tanggal dinamis per tab, selector urutan ASC/DESC, reset filter, dan teks indikator item.
    * `components/pending-spjs-tab.tsx` (269 baris): Tab 1 SPJ Siap Rekonsiliasi dengan tabel SPJ kepulangan bus (no SPJ, jam tiba, armada, rute PP, kru dinas, status finansial), tombol "Buka Rekonsiliasi Kasir", paginasi server-side lengkap, skeleton loading, dan empty state.
    * `components/settlements-tab.tsx` (289 baris): Tab 2 Riwayat Dokumen Settlement dengan tabel hasil rekonsiliasi (no settlement, SPJ/bus, status kantong 1 UJ, status kantong 2 setoran, total kas BKM, total kas bayar kru BKK, nomor voucher BKM/BKK), tombol Unblock Tutup Buku Bulanan (akun 11999), tombol Cetak BKM, paginasi lengkap, skeleton rows, dan empty state.
    * `components/discrepancies-tab.tsx` (275 baris): Tab 3 Pusat Investigasi Selisih (FM Hub) dengan banner panduan SoD Skenario 4, tabel temuan selisih kas fisik kru (nomor selisih, tanggal, SPJ/armada, kategori sumber, nominal selisih, alasan supir/catatan GPS, status resolusi, keputusan FM), tombol "Putusan FM", paginasi lengkap, skeleton rows, dan empty state.
    * `utils.ts` (17 baris): Helper terpusat `formatRupiah` dan `formatDate`.
  - Zero Business Logic Mutation: Seluruh workflow rekonsiliasi Dua Kantong Kas Kru, unblocking akun penampung 11999, otorisasi putusan FM Lapis 2, dan modal BKM/BKK 100% utuh dan identik.
  - Verifikasi: `yarn build` sukses 100% (`built in 1.58s`, chunk `cashier-*.js` 79.25 kB), seluruh 38 test suites backend (316 unit tests) lulus 100%.

### 2026-12-11: Modularisasi Frontend — Dekomposisi Halaman Matriks Tarif & Kalender Musim Tiket (Tahap 9)
- **Dekomposisi Modul Tarif Tiket (`src/pages/fares/index.tsx`)**:
  - Memecah file monolitik **1.162 baris** menjadi file container ringkas **552 baris** (-52%) dengan 4 sub-komponen terisolasi di `components/` dan 1 file utilitas `utils.ts`:
    * `components/fare-metrics.tsx` (122 baris): 4 KPI Summary Cards (Kalender Musim Tarif, Matriks Terkonfigurasi, Rata-Rata Tarif Reguler, dan Rata-Rata Tarif Peak/Tuslah) lengkap dengan skeleton loading state.
    * `components/pricing-simulator.tsx` (238 baris): Widget Simulator Engine Dynamic Pricing untuk menguji perhitungan tarif tiket real-time $f(\text{Rute}, \text{Tanggal Musim}, \text{Kelas Kursi})$ dengan input rute trayek, kota asal/tujuan, kelas kursi, tanggal perjalanan, dan boks rincian hasil kalkulasi.
    * `components/fare-matrix-tab.tsx` (513 baris): Tab 1 Matriks Tarif Tiket yang mengintegrasikan Simulator Engine, toolbar filter kaya (debounced search 300ms, filter musim, filter kelas kabin, filter status aktif, reset filter), tabel matriks tarif (trayek rute, nama rute/kode, musim, kelas kabin, harga format Rupiah, tanggal mulai berlaku, badge status, aksi edit/hapus), paginasi server-side lengkap (10, 25, 50, 100 baris per halaman), dan empty state responsif.
    * `components/fare-seasons-tab.tsx` (174 baris): Tab 2 Kalender Musim Tarif berformat Card Grid dinamis menampilkan kode musim, badge status keaktifan, nama, deskripsi, tanggal mulai/selesai, jumlah matriks terkait, aksi edit/hapus (dengan proteksi musim `REGULER`), skeleton loading, dan empty state.
    * `utils.ts` (7 baris): Helper terpusat `formatCurrency`.
  - Zero Business Logic Mutation: Seluruh rumus dynamic seasonal pricing, snapshot tarif tiket, validasi anti-hapus musim `REGULER`, dan modal CRUD form 100% utuh dan identik.
  - Verifikasi: `yarn build` sukses 100% (`built in 1.78s`, chunk `fares-*.js` 45.82 kB / 10.16 kB gzip), seluruh 38 test suites backend (316 unit tests) lulus 100%.

### 2026-12-11: Modularisasi Frontend — Dekomposisi Halaman Pengaturan Struktur Organisasi & Dimensi (Tahap 8)
- **Dekomposisi Modul Struktur Organisasi (`src/pages/organization/index.tsx`)**:
  - Memecah file monolitik **1.208 baris** menjadi file container ringkas **498 baris** (-59%) dengan 5 sub-komponen terisolasi di `components/`:
    * `components/organization-metrics.tsx` (120 baris): 4 KPI Summary Cards (Entitas Perusahaan, Lini Unit Bisnis, Pusat Biaya / Cost Center, dan Pusat Laba / Profit Center) lengkap dengan skeleton loading state.
    * `components/company-profile-tab.tsx` (256 baris): Tab 1 Profil Perusahaan dengan form legalitas, kontak telepon/WhatsApp, email resmi korporat, alamat kantor pusat/pool utama, mata uang, zona waktu, website resmi, dan tombol simpan profil.
    * `components/business-units-tab.tsx` (212 baris): Tab 2 Unit Bisnis dengan live debounced search (300ms), tabel kode unit, nama, deskripsi layanan, badge status aktif, aksi edit/hapus, serta empty state responsif.
    * `components/cost-centers-tab.tsx` (256 baris): Tab 3 Cost Centers dengan live debounced search, dropdown filter tingkatan induk (Parent Cost Center), tabel pusat biaya, badge induk, keterangan alokasi, aksi edit/hapus, dan empty state.
    * `components/profit-centers-tab.tsx` (250 baris): Tab 4 Profit Centers dengan live debounced search, dropdown filter penautan Unit Bisnis, tabel pusat laba, badge unit bisnis, keterangan analisis margin, aksi edit/hapus, dan empty state.
  - Zero Business Logic Mutation: Seluruh mekanisme CRUD entitas perusahaan, unit bisnis operasional, hierarki cost center, dan profit center 100% utuh dan identik.
  - Verifikasi: `yarn build` sukses 100% (`built in 1.46s`, chunk `organization-*.js` 42.43 kB), seluruh 38 test suites backend (316 unit tests) lulus 100%.

### 2026-12-11: Modularisasi Frontend — Dekomposisi Halaman Restoran Mitra & Koordinator Lapangan (Tahap 7)
- **Dekomposisi Modul Mitra & Korlap (`src/pages/partners/index.tsx`)**:
  - Memecah file monolitik **1.361 baris** menjadi file container ringkas **668 baris** (-51%) dengan 5 sub-komponen terisolasi di `components/` dan 1 file utilitas `utils.ts`:
    * `components/partner-metrics.tsx` (133 baris): 4 KPI Summary Cards (Rumah Makan Mitra, Tarif Servis Makan per Pax, Koordinator Lapangan, dan Aturan Fee per Rute) lengkap dengan skeleton loading state.
    * `components/restaurants-tab.tsx` (258 baris): Tab 1 Rumah Makan Servis Makan dengan filter kota wilayah, metode settlement pembayaran (Tagihan AP Bulanan vs Tunai Kas UJ Kru), live debounced search (300ms), dan tabel daftar restoran mitra beserta aksi CRUD.
    * `components/master-coordinators-subtab.tsx` (274 baris): Subtab 1 Koordinator Lapangan dengan filter tipe entitas (Paguyuban/Organisasi vs Personal), pencarian PIC/rekening, tabel master koordinator dengan tautan langsung WhatsApp, kartu rekening bank tujuan transfer, dan aksi CRUD.
    * `components/coordinator-rules-subtab.tsx` (274 baris): Subtab 2 Aturan Tarif Fee per Rute dengan filter asal/tujuan rute, filter status, tabel aturan fee korlap (trayek asal-tujuan, master rute, koordinator penerima/rekening bank, besaran fee per pax tiket), dan aksi CRUD.
    * `components/coordinators-tab.tsx` (136 baris): Container Tab 2 dengan segmented switcher responsif untuk navigasi instan antara Master Koordinator dan Aturan Tarif Rute.
    * `components/simulation-tab.tsx` (294 baris): Tab 3 Simulator Pengeluaran dengan Kalkulator Servis Makan Penumpang (Addendum v1.9) dan Kalkulator Fee Koordinator Lapangan Rute Perjalanan per lembar tiket.
    * `utils.ts` (7 baris): Helper terpusat `formatCurrency`.
  - Zero Business Logic Mutation: Seluruh fungsi kalkulasi beban konsumsi, fee korlap per pax tiket, validasi modal form, integrasi WhatsApp, dan konfirmasi hapus 100% utuh dan identik.
  - Verifikasi: `yarn build` sukses 100% (`built in 1.68s`), seluruh 38 test suites backend (316 unit tests) lulus 100%.

### 2026-12-11: Modularisasi Frontend — Dekomposisi Modal Booking & Perencanaan Jadwal Dinas (Tahap 6)
- **Dekomposisi Modal Jadwal Bus (`src/pages/schedules/components/schedule-modal.tsx`)**:
  - Memecah file monolitik **1.365 baris** menjadi file container ringkas **737 baris** (-46%) dengan 5 sub-komponen seksi di `components/schedule-modal/` dan 1 file utilitas `utils.ts`:
    * `schedule-modal/locked-banner.tsx` (38 baris): Banner audit jadwal terkunci (*Read-Only*) saat ber-SPJ aktif atau berstatus non-DRAFT (`IN_PROGRESS`, `COMPLETED`, `CANCELLED`).
    * `schedule-modal/timing-section.tsx` (232 baris): Pemilih jenis layanan (`AKAP` vs `WISATA`), tanggal & jam terpisah 24-jam untuk keberangkatan & kepulangan, bar kalkulasi total pemakaian bus ($N$ Hari $N$ Malam dan estimasi jam operasi), serta tombol preset cepat durasi wisata (`1 Hari PP`, `2D1N`, `3D2N`, `5D4N`).
    * `schedule-modal/route-section.tsx` (172 baris): Dropdown master trayek rute resmi, kartu banner detail rute (kode trayek, nama, estimasi jarak KM & jam, via jalur singgah), tombol 1-klik reset ke input bebas, serta field kota asal & kota tujuan.
    * `schedule-modal/charter-section.tsx` (198 baris): Seksi khusus pariwisata dengan dropdown leads CRM pelanggan terdaftar B2B, tombol 1-klik `+ Klien Baru` (`QuickCustomerModal`), input nominal total kontrak sewa format Rupiah otomatis, data nama & nomor WhatsApp PIC rombongan, serta catatan alamat penjemputan.
    * `schedule-modal/plotting-section.tsx` (344 baris): Plotting armada bus tertugaskan (dengan tombol reset pilihan), penugasan 3 personel kru (Driver 1 Utama, Driver 2 Cadangan, Kondektur/Helper) dengan tombol lepas mandiri, tombol `⚡ Cek Bentrok & Buffer Rest`, serta widget peringatan bentrok operasional dan buffer rest time minimal 3 jam.
    * `schedule-modal/footer-actions.tsx` (125 baris): Bilah footer terpadu berisi tombol direct link ke Keuangan SPJ (`/spjs/:id/finance`), link ke Daftar SPJ, tombol Kunci Jadwal (`confirm`), tombol Review & Terbitkan SPJ, tombol Batal/Tutup, dan tombol Simpan.
    * `schedule-modal/utils.ts` (15 baris): Helper terpusat `splitIsoToDateAndTime`.
  - Zero Business Logic Mutation: Seluruh rumus kalkulasi durasi sewa, validasi waktu tidak valid, penolakan bentrok jadwal armada/kru, warning buffer rest time 180 menit, dan mekanisme penguncian jadwal Read-Only 100% utuh dan identik.
  - Verifikasi: `yarn build` sukses 100% (`built in 1.63s`), seluruh 38 test suites backend (316 unit tests) lulus 100%.

### 2026-12-11: Modularisasi Frontend — Dekomposisi Modul Tagihan Restoran Servis Makan (Tahap 5)
- **Dekomposisi Modul Restoran Mitra (`src/pages/finance/restaurant-settlements/index.tsx`)**:
  - Memecah file monolitik **1.173 baris** menjadi file container ringkas **468 baris** (-60%) dengan 4 sub-komponen terisolasi di `components/` dan 1 file utilitas `utils.ts`:
    * `components/pending-meals-tab.tsx` (458 baris): Filter dinamis restoran & pencarian, filter rentang tanggal terbit SPJ, urutan sort, tabel kupon servis makan siap bayar dengan checkbox multi-select per restoran, sticky SPJ & bus info, badge akrual GL, manifes pax vs kupon riil, catatan selisih, dan sticky bottom bar ringkasan transfer gelondongan.
    * `components/bulk-transfer-modal.tsx` (277 baris): Modal eksekusi transfer bank gelondongan (Pelunasan Utang `21101`), info rekening penerima restoran, pemilih rekening bank kantor (BCA / Mandiri / Kas Pool), input tanggal bayar, referensi, catatan, dan kotak edukasi jurnal akuntansi otomatis.
    * `components/batch-detail-modal.tsx` (267 baris): Modal rincian batch terbayar, info header strip, callout jurnal pelunasan GL (`JV/...`) + tombol 1-klik Salin No. Jurnal, kotak format pesan WhatsApp ke pemilik rumah makan + tombol 1-klik Salin Teks WA, dan tabel rincian SPJ dalam batch.
    * `components/batches-tab.tsx` (249 baris): Tab riwayat batch transfer bank dengan filter rentang tanggal, urutan, badge nomor jurnal pelunasan GL, volume SPJ & kupon, total transfer, dan tombol rincian.
    * `components/restaurants-tab.tsx` (79 baris): Tab grid kartu master profil restoran mitra resmi, alamat kota, tarif per kupon/pax, rekening bank penerima transfer, dan kontak PIC.
    * `utils.ts` (7 baris): Helper terpusat `formatRupiah`.
  - Zero Business Logic Mutation: Seluruh aturan validasi transfer satu restoran per batch, pencocokan kupon fisik vs manifes, integrasi WhatsApp, dan posting pelunasan utang `21101` 100% utuh dan identik.
  - Verifikasi: `yarn build` sukses 100% (`built in 785ms`, chunk bundle 38.42 kB / 8.94 kB gzip), seluruh 38 test suites backend (316 unit tests) lulus 100%.

### 2026-12-11: Modularisasi Frontend — Dekomposisi Modul Kompensasi & Hak Kru Operasional (Tahap 4)
- **Dekomposisi Modul Kompensasi Kru (`src/pages/finance/crew-settlements/index.tsx`)**:
  - Memecah file monolitik **1.479 baris** menjadi file container ringkas **634 baris** (-57%) dengan 6 sub-komponen terisolasi di `components/` dan 1 file utilitas `utils.tsx`:
    * `components/pending-tab.tsx` (295 baris): Tabel tagihan hak kompensasi kru siap bayar dengan checkbox multi-select, badge kategori hak & akun COA (Premi Ritase `53102`, Uang Perpal `53101`, Komisi Kargo `53104`, Bonus Full Seat `53103`, Uang Makan `53101`), timing pencairan (Early Payout vs Pasca Settlement Pool), dan paginasi interaktif.
    * `components/grouped-tab.tsx` (91 baris): Tab ringkasan per personil kru dalam format card grid, menampilkan info nomor WhatsApp, rincian per pos item (nomor SPJ & nominal), total hak belum cair, dan tombol 1-klik "Pilih Semua Hak Ini".
    * `components/batches-tab.tsx` (343 baris): Tab riwayat batch transfer bank dengan filter tanggal mutasi, badge nomor jurnal pelunasan GL (`JV/...`), rekening bank pengirim, badge jumlah personil & pos item, total nominal transfer, paginasi, dan tombol rincian.
    * `components/crew-settlement-filter-bar.tsx` (303 baris): Bar navigasi tab pill (dengan badge counter real-time), live debounced search (300ms), filter kategori kompensasi, filter personil kru, filter rentang tanggal SPJ, dan pengurutan tanggal.
    * `components/crew-payment-modal.tsx` (261 baris): Modal eksekusi transfer bank gelondongan, ringkasan pos & total dana, rincian nominal per personil kru, pemilih rekening bank/kas sumber dana (BCA Wisata 11122 vs BCA AKAP 11121 vs Kas), callout akuntansi GL pengkreditan rekening, tanggal pembayaran, referensi mutasi, dan catatan.
    * `components/crew-batch-detail-modal.tsx` (215 baris): Modal rincian batch terbayar, info strip, callout jurnal pelunasan GL + tombol 1-klik Salin No. Jurnal, serta template pesan konfirmasi WhatsApp terformat siap salin ke masing-masing supir/kondektur.
    * `components/crew-settlement-metrics.tsx` (101 baris): 4 Metric KPI Cards teratas (Total Hak Kru Menggantung, Personil Kru Menunggu Bayar, Total Pos Hak Kompensasi, Total Batch Pernah Diproses) beserta skeleton loading state.
    * `utils.tsx` (57 baris): Helper terpusat `formatRupiah` dan `renderCategoryBadge`.
  - Zero Business Logic Mutation: Tata kelola kompensasi kru bebas netting, formula payroll operasional, alur grouping personil, posting GL, dan integrasi WhatsApp tetap 100% utuh dan identik.
  - Verifikasi: `yarn build` sukses 100% (`built in 682ms`), seluruh 38 test suites backend (316 unit tests) lulus 100%.

### 2026-12-11: Modularisasi Frontend — Dekomposisi Modul Uang Koordinasi Lapangan (Tahap 3)
- **Dekomposisi Modul Fee Korlap (`src/pages/finance/coordination-fees/index.tsx`)**:
  - Memecah file monolitik **1.593 baris** menjadi file container ringkas **404 baris** (-74%) dengan 6 sub-komponen terisolasi di `components/` dan 1 file utilitas `utils.ts`:
    * `components/pending-fees-tab.tsx` (655 baris): Filter dinamis rute/korlap, tabel tagihan SPJ siap bayar dengan checkbox multi-select, sticky SPJ & armada info, badge akrual GL, breakdown tiket tunai vs bank, dan sticky bottom bar ringkasan transfer.
    * `components/bulk-transfer-modal.tsx` (434 baris): Modal eksekusi pembayaran gelondongan via transfer bank (Jurnal Pelunasan Utang `22102`), callout data rekening koordinator penerima + 1-klik Salin No. Rek & Salin Nominal, pemilih rekening bank kantor (BCA/Mandiri), dan ringkasan dampak akuntansi.
    * `components/batch-detail-modal.tsx` (305 baris): Modal rincian batch pembayaran, badge nomor jurnal pelunasan GL (`JV/...`), direct WhatsApp button, kotak format teks konfirmasi WhatsApp siap kirim, dan tabel item SPJ.
    * `components/batches-tab.tsx` (267 baris): Tab riwayat batch transfer bank dengan filter rentang tanggal, urutan, dan tombol rincian.
    * `components/edit-rule-modal.tsx` (162 baris): Modal pengubahan aturan tarif per tiket dan penugasan koordinator rute.
    * `components/rules-tab.tsx` (98 baris): Tab grid kartu master aturan tarif & koordinator lapangan.
    * `utils.ts` (7 baris): Helper terpusat `formatRupiah`.
  - Zero Business Logic Mutation: Seluruh mekanisme validasi koordinator tunggal per batch, pemisahan rute, kalkulasi tiket, integrasi API, dan posting jurnal pelunasan 100% utuh dan identik.
  - Verifikasi: `yarn build` sukses 100% (`built in 1.30s`), seluruh 38 test suites backend (316 unit tests) lulus 100%.

### 2026-12-11: Modularisasi Frontend — Pembersihan Dead-Code SPJ & Dekomposisi Modal Audit Margin (Tahap 1 & 2)
- **Pembersihan Dead-Code Monolitik SPJ (`ss-travel-frontend`)**:
  - Menghapus file modal lama `src/pages/spjs/components/spj-finance-modal.tsx` (**2.573 baris**) yang telah sepenuhnya digantikan oleh halaman mandiri terdedikasi `/spjs/:id/finance`.
  - Membersihkan referensi import dan state `financeModalOpen` dari `src/pages/spjs/index.tsx`.
  - Ukuran chunk bundle `spjs-*.js` menyusut hampir 50% dari **120.14 kB** menjadi **62.52 kB**.
- **Dekomposisi Modal Audit Profitabilitas (`TripProfitabilityDetailModal.tsx`)**:
  - Memecah file raksasa **1.549 baris** menjadi file container ringkas **403 baris** dengan 4 sub-komponen terisolasi di `src/pages/reports/trip-profitability/components/`:
    * `tab-bookkeeping.tsx` (568 baris): 4 Kuadran Utama Pembukuan (Inflow, Outflow, Hutang, Piutang) serta Rekapitulasi Neraca Kas & Saldo Akhir.
    * `tab-margin-overview.tsx` (310 baris): 3 Hero KPI Cards, 6 Cost Drivers (Share of Revenue), dan Alert Konsolidasi Breakdown Armada Pengganti.
    * `tab-financial-breakdown.tsx` (202 baris): Tabel rincian pos omzet kotor, pos beban langsung per akun COA, dan bottom calculation banner.
    * `tab-gl-journals.tsx` (232 baris): Validasi integritas keseimbangan debit-kredit ganda (Double-Entry Balance), daftar voucher jurnal GL (`JV/...`), indikator reversal, dan akordeon rincian baris akun.
  - Zero Business Logic Mutation: Seluruh formula kalkulasi, badge status GL diakui (Akun 42101), dan alur data 100% identik.
  - Verifikasi: `yarn build` sukses 100% (`built in 1.42s`), seluruh 38 test suites backend (316 tests) lulus 100%.

### 2026-12-11: Optimasi Bundle Frontend (Route Code Splitting) & Standardisasi Linter Backend
- **Optimasi Frontend React 19 (`ss-travel-frontend`)**:
  - **Dynamic Route Code Splitting (`src/routes/index.tsx`)**: Mengonversi 33 halaman rute dari static import ke `React.lazy()` dengan pembatas `<Suspense fallback={<PageSuspenseLoader />}>`.
  - **Identitas Visual Loading (`src/components/shared/page-suspense-loader.tsx`)**: Komponen loader minimalis dengan cincin emerald dan ikon Lucide untuk transisi modul yang mulus.
  - **Pemisahan Vendor Chunks (`vite.config.ts`)**: Konfigurasi `manualChunks` Rollup untuk memecah pustaka berat (`vendor-xlsx`, `vendor-recharts`, `vendor-icons`, `vendor-radix`, `vendor-react`, `vendor-tanstack`).
  - **Pencapaian Performa**: Ukuran file utama `index.js` menyusut 98% dari **3,104 kB** menjadi **52.96 kB** (13.29 kB gzip), mengeliminasi warning chunk > 500 kB dan mempercepat load awal.
- **Pembersihan Kode & Linter Backend (`ss-travel-backend`)**:
  - Menstandarkan konfigurasi ke `.eslintrc.js` yang kompatibel dengan ESLint 8 NestJS, menghapus `eslint.config.mjs` yang usang.
  - Membersihkan *unused imports* dan variabel tidak terpakai di 18 file backend service, controller, dan DTO.
  - Format kode otomatis via Prettier sesuai `.prettierrc`.
  - **Verifikasi Kualitas**: `yarn lint` lulus 100% (0 error, 0 warning), 38 unit test suites (316 tests) lulus 100%, 6 E2E suites (44 tests) lulus 100%, dan `nest build` sukses 100%.

### 2026-12-11: Penyelarasan Tanggal Pengakuan Jurnal SPJ (Matching Principle Alignment & Cut-Off Hardening)
- **Fondasi Akuntansi & Prinsip Penandingan (*Matching Principle*)**:
  - Mengatasi risiko *cut-off error* pada pergantian bulan/hari di mana kasir pool baru menyelesaikan rekonsiliasi SPJ di tanggal berbeda dari tanggal kedatangan armada bus.
  - Menetapkan aturan emas: **Seluruh jurnal pengakuan pendapatan dan beban SPJ (tiket, kargo, BBM solar, tol, kompensasi kru, servis makan restoran mitra, dan fee korlap) memiliki tanggal pembukuan yang SAMA**, yaitu tanggal operasional dinas selesai (`operationallyCompletedAt` atau `issuedAt`) atau tanggal pembukuan eksplisit yang ditetapkan kasir pool.
  - Mutasi fisik kas/bank (pencairan UJ awal atau pelunasan batch transfer bank ke mitra restoran/korlap di kemudian hari) tetap mengikuti tanggal riil kas berpindah (`paymentDate`), sehingga hanya mempengaruhi neraca tanpa mendistorsi Laba Rugi periode sebelumnya.
- **Implementasi Backend NestJS (`ss-travel-backend`)**:
  - `CreateSettlementDto` (`@dto/cashier/create-settlement.dto.ts`): Menambahkan properti opsional `journalDate?: string` (format YYYY-MM-DD) yang tervalidasi.
  - `CashierSettlementService` (`src/cashier/services/cashier-settlement.service.ts`):
    * Menghitung `effectiveJournalDate` berdasarkan `dto.journalDate || (spj.operationallyCompletedAt ? format(spj.operationallyCompletedAt) : (spj.issuedAt ? format(spj.issuedAt) : today))`.
    * Memposting jurnal rekonsiliasi kasir dengan `effectiveJournalDate` ke `AccountingPostingService`.
    * Meneruskan `effectiveJournalDate` ke `coordinationFeesService.syncSpjCoordinationFees(..., allowSettled = true)` agar akrual beban koordinasi lapangan (`52105` vs `22102`) memiliki tanggal pengakuan yang persis sama.
  - `RecordSpjMealDto` & `RestaurantSettlementsService` (`src/finance/services/restaurant-settlements.service.ts`):
    * Menambahkan properti `journalDate?: string` pada DTO.
    * Akrual servis makan mitra (`51102` vs `21101`) menggunakan `dto.journalDate || spj.operationallyCompletedAt || spj.issuedAt || today`.
  - `SpjRevenueService` (`src/trips/services/spj-revenue.service.ts`): Jurnal akrual penjualan tiket agen otomatis mewarisi tanggal operasional SPJ.
  - `CashierDiscrepancyService` (`src/cashier/services/cashier-discrepancy.service.ts`): Jurnal penyelesaian selisih investigasi FM mewarisi tanggal operasional SPJ.
- **Implementasi Frontend React 19 (`ss-travel-frontend`)**:
  - Menambahkan `journalDate?: string` ke antarmuka TypeScript `CreateSettlementFormData` di `src/types/index.ts`.
  - Memperbarui `CashierSettlementModal.tsx`:
    * Panel atas modal mengadopsi grid 2-kolom: Pilihan Laci Kas Pool Kasir & Input Tanggal Pembukuan Akuntansi (*Matching Date*).
    * `journalDate` otomatis terisi tanggal kedatangan/selesai SPJ (`resSummary.spj.operationallyCompletedAt` atau `resSummary.spj.issuedAt`), namun tetap fleksibel diubah oleh kasir jika diperlukan.
    * Modal konfirmasi penyelesaian kasir & BKM secara eksplisit menampilkan baris *"Tanggal Pembukuan GL"* sebelum data dikunci.
- **Verifikasi Kualitas & Integritas Menyeluruh**:
  - 38 unit test suites (316 tests) backend lulus 100%, termasuk unit test baru untuk `journalDate` pada `cashier-settlement`, `coordination-fees`, dan `restaurant-settlements`.
  - 6 E2E test suites (44 tests) backend lulus 100% tanpa kendala.
  - Frontend `yarn build` (`tsc -b && vite build`) sukses 100% bebas error dan warning tipe.

### 2026-12-10: Pembangunan Engine Template Transaksi Dinamis & Penegakan Dimensi Akuntansi (AP, AR, Kas Kecil)
- **Fondasi Skema Database & Migrasi TypeORM (`1794480000000-CreateTransactionTemplatesAndSeedMenuPermissions.ts`)**:
  - Membuat tabel `transaction_templates` untuk menyimpan metadata template, tipe dokumen (`AP_INVOICE`, `AR_INVOICE`, `BKK_DISBURSEMENT`, `BKM_RECEIPT`), COA default (`default_account_id`, `default_offset_account_id`), dan guardrails validasi (`requires_vehicle`, `requires_trip`, `requires_cost_center`, `requires_recipient_or_vendor`).
  - Menambahkan relasi foreign key nullable `template_id` pada tabel `ap_invoices`, `ar_invoices`, dan `cash_transactions`.
  - Seeding 16 template standar operasional bus:
    * AP Tagihan Vendor: AP Bengkel/Perbaikan Armada (`AP_WORKSHOP`), AP Premi Asuransi Armada (`AP_INSURANCE`), AP Pembelian Sparepart (`AP_SPAREPARTS`), AP Bahan Bakar Solar Vendor (`AP_FUEL_DISTRIBUTOR`), AP Perizinan & Uji KIR Trayek (`AP_LEGAL_KIR`).
    * AR Faktur Pelanggan: AR Kontrak Sewa Wisata / Charter (`AR_CHARTER`), AR Penagihan Tiket Mitra Agen (`AR_TICKET_AGENT`), AR Pengiriman Paket Kargo / Bagasi (`AR_CARGO`), AR Pemasangan Reklame / Iklan Bus (`AR_BILLBOARD_AD`).
    * BKK Pengeluaran Kas Kecil: BKK Uang Tunggu / Standby Kru di Garasi (`BKK_STANDBY_CREW`), BKK Retribusi Parkir / Terminal Garasi (`BKK_PARKING`), BKK Cuci Bersih & Salon Armada (`BKK_WASH`), BKK Operasional & ATK Kantor Pool (`BKK_OPS_ADMIN`).
    * BKM Penerimaan Kas Kecil: BKM Penjualan Limbah / Oli Bekas / Sparepart Afkir (`BKM_SCRAP_SALE`), BKM Deposit Jaminan Mitra Agen Tiket (`BKM_AGENT_DEPOSIT`), BKM Pengembalian Kelebihan Biaya Operasional (`BKM_REFUND_OPS`).
  - Mendaftarkan entitas menu navigasi sidebar *"Template Transaksi"* (`/finance/transaction-templates`) di bawah grup Keuangan & Akuntansi, serta menyemai izin akses peran RBAC (`SUPER_ADMIN`, `DIRECTOR`, `FINANCE_MANAGER`).
- **Implementasi Vertikal Backend NestJS (`ss-travel-backend`)**:
  - Entitas `TransactionTemplate` (`@models/finance/transaction-template.entity.ts`) dengan relasi akun COA, unit bisnis, dan pencatat user.
  - DTO `CreateTransactionTemplateDto`, `UpdateTransactionTemplateDto`, `QueryTransactionTemplateDto` (`@dto/finance/transaction-template.dto.ts`).
  - `TransactionTemplatesService` & `TransactionTemplatesController` (`src/finance/`) untuk CRUD, filtering dokumen/unit bisnis, toggle status aktif, dan unit test lengkap (100% lulus).
  - Penegakan Guardrails Dimensi Akuntansi:
    * `ApService.createApInvoice`: Validasi wajib armada (`vehicleId`), perjalanan (`tripId`), pusat biaya (`costCenterId`), dan vendor (`vendorId`/`vendorName`) sesuai flag aturan template.
    * `ArService.createArInvoice`: Validasi wajib armada, perjalanan, pusat biaya, dan pelanggan (`customerId`/`customerName`).
    * `PettyCashService.createDisbursement` & `createReceipt`: Validasi wajib armada, pusat biaya, dan penerima (`recipient`).
- **Antarmuka Frontend Modern & Integrasi Modal (`ss-travel-frontend`)**:
  - Halaman Manajemen Template Transaksi (`/finance/transaction-templates`): Grid/tabel interaktif Glassmorphism dengan badge tipe dokumen, indikator dimensi wajib (Armada, Trip, CC, Rekanan), switch status aktif, dan modal CRUD (`TemplateModal.tsx`).
  - Refactoring Modal Input Transaksi dengan Template Dinamis:
    * `CreateGeneralApBillModal.tsx`: Memuat template `AP_INVOICE` aktif, auto-populate deskripsi dan akun beban default (`expenseAccountId`), serta menandai dimensi armada/trip/CC sebagai `(Wajib)` secara reaktif sesuai aturan template.
    * `CreateGeneralArInvoiceModal.tsx`: Memuat template `AR_INVOICE` aktif, auto-populate deskripsi dan akun pendapatan default (`incomeAccountId`), serta validasi dimensi visual.
    * `CreatePettyCashModal.tsx`: Memuat template kas kecil (`BKK_DISBURSEMENT` / `BKM_RECEIPT`), auto-populate akun lawan (`expenseAccountCode`), dan memandu kasir/staf keuangan dalam penginputan dimensi buku besar.
  - Routing & Service Layer: Menambahkan `transaction-template.service.ts` dan mendaftarkan route di `src/routes/index.tsx`.
- **Tolok Ukur Kualitas & Integritas Teknis**:
  - Unit Tests Backend: 38 test suites / 312 unit tests lulus 100%.
  - E2E Tests: Siklus operasional dan jurnal GL lulus tanpa regresi.
  - Frontend Build: `tsc -b && vite build` sukses 100% tanpa error maupun peringatan tipe.

### 2026-12-10: Modernisasi Direct Disbursement (BKK Transfer Bank), Perbaikan Stacking Modal Radix, dan UAT End-to-End Akuntansi
- **Modernisasi Pengeluaran BKK Lintas Sumber Dana (Kas Tunai & Transfer Bank)**:
  - Migrasi skema `1794490000000-AddBankAccountAndPaymentMethodToCashTransactions.ts`: Menambahkan kolom `bank_account_id` dan `payment_method` (`BANK_TRANSFER` / `CASH`) ke tabel `cash_transactions`.
  - Backend `PettyCashService`:
    * Memperluas DTO dan query filter untuk mendukung `bankAccountId` dan `paymentMethod`.
    * Memperbaiki resolusi akun kredit pada `verifyTransaction`: Jika `paymentMethod === 'BANK_TRANSFER'`, kredit ke akun buku besar rekening bank (misal `11121` BCA Ops AKAP). Jika `CASH`, kredit ke akun kas pool (`11101`).
    * Refactor `getSummary` untuk mendukung metrik global atau spesifik akun.
  - Migrasi `1794500000000-NormalizeBkkWorkshopTemplateCategories.ts`: Normalisasi enum kategori template transaksi bengkel `WORKSHOP_EMERGENCY`.
- **Penyempurnaan UX & Eliminasi Bug Tampilan (Portal Radix & Responsive UI)**:
  - Migrasi seluruh modal Kas Kecil (`CreatePettyCashModal`, `PettyCashDetailModal`, `ReplenishPettyCashModal`) ke standar `Dialog` Portal Radix UI untuk mengeliminasi konflik z-index dan tumpang tindih navbar.
  - Halaman `/petty-cash`: Unified Listing lintas sumber dana (Kas & Bank) dengan `SelectGroup` ("Laci Kas Fisik Pool" vs "Rekening Bank Kantor") dan badge visual metode pembayaran (`Tunai` vs `Transfer`).
  - Perbaikan badge kategori tabel agar memprioritaskan akun COA aktual (membedakan Derek Tol `55101` vs Sparepart `55102`).
- **Penyempurnaan Form Template Transaksi**:
  - Auto-generate kode unik template uppercase dari nama template dengan tombol *"Auto Generate"*.
  - Dropdown Select Option untuk Kategori Operasional standar industri bus (kru garasi, langsir, bengkel, derek, cuci bus, lembur mekanik, konsumsi, dinas luar, ATK, dll) dengan toggle kustom.
  - Smart Preset COA & Cost Center bawaan yang langsung terisi otomatis saat kategori dipilih.
- **Integrasi Cost Center & Guardrails pada AP Invoice**:
  - Modal tagihan vendor (`CreateGeneralApBillModal`) memuat master Cost Center aktif dan menyediakan dropdown Cost Center pada setiap baris rincian.
  - Auto-select default `CC-MNT-GARASI` untuk template bengkel/sparepart.
  - Real-time validation yang otomatis menonaktifkan tombol simpan (`disabled`) jika dimensi wajib (Cost Center, Armada Bus, SPJ, Vendor) belum terisi.
  - Modal detail tagihan (`ApInvoiceDetailModal`) transparan menampilkan badge Cost Center dan Armada bus per baris rincian.
- **Hasil Verifikasi UAT & Pencocokan Akuntansi**:
  - Transaksi `BKK-TRF/2612/0001` (Rp 100.000): Terposting seimbang ke jurnal `JV/2612/0248` (Debit `52104`, Kredit `11121`, saldo BCA Ops AKAP terupdate ke Rp 101.500).
  - Transaksi `BKK-TRF/2612/0002` (Rp 450.000): Tersimpan aman dalam status `SUBMITTED` dengan guardrail dual-control menunggu kecukupan saldo bank.
  - Tagihan Vendor `BILL/2612/0022` (Rp 1.300.000): Disetujui (`APPROVED`) dan terposting seimbang ke jurnal `JV/2612/0249` (Debit `55102` Bus `SS-03` Cost Center `CC-MNT-GARASI`, Kredit `21102` Cost Center `CC-MNT-GARASI`).


## Phase 6: Optimasi Laporan Buku Besar (Lazy Loading), Audit Jam Riil & Peluncuran Website Publik SS Travelink (Completed — 2026-12-09)

### 2026-12-09: Implementasi GL Lazy Loading, Jam Penginputan Sistem (WIB), dan Peluncuran Next.js Public Website dengan Galeri Armada Dinamis
- **Optimasi Performa Buku Besar (General Ledger Master-Detail Architecture)**:
  - **Backend Dual-Mode Execution**:
    * Menambahkan parameter `summaryOnly: true` pada `GET /finance/reports/general-ledger` untuk mengagregasi saldo awal, mutasi debit/kredit periode berjalan, dan saldo akhir akun COA tanpa memuat baris transaksi jurnal (`lines: []`), memangkas ukuran payload secara masif.
    * Menambahkan endpoint paginasi mutasi per akun `GET /finance/reports/general-ledger/:accountId/lines` dengan perhitungan saldo berjalan (*running balance*) presisi yang dihitung secara kronologis berdasarkan `journalDate`, `journalNo`, dan `lineNo`.
  - **Frontend On-Demand Accordion**:
    * Mengekstraksi kartu akun ke komponen `GeneralLedgerAccountCard.tsx` dengan caching TanStack Query (5 menit).
    * Mengaktifkan filter rentang tanggal bawaan ke bulan berjalan (*Current Month*) di seluruh laporan keuangan.
- **Audit Presisi Jam Riil Penginputan Transaksi**:
  - Memetakan timestamp waktu pembuatan jurnal/baris (`createdAt` bertipe `timestamptz` dari PostgreSQL) ke dalam interface `LedgerLineReport`.
  - Pada tabel rincian transaksi Buku Besar, kolom **Tanggal** menyajikan dua informasi komprehensif:
    * Baris 1: Tanggal pembukuan akuntansi / *value date* (`journalDate`).
    * Baris 2: Waktu riil server saat data diinput kasir (`createdAt` format `HH:mm:ss WIB`) lengkap dengan ikon jam dan tooltip audit.
- **Pembangunan & Integrasi Landing Page Publik (`ss-travelink-website`)**:
  - **Arsitektur Decoupled Modern**: Dibangun menggunakan Next.js 16 (App Router), React 19, dan Tailwind CSS v4, terpisah dari ERP internal.
  - **Modul Public API di Backend NestJS (`ss-travel-backend/src/public/`)**:
    * Menerbitkan endpoint publik *read-only* tanpa proteksi JWT: `/overview`, `/company`, `/routes`, `/fleet`, dan `/seat-classes`.
    * Unit test `public.service.spec.ts` terverifikasi lulus 100%.
  - **Integrasi Komprehensif Landing Page Publik**:
    * **Seksi Rute & Trayek AKAP (`#rute`)**: Menampilkan koridor Tangerang – Yogyakarta via Jalur Selatan lengkap dengan titik singgah (*Pool Rempoa – BSD – Pondok Pinang – Gombong – Kebumen – Purworejo – Wates – Giwangan*) dan tombol pesan via WhatsApp per rute.
    * **Seksi Kelas Kursi (`#fasilitas`)**: Menampilkan fasilitas *Sleeper Capsule*, *Luxury Seat 2-1 Combi*, dan *Executive SE Class*.
    * **Galeri Armada Multi-Fitur (`FleetGallery.tsx`)**:
      1. *Tab Filter Kategori*: Menyaring armada (*Semua*, *Big Bus*, *Medium Bus*, *Sleeper & Luxury*) dengan penghitung jumlah unit otomatis.
      2. *Mode Carousel Slider*: Tampilan horizontal geser satu baris yang hemat ruang, siap menampung 50+ armada bus.
      3. *Mode Progressive Grid*: Tampilan kartu 3-kolom dibatasi 6 unit awal dengan tombol *"Muat Lebih Banyak (+6 Unit)"*.
      4. *Modal Pop-Up Galeri Foto*: Menampilkan foto resolusi tinggi eksterior & interior kabin dari database, thumbnail bar, spesifikasi teknis, dan direct chat WhatsApp ke admin.
    * **Titik Pool & Footer Resmi**: Alamat resmi pool Rempoa Ciputat, Google Maps, hotline `082299943700`, dan jam operasional.
- **Tolok Ukur Kualitas Teknis**:
  - Backend NestJS: 37 test suites / 303 unit tests lulus 100%.
  - Frontend ERP Vite: Kompilasi build lulus 100%.
  - Website Publik Next.js: `build` & `lint` lulus 100%.
  - Status Git: Commit `9b0367a`, `b1a867b`, `295679c`, `a4844d9`, dan `89c70d3` tersimpan rapi di branch `dev`.

## Phase 5: Anomali Operasional, Emergency Breakdown Armada, Rollover Uang Jalan & Konsolidasi Journey Group (Completed — 2026-12-09)

### 2026-12-09: Penyelesaian Penuh & Kelulusan Resmi UAT-FEAT-03 (Emergency Breakdown di KM 214 Tol Cipali, Rollover UJ Rp2jt, & Penutupan Definitif 2 SPJ)
- **Status Dokumen & Finansial**:
  - Dokumen SPJ Induk `SPJ/AKP/2612/0013` (Armada Rusak `SS-08`, B 7890 SS) dan SPJ Pengganti `SPJ/AKP/2612/0014` (Armada Pengganti `SS-10`, B 7012 SS) resmi tuntas sempurna dengan status akhir **`COMPLETED` / `SETTLED`**.
  - **Siklus Anomali & Rollover Uang Jalan (Zero-Sum Balance Rule)**:
    * Modal UJ Awal SS-08: Rp 3.500.000 dicairkan dari Kas Operasional Pool (`11101`) via `JV/2612/0187`.
    * Biaya Perjalanan Pra-Mogok: Solar Rp 1.100.000 + Tol Rp 400.000 = Rp 1.500.000.
    * Sisa Fisik UJ Rp 2.000.000 dialihkan (*rollover*) langsung di KM 214 Tol Cipali kepada armada pengganti SS-10 via modal Rollover UJ (`JV/2612/0188`: `(D) 13101 SS-10` vs `(K) 13101 SS-08`), menihilkan saldo UJ induk menjadi Rp 0,00.
    * Biaya Tambahan SS-10: Solar Rp 600.000 + Tol Rp 550.000 = Rp 1.150.000.
    * Sisa Fisik UJ Akhir SS-10: Rp 850.000 disetor utuh ke laci kasir pool bersama setoran tunai tiket Rp 1.350.000 (Total BKM Masuk Laci Rp 2.200.000).
  - **Penanganan Emergency Derek & Beban Aset Bus Rusak**:
    * Biaya Derek Tol Resmi Rp 960.000 & Perbaikan Bengkel Darurat Rp 2.000.000 dibukukan ke modul AP Invoices (`INV/AP/2612/0008` & `INV/AP/2612/0009`), teratribusi langsung ke Cost Center `CC-OPS-AKAP` dan aset bus `SS-08` (`52103 Beban Perbaikan & Pemeliharaan Armada`).
    * Pelunasan vendor AP Derek PT Jasa Tol Sejahtera Rp 2.960.000 lunas ditransfer via Bank BCA Ops AKAP (`PAY/AP/2612/0008` & `PAY/AP/2612/0009`, `JV/2612/0196-0197`).
  - **Pelunasan Piutang OTA & Arus Kas Masuk (Revenue Deduplication Rule)**:
    * Piutang tiket online RedBus Rp 3.000.000 lunas diterima via Bank BCA Ops AKAP (`RCT/AR/2612/0011` & `JV/2612/0195`), dengan proteksi anti-double counting pada laporan arus kas profitabilitas.
  - **Penyelesaian Payroll Kru & Uang Koordinasi Jalur**:
    * Hak Kru SS-10 dibayar tunai di pool sebesar Rp 420.000 via BKK Kasir.
    * Hak Kru SS-08 dan sisa kru SS-10 dibayar via transfer bank BCA Ops AKAP sebesar Rp 870.000 dalam 3 batch transfer (`JV/2612/0198-0200`).
    * Uang Koordinasi Paguyuban Rp 240.000 lunas ditransfer kepada H. Ahmad Sodik (`BATCH-KOR-202612-0003`, `TRF-BCA-KOR-261208`, `JV/2612/0201`), menihilkan utang koordinasi `22102` menjadi Rp 0.
- **Konsolidasi Profitabilitas Journey Group (`JG-AKP-202612-0003`)**:
  - **Omzet Bruto Konsolidasi**: **Rp 6.350.000** (Tiket Rp 6.000.000 + Kargo Rp 350.000).
  - **Total Beban Operasional Langsung**: **Rp 8.220.000** (BBM Rp 1.700.000 + Tol/Parkir Rp 950.000 + Perbaikan/Derek Darurat Rp 4.000.000 + Komisi Agen/Korlap Rp 700.000 + Hak Kru Rp 870.000).
  - **Margin Kontribusi Bersih Konsolidasi**: **-Rp 1.870.000** (Defisit terakui transparan akibat insiden mogok armada induk).
  - **Treasury Solven**: Saldo Bank BCA Ops AKAP (`11121`) Rp 201.500 (positif).
  - **Kualitas Teknis**: Backend dan Frontend build sukses 100%, status UAT-FEAT-03 resmi **`🟢 PASSED (100% Lulus)`**.

## Phase 4: Modernisasi Dinamis Modul Kontrak Sewa Wisata & 1-Click Settlement (Completed — 2026-12-07)

### 2026-12-07: Penyelesaian Live UAT Siklus Penuh SPJ Wisata SS-04 (SPJ/WIS/2612/0016) — Kontrak Dinamis, 1-Click Settlement & Penutupan Buku Definitif (SETTLED)
- **Status Dokumen & Finansial**:
  - Dokumen SPJ `SPJ/WIS/2612/0016` (Armada `SS-04`, Super Executive 28 Seat, Klien: `PT Pesona Wisata Nusantara`) resmi tuntas sempurna dengan status akhir **`COMPLETED` / `SETTLED`**.
  - **Siklus Kontrak & Pembayaran B2B**:
    * DP Bulat Bebas: Rp 5.000.000 (33,33%) dibukukan via kuitansi `RCT/AR/2612/0009` & jurnal liabilitas `JV/2612/0178` (`(D) 11122` vs `(K) 24101`).
    * Direct 1-Click Settlement: Sisa kontrak Rp 10.000.000 (66,67%) dieksekusi in-place tanpa berpindah modul, menerbitkan faktur `INV/WIS/2612/0003` (`PAID`), kuitansi `RCT/AR/2612/0010`, jurnal omzet 100% `JV/2612/0179` (`(D) 12101` Rp 10jt + `(D) 24101` Rp 5jt vs `(K) 42101` Rp 15jt), dan pelunasan bank `JV/2612/0180` (`(D) 11122` Rp 10jt vs `(K) 12101` Rp 10jt).
    * Pembayaran Cashback B2B: Rp 500.000 ditransfer via Bank BCA Wisata (`JV/2612/0181` `(D) 54103` vs `(K) 11122`), kartu terkunci permanen.
  - **Siklus Operasional & Meja Kasir (Anti-Netting)**:
    * Pencairan UJ: Rp 4.500.000 dicairkan dari Kas Wisata `11102` ke tangan supir Pak Budi (`JV/2612/0182`).
    * Realisasi Nota Pengeluaran Jalan: Rp 3.000.000 (BBM Solar `51101` Rp 2.000.000, Tol `52101` Rp 800.000, Parkir `52102` Rp 200.000).
    * Rekonsiliasi Kasir Pool: Sisa fisik kas UJ Rp 1.500.000 dikembalikan utuh ke Kas Operasional Wisata (`11102`) via `SETTLE/2612/0028` dan bukti setor `BKM/2612/0028`. Jurnal atomik `JV/2612/0183` membebankan seluruh biaya jalan, mengakrualkan hak kru Rp 1.275.000, menerima kas fisik, dan menihilkan saldo UJ (`13101` menjadi Rp 0,00).
  - **Pelunasan Payroll Kru (Early Payout / Transfer Bank)**:
    * Total hak kru Rp 1.275.000 lunas ditransfer via Bank BCA Wisata (`11122`) dalam batch `BATCH-KRU-2612-0013` (Pak Budi Driver Rp 750.000, Mas Anto Kondektur Rp 525.000).
    * Jurnal `JV/2612/0184` menihilkan seluruh utang kompensasi (`23101` menjadi Rp 0,00).
- **Hasil Audit Laba Rugi Perjalanan & Rekonsiliasi Arus Kas**:
  - **Omzet Bruto Kontrak (42101)**: **Rp 15.000.000**
  - **Total Beban Operasional**: **Rp 4.775.000**
    * Beban BBM Solar (51101): Rp 2.000.000
    * Beban Tol (52101): Rp 800.000
    * Beban Parkir & Retribusi (52102): Rp 200.000
    * Beban Komisi / Cashback Rekanan (54103): Rp 500.000
    * Beban Kompensasi & Uang Makan Kru (53101 + 53102): Rp 1.275.000
  - **Laba Bersih Perjalanan (Net Profit)**: **Rp 10.225.000 (Margin 68,17%)**!
  - **Rekonsiliasi Arus Kas Bersih**: Kas Wisata ($-3.000.000$) + Bank BCA Wisata ($+13.225.000$) $=$ **$+10.225.000$ (Persis 100% sama dengan Laba Bersih)**.
  - **Total Transaksi GL**: 7 Jurnal (`JV/2612/0178` s.d. `JV/2612/0184`), Total Debit $=$ Total Kredit $=$ **Rp 42.050.000** (Zero Discrepancy).
  - **Saldo Terbuka**: Piutang Usaha (`12101`) Rp 0, Titipan DP (`24101`) Rp 0, Utang Kru (`23101`) Rp 0, Uang Jalan (`13101`) Rp 0.

### 2026-12-07: Penyelesaian Penuh Phase 4 — DP Fleksibel, Dukungan Lunas 100% di Muka, Cashback Rekanan Kondisional & 1-Click Settlement
- **Fleksibilitas Termin Pembayaran & Dukungan Lunas 100% di Muka**:
  - `CreateDownPaymentModal`: Menambahkan prop `totalPackagePrice` dan tombol preset pintar `[30%]`, `[50%]`, dan `[Lunas 100% di Muka]` dengan format Rupiah dinamis dan saran otomatis catatan kontrak.
  - `section-charter-billing.tsx`:
    * Jika kontrak lunas 100% di muka (`dpReceived >= totalPackagePrice`): Kartu Termin 2 (Pelunasan) otomatis disembunyikan; kartu Termin 1 berubah menjadi `Pembayaran Kontrak (Lunas 100% di Muka)` berbadge hijau emerald `✓ LUNAS 100% DI MUKA`.
    * Disediakan tombol aksi langsung `[⚡ Akui Pendapatan Sewa (Rilis DP 100%)]` untuk membukukan omzet ke akun `42101` dan merilis liabilitas titipan sewa `24101` tanpa beban piutang tambahan.
- **Kondisionalitas Cashback / Komisi Rekanan B2B (Clean UX)**:
  - Kartu Termin 3 (Cashback) kini berstatus kondisional: disembunyikan secara default untuk pesanan langsung (*direct order*, keluarga/komunitas) agar antarmuka tetap bersih dan rapi.
  - Tombol opsional `[+ Tambah Kesepakatan Komisi / Cashback Rekanan B2B (Opsional)]` disematkan di bawah kartu kontrak untuk memunculkan form cashback bila terdapat kemitraan biro tour.
  - Kartu otomatis tetap terkunci tampil bila telah memiliki transaksi cashback riil atau tagihan AP terbuka, dilengkapi tombol `[✕]` untuk menyembunyikan kembali bila belum ada transaksi.
- **Otomasi 1-Klik Pelunasan Sisa Kontrak (Direct In-Place Settlement)**:
  - **Backend NestJS**:
    * Menambahkan DTO `SettleCharterContractDto` dengan validasi lengkap (`tripId`, `customerName`, `paymentDate`, `paymentMethod`, `bankAccountId`, `cashAccountId`, `amount`, `reference`, `notes`).
    * `ArService.settleCharterContract`: Transaksi atomik PostgreSQL yang secara otomatis menerbitkan invoice `INV/WIS/...`, mengakui pendapatan sewa 100% (`42101`), membebaskan DP `24101`, mencatat penerimaan kas/bank `RCT/AR/...`, mengalokasikan piutang `12101`, dan memperbarui status invoice menjadi `PAID`.
    * `ArController`: Endpoint baru `POST /api/v1/ar/charter-direct-settle` dengan otorisasi RBAC `@RequireAnyPermissions('ArInvoices:create', 'SPJ:update', 'CashBank:create')`.
  - **Frontend React**:
    * `SettleCharterContractModal.tsx`: Modal terdedikasi Glassmorphism yang menampilkan rincian kontrak, sisa pelunasan, selector metode pembayaran, auto-select Bank BCA Wisata (`11122`), boks edukasi jurnal GL atomik, dan tombol eksekusi `[⚡ Eksekusi Pelunasan 1-Klik]`.
    * `section-charter-billing.tsx`: Mengintegrasikan tombol `[⚡ Pelunasan 1-Klik]` langsung pada kartu Termin 2, menghilangkan kebutuhan navigasi bolak-balik ke modul `/ar-invoices`.
- **Verifikasi Kualitas Penuh**:
  - Backend NestJS `yarn build` sukses 100%.
  - Frontend Vite React `yarn build` sukses 100%.
  - Unit test backend `ar.service.spec.ts` (9/9 tests) dan seluruh 36 test suites backend (295 unit tests) lulus 100%.
  - Seluruh 13 skenario E2E lifecycle test `spj-wisata-lifecycle.e2e-spec.ts` lulus 100%.

## Phase 3: Core Implementation (In Progress)

### 2026-12-07: Penyelesaian Live UAT Siklus Penuh SPJ Wisata (SPJ/WIS/2612/0010) & Verifikasi Cashback B2B (Opsi B)
- **Status Dokumen & Finansial**:
  - Dokumen SPJ `SPJ/WIS/2612/0010` (Bus `SS-02`, nopol `B 7234 SS`, Klien: `PT Mitra Sejahtera Abadi`) resmi tuntas dengan status **`COMPLETED` / `SETTLED`**.
  - **Kontrak Sewa Wisata 100% Lunas**: DP 30% Rp 5.250.000 (`RCT/AR/2612/0007`) + Pelunasan 70% Rp 12.250.000 (`INV/WIS/2612/0002`, `RCT/AR/2612/0008`) via Bank BCA Wisata (`11122`).
  - **Pengakuan Pendapatan 100%**: Jurnal `JV/2612/0160` seimbang: (D) `12101` Piutang Rp 12.250.000, (D) `24101` Pembebasan DP Rp 5.250.000, (K) `42101` Pendapatan Sewa Wisata Rp 17.500.000.
  - **Pembayaran Cashback B2B (Opsi B)**: Jurnal `JV/2612/0159` seimbang: (D) `54103` Beban Cashback Rekanan Wisata Rp 500.000 vs (K) `11122` Bank BCA Wisata Rp 500.000.
  - **Rekonsiliasi Kasir Pool Anti-Netting**: Modal UJ Rp 6.000.000 $-$ Realisasi Nota BBM/Tol Rp 5.000.000 $=$ Sisa UJ fisik Rp 1.000.000 disetor ke laci Kas Operasional Wisata (`11102`) via voucher BKM. Status UJ: `BALANCED`, Status Revenue: `MATCHED`.
  - **Pelunasan Payroll Kru 3 Batch**: Total Rp 3.375.000 lunas dibayarkan per orang via Bank BCA Wisata (`JV/2612/0169` Pak Hendra Rp 1.250.000, `JV/2612/0170` Pak Triyanto Rp 1.250.000, `JV/2612/0171` Mas Anto Rp 875.000).
- **Hasil Audit Laba Rugi & Neraca**:
  - **Omzet Bruto**: Rp 17.500.000 (100% Kontrak).
  - **Total Beban Langsung**: Rp 8.875.000 (Nota Rp 5.000.000 + Hak Kru Rp 3.375.000 + Cashback Rp 500.000).
  - **Laba Kontribusi Bersih**: **Rp 8.625.000 (49,29%)**.
  - **Piutang & Utang Terbuka**: Nihil (**Rp 0,00**).
  - **Isolasi Akun Wisata**: Kas Wisata `11102` Rp 400.000 & Bank BCA Wisata `11122` Rp 46.750.000 positif tanpa kebocoran ke unit AKAP.
- **Penyempurnaan Sistem yang Diterapkan Selama UAT**:
  - *TripProfitabilityService*: Memperbaiki query piutang agar membaca seluruh faktur dan mengeliminasi sisa kontrak semu ketika faktur berstatus `PAID`.
  - *TripProfitabilityDetailModal*: Menyelaraskan teks piutang kosong sesuai termin sewa wisata dan label grafik biaya ke-4 menjadi *Komisi & Cashback Rekanan*.
  - *CashReceiptVoucherModal*: Menyematkan kolom resmi *Nomor Jurnal GL* pada cetak voucher BKM kasir pool.
  - *PayCharterCashbackModal*: Mengganti input numeric dengan format Rupiah otomatis, menghilangkan step-mismatch, memvalidasi rentang nilai terhadap total kontrak, serta mewajibkan bank dan nomor rekening tujuan penerima.

### 2026-12-04: Implementasi Fitur Komisi / Cashback Rekanan B2B Sewa Wisata (Opsi B) & Sinergi Modul AP
- **Implementasi Komisi / Cashback B2B (Option B Synergy)**:
  - **Backend NestJS**:
    * Menambahkan DTO `CreateCharterCashbackDto` dengan validasi ketat (nominal > 0, rekening bank kantor, tanggal transfer, referensi, nama penerima, akun bank tujuan).
    * `ArService.createCharterCashback`: Membukukan pengeluaran cashback langsung via Transfer Bank secara atomik: `(D) 54103 Beban Komisi / Cashback Agen Rekanan Wisata` dan `(K) 11122 Bank BCA Operasional Wisata` (atau rekening bank kantor terpilih) terikat ke dimensi `tripId`, `vehicleId`, `businessUnitId`, dan `costCenterId`.
    * `ArService.getCharterContractStatus`: Memperluas kueri status kontrak carter untuk mendeteksi status cashback baik yang dibayar langsung (Jurnal GL), melalui modul AP Invoices (`ap_invoices` akun `54103`), maupun tagihan AP yang masih pending/draft.
    * `ArController`: Endpoint baru `POST /api/v1/ar/charter-cashback` dengan pengamanan RBAC `@RequireAnyPermissions('ArInvoices:create', 'SPJ:update', 'CashBank:create')`.
  - **Frontend React**:
    * `PayCharterCashbackModal.tsx`: Modal terdedikasi dengan Glassmorphism styling, info ringkasan SPJ & Klien B2B, form input nama penerima, bank & nomor rekening tujuan, nominal rupiah, tanggal, rekening sumber kantor (default BCA Wisata), referensi transfer, serta boks edukasi akuntansi debit/kredit GL otomatis.
    * `section-charter-billing.tsx`: Merombak layout Bagian 3 Kontrak Sewa Wisata dari 2 kartu menjadi **3 Kartu Terintegrasi** (Termin 1: DP 30%, Termin 2: Pelunasan 70%, Termin 3: Cashback Rekanan B2B). Menampilkan status transfer real-time (Lunas ditransfer dengan nomor jurnal GL, via tagihan AP terbuka, atau tombol bayar langsung).
    * `ar.service.ts` & `types/index.ts`: Mendefinisikan antarmuka `CharterCashbackItem`, `CreateCharterCashbackFormData`, dan memperbarui `CharterContractStatus`.
  - **Verifikasi E2E & Validasi Profitabilitas**:
    * Memperluas `test/spj-wisata-lifecycle.e2e-spec.ts` dengan penambahan **Tahap 10b (Pembayaran Cashback Rekanan B2B Rp 500.000 via Transfer Bank BCA)**.
    * Seluruh 13 tahap pengujian E2E Skenario 2 lulus 100% (PASS).
    * Beban cashback Rp 500.000 terserap otomatis ke `agentAndPartnerCost` (bersama Rp 300.000 Korlap = Rp 800.000), total beban langsung SPJ Rp 8.900.000, menghasilkan margin kontribusi bersih **Rp 8.600.000 (49,14%)**.
  - **Kualitas Teknis**: Backend `yarn build` sukses, Frontend `yarn build` sukses, 36 unit test suites (294 tests) dan 13 E2E tests lulus 100%.

### 2026-12-04: Kelulusan Resmi 100% UAT-FEAT-02 (SPJ Sewa Pariwisata / Charter Multi-Day) & Rekonsiliasi Keuangan Terpadu
- **Status Dokumen UAT-FEAT-02 Resmi Lulus & Production-Ready**:
  - Seluruh 5 Tahapan UAT (Booking Jadwal Charter 5 Hari, DP 30% Rp 5,25jt ke akun `24101`, Rilis SPJ Wisata Rate Harian, Pencairan UJ Awal Kasir Rp 6jt & Tambahan UJ Rp 1jt, Input 5 Nota UJ Lapangan Rp 5,6jt, Early Payout Premi Kru di Jalan Rp 800rb via Transfer Bank, Pelunasan Invoice AR 70% Rp 12,25jt, Rekonsiliasi Kasir Pool Anti-Netting BKM Rp 1,4jt, dan Pelunasan Penuh Sisa Utang Kru Rp 2,575jt via Kasir/Bank) telah diverifikasi 100% Lulus (PASS).
  - Dokumen pengujian `.gemini/uat/uat-feat-02-spj-wisata-charter-multiday.md` telah disahkan dan berstatus `🟢 PASSED & VERIFIED (Lulus Penuh & Tervalidasi)`.
- **Integritas Keuangan & Audit Double-Entry**:
  - **Saldo Akun Penampung Nihil (Rp 0,00)**: Piutang Charter `12101`, DP Diterima di Muka `24101`, Uang Jalan `13101`, dan Utang Kompensasi Kru `23101` seluruhnya bersih bersaldo **Rp 0,00**.
  - **Laba Rugi Divisi Wisata**: Pendapatan Sewa Bruto Rp 17.500.000, Total Beban Langsung Operasional Rp 8.975.000, Laba Kontribusi Bersih **Rp 8.525.000 (48,71%)**, presisi sempurna sesuai blueprint sistem bus v1.3.
  - **Keseimbangan Neraca Saldo**: Total Aset Rp 112.790.500 = Liabilitas Rp 0,00 + Ekuitas Rp 112.790.500. Selisih GL Rp 0,00.
  - **Isolasi Rekening Kas/Bank Divisi**: Terbukti saldo Kas Wisata `11102` (Rp 5.400.000) dan BCA Wisata `11122` (Rp 33.125.000) terisolasi positif tanpa kebocoran ke akun AKAP (`11103`/`11121`).
  - **Laporan GL SPJ**: 10 jurnal GL terkait perjalanan telah `POSTED` seimbang dengan total debit/kredit Rp 55.000.000.
- **Penyelarasan & Penyempurnaan Sistem**:
  - **Konsistensi Tanggal Keberangkatan**: Menyelaraskan tanggal leg dan query agregasi laporan profitabilitas (`aggregateByJourneyGroup`) memprioritaskan `plannedDepartureAt` jadwal operasional berbasis WIB (`Asia/Jakarta`), sehingga tampilan laporan konsisten menampilkan tanggal **5 Desember 2026** (06.00 WIB).
  - **Sinkronisasi Data Seeder**: Menetralkan nama master kru pada seeder (`Mas Anto (Kondektur Bus)` vs plat SS-01), mendaftarkan COA `52106 Beban Akomodasi & Penginapan Kru`, dan mengunci tarif uang makan harian pariwisata pada seeder master rules.
  - **Proteksi UI Pelunasan Kru**: Modal payroll transfer bank mewajibkan pemilihan rekening bank tujuan dengan placeholder informatif dan mengunci tombol eksekusi hingga akun dipilih.

### 2026-12-03: Kelulusan Resmi 100% UAT-FEAT-01-ADV (AKAP PP Multi-Channel) & Kesiapan Skenario 2 (Wisata/Charter)
- **Status Dokumen UAT-FEAT-01-ADV Resmi Lulus & Production-Ready**:
  - Seluruh 6 Tahapan UAT (Booking Jadwal 2 Leg, Pencairan UJ Rp 3,5jt, Operasional Multi-Input Lapangan, Rekonsiliasi Kasir Anti-Netting BKM Rp 12,744jt, Pelunasan AR/AP OTA Bank, dan Eksekusi 3 Batch Transfer Bank serta Audit Laporan Profitabilitas) telah diverifikasi 100% Lulus (PASS).
  - Dokumen pengujian `.gemini/uat/uat-feat-01-advanced-akap-pp-multichannel.md` telah ditandatangani dan dikunci statusnya menjadi `🟢 PASSED (100% LULUS & VERIFIED PRODUCTION-READY)`.
  - Seluruh integritas buku besar GL, subledger AP/AR, laporan profitabilitas (margin 46,77%), dan dekomposisi okupansi PP 44 Pax telah diverifikasi secara empiris dan disetujui oleh pengguna.
- **Kesiapan Transisi ke Skenario 2: Operasional Sewa Bus Pariwisata / Charter Multi-Day**:
  - Target Skenario: Menguji siklus penuh carter pariwisata 5 hari 4 malam (`SS-02`, nopol `B 7234 SS`, kontrak Rp 17.500.000 dengan PT Mitra Sejahtera Abadi).
  - Fitur Kunci: Penerimaan Uang Muka DP (30%), Penerbitan SPJ Wisata berbasis harian (*rate snapshotting* per-day), Pencairan UJ awal Rp 6jt, Top-Up UJ darurat di jalan (Transfer Bank), Pelunasan sewa 70% sebelum kepulangan, Klaim nota tol/parkir/solar pariwisata, Rekonsiliasi akhir kasir, dan Pengakuan Pendapatan Sewa Final (Realisasi Liabilitas Kontrak 24101 ke Pendapatan Sewa Wisata 41102).

### 2026-12-03: Klarifikasi Total Penumpang PP (44 Pax) & Penuntasan Sinkronisasi Tanggal Audit Profitabilitas
- **Penuntasan Tanggal Keberangkatan Audit Profitabilitas (3 Desember 2026)**:
  - Mengeliminasi penyebab tampilan tanggal usang yang disebabkan oleh in-memory cache TanStack Query (`staleTime: 5 menit`) di frontend.
  - Menambahkan konfigurasi `staleTime: 0` dan `refetchOnMount: 'always'` pada query `trip-profitability-detail` dan `trip-profitability` sehingga setiap kali modal dibuka, data ditarik segar langsung dari server.
  - Menambahkan tombol interaktif **"Segarkan"** (`RefreshCw`) pada header modal audit profitabilitas dan tabel daftar profitabilitas.
  - Menerapkan fungsi helper `formatDepartureDate` yang mengurai `YYYY-MM-DD` secara deterministik tanpa distorsi zona waktu, menghasilkan representasi tanggal Indonesia formal **"3 Desember 2026"**.
- **Klarifikasi & Dekomposisi 44 Penumpang PP pada Armada SS-01 (Kapasitas 24 Kursi)**:
  - Mengonfirmasi bahwa angka 44 penumpang adalah **Total Akumulasi Penumpang Perjalanan Pulang-Pergi (PP 2 Leg)** dan bukan muatan serentak dalam satu leg perjalanan:
    * **Leg #1 (Berangkat: Tangerang/Jakarta ➔ Yogyakarta)**: Mengangkut **20 Pax** (okupansi 83,33%, sisa 4 kursi kosong).
    * **Leg #2 (Kembali: Yogyakarta ➔ Jakarta/Tangerang)**: Mengangkut **24 Pax** (okupansi 100% — Full Seat).
    * Total penumpang yang diangkut sepanjang perjalanan dinas PP = 20 + 24 = **44 Pax**.
  - Menambahkan properti `vehicleCapacity: 24` dan `paxBreakdownText` pada `TripProfitabilityItem` di backend `TripProfitabilityService` (`aggregateByBus` & `aggregateByJourneyGroup`).
  - Memperbarui UI `TripProfitabilityDetailModal.tsx` menjadi: **`44 Pax (Total Kumulatif PP)`** dengan subtext transparan: **`Leg #1 (JAKARTA ➔ YOGYAKARTA): 20 Pax • Leg #2 (YOGYAKARTA ➔ JAKARTA): 24 Pax (Kapasitas Bus: 24 Kursi/Leg)`**.
  - Memperbarui tabel daftar profitabilitas dengan label penjelas **`44 Penumpang (Total PP)`** dan format tanggal **`3 Des 2026`**.
- **Status Validasi Teknis**:
  - Backend NestJS `yarn build` sukses 100%.
  - Frontend Vite React `yarn build` sukses 100%.
  - Seluruh 36 test suites backend (293 unit tests) lulus 100%.

### 2026-12-03: Keberhasilan Penuh UAT-FEAT-01-ADV (SPJ/AKP/2612/0012) & Penuntasan 3 Temuan Lanjutan
- **Keberhasilan Penuh Skenario Kompleks AKAP PP (`SPJ/AKP/2612/0012` - Armada SS-01)**:
  - Seluruh siklus operasional dan finansial tuntas terverifikasi (`operationalStatus: COMPLETED`, `financialStatus: SETTLED`).
  - Rekonsiliasi Dua Kantong Kas Kru (Anti-Netting) seimbang sempurna (`BALANCED`):
    * Uang Jalan (Kantong 1): Plafon Rp 5.000.000, Nota Jalan Riil Rp 4.206.000, Sisa Fisik Kembali Rp 794.000.
    * Setoran Omzet Kru (Kantong 2): Tiket Tunai & Titipan Agen Rp 10.650.000 + Kargo Dus/Motor Rp 1.300.000 = Rp 11.950.000.
    * Bukti Kas Masuk (BKM): Terbit nomor `BKM/2612/0014` dan jurnal `JV/2612/0074` sebesar **Rp 12.744.000**.
  - Pelunasan Piutang Tiket OTA: Rp 2.450.000 lunas; saldo piutang SPJ menjadi Rp 0.
  - Pelunasan Komisi Agen di AP: Rp 756.000 lunas berstatus `PAID`.
  - Pelunasan Kupon Restoran Mitra: RM Taman Selera Rp 500.000 (`JV/2612/0086`) dan RM Raos Eco Rp 550.000 (`JV/2612/0087`) lunas terpisah.
  - Pelunasan Fee Koordinasi Lapangan: Rp 440.000 lunas ke H. Ahmad Sodik (`BATCH-KOR-202612-0002`, `JV/2612/0088`).
  - Pelunasan Hak Kompensasi Kru via Bank: Seluruh Rp 1.212.500 lunas via 3 batch (Budi Rp 500.000, Joko Rp 387.500, Anto Rp 325.000).
  - Buku Pembukuan SPJ: Piutang Rp 0 dan Utang Rp 0.
  - Laporan Posisi Keuangan & Neraca Saldo: 32 entri jurnal GL SPJ seimbang; Kas Pool Ciputat Rp 10.744.000, Bank BCA Ops AKAP Rp 1.271.500, Neraca seimbang pada nilai Aset = Ekuitas = **Rp 104.265.500**.
  - Margin Kontribusi Khusus SPJ/0012: Pendapatan Rp 14.400.000, Beban Langsung Rp 7.664.500, Margin Kontribusi Bersih **Rp 6.735.500 (46,77%)**.
- **Temuan 1: Penguncian Seleksi Restoran & Koordinator Tunggal Per Batch Transfer**:
  - `restaurant-settlements`: Menambahkan validasi backend (`RestaurantSettlementsService`) dan proteksi UI (`RestaurantSettlementsPage`). User dilarang mencentang tagihan dari restoran yang berbeda ke dalam satu batch, dan tombol "Pilih Semua" dibatasi pada satu restoran terpilih dengan peringatan toast edukatif.
  - `coordination-fees`: Menerapkan proteksi identik pada backend (`CoordinationFeesService`) dan frontend (`CoordinationFeesPage`) agar satu batch transfer tidak mencampurkan beberapa koordinator berbeda.
- **Temuan 2: Rekonsiliasi AP Subledger vs GL 22101**:
  - Mengidentifikasi 5 tagihan AP ghost (`BILL/2612/0001`, `0003`, `0004`, `0005`, `0006` total Rp 800.000) yang tertinggal dari penghapusan manual SPJ sesi pengujian lama sebelum SPJ/0012.
  - Melakukan pembersihan permanen atas 5 tagihan ghost tersebut sehingga seluruh tagihan yang ada di `ap_invoices` kini berstatus `PAID` (saldo utang terbuka Rp 0), 100% konsisten dengan saldo GL 22101 dan Neraca Keuangan.
- **Temuan 3: Penyelarasan Kronologis Tanggal Keberangkatan**:
  - `TripProfitabilityService`: Memperbarui `aggregateByBus` dan `aggregateByJourneyGroup` agar memprioritaskan tanggal keberangkatan riil `legs[0].departureAt` sebelum fallback ke rencana jadwal.
  - Menyelaraskan tanggal `planned_departure_at` jadwal `SPJ/AKP/2612/0012` di database ke `2026-12-03` sehingga seluruh layar (SPJ, jadwal, BKM, GL, profitabilitas) kini selaras pada tanggal operasional 3 Desember 2026.
- **Status Validasi Kualitas Penuh**:
  - Backend NestJS `yarn build` sukses 100%.
  - Frontend Vite React `yarn build` sukses 100%.
  - Seluruh 36 test suites backend (293 unit tests) lulus 100%.

### 2026-12-03: Penyelesaian 4 Temuan Lanjutan UAT UI: Akses Cost Center Dispatcher, Koreksi Status UJ Interim, Label Kas Titipan Kru, dan Rekapitulasi BKM
- **Temuan 1: Pembebasan Akses 403 GET `/api/v1/cost-centers` untuk Dispatcher (`OPS_ADMIN`)**:
  - `OrganizationController`: Menambahkan `@RequireAnyPermissions('organization:read', 'SPJ:read', 'TripProfitability:read', 'TripSchedules:read')` pada rute `cost-centers`, `business-units`, dan `company`.
  - Dispatcher dapat membuka filter laporan profitabilitas dan memilih dimensi Cost Center secara mulus tanpa toast 403 Forbidden.
- **Temuan 2: Koreksi Status Pertanggungjawaban UJ Interim di Buku Pembukuan**:
  - `TripProfitabilityDetailModal.tsx`: Memperbaiki kalkulasi Kuadran 2 (Outflow). Jika SPJ masih berjalan (`!SETTLED`) dan sisa UJ belum disetor (`unreturned > 0`), badge menampilkan status informatif: `⏳ Sisa UJ di Kru: Rp X (Menunggu Setor)`, bukan lagi label semu `BALANCED (Pas Rp 0)`.
  - Menampilkan keterangan `Rp 0 (Belum Disetor Kru - Sisa Rp X)` pada baris pengembalian fisik laci kasir saat perjalanan masih berlangsung.
- **Temuan 3: Kategorisasi & Label Piutang Transit Agen Offline Titipan Kru**:
  - Backend `TripProfitabilityService.getTripProfitabilityDetail`: Mengakomodasi `settlement_type` pada `ar_invoices`.
  - Jika tiket berstatus `CASH_TO_CREW` (agen offline titip supir), label kategori otomatis menjadi: `Kas Titipan Tiket di Kru (Menunggu Setor Kasir)`, debitur menjadi `${nama_agen} (Fisik di Tangan Kru)`, dan status menjadi `Menunggu Setoran Kasir Pool`.
  - Frontend `TripProfitabilityDetailModal.tsx`: Menampilkan badge amber untuk status `Menunggu Setoran Kasir Pool` sehingga membedakan secara tegas uang fisik di jalan dari piutang transfer bank OTA.
- **Temuan 4: Koreksi Matematis Akurat Rekapitulasi Kasir Pool (BKM)**:
  - Mengoreksi catatan rekapitulasi pelunasan kasir pool:
    * Total Setoran Bruto Kru (Kantong 2): **Rp 11.950.000** (Tiket Tunai & Titipan Agen Rp 10.650.000 + Kargo Dus/Motor Rp 1.300.000).
    * Sisa Fisik Uang Jalan (Kantong 1): **Rp 794.000** (Plafon Rp 5.000.000 - Nota Riil Rp 4.206.000).
    * Total Kas Masuk Fisik Laci Kasir Pool (BKM): Rp 11.950.000 + Rp 794.000 = **Rp 12.744.000**.
    * Saldo Kas Pool Rempoa (Akun `11101`): Saldo awal -Rp 2.000.000 + Penerimaan BKM Rp 12.744.000 = **+Rp 10.744.000** (Surplus Kas Riil).
- **Status Validasi Kualitas Penuh**:
  - Backend NestJS `yarn build` sukses 100%.
  - Frontend Vite React `yarn build` sukses 100%.
  - Seluruh 36 test suites backend (293 unit tests) lulus 100%.

### 2026-12-03: Resolusi 7 Temuan UAT Kompleks AKAP PP: Sinkronisasi Manifes Real-Time, Evaluasi Okupansi Full Seat Per-Leg, Seeding Lengkap Fare Matrix, Penyesuaian Rute Bolak-Balik, dan Indikator Interim Data GL
- **Temuan 1 & 2: Sinkronisasi Manifes Real-Time & Evaluasi Full-Seat Per-Leg (Blueprint Addendum v1.9)**:
  - Frontend `pages/spjs/finance/index.tsx`: Memperbarui `loadFinanceData` agar memanggil `SpjService.getSpj(targetId)` dan memperbarui state `spj` setiap ada penambahan tiket, nota, atau klaim.
  - Menghitung `legsWithDynamicPax`: Manifes penumpang per leg dihitung dinamis dari total tiket riil yang tercatat pada leg tersebut (`Math.max(leg.passengerCount, legTicketPax)`), mengeliminasi selisih semu pada Bagian 4 (Servis Makan).
  - Mengoreksi kalkulasi okupansi Full-Seat dari sebelumnya membandingkan total seluruh tiket lintas leg (44 pax) terhadap kapasitas bus (24) menjadi evaluasi **per-leg**:
    * Leg #1 (20 / 24 Kursi = 83.3% - Belum 100%)
    * Leg #2 (24 / 24 Kursi = 100% - Full Seat ✅)
  - Memperbarui `FullSeatModal.tsx` dengan daftar visual status okupansi masing-masing leg dan menyematkan rincian leg yang memenuhi kualifikasi ke dalam catatan klaim (`[Klaim Full Seat: Leg #2 (Yogyakarta ➔ Jakarta): 24/24]`).
  - Memperbarui `SectionCrewCompensations` untuk menampilkan tombol "+ Klaim Bonus Full Seat (1 Leg)" hanya jika ada leg yang terisi 100%.
- **Temuan 5: Seeding Lengkap Fare Matrix & Penyesuaian Rute Bolak-Balik**:
  - Migrasi `SeedCompleteFareMatrix1794430000000`: Menambahkan 36 baris matriks tarif untuk seluruh rute AKAP (`RUT-JKT-YOG-MGL`, `RUT-YOG-JKT-MGL`, `RUT-JKT-YOG-SLO`, `RUT-YOG-JKT-SLO`) serta fallback generic untuk seluruh 5 kelas kursi (`SLEEPER`: Rp 400.000, `LUXURY_2_1`: Rp 275.000, `EXECUTIVE`: Rp 250.000, `STANDARD`: Rp 200.000, `EXECUIVE_PLUS`: Rp 300.000).
  - Backend `FaresService.calculateFare`: Menambahkan fungsi normalisasi nama kota (`normalizeCity`) yang mengenali variasi penamaan seperti `Pool Ciputat / Tangerang` dan `Terminal Giwangan / Yogyakarta`, serta pendeteksian arah rute terbalik (otomatis beralih ke rute kepulangan jika `routeId` yang dikirim berlawanan arah dengan leg yang dipilih).
- **Temuan 7: Pembebasan Akses 403 Forbidden Dispatcher (`OPS_ADMIN`)**:
  - Mengubah guard pada `TripProfitabilityController` dari `@RequirePermissions('TripProfitability:read')` menjadi `@RequireAnyPermissions('TripProfitability:read', 'SPJ:read')`, sehingga Dispatcher operasional yang berwenang mengelola SPJ dapat membuka lembar audit pembukuan keuangan perjalanan tanpa terkena error 403.
- **Temuan 3 & 4: Transparansi Angka Sementara (Interim Data) & Klarifikasi Akuntansi Kas Titipan Kru**:
  - `TripProfitabilityDetailModal.tsx`: Menambahkan banner informatif amber ("Status: Perjalanan Sedang Berlangsung / Belum Rekonsiliasi Kasir Pool - Interim Data") yang menjelaskan bahwa angka Buku Besar GL saat ini baru mencerminkan voucher terposting (seperti tiket agen terakrual), sedangkan nota fisik BBM/Tol, tiket tunai kru, dan kargo akan dibukukan secara otomatis setelah bus tiba dan kasir pool menerbitkan BKM rekonsiliasi.
  - Mengklarifikasi bahwa saldo akun `12103` sebesar Rp 7.650.000 merupakan saldo transit piutang kas tiket offline yang dipegang fisik oleh kru (`CASH_TO_CREW`), dan akan otomatis dikreditkan (lunas Rp 0) saat rekonsiliasi meja kasir pool.
- **Temuan 6: Klarifikasi Saldo Kas Pool (Overdraft Interim)**:
  - Mengklarifikasi bahwa kas pool `11101` berakhir minus Rp 2.000.000 karena modal UJ Rp 3.500.000 telah keluar sementara setoran tiket Rp 11.950.000 dan sisa UJ Rp 794.000 masih berada di tangan kru supir di perjalanan. Setelah rekonsiliasi Meja Kasir diselesaikan, kasir akan memasukkan kas fisik sebesar Rp 12.644.000 ke laci pool sehingga akun `11101` berbalik menjadi surplus positif (+Rp 10.644.000).
- **Status Validasi Kualitas Penuh**:
  - Seluruh 36 test suites backend (293 unit tests) lulus 100%.
  - Frontend Vite build terkompilasi bersih tanpa error (`tsc -b && vite build`).

### 2026-12-03: Finalisasi Immutability SPJ SETTLED, Layout Media Print, dan Penyempurnaan Tautan Riwayat Pembayaran
- **Backend API Immutability Guards**:
  - Menerapkan guard penolakan mutasi ketat (`400 Bad Request`) jika SPJ berstatus `SETTLED` pada seluruh endpoint terkait: pendapatan (`SpjRevenueService`), pengeluaran operasional (`SpjExpensesService`), uang jalan (`SpjUjService`), kupon makan restoran (`RestaurantSettlementsService`), uang koordinasi (`CoordinationFeesService`), dan hak kompensasi kru (`CrewMealPaymentsService`).
- **Penyempurnaan Frontend UX & Media Print**:
  - Mengunci seluruh kontrol edit/hapus/sinkronisasi pada halaman Keuangan SPJ saat `financialStatus === 'SETTLED'`.
  - Mengubah label tautan tombol secara kontekstual menjadi `Lihat Riwayat Pembayaran ➔` pada bagian kompensasi kru, koordinasi lapangan, dan servis makan restoran dengan direct routing ke `?tab=batches`.
  - Mengintegrasikan penanganan query parameter `?tab=batches` pada halaman `CrewSettlementsPage`, `CoordinationFeesPage`, dan `RestaurantSettlementsPage`.
  - Menambahkan styling `@media print` untuk mencetak laporan margin profitabilitas dan dialog pembukuan tanpa terpotong dan bersih dari elemen kontrol UI.
  - Memperjelas tampilan BKK kasir pool untuk hak kru via transfer bank (menampilkan label informatif `Rp 0 (Tunai)` dengan keterangan `Hak kru via transfer bank`).
- **Status Validasi**:
  - Seluruh 36 test suites backend (293 unit tests) lulus 100%.
  - Frontend Vite build terkompilasi bersih tanpa error (`tsc -b && vite build`).

### 2026-12-02: Penambahan Status Pembukuan POSTED/REVERSED & Visualisasi Reversal pada Tab Jurnal GL Audit SPJ
- **Penyempurnaan Entitas & Data Transfer Object (Backend)**:
  - Menambahkan kolom `status` (`POSTED` | `REVERSED`) pada interface `TripJournalEntryItem` di `trip-profitability.service.ts`.
  - Mengalirkan nilai `entry.status` dari entitas `JournalEntryEntity` ke respons `getTripProfitabilityDetail`.
- **Integrasi Tipe & Tampilan UI Tab Jurnal GL (Frontend)**:
  - Menambahkan properti `status?: string` pada antarmuka `TripJournalEntryItem` di `ss-travel-frontend/src/types/index.ts`.
  - Mengubah kolom tabel `Status` menjadi `Status GL` di tab Jurnal GL modal audit (`TripProfitabilityDetailModal.tsx`).
  - Menyajikan badge pembukuan tersendiri:
    * `POSTED` (Badge hijau emerald dengan teks tebal) untuk seluruh jurnal aktif.
    * `REVERSED` (Badge merah rose dengan teks tebal) untuk jurnal yang telah dibalik/dibatalkan.
    * Keseimbangan Debit = Kredit tetap ditampilkan di bawahnya (`✓ Seimbang` / `⚠ Selisih`).
  - Memberikan penegasan visual khusus pada entri yang telah dibalik (seperti `JV/2612/0013`):
    * Latar belakang baris berwarna merah rose lembut (`bg-rose-50/30 opacity-80`).
    * Coretan teks pada nomor jurnal (`line-through`).
    * Badge penanda `Dibalik`.
    * Indikator status `REVERSED (Dibatalkan)` saat akordeon baris rincian dibuka.
    * Eksplisitasi Keseimbangan Baris: Mengganti label ambigu `"Keseimbangan: Rp X"` pada header akordeon rincian jurnal menjadi format transparan: `Debit: Rp X • Kredit: Rp Y • Selisih: Rp Z` (dengan penanda `Selisih: Rp 0` berwarna hijau emerald).
  - Menambahkan ringkasan deteksi reversal pada header tab: `1 Jurnal Dibalik (Reversed)`.
- **Validasi Kualitas & Integritas Sistem**:
  - Backend NestJS `yarn build` sukses tanpa error (0 errors).
  - Frontend Vite `yarn build` sukses tanpa error (`✓ built in 1.24s`).
  - Seluruh 293 automated test backend lulus (36 test suites passed).

### 2026-12-02: Penyempurnaan Pemetaan Laba Rugi (52105 Korlap), Label Status Hak Kru, dan Audit Trail Jurnal Pembayaran Batch Lengkap (14 Jurnal)
- **Penyelarasan Pemetaan Akun 52105 pada Laba Rugi Multi-Step**:
  - Memperbarui `FinancialReportsService.getIncomeStatement` agar akun `52105` (Beban Koordinasi Lapangan & Pengurus Jalur) dikelompokkan ke dalam `Beban Komisi Agen & Korlap` (bersama `54101`), bukan lagi di bawah `Beban Tol, Parkir & Penyeberangan`.
  - Hasil laporan Laba Rugi kini selaras presisi dengan Audit Margin Perjalanan (Trip Profitability):
    * `Beban Tol, Parkir & Penyeberangan`: **Rp 1.000.000** (Tol Trans Jawa Rp 900.000 + Parkir & Retribusi Rp 100.000).
    * `Beban Komisi Agen & Korlap`: **Rp 100.000** (Komisi Agen Tiket 54101 Rp 40.000 + Koordinasi Korlap 52105 Rp 60.000).
    * Total Beban (**Rp 4.320.000**) dan Rugi Bersih (**-Rp 2.470.000**) tetap 100% konsisten dan seimbang dengan Neraca.
- **Penyempurnaan Teks & Visual UI Hak Kru (Payroll)**:
  - Pada Ikhtisar Rekapitulasi Pembukuan Keuangan Perjalanan (`TripProfitabilityDetailModal.tsx`), label kartu `Kewajiban Hak Kru (Payroll)` Rp 0 yang sebelumnya menampilkan *"Menunggu transfer bank kantor pusat"* kini telah diganti menjadi badge hijau emerald: **"Lunas — dibayar via transfer bank"**.
- **Audit Trail Komprehensif Seluruh Jurnal Pembayaran (Tab Jurnal GL 14 Entri)**:
  - Memperluas query `TripProfitabilityService.getTripProfitabilityDetail` agar memetakan jurnal-jurnal pembayaran batch dan settlement terkait SPJ:
    * `JV/2612/0034`: Pembayaran Gelondongan Kupon Makan Restoran RM Taman Selera (BATCH-RM-202612-0001).
    * `JV/2612/0035`: Pembayaran Gelondongan Fee Koordinasi H. Ahmad Sodik (BATCH-KOR-202612-0001).
    * `JV/2612/0019`: Penerimaan Pembayaran Piutang AR Traveloka (RCT/AR/2612/0001).
    * `JV/2612/0020`: Pembayaran Utang Vendor AP Komisi Traveloka (PAY/AP/2612/0001).
    * `JV/2612/0036` - `JV/2612/0038`: Pembayaran Transfer Bank Hak Kru Budi, Joko, dan Anto.
  - Tab Jurnal GL kini menampilkan seluruh **14 Jurnal Akuntansi** secara utuh dari awal keberangkatan hingga seluruh pelunasan bank selesai.
  - Memastikan baris non-trip (Debit Utang / Kredit Bank) tidak mengganggu atau menduplikasi rincian pos Laba Rugi SPJ.
- **Tautan Referensi Jurnal Pembayaran di Halaman Keuangan SPJ**:
  - Menambahkan relasi `settlementBatch.journal` pada `CoordinationFeesService.getSpjCoordinationFees` dan `RestaurantSettlementsService.getSpjMealRecords`.
  - Menampilkan badge nomor batch dan kode jurnal GL (`GL: JV/2612/0034` dan `GL: JV/2612/0035`) langsung pada baris servis makan dan uang koordinasi yang telah berstatus lunas.

### 2026-12-02: Keberhasilan Tahap 7 — Pelunasan Hak Kompensasi Kru (Rp 1.020.000) via 3 Batch Transfer Bank & Penyempurnaan UI Modal Serta Audit Trail
- **Eksekusi Penuh Pembayaran 3 Batch Transfer Hak Kru**:
  - `Pak Budi (Driver 1 SS-01)`: Rp 420.000 (3 pos) -> Batch `BATCH-KRU-2612-0001`, Jurnal `JV/2612/0036`.
  - `Pak Joko (Driver 2 SS-01)`: Rp 350.000 (2 pos) -> Batch `BATCH-KRU-2612-0002`, Jurnal `JV/2612/0037`.
  - `Mas Anto (Kondektur SS-01)`: Rp 250.000 (2 pos) -> Batch `BATCH-KRU-2612-0003`, Jurnal `JV/2612/0038`.
  - Total nominal pencairan: **Rp 1.020.000**, seluruh 7 pos hak kompensasi resmi berstatus lunas (`PAID`), tagihan pending menjadi Rp 0.
  - Jurnal GL berstatus `POSTED` dan seimbang sempurna: (D) Beban Uang Perpal `53101` Rp 100.000 & Beban Premi Ritase `53102` Rp 150.000 vs (K) Bank BCA Operasional AKAP `11121` Rp 250.000.
- **Perbaikan Fatal Backend (PostgreSQL UUID Type Casting)**:
  - Mengoreksi `CrewSettlementsService.createBatchSettlement` dengan menghapus string `batchNo` pada parameter `sourceId` yang bertipe UUID di tabel `journal_entries` dan `accounting_events`.
  - Menghubungkan jurnal GL ke batch secara tepat pada `getBatches` dan `getBatchDetail` menggunakan relasi `AccountingEventEntity` dengan `idempotencyKey: CREW-BATCH-${batchNo}`.
- **Penyempurnaan Frontend (`/finance/crew-settlements`)**:
  - Mengoreksi penyebutan rekening bank operasional pada header dan banner SOP dari `11104` menjadi **Bank BCA Operasional AKAP (`11121`)**.
  - Menambahkan rincian breakdown nominal per personil kru (`selectedCrewBreakdown`) di dalam modal konfirmasi transfer bank sehingga pengguna dapat memverifikasi nominal masing-masing kru sebelum klik eksekusi.
  - Menampilkan akun COA kredit (`11121`) secara dinamis di bawah dropdown rekening pengirim.
  - Memastikan seluruh checkbox tabel dapat diakses via keyboard dan pembaca layar, serta nomor jurnal (JV) dapat disalin dengan sekali klik.

### 2026-12-01: Implementasi Modul Baru "Pembayaran Kompensasi Kru" (`/finance/crew-settlements`), Rincian Hak Kru Per Personil di Buku Pembukuan, dan Sinkronisasi Status Pembayaran AR Tiket Agen
- **Rincian Hak Kompensasi Kru Per Personil di Buku Pembukuan (Bukan Gelondongan)**:
  - Memperbaiki kalkulasi Kuadran 3 (Posisi Hutang) pada `trip-profitability.service.ts` agar mengelompokkan hak kru per individu personil:
    * `Pak Budi (Driver 1 SS-01)`: Rp 420.000 (Premi Ritase, Uang Perpal, Komisi Kargo)
    * `Pak Joko (Driver 2 SS-01)`: Rp 350.000 (Premi Ritase, Uang Perpal)
    * `Mas Anto (Kondektur SS-01)`: Rp 250.000 (Premi Ritase, Uang Perpal)
    * Total Hak Kru: Rp 1.020.000 (Total Hutang Tetap Rp 1.700.000).
- **Implementasi Modul Baru: "Pembayaran Kompensasi & Hak Kru" (`/finance/crew-settlements`)**:
  - Melengkapi trio sub-ledger pembayaran operasional kantor pusat (Restoran Mitra, Uang Koordinasi, dan Kompensasi Kru).
  - **Backend**:
    * Menambahkan DTO `CrewSettlementFilterDto` dan `CreateCrewSettlementBatchDto`.
    * Membangun `CrewSettlementsService` dan `CrewSettlementsController` (`/api/v1/finance/crew-settlements`) dengan endpoint `pending`, `batches`, dan `batches/:batchNo`.
    * Logika transfer batch bank otomatis memposting jurnal GL atomik (Debit Beban `53101`/`53102`/`53103`/`53104` vs Kredit Bank `11104` BCA), memperbarui status pembayaran menjadi `PAID`, dan mencatat `receipt_ref` (`BATCH-KRU-YYMM-XXXX`).
    * Menghasilkan teks konfirmasi transfer resmi WhatsApp otomatis per kru.
    * Mendaftarkan menu `Kompensasi & Hak Kru` di tabel `menus` dan menyalin izin akses `role-menus` untuk seluruh role keuangan/operasional relevan.
  - **Frontend**:
    * Membangun halaman `/finance/crew-settlements` dengan UI Glassmorphic (3 Hero KPI Card, Tab Pending dengan multi-select checkbox, Tab Grouping per Kru, Tab Riwayat Batch).
    * Modal eksekusi transfer bank dengan dropdown pilihan akun Bank/Kas, tanggal, dan no. mutasi.
    * Modal detail batch dengan tombol salin teks pesan konfirmasi WhatsApp.
    * Menambahkan tombol pintas navigasi `Kelola Transfer Bank ➔` di Bagian 6 Keuangan SPJ (`/spjs/:id/finance`).
- **Penyelarasan Status Pembayaran AR Tiket Agen Lintas Modul**:
  - Memisahkan kondisi status pembayaran pada `section-revenues.tsx`: tiket transfer bank OTA (Traveloka) kini merujuk langsung ke status faktur AR riil (`arInvoice.status`), menampilkan `⏳ Piutang Belum Lunas (AR)` selaras dengan modul Faktur AR (`APPROVED`, Belum Diterima) dan Buku Pembukuan (`Belum Lunas`).
- **Pelebaran Modal Buku Pembukuan & Kepresisian Label**:
  - Memperlebar modal menjadi `w-[96vw] max-w-7xl` untuk kenyamanan visual pembacaan 4 kuadran pembukuan.
  - Memperjelas label piutang menjadi `Belum Lunas` / `Lunas`.
- **Verifikasi Kualitas Penuh**:
  - Backend NestJS `yarn build` lulus 100%.
  - Frontend Vite React `yarn build` lulus 100%.

### 2026-12-01: Penyelesaian Siklus Penuh UAT-FEAT-01 (Skenario 1 - Operasional Normal AKAP PP): Meja Kasir Pool, Tiket Transfer Bank, Rekonsiliasi Dua Kantong, Guard Operasional, dan Jurnal Akuntansi Atomik
- **Keberhasilan Penuh UAT-FEAT-01 (`SPJ/AKP/2612/0003` - Armada SS-01)**:
  - Menyelesaikan seluruh 5 tahap pengujian end-to-end dari pembuatan jadwal & SPJ, pencairan UJ kasir, operasional lapangan, hingga rekonsiliasi kasir pool dan audit jurnal GL.
- **Implementasi Guard Integritas Operasional Meja Kasir Pool**:
  - Backend (`cashier-settlement.service.ts`): Menambahkan validasi guard ketat yang menolak settlement jika `spj.operationalStatus !== SpjOperationalStatus.COMPLETED` (mencegah penyelesaian keuangan saat bus masih di perjalanan tol).
  - Frontend (`CashierSettlementModal.tsx`): Menampilkan banner peringatan status operasional dan menonaktifkan tombol submit jika bus belum tiba di garasi.
  - Menambahkan Modal Pop-Up Konfirmasi Final sebelum penerbitan BKM dengan ringkasan lengkap angka Kantong 1, Kantong 2, dan fisik laci kasir untuk mencegah salah klik.
- **Implementasi Fitur Reopen SPJ (Kembalikan ke Operasional) dari Meja Kasir Pool**:
  - Backend: Endpoint `POST /api/v1/spjs/:id/reopen` menerima alasan audit trail dan mengembalikan status dari `COMPLETED` ke `IN_PROGRESS` serta mereset segmen leg dan penugasan kru.
  - Frontend: Tombol `🔄 Kembalikan ke Operasional (Reopen SPJ)` di Meja Kasir Pool lengkap dengan modal input alasan audit.
- **Penyelesaian Celah Akses Rekening Bank untuk Dispatcher (`OPS_ADMIN`)**:
  - Mengubah guard `bank-accounts.controller.ts` dan `cash-accounts.controller.ts` menggunakan `@RequireAnyPermissions('CashBank:read', 'SPJ:read', 'SPJ:update', 'SPJ:create')`.
  - Frontend `finance/index.tsx`: Memisahkan pemanggilan `findAllBankAccounts` agar selalu dimuat tanpa dibatasi `canDisburseUj`.
- **UAT Tiket Agen via Transfer Bank (`BANK_TRANSFER`) & Pemisahan UI**:
  - Transaksi Traveloka (2 pax @ Rp 250.000 = Rp 500.000, komisi Rp 40.000) sukses terbit otomatis ke Faktur Piutang `INV/AR/2612/0002` dan Faktur Utang `BILL/2612/0002` berstatus `APPROVED`.
  - Terbukti Anti-Netting di Meja Kasir: Tiket transfer bank tidak membebani setoran fisik kru supir (target kas supir tetap Rp 1.350.000, Kantong 2 `MATCHED`, Kantong 1 `BALANCED`).
  - UI Bagian 3 disempurnakan: Kolom diubah menjadi `Pendapatan Bruto` dengan pemisahan tegas badge `💵 Kas Fisik di Kru (Kantong 2)` vs `🏦 Transfer Bank (Bukan Fisik Kru)`.
- **Hasil Akhir Rekonsiliasi Meja Kasir Pool & Audit Buku Besar GL**:
  - Terbit dokumen Settlement `SETTLE/2612/0004` dan Bukti Kas Masuk `BKM/2612/0004` sebesar **Rp 2.250.000**.
  - Jurnal GL Atomik Rekonsiliasi `JV/2612/0015` terposting di Buku Besar:
    * *(D) 11103 Kas Pool AKAP:* Rp 2.250.000
    * *(D) 51101 Beban BBM Solar:* Rp 1.600.000
    * *(D) 52101 Beban Tol Trans Jawa:* Rp 900.000
    * *(D) 52103 Beban Parkir & TPR:* Rp 100.000
    * *(K) 13101 Uang Jalan Kru Bus:* Rp 3.500.000 (Kliring lunas modal UJ)
    * *(K) 41101 Pendapatan Tiket Langsung:* Rp 1.000.000
    * *(K) 43101 Pendapatan Kargo Motor:* Rp 350.000
    * Total Debit = Total Kredit = **Rp 4.850.000 (Seimbang 100%)**.
  - Laporan Profitabilitas Perjalanan (`/reports/trip-profitability/80f35cae-2d63-4c4d-83e5-b3ed6625d84f`) mengintegrasikan kelima jurnal siklus trip (`JV/2612/0011` s/d `0015`) dengan Omzet Bruto Rp 1.850.000 dan Total Biaya Langsung Rp 3.280.000.
- **Verifikasi Kualitas Penuh**:
  - Seluruh unit test `cashier-settlement.service.spec.ts` (9/9) dan `spj.service.spec.ts` (13/13) lulus 100%.
  - Build frontend Vite React dan backend NestJS lulus tanpa error.
  - Dokumen UAT `.gemini/uat/uat-feat-01-spj-operasional-akap-pp.md` resmi ditandatangani **`PASSED`**.

### 2026-11-25: Penyelarasan Hak Kompensasi Kru (Fitur 6): Koreksi Mapping Akun Beban GL, Fitur Hapus Draf PENDING, dan Penyelarasan Wewenang Operasional
- **Koreksi Pemetaan Akun Beban GL pada Pencairan di Muka (*Early Payout* — Skenario 2)**:
  - Mengoreksi mapping `targetAccCode` di `CrewMealPaymentsService.disburseEarly` agar memetakan kategori kompensasi secara presisi:
    * `53101` — Beban Uang Makan & Perpal Kru (`MEAL_ALLOWANCE`, `PERPAL_ALLOWANCE`)
    * `53102` — Beban Premi Ritase Kru (`TRIP_INCENTIVE`)
    * `53103` — Beban Bonus Full Seat (`FULL_SEAT_BONUS`)
    * `53104` — Beban Komisi Kargo Kru (`CARGO_COMMISSION`)
  - Menghilangkan bug di mana bonus full seat dan komisi kargo sebelumnya keliru dibukukan ke akun Uang Makan (`53101`).
- **Implementasi Fitur Hapus / Batal Baris Kompensasi Kru (*Draft PENDING*)**:
  - Menambahkan metode `CrewMealPaymentsService.delete` di backend dengan proteksi ketat: baris kompensasi yang sudah berstatus `PAID` (sudah dicairkan di kasir pool atau sudah ditransfer) ditolak keras untuk dihapus.
  - Menambahkan endpoint REST `DELETE /spjs/crew-payments/:paymentId` dengan guard permission `SPJ:update`.
  - Menambahkan metode `deleteCrewPayment` pada `SpjFinanceService` di frontend.
  - Menambahkan tombol aksi hapus (ikon sampah `Trash2`) di tabel `SectionCrewCompensations` untuk setiap baris berstatus `PENDING`.
  - Mengintegrasikan modal konfirmasi standar `ConfirmDialog` dengan rincian penerima, jenis hak, dan nominal untuk mencegah salah klik.
- **Penyelarasan Wewenang Operasional (*Permission Alignment*)**:
  - Memisahkan izin pencatatan draf hak kompensasi (`canUpdateSpj`) dari izin pengeluaran uang kas (`canDisburseUj`).
  - Staf operasional/dispatcher dengan peran `OPS_ADMIN` kini dapat menginput uang perpal menginap, mengklaim bonus full seat, menyinkronkan hak kru, dan membatalkan draf yang salah input tanpa harus memiliki akses kasir (`disburse_uj`), menjaga prinsip "1 Pintu" bahwa pengeluaran uang tetap dieksekusi di Meja Kasir Pool (`/cashier`).
- **Audit Komprehensif Arus Uang (Inflow & Outflow) & Tambahan Pengamanan Sistem**:
  - **Auto-Resolve Rekening Bank Operasional pada Tambahan UJ Mid-Trip (`SpjUjService.disburse`)**: Saat persetujuan tambahan UJ di jalan (`processAdditionalRequest`) diproses, sistem secara otomatis meresolusi rekening bank operasional aktif (`BANK-BCA-OPS-AKAP` / `BANK-BCA-OPS-WIS`), memastikan mutasi kredit bank pada Jurnal GL (`53101` vs `1112x`) tidak pernah terlewat.
  - **Pembersihan Komisi Kargo Hantu (*Anti-Phantom Payout*) pada Pembatalan Resi (`SpjRevenueService.delete`)**: Saat deklarasi penerimaan kargo dibatalkan, sistem secara otomatis membersihkan baris hak komisi kru terkait di `crew_meal_payments` yang masih `PENDING` (dan menolak pembatalan jika komisi sudah terbayar `PAID`), mencegah kasir pool membayar komisi atas kargo yang telah dibatalkan.
- **Verifikasi Kualitas Penuh**:
  - Unit test `crew-meal-payments.service.spec.ts` bertambah menjadi 7 test suites (lulus 100%).
  - Seluruh 36 test suite unit backend (288 test) lulus 100%.
  - Seluruh 6 test suite E2E backend (43 tests), termasuk `spj-finance-lifecycle.e2e-spec.ts` dan `spj-wisata-lifecycle.e2e-spec.ts`, lulus 100%.
  - Kompilasi backend NestJS `nest build` dan frontend Vite React `tsc -b && vite build` lulus 100% tanpa error.

### 2026-11-25: Perbaikan Anomali Servis Makan Restoran Mitra (Fitur 4) & Fee Koordinator Lapangan (Fitur 5): Koreksi Rekening Bank Kantor, Reversal Akrual Kupon Revisi, dan Anti-Double Billing AP Invoices
- **Koreksi Fatal Pencarian Rekening Bank Kantor (`bank_accounts` vs `cash_accounts`)**:
  - Menginjeksi `BankAccountEntity` ke dalam `RestaurantSettlementsService` dan `CoordinationFeesService`.
  - Memperbaiki metode `createBatchSettlement` agar mencari rekening sumber dana ke tabel `bank_accounts` (dengan fallback ke `cash_accounts` jika tunai), mengoreksi bug fatal di mana backend sebelumnya hanya mencari ke tabel `cash_accounts` (laci kas fisik pool) sehingga selalu melempar error *"Akun rekening bank kantor tidak valid"*.
  - Menggunakan label nama bank riil (`bankAccount.accountName || bankAccount.bankName`) pada baris jurnal kredit Buku Besar GL.
- **Otomasi Pembalikan (*Reversal*) Jurnal Akrual saat Kupon Makan Direvisi di SPJ**:
  - Di `RestaurantSettlementsService.recordSpjMeal`, jika kru mengoreksi jumlah kupon makan riil pada SPJ leg dan kupon tersebut sebelumnya sudah pernah diakrualkan ke GL, sistem otomatis membalikkan jurnal lama via `JournalReversalService.reverseJournal` (dengan flag `allowOperationalReversal = true`).
  - Menerbitkan jurnal akrual baru yang presisi sesuai kupon revisi dengan `idempotencyKey` unik bertanda waktu, mencegah terjadinya saldo defisit/minus pada akun Utang Usaha `21101`.
- **Proteksi Tagihan Ganda (*Anti-Double Billing*) antara Modul AP Invoices & Modul Settlement Restoran**:
  - Pada `ApService.findUnbilledSpjsForRestaurant`, menambahkan filter pengecualian untuk SPJ yang kupon makannya sudah berstatus `PAID` pada modul batch transfer restoran mitra.
  - Pada `ApService.createRestaurantBill`, saat tagihan AP restoran disimpan, sistem secara otomatis menyinkronkan entitas `SpjMealRecordEntity` untuk SPJ terkait menjadi `status = PAID`.
  - Pada `RestaurantSettlementsService.getPendingMealRecords`, menambahkan klausul `NOT EXISTS` ke `ap_invoice_lines` aktif, memastikan SPJ yang sudah ditagihkan lewat AP tidak akan pernah muncul lagi di daftar siap transfer gelondongan.
- **Verifikasi Kualitas Penuh**:
  - Unit test `restaurant-settlements.service.spec.ts` (4/4 tests) dan `coordination-fees.service.spec.ts` (3/3 tests) lulus 100%.
  - Unit test `ap.service.spec.ts` (8/8 tests) lulus 100%.
  - Seluruh 36 test suite unit backend (286 test) lulus 100%.
  - Kompilasi backend NestJS `nest build` dan frontend Vite React `tsc -b && vite build` lulus 100% tanpa error.

### 2026-11-25: Penyelarasan Alur Kasir 1 Pintu: Sinkronisasi Otomatis AR CASH_TO_CREW, Koreksi Pemetaan Akun Wisata CHARTER_CASH (42101), dan Verifikasi Status Deklarasi Penerimaan
- **Sinkronisasi Otomatis Sub-Ledger AR Invoice saat Kasir Pool Verifikasi Kas (`CASH_TO_CREW`)**:
  - Menyambungkan penyelesaian rekonsiliasi kasir di `CashierSettlementService.processSettlement` dengan modul Piutang (AR).
  - Saat kasir pool memverifikasi setoran fisik dari supir, seluruh dokumen `ar_invoices` bertipe `CASH_TO_CREW` yang ditautkan ke SPJ otomatis di-update menjadi `status = PAID` dan `paidAmount = totalAmount`.
  - Mencegah penagihan ganda (*double receipt / double counting kas*) di modul AR Invoices oleh Tim Finance kantor.
- **Koreksi Pemetaan Akun GL Pelunasan Sewa Wisata (`CHARTER_CASH`)**:
  - Mengoreksi logika posting jurnal rekonsiliasi kasir: penerimaan pelunasan sewa bus wisata di lapangan (`CHARTER_CASH`) kini secara presisi dialirkan ke akun **`42101 — Pendapatan Sewa Bus Pariwisata / Charter`** (atau `12101 Piutang Sewa Bus Pariwisata`), tidak lagi nyasar ke akun `41101` (Pendapatan Tiket AKAP).
  - Menjaga keabsahan Laporan Laba Rugi per unit bisnis (AKAP vs Pariwisata).
- **Otomasi Status Deklarasi Penerimaan SPJ**:
  - Seluruh penerimaan tiket kas langsung, kargo, dan tiket agen titip kru yang berstatus `DECLARED` otomatis ter-update menjadi **`VERIFIED`** dengan pencatatan `verifiedBy = cashierId` dan `verifiedAt` saat kasir pool menyelesaikan settlement.
  - Memastikan badge status di halaman SPJ (`SectionRevenues`) otomatis berubah menjadi *"Sudah Dibayar — Lunas di Kasir Pool"* (hijau).
- **Verifikasi Kualitas Penuh**:
  - Unit test `cashier-settlement.service.spec.ts` (8/8 test) lulus 100%.
  - Seluruh 36 test suite unit backend (286 test) lulus 100%.
  - Kompilasi backend NestJS `nest build` dan frontend Vite React `tsc -b && vite build` lulus 100% tanpa error.

### 2026-11-19: Integrasi AR/AP Settlement Type, Otomasi Jurnal Reversal, dan Guardrail Penghapusan Pendapatan Tiket SPJ
- **Pelacakan Metode Setoran AR Invoice (`settlementType`)**:
  - Menambahkan kolom `settlement_type` (`BANK_TRANSFER`, `CASH_TO_OFFICE`, `CASH_TO_CREW`) pada entity `ArInvoiceEntity` dan migration database TypeORM.
  - Menambahkan query filter dan search `settlementType` pada `ArService.findAllInvoices` backend.
  - Memperbarui tabel Faktur Piutang di frontend (`/finance/ar-invoices`) dengan kolom dan dropdown filter "Metode Setoran".
  - Memvisualisasikan metode setoran pada modal detail piutang (`ArInvoiceDetailModal`) dan auto-select metode pembayaran pada modal pelunasan (`CreateArReceiptModal`).
- **Pemisahan Wewenang (Separation of Duties - SoD) Tiket Agen**:
  - Menghilangkan tombol verifikasi penerimaan ganda dari halaman SPJ Finance (`SectionRevenues`), memusatkan verifikasi fisik pelunasan bank/kasir di modul AR (*Accounts Receivable*).
  - Mengganti tombol verifikasi dengan status pelunasan terpadu *"Sudah Dibayar"* vs *"Belum Dibayar"*.
- **Guardrail dan Otomasi Jurnal Pembalik (*Reversal*) saat Pembatalan Pendapatan**:
  - Memperketat validasi `SpjRevenueService.delete`: menolak penghapusan penerimaan tiket jika faktur AR sudah memiliki pembayaran (`paidAmount > 0`) atau tagihan komisi AP sudah dibayar.
  - Menghapus dokumen sub-ledger `ar_invoices` dan `ap_invoices` terkait secara bersih dan atomik.
  - Mengintegrasikan `JournalReversalService.reverseJournal` dengan flag `allowOperationalReversal = true` saat menghapus deklarasi tiket agen, memastikan jurnal akrual GL dibalikkan secara otomatis ke status `REVERSED` dan jurnal pembalik `[REVERSAL JV/...]` terbit seketika.
  - Menerbitkan jurnal pembalik untuk transaksi historis pada database sehingga Laba Rugi dan Neraca Saldo tetap seimbang.
- **Dialog Konfirmasi Interaktif Anti-Salah Klik (ConfirmDialog)**:
  - Menerapkan komponen modal internal `ConfirmDialog` (dengan variant `danger`) pada tombol hapus deklarasi penerimaan SPJ untuk mencegah klik tidak sengaja, menampilkan ringkasan data mitra, nominal bruto, dan peringatan dampak akuntansi.
- **Verifikasi Kualitas Penuh**:
  - Frontend Vite React `tsc -b && vite build` lulus 100%.
  - Backend NestJS `nest build` lulus 100%.
  - Seluruh skenario E2E lifecycle test `spj-finance-lifecycle.e2e-spec.ts` (13/13 test) lulus 100%.

### 2026-11-19: Refactoring Modular & Dekomposisi Komponen Halaman SPJ Finance (`/spjs/:id/finance`) Completed
- **Dekomposisi Menyeluruh File Raksasa (`index.tsx` 3.400+ Baris $\to$ ~700 Baris)**:
  - Berhasil memecah arsitektur monolitik halaman keuangan SPJ menjadi komponen-komponen terisolasi berukuran kecil, fokus, dan mudah di-maintain (*Single Responsibility Principle*).
- **Ekstraksi 11 Modal Dialog Mandiri (`components/dialogs/`)**:
  - `additional-uj-modal.tsx`: Modal pengajuan dan persetujuan tambahan UJ di jalan.
  - `agent-ticket-modal.tsx`: Modal input manifes penjualan tiket mitra agen lengkap dengan filter rute/leg dinamis, snapshot tarif matriks, kalkulasi komisi otomatis, dan dialog konfirmasi/simulasi mutasi jurnal akuntansi.
  - `disburse-uj-modal.tsx`: Modal pencairan dana UJ bertahap kasir pool.
  - `early-payout-modal.tsx`: Modal pencairan kompensasi di muka via bank (Early Payout Skenario 2).
  - `expense-form-modal.tsx`: Modal pencatatan nota pengeluaran fisik operasional (BBM solar, tol, retribusi, dll.).
  - `full-seat-modal.tsx`: Modal klaim bonus full-seat kru (okupansi 100%).
  - `meal-coupon-modal.tsx`: Modal penukaran kupon makan penumpang di restoran mitra per leg perjalanan.
  - `perpal-modal.tsx`: Modal pencatatan uang perpal kru menginap di terminal luar kota.
  - `return-uj-modal.tsx`: Modal pengembalian fisik sisa saldo UJ ke kasir garasi.
  - `revenue-form-modal.tsx`: Modal deklarasi penerimaan kas langsung, kargo paket, dan pelunasan charter wisata.
  - `rollover-uj-modal.tsx`: Modal estafet rollover saldo UJ penggantian armada di jalan (Skenario 3).
- **Ekstraksi 8 Sub-Komponen Tampilan Utama (`components/sections/`)**:
  - `finance-header-banners.tsx`: Navigasi breadcrumb, judul halaman, badge status operasional & finansial, serta 3 status banner edukatif (ISSUED, COMPLETED, SoD mode).
  - `kpi-summary-cards.tsx`: 5 kartu metrik eksekutif (Glassmorphism layout).
  - `section-uj.tsx`: Bagian 1 Amplop Uang Jalan (UJ), pencairan bertahap kasir, pengembalian sisa, dan estafet rollover.
  - `section-expenses.tsx`: Bagian 2 Pengeluaran operasional SPJ (nota BBM solar, tol, dll.).
  - `section-revenues.tsx`: Bagian 3 Deklarasi penerimaan kas & tiket mitra agen loket/OTA.
  - `section-meal-services.tsx`: Bagian 4 Tagihan servis makan restoran mitra per leg rute.
  - `section-coordination-fees.tsx`: Bagian 5 Beban koordinasi lapangan & pengurus jalur (Akun 52105).
  - `section-crew-compensations.tsx`: Bagian 6 Hak kompensasi kru, uang perpal, bonus okupansi, dan early payout.
- **Verifikasi Kualitas Penuh**:
  - Frontend Vite React `tsc -b && vite build` lulus 100% tanpa error TypeScript maupun bundler.
  - Backend NestJS `nest build` lulus 100%.

### 2026-11-19: Integrasi Kelas Kursi Armada & Matriks Tarif Tiket SPJ Dinamis Completed
- **Backend: Eager Loading Konfigurasi Kursi Armada Bus pada SPJ (`findOne`)**:
  - Memperbarui `SpjService.findOne` di `ss-travel-backend/src/trips/services/spj.service.ts` dengan menyertakan relasi bersarang `'vehicle.seatClasses'` dan `'vehicle.seatClasses.seatClass'`.
  - Memungkinkan sistem mengetahui konfigurasi tata letak dan kelas kursi riil spesifik armada bus yang ditugaskan (contoh bus SS-01: kombinasi *Luxury Seat 2-1* 20 kursi dan *Executive plus+* 4 kursi) tanpa query manual tambahan.
- **Frontend: Penyaringan Dropdown Kelas Kursi Sesuai Armada Bus**:
  - Pada modal *Input Penjualan Tiket Mitra Agen* di `ss-travel-frontend/src/pages/spjs/finance/index.tsx`, pilihan kelas kursi otomatis difilter hanya menampilkan kelas kursi yang terpasang pada armada bus terkait (`spj.vehicle.seatClasses`), dengan nama deskriptif beserta kapasitas kursi (misal: "Luxury Seat 2-1 (20 Kursi)").
  - Fallback anggun: jika bus belum memiliki konfigurasi spesifik, dropdown tetap menampilkan seluruh kelas kursi global.
  - Menampilkan badge/label nomor lambung & plat nomor armada bus yang sedang aktif bertugas di atas dropdown kelas kursi.
- **Frontend: Auto-Populate Tarif Tiket Dinamis dari Matriks Tarif (`FareService.calculateFare`)**:
  - Mengintegrasikan pemanggilan `FareService.calculateFare` secara reaktif saat:
    1. Modal dibuka pertama kali (`+ Input Tiket Agen`).
    2. Pengguna mengganti leg perjalanan (rute keberangkatan vs kepulangan).
    3. Pengguna memilih kelas kursi armada.
  - Parameter kalkulasi mencakup `routeId`, `origin`, `destination`, `seatClassId`, dan `travelDate` (berdasarkan tanggal departure leg atau tanggal terbit SPJ).
  - Harga satuan tiket (`agentTicketPrice`) otomatis terisi nominal tarif aktif dari database (misal Rp 275.000 untuk Luxury Jakarta-Yogyakarta), disertai badge visual *"✨ Matriks: Reguler / Lebaran / High Season"*.
  - Input harga tetap fleksibel (bisa dikoreksi manual jika terdapat dispensasi/tiket promo khusus).
  - Komisi agen (`AgentService.calculateCommission`) otomatis dihitung ulang secara instan berdasarkan tarif tiket yang baru ter-resolve dan volume tiket (Pax).
- **Verifikasi Kualitas Penuh**:
  - Seluruh unit tests `SpjService` backend (11 tests) lulus 100%.
  - Seluruh unit tests `FaresService` backend (7 tests) lulus 100%.
  - Seluruh test E2E finansial SPJ `spj-finance-lifecycle.e2e-spec.ts` (13 tests) lulus 100%.
  - Backend NestJS `yarn build` sukses 100% tanpa error.
  - Frontend Vite React `yarn build` sukses 100% tanpa error kompilasi.

### 2026-11-17: Proteksi Read-Only Jadwal ber-SPJ, Separation of Duties (SoD) dengan RBAC OR Logic & UI State Machine Keuangan SPJ Completed
- **Proteksi Read-Only Jadwal Perjalanan Ber-SPJ Aktif**:
  - Menegakkan integritas data operasional: jadwal perjalanan (`trip_schedules`) yang telah diterbitkan SPJ (`ISSUED`, `IN_PROGRESS`, `COMPLETED`, dll.) terkunci (Read-Only) secara mutlak dari pengeditan atau pembatalan tak sengaja.
  - Memastikan konsistensi penugasan armada bus dan kru awak dinas antara dokumen SPJ fisik/digital dengan master jadwal.
- **Penerapan Separation of Duties (SoD) & RBAC OR Logic (`@RequireAnyPermissions`)**:
  - Dibuat decorator `@RequireAnyPermissions` (`src/@guards/permissions/require-any-permissions.decorator.ts`) dan pembaruan `PermissionsGuard` untuk mendukung evaluasi *OR* ("salah satu permission cukup") di samping evaluasi *AND* bawaan.
  - Penyelarasan visibilitas lintas fungsi: Membuka akses baca data Keuangan SPJ bagi peran Operasional (`OPS_ADMIN`, `OPS_MANAGER`, dll.) via izin `SPJ:read` pada controller biaya dan fee terkait (`CoordinationFeesController`, `RestaurantSettlementsController`), menyelesaikan kendala `403 Forbidden`.
  - Prinsip SoD tetap terjaga ketat: Hak eksekusi mutasi kas/bank (`disburse_uj`, eksekusi transfer gelondongan, settlement kasir) tetap dibatasi khusus peran berwenang di bagian Keuangan/Kasir.
- **Implementasi UI State Machine (Status Guard Operasional) pada Detail Keuangan SPJ (`/spjs/:id/finance`)**:
  - Memetakan siklus hidup SPJ (`DRAFT` $\to$ `ISSUED` $\to$ `IN_PROGRESS` $\to$ `COMPLETED` $\to$ `SETTLED`) ke setiap kontrol interaktif penginputan biaya dan kas:
    * **Tombol Pengeluaran Operasional (BBM Solar, Tol Trans Jawa, Parkir/Cuci, Kupon Makan Restoran Mitra)**: Hanya aktif ketika perjalanan sedang berjalan (`IN_PROGRESS`). Jika masih `DRAFT` atau `ISSUED`, tombol terkunci (`disabled`) dengan badge tooltip edukatif.
    * **Tombol Pencairan Uang Jalan (UJ)**: Aktif pada status `ISSUED` dan `IN_PROGRESS`.
    * **Tombol Pengembalian Sisa UJ**: Aktif ketika armada telah tiba/selesai operasional (`COMPLETED`, `ARRIVED`, atau `CANCELLED`).
    * **Banner Alur Operasional Visual**: Menampilkan indikator tahapan alur perjalanan, status terkini, dan panduan kontekstual transaksi yang diizinkan pada tahapan tersebut.
  - Refactoring urutan scoping deklarasi variabel `spj` dan helper status operasional pada komponen `index.tsx`, memastikan kompilasi frontend Vite React 100% clean dan bebas dari runtime reference error.
- **Verifikasi Kualitas Penuh**:
  - Seluruh 36 unit test suites backend (282 unit tests) lulus 100%.
  - Seluruh 6 E2E test suites (43 tests) lulus 100%.
  - Backend NestJS `yarn build` sukses 100%.
  - Frontend Vite React `yarn build` sukses 100% tanpa error maupun warning.

### 2026-11-13: Otomasi Jurnal Pencairan Uang Jalan (UJ), Menu Custom Action Permission & Proteksi Konfirmasi Finansial Completed
- **Otomasi Jurnal Akuntansi Pengeluaran Modal UJ (Debit 13101 vs Kredit Kas/Bank)**:
  - Mengintegrasikan `AccountingPostingService.postJournal` ke dalam `SpjUjService.disburse`:
    * **(Debit) Akun 13101**: *Uang Jalan (UJ) Kru Perjalanan Bus* (modal uang muka jalan supir).
    * **(Kredit) Akun Kas/Bank**: Rekening Bank Operasional terkait (misal: `11121` Bank BCA Operasional Bus AKAP) atau Kas Tunai Pool (`11101`).
    * Dimensi lengkap tercatat di baris jurnal: `tripId`, `vehicleId`, `businessUnitId`, `profitCenterId`, `costCenterId`.
    * Idempotency key: `UJ-DISBURSE-${disbursement.id}` mencegah mutasi ganda.
  - Siklus penutupan UJ di kasir pool: saat rekonsiliasi SPJ, saldo UJ yang kembali didebit ke `11101` dan seluruh UJ yang dicairkan dikreditkan tuntas dari `13101`, menjaga saldo UJ tetap seimbang dan akurat sesuai Blueprint Akuntansi Skenario 1 dan 2.
- **Menu Custom Action Permission (`disburse_uj`) & RBAC Guard**:
  - Menambahkan custom action `disburse_uj` ke tabel `menus` untuk URL `/spjs` dan mengonfigurasi migration `1794420000000-AddSpjDisburseUjCustomAction.ts`.
  - Memberikan hak akses `actions: {"disburse_uj": true}` khusus untuk peran pengelola keuangan & kasir: `SUPER_ADMIN`, `DIRECTOR`, `FINANCE_MANAGER`, `POOL_CASHIER`, `ACCOUNTANT`, `OPS_ADMIN`.
  - Melindungi endpoint `POST /api/v1/spjs/:id/uj/disburse` dengan `@RequirePermissions('SPJ:disburse_uj')`.
  - Memperbarui hook `usePermission` di frontend untuk mendukung pencocokan path turunan/sub-routes (seperti `/spjs/:id/finance`).
- **Kotak Informasi Finansial & Konfirmasi Dialog Operasional**:
  - Tombol **"Cairkan UJ"** di halaman Keuangan SPJ (`/spjs/:id/finance`) dan modal (`SpjFinanceModal`) kini diproteksi hak akses `canDisburseUj` dengan visual disabled dan tooltip informatif.
  - Menambahkan banner informasi finansial di modal pencairan UJ: *"Pencairan dana UJ ini akan langsung memotong saldo kas/bank sumber dan membukukan mutasi Debit ke akun 13101 (Uang Jalan Kru) di Buku Besar GL."*
  - Saat tombol disubmit, sistem menampilkan modal `ConfirmDialog` yang memuat rincian nominal, nomor SPJ, metode pencairan kas/bank, dan peringatan akuntansi sebelum mutasi dieksekusi.
- **Verifikasi Kualitas Penuh**:
  - Seluruh 36 unit test suites backend (279 unit tests) lulus 100%.
  - Seluruh 6 E2E test suites (43 tests), termasuk `spj-finance-lifecycle.e2e-spec.ts` dan `spj-wisata-lifecycle.e2e-spec.ts`, lulus 100%.
  - Backend NestJS build `yarn build` sukses 100%.
  - Frontend Vite React build `yarn build` sukses 100%.

### 2026-11-13: Standardisasi Dinamis Kompensasi Kru di Modal Review SPJ (Base Meal = 0, Dinamis dari DB) & Proteksi Mutlak Beban Nol Jurnal Completed
- **Penyelarasan Dinamis Kompensasi Kru pada `ReviewPublishSpjModal`**:
  - Mengeliminasi total angka acuan dummy yang sebelumnya di-hardcode (`baseDriverMeal = 125.000 * 2 = 250.000` dan `baseDriverInc = 200.000 * 2 = 400.000`).
  - Menghubungkan pemanggilan `CrewRateService.findAll()` saat inisialisasi modal `ReviewPublishSpjModal`:
    * Mengambil standar tarif murni dari database (`crew_rate_rules`).
    * **Uang Makan (Meal Allowance)**: Mengikuti kebijakan perusahaan di mana default/standar adalah **Rp 0** (karena tidak ada uang makan reguler di luar kondisi tertentu). Field input tetap fleksibel jika dispatcher ingin mengisi uang makan secara situasional.
    * **Premi Ritase (Trip Incentive)**: Diambil langsung dari database (`tripIncentive` = Rp 250.000 untuk Driver AKAP PP, Rp 150.000 untuk Kondektur AKAP PP). Jika tidak di-setup di database, acuan dasar otomatis **Rp 0**.
- **Proteksi Akuntansi & Pencegahan Jurnal Nominal Nol (`53101`)**:
  - `CrewMealPaymentsService.syncFromCrewAssignments`: Telah memverifikasi guard `if (MoneyHelper.toDecimal(mealAmount).gt(0))`, sehingga jika uang makan = 0, record pembayaran uang makan tidak dibuat sama sekali.
  - `CrewMealPaymentsService.disburseEarly`: Menambahkan guard `if (numAmount > 0)` sebelum pemanggilan `postJournal()` guna mencegah posting jurnal ke GL dengan nominal nol.
  - `CashierSettlementService.postSettlementReconciliationJournal`: Guard `if (acc && MoneyHelper.isGreaterThan(pay.amount, 0))` menjamin baris jurnal beban uang makan (`53101`) tidak akan pernah diposting ke GL jika bernilai 0.
  - `SpjService.getRateSnapshotForCrew`: Menghapus fallback hardcoded `100.000 / 150.000` dan menyelaraskan fallback menjadi `0` jika aturan tidak ditemukan di database.
- **Verifikasi Kualitas Penuh**:
  - Frontend TypeScript `yarn build` sukses 100% (`✓ built in 2.62s`).
  - Backend NestJS `yarn build` sukses 100% (`nest build` selesai 7.31s).
  - Seluruh 36 test suites backend (279 unit tests) lulus 100%.

### 2026-11-13: Integrasi Pemilihan Master Trayek (Rute Perjalanan) pada Rencana Jadwal Bus (`ScheduleModal`), Review SPJ & Gantt Timeline Completed
- **Integrasi Master Trayek pada Modal Pembuatan & Edit Jadwal (`ScheduleModal`)**:
  - Menghubungkan layanan `RouteService.findAll()` ke dalam siklus hidup `loadMasterData()` pada `ScheduleModal`.
  - Menambahkan dropdown **Master Trayek (Rute Perjalanan)** di atas input kota asal dan kota tujuan:
    * Pada pemilihan jenis layanan **AKAP Reguler**, sistem menyaring dan menampilkan daftar rute resmi AKAP (`RUT-JKT-YOG-MGL`, `RUT-JKT-YOG-SLO`, `RUT-YOG-JKT-MGL`, `RUT-YOG-JKT-SLO`) lengkap dengan kota asal, tujuan, via, jarak KM, dan estimasi jam dinas.
    * Pemilihan trayek otomatis mengisi (*auto-populate*) field **Kota Asal (Origin)** dan **Kota Tujuan (Destination)** secara presisi sekaligus mengikat `routeId` ke dokumen jadwal.
    * Menyediakan opsi fleksibel `Rute Bebas / Kustom (Tanpa Master Trayek)` serta tombol satu sentuhan `Reset ke Input Bebas` untuk kebutuhan rute khusus di luar trayek reguler.
  - Memperbarui payload pembuatan (`createSchedule`) dan pembaruan (`updateSchedule`) agar mengirimkan `routeId` ke backend.
- **Backend DTO Reliability (`UpdateTripScheduleDto`)**:
  - Menambahkan deklarasi `@IsUUID() @IsOptional() routeId?: string;` pada `UpdateTripScheduleDto` agar perubahan trayek pada jadwal tersimpan tanpa terhambat validasi whitelist pipe.
- **Penyelarasan Tampilan & Sinkronisasi Ekosistem Jadwal (`index.tsx`, `review-publish-spj-modal.tsx`, `timeline-gantt.tsx`)**:
  - **Tabel Daftar Jadwal (`/schedules`)**: Menampilkan badge kode trayek (misal: `[RUT-JKT-YOG-MGL]`) dengan styling indigo lembut di samping rute asal dan tujuan.
  - **Gantt Chart Timeline (`timeline-gantt.tsx`)**: Tooltip detail jadwal pada balok bar timeline kini menyertakan badge kode trayek dan keterangan kota lintasan (*Via*).
  - **Review & Terbitkan SPJ (`review-publish-spj-modal.tsx`)**: Banner informasi trayek resmi tampil di header segmen leg perjalanan, menjamin kelancaran otomasi tarif tiket dinamis (`/fares`) dan fee koordinator lapangan (`/finance/coordination-fees`) saat SPJ diterbitkan.
- **Verifikasi Kualitas Penuh**:
  - Kompilasi TypeScript frontend `yarn build` sukses 100% (`✓ built in 2.56s`).
  - Kompilasi TypeScript backend `yarn build` sukses 100% (`nest build` selesai 7.35s).
  - Seluruh 36 unit test suites backend (279 unit tests) lulus 100%.

### 2026-11-13: Audit Struktur Hirarki Bagan Akun (COA) & Perbaikan Penautan Parent ID untuk Akun Bank, Utang Korlap, dan Beban Korlap Completed
- **Identifikasi & Investigasi Akun Yatim (*Orphaned COA Accounts*)**:
  - Berdasarkan laporan audit tampilan pohon (*Tree View*) di halaman `/accounts`, ditemukan 8 akun buku besar yang berdiri sebagai *root* sejajar dengan kepala akun `1 ASET`, `2 LIABILITAS`, dan `5 BEBAN` karena `parent_id` bernilai `NULL`:
    1. `11111` (Bank BCA Induk - Pusat Penerimaan)
    2. `11112` (Bank Mandiri Induk - Pusat Penerimaan)
    3. `11121` (Bank BCA Operasional Bus AKAP)
    4. `11122` (Bank BCA Operasional Wisata)
    5. `11123` (Bank Mandiri Operasional Bus AKAP Induk)
    6. `11124` (Bank Mandiri Operasional Wisata Induk)
    7. `22102` (Utang Jasa Koordinator Lapangan Barat & Timur)
    8. `52105` (Beban Koordinasi Lapangan & Pengurus Jalur)
  - **Akar Masalah**:
    * Akun Bank `11111`-`11124` dibuat pada migrasi `1782500000000-create-fund-transfers.ts` sebelum akun `11` di-seed, sehingga `parentId` bernilai `null`. Pada seeding berikutnya `SeedFinanceMaster1888888888891`, klausa `ON CONFLICT ("code")` tidak memperbarui kolom `parent_id`.
    * Akun `22102` dan `52105` dibuat pada migrasi `1783200000000-create-coordination-fee-system.ts` tanpa menyertakan kolom `parent_id` dalam pernyataan `INSERT`.
- **Implementasi Perbaikan Database & Seeding**:
  - **Migrasi TypeORM `1794410000000-FixCoaParentHierarchyForOrphanedAccounts.ts`**:
    * Menautkan `11111`, `11112`, `11121`, `11122`, `11123`, `11124` ke akun induk `11` (*Kas dan Bank*).
    * Menautkan `22102` ke akun induk `22` (*Utang Pihak Ketiga & Keagenan*).
    * Menautkan `52105` ke akun induk `52` (*Beban Tol, Parkir, & Fasilitas Perjalanan*).
    * Migrasi berhasil dieksekusi 100% pada database aktif PostgreSQL.
  - **Penyelarasan Seeder & Migrasi Dasar**:
    * Memperbarui `SeedFinanceMaster1888888888891`: Menambahkan `52105` ke daftar `coaList` dan menambahkan `"parent_id" = EXCLUDED."parent_id"` pada klausa `ON CONFLICT ("code") DO UPDATE SET` agar setiap proses re-seed selalu menjaga keutuhan relasi parent.
    * Memperbarui `CreateCoordinationFeeSystem1783200000000`: Menyertakan subquery `parent_id` langsung saat pembuatan akun `52105` (ke `52`) dan `22102` (ke `22`).
- **Verifikasi Kualitas Penuh**:
  - Audit database membuktikan hanya 6 kepala akun resmi (`1`, `2`, `3`, `4`, `5`, `8`) yang memiliki `parent_id IS NULL`. Seluruh 8 akun di atas kini 100% terhubung ke parent masing-masing dan tersusun rapi di pohon hierarki COA.
  - Unit test backend lulus 100% (36 test suites, 279 tests passed).

### 2026-11-13: Optimalisasi Kontras & Keterbacaan Global Notifikasi Toast (Sonner) Light & Dark Mode Completed
- **Penyelesaian Masalah Teks Menabrak Latar Belakang (*Unreadable Toast Text*)**:
  - Mengidentifikasi akar masalah keterbacaan notifikasi `toast.error` (serta `success`, `warning`, dan `info`): sebelumnya, kelas CSS `toastOptions` di `src/components/ui/sonner.tsx` memaksakan warna teks putih (`!text-white`) di atas latar belakang beropasitas 30% (`!bg-red-400/30`). Pada tema terang (*Light Mode*), latar belakang berubah menjadi merah muda pastel sangat muda, sehingga teks putih tidak terbaca (rasio kontras anjlok hingga ~1.3:1).
  - Melakukan restrukturisasi styling terpusat berstandar Glassmorphism kontras tinggi (WCAG AAA compliant > 13:1):
    1. **`toast.error`**: Latar belakang pastel merah `!bg-red-50/95` (Light) vs merah marun gelap `dark:!bg-red-950/95` (Dark), judul tebal merah pekat `!text-red-950` (Light) vs putih merah muda terang `dark:!text-red-50` (Dark), deskripsi `!text-red-800` vs `dark:!text-red-200`, serta ikon `!text-red-600` vs `dark:!text-red-400`.
    2. **`toast.success`**: Latar belakang zamrud `!bg-emerald-50/95` vs `dark:!bg-emerald-950/95`, judul zamrud gelap `!text-emerald-950` vs putih zamrud `dark:!text-emerald-50`, serta deskripsi `!text-emerald-800` vs `dark:!text-emerald-200`.
    3. **`toast.warning`**: Latar belakang kuning amber `!bg-amber-50/95` vs `dark:!bg-amber-950/95`, judul amber tua `!text-amber-950` vs putih amber `dark:!text-amber-50`, serta deskripsi `!text-amber-800` vs `dark:!text-amber-200`.
    4. **`toast.info`**: Latar belakang biru `!bg-blue-50/95` vs `dark:!bg-blue-950/95`, judul biru tua `!text-blue-950` vs putih biru `dark:!text-blue-50`, serta deskripsi `!text-blue-800` vs `dark:!text-blue-200`.
    5. **Dukungan Tombol Tutup Toast (`closeButton`)**: Mengaktifkan tombol X penutup mandiri pada setiap toast dengan warna terkoordinasi agar pengguna dapat menutup notifikasi kapan saja.
- **Verifikasi Kualitas Penuh**:
  - Pengecekan tipe TypeScript `tsc --noEmit` sukses 0 error.
  - Kompilasi production build frontend `yarn build` sukses 100% (`✓ built in 2.42s`).

### 2026-11-13: Penyempurnaan Transisi Login (Root-Level BrandLoader), Perbaikan Bug Paginasi Armada Bus & Integrasi Global Fleet Statistics Completed
- **Eliminasi Flicker Transisi Login (`/login` -> `/dashboard`)**:
  - Memindahkan orkestrasi `<BrandLoader>` dari dalam komponen form (`UserAuthForm`) ke provider utama aplikasi (`AuthProvider` via `useAuth.completeLoginWithAnimation`).
  - Menjadikan transisi navigasi bersifat atomik (`router.replace('/')` di balik layar). Halaman login langsung di-*unmount* saat loader aktif dengan latar solid (`bg-slate-50 dark:bg-zinc-950`), sehingga saat progress 100% dan animasi *fade-out* (500ms) berjalan, loader memudar langsung ke dashboard yang telah siap tanpa pernah memperlihatkan kembali form login.
  - Memperbaiki penanganan timer `exitTimer` di dalam `useEffect` `<BrandLoader>` untuk mencegah *dangling timer* dan *memory leak*.
- **Perbaikan Bug Paginasi TypeORM pada Master Armada Bus (`/vehicles`)**:
  - Mengidentifikasi akar masalah paginasi di mana pemilihan limit `6` hanya mengembalikan `3` bus: penyertaan `.addOrderBy('images.sequence', 'ASC')` pada relasi One-to-Many `images` dalam kueri paginasi `skip()` & `take()` menyebabkan subquery `DISTINCT` TypeORM menganggap setiap foto galeri bus sebagai baris unik (sehingga limit 6 baris SQL hanya menghasilkan 3 ID bus unik).
  - Menghapus klausa order by tabel anak (`images.sequence`) dari `VehiclesService.findAll()` query builder dan mengurutkan galeri foto bus secara in-memory sebelum di-return.
  - Hasil: Menampilkan 6 armada bus utuh (SS-01 s.d. SS-06) pada limit 6, total 10 armada bus terdata, total 2 halaman, dan tombol paginasi "Selanjutnya" berfungsi normal menuju halaman 2 (SS-07 s.d. SS-10).
- **Arsitektur Global Fleet Statistics (`GET /api/v1/vehicles/stats`)**:
  - Menambahkan endpoint terdedikasi `GET /api/v1/vehicles/stats` pada `VehiclesController` dan `VehiclesService.getStats()`. Menghitung metrik armada bus secara global (keseluruhan pool):
    - `total`: Total unit armada bus (10 bus).
    - `active`: Total unit armada siap dinas (10 unit).
    - `totalSeats`: Akumulasi kapasitas kursi penumpang (272 kursi).
    - `owned`: Total armada bus lunas/milik sendiri (7 unit).
    - `leasing`: Total armada bus dalam pembiayaan leasing (3 unit).
  - Menghubungkan layanan frontend `VehicleService.getStats()` dan memperbarui 4 kartu metrik di atas halaman `/vehicles` agar menampilkan statistik armada global perusahaan, tidak terpotong oleh filter paginasi lokal.
  - Re-fetch otomatis statistik saat ada penambahan, pengubahan, atau penghapusan armada bus.
- **Dukungan Penuh Master Kelas Kursi Dinamis (`seatClasses.className`) pada Armada Bus**:
  - Menyelesaikan error validasi HTTP 400 Bad Request (`seatClasses.X.className must be one of the following values: SLEEPER, LUXURY_2_1, EXECUTIVE, STANDARD`) saat pengguna menambahkan kelas kursi kustom baru dari Master Kelas Kursi (seperti `EXECUIVE_PLUS` / Executive plus+).
  - Migrasi skema database `1794400000000-AlterVehicleSeatClassesClassNameToVarchar.ts`: Mengubah tipe kolom `vehicle_seat_classes.class_name` dari enum PostgreSQL statis menjadi `character varying(50)`.
  - Memperbarui `CreateVehicleSeatClassDto` dari `@IsEnum(SeatClassName)` menjadi `@IsString()`, serta memperbarui entitas `VehicleSeatClassEntity` dan TypeScript types frontend agar menerima kode kelas kursi dinamis apapun.
  - Verifikasi: Berhasil menyimpan kombinasi 3 kelas kursi pada bus `SS-01` (`SLEEPER: 4`, `LUXURY_2_1: 20`, `EXECUIVE_PLUS: 4` = total kapasitas 28 kursi) dengan status 200 OK.
  - Unit test backend lulus 100% (36 test suites, 279 tests passed) dan build frontend Vite bersih 100%.

### 2026-11-12: Rework Master Koordinator Lapangan (Mitra Eksternal), Integrasi Filter Finansial Dinamis & Standardisasi Kota Operasional Completed
- **Pemisahan Identitas Master Koordinator dari User Internal (`coordinators`)**:
  - Dibuat entitas independen `CoordinatorEntity` (`master-rules/coordinator.entity.ts`) dengan atribut: `code`, `name`, `type` (`INDIVIDUAL`/`ORGANIZATION`), `organizationName` (nama paguyuban pengurus jalur), `phone` (nomor WhatsApp), `email`, `area` (basis terminal), `address`, `bankName`, `bankAccountNumber`, `bankAccountHolder`, `notes`, dan `isActive`.
  - Migrasi TypeORM `1794390000000-CreateCoordinatorsMasterTableAndLinkRules.ts` berhasil dieksekusi: membuat tabel `coordinators`, menambahkan FK `coordinator_id` ke tabel `coordinator_fee_rules`, `spj_coordination_fees`, dan `coordination_fee_batches`, serta melakukan seeding data master pengurus jalur (`KOR-BRT-01` H. Ahmad Sodik - Paguyuban Jalur Barat, `KOR-TMR-01` Bambang Triyono - Paguyuban Jalur Timur, `KOR-TGH-01` Sutrisno Widodo - Korlap Jalur Tengah) dan backfill otomatis.
  - Snapshot data perbankan penerima pada entitas `CoordinationFeeBatchEntity` (`coordinatorBankName`, `coordinatorBankAccountNo`, `coordinatorBankAccountHolder`, `coordinatorPhone`) untuk audit immutability settlement gelondongan.
- **Backend API & Service Layer (`/api/v1/partners`, `/api/v1/finance/coordination-fees`)**:
  - Endpoint CRUD Master Koordinator di `PartnersController`: `GET /partners/coordinators`, `GET /partners/coordinators/:id`, `POST /partners/coordinators`, `PUT /partners/coordinators/:id`, `DELETE /partners/coordinators/:id`.
  - Pembaruan `PartnersService` & `CoordinationFeesService`: kalkulasi fee rute menyertakan relasi dan snapshot perbankan koordinator (`bankName`, `bankAccountNumber`, `bankAccountHolder`, `phone`).
  - Filter pencarian siap bayar gelondongan mendukung parameter `routeId` (Master Rute dinamis) dan `coordinatorId`.
  - Format pesan rincian WhatsApp (`whatsappRemittanceText`) otomatis memuat data rekening penerima, nomor WhatsApp, nomor batch, rincian per SPJ, dan total transfer.
  - Seluruh test suite backend lulus 100% (36 test suites, 276 tests) serta penambahan suite E2E baru `test/coordinators.e2e-spec.ts` (6 tests passed 100%).
- **Frontend Master Data & Manajemen Keuangan UI**:
  - Halaman `/partners` diperkaya dengan subtab tersegmentasi:
    - **Daftar Master Koordinator**: Tabel profil pengurus jalur, tipe entitas (Paguyuban/Personal), link WhatsApp langsung (`wa.me`), badge bank dan nomor rekening, status aktif, serta modal pendaftaran/edit `CoordinatorModal`.
    - **Aturan Tarif Fee per Rute**: Tabel rute trayek yang terikat ke Master Rute dan Master Koordinator penerima fee.
  - Komponen `CoordinatorFeeModal` diperbarui dengan dropdown pilihan Master Koordinator eksternal.
  - Halaman `/finance/coordination-fees` disempurnakan:
    - **Filter Rute Dinamis**: Lookup otomatis dari data Master Rute (`routes`) menggantikan filter hardcoded.
    - **Filter Koordinator Dinamis**: Lookup otomatis dari entitas Master Koordinator (`coordinators`).
    - **Detail Rekening & Callout Card**: Kolom nomor rekening bank dan kontak WhatsApp di tabel tagihan siap bayar gelondongan.
    - **Modal Eksekusi Transfer Gelondongan**: Menampilkan Callout Box informatif berisi nama bank, nomor rekening penerima, atas nama pemilik rekening, tombol 1-klik "Salin No. Rekening", tombol 1-klik "Salin Nominal", serta tombol langsung kirim rincian via WhatsApp Web.
- **Dukungan Update Kode & Standardisasi Konstanta Kota Operasional Terpusat**:
  - Memperbaiki penolakan whitelist validation pipe (`property code should not exist`) pada endpoint update agen, restoran, dan koordinator dengan menambahkan `code?: string` ke `UpdateAgentDto`, `UpdateRestaurantDto`, dan `UpdateCoordinatorDto` beserta pengecekan keunikan kode di service backend.
  - Membuat konstanta kota terpusat `OperatingCity`, `CITIES_BY_REGION`, dan helper `getOperatingCityLabel` (`src/constants/cities.ts`) yang kompatibel dengan flag `erasableSyntaxOnly` TypeScript 5.8+.
  - Menstandarkan pilihan kota domisili pada `AgentModal` dan filter `/agents` menjadi 4 zona visual terstruktur (Zona Barat, Zona Tengah, Zona Timur, dan Nasional/OTA).
  - Menyelaraskan Smart Route Filter pada `AgentsService.findAgentsByRoute` dan `/spjs/:id/finance` untuk mencakup seluruh kota operasional baru.
  - Frontend production build (`yarn build`) bersih dan sukses 100%.
- **Peningkatan Konkurensi Generator Nomor Dokumen & Stabilisasi E2E Test Suite**:
  - Mengimplementasikan atomic upsert berbasis PostgreSQL native `INSERT ... ON CONFLICT ("document_type", "period_key") DO UPDATE SET "last_number" = "document_sequences"."last_number" + 1, "prefix" = CASE WHEN $3 != '' THEN $3 ELSE "document_sequences"."prefix" END, "updatedAt" = NOW() RETURNING ...` pada `DocumentSequenceService.getNextDocumentNumber`. Mencegah terjadinya error race condition `duplicate key value violates unique constraint "UQ_document_sequences_type_period"` saat pembuatan nomor transaksi finansial secara paralel.
  - Menyelaraskan kueri akun bank dinamis dan kode rekening BCA (`bankAccountCode`) pada pengujian E2E sewa wisata multi-hari (`test/spj-wisata-lifecycle.e2e-spec.ts`).
  - Menyelaraskan filter tanggal laporan laba rugi Tahap 12 agar mencakup pencatatan beban settlement kasir pada periode berjalan.
  - Seluruh test suite E2E lulus 100% pada eksekusi paralel simultan (6 test suites, 43 tests passed) dan seluruh unit test suite backend lulus 100% (36 test suites, 278 tests passed).

### 2026-11-11: Implementasi Master Rute (Trayek) & Integrasi Matriks Tarif Tiket Dinamis Completed
- **Entitas & Arsitektur Master Rute (`routes`)**:
  - Dibuat entitas `RouteEntity` (`master-rules/route.entity.ts`) dengan atribut `code`, `name`, `origin`, `destination`, `via`, `distanceKm`, `estimatedHours`, `serviceType` (`AKAP`/`WISATA`/`SHUTTLE`), dan `isActive`.
  - Dihubungkan ke entitas operasional dan aturan tarif:
    - `TripScheduleEntity`: Relasi ManyToOne `route` (`route_id`, RESTRICT on delete).
    - `SpjEntity`: Relasi ManyToOne `route` (`route_id`, RESTRICT on delete), diturunkan otomatis saat `generateFromSchedule`.
    - `CoordinatorFeeRuleEntity`: Relasi ManyToOne `route` (`route_id`, SET NULL on delete), dengan resolusi prioritas: match `routeId` spesifik $\rightarrow$ match `origin` & `destination` $\rightarrow$ fallback `ALL`.
    - `FareMatrixEntity`: Relasi ManyToOne `route` (`route_id`, SET NULL on delete), dengan resolusi harga tiket bertingkat: prioritas `routeId` pada musim aktif $\rightarrow$ fallback `origin` & `destination` $\rightarrow$ fallback musim `REGULER`.
- **Database Schema Migration & Seeding**:
  - Migrasi `1794382343229-CreateRoutesAndLinkToSchedulesAndRules.ts`: Tabel `routes` dan foreign key link ke schedules, SPJ, dan fee rules (menggunakan `gen_random_uuid()`).
  - Migrasi `1794382900000-SeedDefaultRoutesAndMenu.ts`: Seeding 4 rute default PO Bus SS Travelink (`RUT-JKT-YOG-MGL`, `RUT-YOG-JKT-MGL`, `RUT-TNG-YOG-SLO`, `RUT-YOG-TNG-SLO`) serta registrasi menu `Master Rute & Trayek` (`/routes`) dengan hak akses role terpadu.
  - Migrasi `1794384500000-AddRouteIdToFareMatrix.ts`: Penambahan kolom `route_id` dan FK ke `fare_matrix` beserta backfill data existing yang cocok.
- **Backend API & Service Layer (`/api/v1/routes`, `/api/v1/fares`)**:
  - Controller & Service CRUD `RoutesController` dan `RoutesService` dengan validasi pencegahan duplikasi kode rute.
  - Peningkatan `FaresService.calculateFare()` dengan smart lookup prioritas rute spesifik sebelum fallback ke string kota.
  - Seluruh unit tests lulus 100% (`fares.service.spec.ts`, `routes.service.spec.ts`, `partners.service.spec.ts`, `crew-rates.service.spec.ts`, `agents.service.spec.ts`, `spj.service.spec.ts`, `coordination-fees.service.spec.ts`).
- **Frontend Master Data & Simulator Tiket UI**:
  - Halaman CRUD Master Rute di `/routes` lengkap dengan filter kota, filter status, pencarian debounced, kartu ringkasan, dan dialog konfirmasi penghapusan.
  - Integrasi dropdown Master Rute pada `FareMatrixModal` di halaman `/fares` untuk pengikatan `routeId` dan pengisian kota otomatis.
  - Integrasi pemilihan Master Rute pada Simulator Engine Dynamic Pricing di `/fares` dengan penayangan badge rute trayek terpilih.
  - Tampilan rute trayek di kolom tabel matriks tarif tiket.
  - **Paginasi Standar & Penyempurnaan Modal Edit Matriks Tarif**:
    - Penambahan bilah kontrol paginasi standar (pilihan 10, 25, 50, 100 baris per halaman, tombol navigasi sebelumnya/berikutnya, info baris aktif, dan auto-reset ke halaman 1 saat pencarian/filter berubah).
    - Penyempurnaan modal edit matriks tarif: mengaktifkan tautan Master Rute, input tanggal berlaku, dan checkbox status keaktifan (`isActive`).
    - Penanganan sanitasi payload edit pada frontend dan backend (`UpdateFareMatrixDto` & `UpdateRouteDto`) untuk mencegah error whitelist validation pipe (`fareSeasonId`, `seatClassId`, dan `code`).
  - Production build frontend (`yarn build`) dan backend (`yarn build`) terverifikasi sukses bersih tanpa error.

### 2026-11-10: Pengujian End-to-End Siklus Finansial SPJ Pariwisata / Wisata Charter (Skenario 2) & Otomasi AR Kontrak Sewa Completed
- **Pengujian Komprehensif E2E Siklus Finansial SPJ Wisata (`test/spj-wisata-lifecycle.e2e-spec.ts`)**:
  - Implementasi suite pengujian integrasi E2E 12 tahap mencakup siklus lengkap Skenario 2 (Operasional Sewa Bus Wisata Multi-Day 5 Hari Tour Solo-Yogya):
    1. **Penerbitan SPJ Wisata (`SPJ/WIS/...`)**: Snapshot tarif harian (`PER_DAY`) uang makan (Rp 500.000) dan premi harian (Rp 750.000) untuk 2 pengemudi (Driver Utama & Driver Cadangan) serta rute PP 5 hari.
    2. **Penerimaan Uang Muka (DP 30%)**: Klien mentransfer DP Rp 5.250.000 via Bank BCA (`11104`) dengan pencatatan liabilitas `Pendapatan Diterima di Muka (DP Sewa Wisata)` (`24101`).
    3. **Pencairan UJ Awal Garasi**: Kasir mencairkan UJ tunai Rp 6.000.000 dari Kas Operasional Pool (`11101`) ke amplop kru.
    4. **Operasional Tour di Lapangan**: Kru menginput nota riil biaya UJ (BBM Solar Rp 3.200.000, Tol Trans Jawa Rp 1.500.000, Parkir Kawasan Wisata Rp 450.000, Cuci Bus Rp 150.000, Homestay Kru Rp 300.000 = Total Biaya Riil Rp 5.600.000).
    5. **Penambahan UJ Darurat Hari ke-3**: Transfer bank darurat Rp 1.000.000 dari kantor ke rekening supir di Yogyakarta sehingga total plafon UJ menjadi Rp 7.000.000.
    6. **Mid-Trip Early Payout**: Kru mencairkan uang nafkah keluarga di jalan sebesar Rp 800.000 via transfer bank BCA; sistem memposting Jurnal Akuntansi #4 `(D) 53102 Beban Premi Kru` vs `(K) 11104 Bank BCA` dan menandai baris pembayaran berstatus `PAID` agar tidak dibayar ganda di meja kasir.
    7. **Penerbitan Invoice Pelunasan 70% & Pengakuan Pendapatan 100%**: Sistem menerbitkan invoice pelunasan Rp 12.250.000 dan memposting jurnal atomik pengakuan pendapatan sewa 100% (Rp 17.500.000):
       - `(D) 12101 Piutang Sewa Charter Bus Wisata` Rp 12.250.000
       - `(D) 24101 Pendapatan Diterima di Muka (Pembebasan DP)` Rp 5.250.000
       - `(K) 42101 Pendapatan Sewa Bus Pariwisata / Charter` Rp 17.500.000
       - Menautkan seluruh baris ke dimensi `tripId`, `vehicleId`, dan `costCenterId` (`CC-OPS-WISATA`).
    8. **Pelunasan Invoice oleh Klien**: Klien mentransfer pelunasan Rp 12.250.000 ke Bank BCA; sistem memposting jurnal pelunasan piutang `(D) 11104 Bank BCA` vs `(K) 12101 Piutang Sewa` sehingga saldo piutang dan liabilitas DP tuntas menjadi Rp 0.00.
    9. **Kepulangan Armada di Pool & Pengembalian Sisa UJ**: Supir menyetor fisik kas sisa UJ Rp 1.400.000 (Plafon Rp 7jt - Riil Rp 5.6jt); status UJ menjadi `BALANCED` (Saldo UJ = Rp 0).
    10. **Rekonsiliasi Kasir Pool & Settlement**: Kasir membayarkan sisa hak uang makan kru tunai Rp 1.000.000; kas bersih masuk laci kasir `+Rp 400.000` (`netCashDesk`), menghasilkan Jurnal Rekonsiliasi Kasir yang seimbang sempurna (Total Debit = Total Kredit = Rp 7.000.000) dan status SPJ menjadi `SETTLED`.
    11. **Audit Profitabilitas SPJ Wisata (`/reports/trip-profitability/:id`)**: Omzet charter Rp 17.500.000, Beban Solar Rp 3.200.000, Beban Tol & Parkir/Homestay Rp 2.400.000, Beban Kru Rp 2.500.000 (Early Premi Rp 1.5jt + Makan Rp 1.0jt), Total Beban Langsung Rp 8.100.000, Margin Kontribusi Bersih `+Rp 9.400.000` (Rasio Margin ~53.71%), dan pemetaan Cost Center `CC-OPS-WISATA`.
    12. **Audit Laporan Laba Rugi Komprehensif (`/reports/income-statement`)**: Memastikan pos pendapatan sewa pariwisata (`42101`) dan pos beban operasional langsung armada/kru teragregasi secara akurat pada periode berjalan.
- **Penyempurnaan Arsitektur & Akuntansi Backend**:
  - `ArService.createCharterPelunasanInvoice()`: Mengarahkan akun pendapatan baris faktur ke `42101`, mendeteksi DP terkonfirmasi, dan memposting pengakuan pendapatan 100% serta pembebasan DP `24101` secara atomik.
  - `CrewMealPaymentsService.disburseEarly()`: Injeksi opsional layanan akuntansi untuk memposting jurnal mid-trip payout hak kru `53102` vs `11104 Bank BCA` secara langsung saat transfer dilakukan di tengah perjalanan.
  - `CashierSettlementService`: Mengalokasikan pengeluaran UJ pariwisata khusus (`PARKING_TOURISM`, `RETRIBUTION`, `CREW_LODGING`) ke akun `52102 — Beban Parkir, TPR & Penyeberangan Ferry` dan `OTHER` ke `52103 — Beban Cuci Bus & Perlengkapan Armada`.
- **Verifikasi Kualitas Penuh**:
  - Backend E2E Test Suites: 5 suites, 37 tests lulus 100% (termasuk suite baru SPJ Wisata 12 tests & AKAP 13 tests).
  - Backend Unit Test Suites: 35 suites, 264 tests lulus 100%.
  - Frontend Vite React Build: Berhasil bersih tanpa error (`✓ built in 2.63s`).

### 2026-11-10: Pengujian End-to-End Siklus Finansial SPJ, Otomasi Jurnal Rekonsiliasi Kasir & Verifikasi Akurasi Laba Rugi Completed
- **Pengujian Komprehensif E2E Siklus Finansial SPJ (`test/spj-finance-lifecycle.e2e-spec.ts`)**:
  - Implementasi suite pengujian integrasi E2E 13 tahap mencakup siklus lengkap Skenario 1 (Operasional Normal AKAP):
    1. Inisiasi SPJ AKAP dengan 2 rute (Legs) dan penugasan kru (`Driver 1`).
    2. Penerbitan SPJ (`ISSUED`) dan pelepasan keberangkatan armada (`IN_PROGRESS`).
    3. Pencairan Uang Jalan (UJ) Awal Rp 3.500.000 via kas operasional pool.
    4. Pengeluaran operasional riil di jalan menggunakan UJ (BBM Rp 1.600.000, Tol Rp 900.000, Cuci/Parkir Rp 100.000 = Total Rp 2.600.000).
    5. Pengembalian sisa fisik UJ Rp 900.000 ke kasir hingga amplop UJ seimbang (`BALANCED`).
    6. Deklarasi omzet bruto: Tiket tunai langsung kru (Rp 1.000.000), kargo motor (Rp 350.000) dan kargo box (Rp 100.000) dengan perhitungan komisi kru otomatis 20% (Rp 90.000), serta tiket agen offline loket (Rp 2.000.000) dengan pengakuan piutang agen (`12103`) dan komisi agen (`54101`).
    7. Pencatatan hak kompensasi kru yang dibayar saat kepulangan (Uang makan driver Rp 400.000 & klaim full seat bonus Rp 150.000).
    8. Penyelesaian operasional kepulangan bus di garasi (`COMPLETED` & `UNDER_REVIEW`).
    9. Validasi kalkulasi Dua Kantong Kas Kru (Anti-Netting) secara otomatis di meja kasir.
    10. Proses rekonsiliasi kasir pool (Anti-Netting) dengan penerbitan nomor BKM/BKK dan penjurnalan rekonsiliasi atomik yang seimbang sempurna (Total Debit = Total Kredit = Rp 6.950.000).
    11. Verifikasi audit Margin Kontribusi Perjalanan (`/reports/trip-profitability`): Omzet Bruto Rp 3.450.000, Total Beban Langsung Rp 3.400.000, Margin Kontribusi Bersih Rp 50.000, dan pemetaan Cost Center `CC-OPS-AKAP`.
    12. Verifikasi Laporan Laba Rugi Komprehensif (`/reports/income-statement`): Menjamin formula `Gross Profit = Total Revenue - Direct Costs` dan `Net Income = Total Revenue - Total Expense` menghasilkan angka yang akurat dan konsisten.
- **Perbaikan Edge-Case Kas Meja Kasir Bernilai Negatif (`netCashDesk < 0`)**:
  - Memperbaiki bug pada `CashierSettlementService.postSettlementReconciliationJournal()` ketika kasir mengeluarkan kas fisik pool untuk membayar hak kru (uang makan/bonus) yang nominalnya melebihi penerimaan sisa UJ dan setoran tiket.
  - Menambahkan baris kredit ke akun `Kas Operasional Pool` (`11101`) sebesar `Math.abs(netCashDesk)`, sehingga jurnal rekonsiliasi selalu seimbang dan tidak lagi melempar error *Jurnal tidak seimbang*.
- **Sinkronisasi Transaksi Kasir (`calculateSettlement`)**:
  - Mengalirkan `manager: EntityManager` ke dalam `calculateSettlement()` agar pembacaan setoran kas (`remittances`) berada dalam koneksi transaksi yang sama, mencegah kegagalan verifikasi gerbang settlement akibat isolasi transaksi PostgreSQL (`READ COMMITTED`).
- **Koreksi Klasifikasi Akun 52105 pada Analitik Cost Driver**:
  - Memperbaiki pemetaan akun `52105` (Uang Koordinasi Pengurus Jalur) pada `TripProfitabilityService.calculateCostsFromLines()` agar dialokasikan ke `agentAndPartnerCost` (kartu "Koordinasi Jalur") dan tidak tercampur ke "Tol & Parkir" (`52101`-`52104`).
- **Verifikasi Kualitas Menyeluruh**:
  - Backend E2E Test Suites: 4 suites, 25 tests lulus 100%.
  - Backend Unit Test Suites: 35 suites, 264 tests lulus 100%.
  - Frontend Vite React Build: Berhasil bersih tanpa kendala (1.25s).

### 2026-11-10: Redesign Modal Audit Finansial Perjalanan (TripProfitabilityDetailModal) — Tabbed Dashboard & Smooth Scroll Completed
- **Penyelesaian Masalah Scroll Modal (Smooth Native Scrolling)**:
  - Mengeliminasi pembungkus kaku `flex flex-col` dan Radix `<ScrollArea>` yang menyebabkan scrollbar terkunci pada modal tinggi.
  - Menerapkan `max-w-4xl max-h-[88vh] overflow-y-auto p-6 sm:p-7` langsung pada `DialogContent` sehingga pengguliran (scroll) berjalan mulus dan natural di semua resolusi layar.
- **Antarmuka Tab Cerdas & Lebih Sederhana (Clean Segmented UX)**:
  - Mengganti tumpukan 3 tabel raksasa vertikal yang membingungkan dengan navigasi 3 Tab terstruktur:
    1. **Tab 1: 📊 Ringkasan & Margin**:
       - Ringkasan 3 Kartu Metrik Utama (Omzet Bruto, Total Beban Langsung, Margin Kontribusi Bersih & Rasio Margin).
       - Status Kesehatan Margin: Badge indikator otomatis (Margin Prima ≥ 30%, Margin Wajar 0-29%, Defisit < 0%).
       - **Struktur Biaya Operasional (Share of Revenue)**: Kartu analitik 6 *cost drivers* (BBM Solar, Hak Kru, Restoran Mitra, Koordinasi Jalur, Tol & Parkir, Derek Darurat) lengkap dengan nominal, persentase beban terhadap omzet kotor, dan visual bar proporsional.
       - Kotak peringatan konsolidasi Skenario 3 (Armada Pengganti) jika perjalanan mengalami pergantian bus di jalan.
    2. **Tab 2: 📑 Pos Finansial (Pendapatan & Beban Langsung)**:
       - Rincian pos pendapatan operasional (Tiket, Kargo, Pelunasan Charter) dengan Cost Center tag dan subtotal.
       - Rincian pos beban langsung dengan ikon kontekstual (Solar, Kupon Makan, Uang Koordinasi, Hak Kru, Derek, Tol), kode dan nama akun COA, serta subtotal.
       - Banner kalkulasi margin kontribusi bersih di bagian bawah tab: `Omzet - Beban = Net Margin (Rasio %)`.
    3. **Tab 3: 📜 Jurnal GL ({journalEntries.length})**:
       - Pengecekan integritas pembukuan ganda otomatis: Indikator Balance (*Debit vs Kredit Seimbang*) dan total mutasi.
       - Tabel jejak audit voucher jurnal akuntansi (`JV/...`) lengkap dengan tanggal, tipe sumber transaksi, Cost Center, uraian, dan nominal.
- **Verifikasi Kualitas**:
  - Frontend Vite React build sukses tanpa warning atau error.
  - Backend NestJS 35 test suites (264 unit tests total) lulus 100%.

### 2026-11-10: Upgrade Laporan SPJS (Trip Profitability) & Laporan Keuangan (Laba Rugi & GL) per Cost Center Completed
- **Upgrade Laporan Profitabilitas SPJ Perjalanan (`/reports/trip-profitability`)**:
  - Filter Cost Center dinamis: Dropdown pilihan Cost Center (`CC-OPS-AKAP`, `CC-OPS-WISATA`, `CC-MNT-GARASI`, dll.) terintegrasi dengan `OrganizationService.getCostCenters()`.
  - Kolom Layanan & Cost Center: Menampilkan badge jenis layanan (AKAP/WISATA) disertai kode Cost Center resmi pada setiap baris perjalanan.
  - Subline Breakdown Pos Finansial:
    - Rincian Omzet: Tiket Retail vs Kargo vs Pelunasan Kontrak Sewa Wisata di Lapangan.
    - Rincian Beban: Komponen Solar BBM, Tol & Parkir, Kupon Servis Makan Restoran Mitra (`51102`), Hak Kru & Early Payout (`53101`), serta Uang Koordinasi Jalur (`52105`).
  - Modal Audit Finansial Perjalanan (`TripProfitabilityDetailModal`):
    - Badge dan nama resmi Cost Center di header dan kartu ringkasan.
    - Tag Cost Center spesifik pada setiap pos rincian pendapatan dan pos rincian beban operasional.
    - Kategori beban terinci: Servis Makan Restoran Mitra (`51102`), Uang Koordinasi Jalur (`52105`), BBM Solar (`51101`), Tol (`52101`), Hak Kru (`53101`), Komisi Agen (`54101`), dan Derek Darurat (`55101`).
- **Upgrade Laporan Finansial & Akuntansi (`/reports/general-ledger`)**:
  - Filter Dimensi Terpadu: Filter Cost Center dan Unit Usaha (BU) ditambahkan pada Tab Buku Besar (GL) dan Tab Laba Rugi (P&L / Income Statement).
  - Laporan Laba Rugi Bersegmen (Segmented Income Statement):
    - Banner penanda segmen Cost Center yang dipilih (`CC-OPS-AKAP` vs `CC-OPS-WISATA`).
    - Akun pendapatan (41101, 42101, 43101) dan beban operasional langsung (51101, 51102, 52101, 52105, 53101, 54101, 55101) difilter secara akurat pada level `journal_lines`.
  - Buku Besar (General Ledger): Perhitungan saldo awal dan mutasi periode terfilter berdasarkan Cost Center dan Business Unit.
- **Backend Architecture & Query Enhancements**:
  - `TripProfitabilityService`: Agregasi by bus dan by journey group menyertakan atribut `costCenterId`, `costCenterCode`, `costCenterName`, serta query SQL `journal_lines` melakukan join ke tabel `cost_centers`.
  - `FinancialReportsService.getIncomeStatement`: Query SQL raw menyertakan filter dinamis `cost_center_id` dan `business_unit_id` pada baris jurnal POSTED.
- **Verifikasi Kualitas Penuh**:
  - Seluruh 35 unit test suites backend (264 unit tests total) lulus 100%.
  - Backend NestJS build `yarn build` sukses 100%.
  - Frontend Vite React build `yarn build` sukses 100%.

### 2026-11-07: Perbaikan Struktur Hirarki COA Akun 52105 (Beban Koordinasi Lapangan) Completed
- **Kepatuhan Struktur Bagan Akun Standar (COA Single-Entry GL)**:
  - Migrasi TypeORM `1783700000000-set-parent-id-for-account-52105.ts`: Memperbarui `parent_id` untuk akun `52105 — Beban Koordinasi Lapangan & Pengurus Jalur` agar menginduk ke akun Header `52 — Beban Operasional Tidak Langsung` di bawah Kepala Akun `5 — BEBAN`.
  - Memastikan konsistensi agregasi laporan keuangan (Laba Rugi Komprehensif & Trial Balance) sehingga seluruh beban operasional pengurus jalur terakumulasi secara rapi di sub-kelompok beban tidak langsung tanpa menyebabkan anomali baris yatim (*orphaned accounts*).
  - Rollback migration `down()` diuji dan dipastikan memulihkan `parent_id` ke `NULL` jika diperlukan.

### 2026-11-07: Implementasi Uang Perpal Kru, Bonus Full Seat, Uang Koordinasi Lapangan, & Pembayaran Restoran Mitra Gelondongan Completed
- **Struktur 6 Bagian Bersusun Halaman Mandiri Keuangan SPJ (`/spjs/:id/finance`)**:
  - Penataan ulang hierarki 1 Card Induk menjadi 6 bagian berurutan tanpa tab dengan ringkasan total metrik dinamis di setiap header bagian:
    1. **Bagian 1 (Amplop Uang Jalan UJ & Pengembalian Kasir)**: Plafon UJ, pencairan multi-line garasi, pengembalian kas supir, dan rollover estafet breakdown.
    2. **Bagian 2 (Biaya Operasional SPJ)**: Pengeluaran nota fisik BBM solar (liter + odometer KM), tol Trans-Jawa, retribusi terminal, dan parkir.
    3. **Bagian 3 (Deklarasi Kas & Penjualan Tiket Mitra Agen)**: Penjualan tiket loket agen (100% Bruto, kalkulasi komisi otomatis, preview jurnal akuntansi), tiket langsung, dan titipan kargo motor/paket kardus.
    4. **Bagian 4 (Tagihan Servis Makan Restoran Mitra)**: Pemilihan restoran singgah, kupon riil pax fleksibel editable, snapshot tarif per pax dengan edit manual, akrual Beban 51102 vs Utang 21101, status transfer gelondongan, dan tombol hapus kupon.
    5. **Bagian 5 (Beban Koordinasi Lapangan & Pengurus Jalur)**: Snapshot tarif tiket terjual per leg, matching principle Beban 52105 vs Utang 22102, filter ketat zona Barat/Timur tanpa kebocoran leg 0-tiket, tombol sinkronisasi, tautan kelola gelondongan, dan tombol hapus.
    6. **Bagian 6 (Hak Kompensasi Kru & Early Payout)**: Uang makan supir, uang perpal menginap di terminal, premi ritase supir, bonus full seat 100%, komisi kargo dinamis, transfer early di jalan via bank.
- **Kompensasi Kru Khusus Operasional Lapangan**:
  - **Uang Perpal Kru (`PERPAL_ALLOWANCE`)**: Kompensasi uang makan tambahan & biaya tunggu saat bus menginap 1 hari atau lebih di terminal tujuan (tidak langsung PP). Input hari, lokasi terminal, nominal harian per kru, checklist personil, dan opsi transfer langsung di jalan (*early payout*) vs kasir pool.
  - **Bonus Full Seat Kru (`FULL_SEAT_BONUS`)**: Apresiasi load factor 100% penuh. Live counter kapasitas armada bus vs total tiket terjual, nominal bonus per orang, dan checklist kru penerima.
  - **Fleksibilitas Komisi Kru Kargo**: Sinkronisasi dua arah real-time persentase (`%`) $\leftrightarrow$ nominal rupiah (`Rp`), tombol cepat preset (10%, 15%, 20%, 25%, 30%), kalkulasi net kas kantor, dropdown personil supir penerima komisi, serta auto-muncul di Bagian 6.
  - **Sinkronisasi Kasir Garasi**: `CashierSettlementService` mendebet langsung akun beban yang tepat (`53101`, `53102`, `53103`, `53104`) saat kasir membayar kompensasi tunai di meja kasir sehingga jurnal kasir seimbang 100%.
- **Modul Uang Koordinasi Lapangan Berbasis Tiket Terjual (`/finance/coordination-fees`)**:
  - Akun COA resmi: `52105 — Beban Koordinasi Lapangan & Pengurus Jalur` (Beban) dan `22102 — Utang Jasa Koordinator Lapangan (Barat & Timur)` (Utang).
  - Perhitungan snapshot otomatis: `Tiket Terjual x Tarif per Pax (Rp 10.000)`.
  - Filter ketat per leg/zona: Tiket Jakarta/Barat hanya memberi hak fee ke Koordinator Barat. Leg dengan 0 tiket dilewati dan tidak menghasilkan fee ke Koordinator Timur.
  - Halaman mandiri `/finance/coordination-fees` (urutan ke-3 di grup menu Keuangan):
    - Tab 1: Tagihan Siap Bayar Gelondongan (*Multi-select checklist SPJ, sticky summary bar, modal eksekusi bulk transfer bank*).
    - Tab 2: Riwayat Pembayaran Gelondongan (*Detail batch & tombol Salin Format Teks WhatsApp siap kirim ke koordinator*).
    - Tab 3: Pengaturan Tarif & Koordinator (*Master rules per zona Barat & Timur*).
- **Modul Pembayaran Servis Makan Restoran Mitra Gelondongan (`/finance/restaurant-settlements`)**:
  - Pola gelondongan identik untuk tagihan kupon makan penumpang bus AKAP:
    - Akun COA: `51102 — Beban Servis Makan Penumpang` vs `21101 — Utang Usaha Vendor Restoran Mitra`.
    - Akrual otomatis di SPJ dan pelunasan utang via mutasi transfer bank kantor pusat.
  - Halaman mandiri `/finance/restaurant-settlements` (urutan ke-4 di grup menu Keuangan):
    - Tab 1: Tagihan Restoran Siap Bayar Gelondongan (*Filter per restoran, multi-select checklist SPJ, sticky summary bar, modal eksekusi bulk transfer bank*).
    - Tab 2: Riwayat Pembayaran Gelondongan (*Detail batch & tombol Salin Format Teks WhatsApp rincian kupon per SPJ ke pemilik rumah makan*).
    - Tab 3: Daftar Restoran Mitra Resmi (*Profil alamat, kota, tarif per pax, dan rekening bank*).
- **Fitur Reversal Jurnal Otomatis & Hapus Record Manual**:
  - Setiap penghapusan kewajiban koordinasi atau servis makan secara manual (atau via tombol sinkronisasi) otomatis mengeksekusi *journal reversal* via `JournalReversalService` agar buku besar bebas dari utang siluman.
- **Kualitas & Verifikasi Lengkap**:
  - Seluruh 35 unit test suites backend (264 unit tests total) lulus 100%.
  - Backend NestJS build `yarn build` sukses 100%.
  - Frontend Vite React build `yarn build` sukses 100% (`✓ built in 1.25s`).
  - 6 migrasi database TypeORM sukses dieksekusi di database PostgreSQL.

### 2026-11-07: Implementasi Halaman Mandiri /spjs/:id/finance & Otomasi Penjualan Tiket Agen dengan Jurnal Akuntansi Completed
- **Halaman Mandiri Full-Page Keuangan SPJ (`/spjs/:id/finance`)**:
  - Transformasi `SpjFinanceModal` menjadi halaman mandiri full-page bersusun tanpa tab, menyajikan seluruh informasi keuangan SPJ dalam 1 halaman:
    1. **Executive KPI Header Bar**: Kartu metrik live (Total UJ Dicairkan, Terpakai di Jalan, Sisa Saldo UJ Kru, Bruto Tiket & Kargo, Hak Kompensasi Kru) dengan Glassmorphism.
    2. **Section 1 (Amplop Uang Jalan UJ)**: Riwayat pencairan bertahap multi-line, riwayat pengembalian fisik sisa kas supir, permintaan tambahan UJ di jalan, dan tombol aksi rollover estafet UJ (Skenario 3 Breakdown).
    3. **Section 2 (Biaya Operasional SPJ)**: Pengeluaran nota fisik BBM solar (liter + odometer KM + SPBU), tol Trans-Jawa, retribusi terminal, dan servis makan penumpang.
    4. **Section 3 (Penerimaan Kas & Penjualan Tiket Agen)**: Deklarasi kas langsung tiket/kargo bagasi dan integrasi tiket agen.
    5. **Section 4 (Hak Kompensasi Kru & Early Payout)**: Uang makan supir, premi ritase, bonus full-seat 100%, komisi kargo bagasi, dan transfer nafkah keluarga kru di jalan (Skenario 2).
  - Navigasi mulus via tombol `[💰 Keuangan & UJ]` pada daftar tabel `/spjs` dan `SpjDetailModal`.
- **Integrasi Penjualan Tiket Agen & Otomasi Jurnal (Blueprint Skenario 1 & Addendum v1.7)**:
  - **Form Cerdas Penjualan Tiket Agen (`Dialog A`)**:
    - *Smart Route Filter*: Otomatis menyaring mitra agen terminal/loket fisik atau OTA yang searah dengan rute/leg perjalanan SPJ.
    - Pilihan kelas kursi (*Sleeper*, *Luxury Seat 2-1*, *Executive*), jumlah tiket (Pax), harga tiket satuan, dan total omzet kotor (Bruto).
    - Kalkulasi otomatis hak komisi agen via `AgentService.calculateCommission()` atau aturan master `agent_commission_rules`.
    - Pilihan metode setoran: `CASH_TO_CREW` (titip tunai ke kru), `BANK_TRANSFER` (transfer ke rekening bank perusahaan), atau `CASH_TO_OFFICE` / `AR_INVOICE` (tempo).
  - **Modal Konfirmasi & Preview Jurnal Akuntansi (`Dialog B`)**:
    - Menampilkan simulasi mutasi Debit/Kredit sebelum penyimpanan permanen ke buku besar:
      - `(D) 12103` Piutang Agen Penjualan Tiket Offline / `(D) 12102` Online OTA [Bruto]
      - `(D) 54101` Beban Komisi Agen Penjualan Tiket [Hak Komisi]
      - `(K) 41101` Pendapatan Tiket AKAP Reguler [Bruto]
      - `(K) 22101` Utang Komisi Agen Penjualan Tiket [Hak Komisi]
      - *(Jika BANK_TRANSFER)*: `(D) 11121` Bank Perusahaan vs `(K) 12103` Piutang Agen.
- **Backend Architecture & Migration**:
  - Migrasi `1782900000000-add-agent-ticket-sales-to-spj-revenue.ts`: Kolom `agent_id`, `seat_class_id`, `ticket_count`, `ticket_price`, `agent_commission_amount`, `settlement_type`, `bank_account_id`, `journal_id` pada `spj_revenue_declarations`.
  - Migrasi `1783000000000-seed-additional-network-agents.ts`: Penambahan 15 mitra agen jaringan riil (Lebak Bulus, Kalideres, Kampung Rambutan, Grogol, Bekasi, Bogor, Poris, Klaten, Solo, Kartasura, Wates, Prambanan, Muntilan, Tiket.com) dan aturan komisi kelas kursi lengkap (total 21 agen di DB).
  - Penambahan tipe `TICKET_AGENT` pada enum `SpjRevenueDeclarationType`.
  - Integrasi `AccountingPostingService` pada `SpjRevenueService.create()`: Otomatis memposting jurnal pengakuan piutang, pendapatan tiket bruto, beban komisi, dan utang komisi agen secara atomik.
  - Penyesuaian `CashierSettlementService`: Kasir pool hanya menagih fisik kas kru untuk tiket yang `CASH_TO_CREW`, dan mengkredit `Piutang Agen (12103)` (bukan double-counting pendapatan) saat settlement kasir.
  - **Integrasi Servis Kupon Makan Restoran Mitra (AP Vendor & Penagihan Berkala)**:
    - Endpoint `GET /api/v1/spjs/:id/meal-service` dan `PUT /api/v1/spjs/:id/legs/:legId/meal-service` di `SpjFinanceController`.
    - Integrasi status penagihan invoice vendor restoran mitra (`ap_invoice_lines`) langsung ke dokumen SPJ terkait.
    - Sub-bagian visual interaktif pada Bagian 2 (Biaya Operasional) di `/spjs/:id/finance` untuk mencatat kupon riil penumpang per leg, catatan selisih (pax tidur/puasa), estimasi tagihan (@ Rp 25.000), serta status invoice AP (`🟡 Menunggu Tagihan Vendor` vs `🟢 Ditagihkan pada AP Bill #xxx`).
  - Seluruh 33 test suites (255 tests) backend lulus 100% dan frontend Vite build lulus 100%.

### 2026-11-06: Penyempurnaan Standar Produksi Halaman /menu-management (Hirarki Menu Navigasi, Routing & ACL RBAC) Completed
- **Integrasi Statistik KPI Header Dinamis Real-Time**:
  - 4 Kartu Metrik Header dengan desain Glassmorphism dan border aksen warna tematik:
    1. **Total Item Menu (`border-l-4 border-l-emerald-500`)**: Akumulasi seluruh entri navigasi aplikasi.
    2. **Menu Grup / Induk (`border-l-4 border-l-blue-500`)**: Jumlah folder kategori navigasi aplikasi (grup container tanpa direct page).
    3. **Rute Navigasi Aktif (`border-l-4 border-l-indigo-500`)**: Endpoint halaman URL aktif untuk akses fitur ERP.
    4. **Status Operasional (`border-l-4 border-l-amber-500`)**: Rasio menu aktif vs non-aktif serta jumlah menu yang siap platform mobile.
- **Pencarian Live Real-Time (Debounced 300ms) & Multi-Filter Terpadu**:
  - Implementasi *Debounced Search* (300ms) untuk nama menu, URL path, ACL identifier key, atau aksi khusus dengan tombol pembersih cepat (ikon X).
  - Multi-filter Kategori Menu via chip pills: `Semua`, `Grup`, `Rute`, dan `Non-Aktif`.
  - Kontrol ekspansi hierarki massal: **Buka Semua** (`ChevronsUpDown`) dan **Tutup Semua** (`ChevronsDownUp`).
  - Fitur auto-expand pohon navigasi saat pengguna melakukan pencarian teks.
- **Struktur Hirarki Menu Interaktif & Visualisasi Tree**:
  - Komponen pohon rekursif (`MenuRow`) dengan indentasi level visual dan garis konektor vertikal hierarkis (`border-l border-primary/20`).
  - Tombol ekspansi interaktif (`ChevronDown` / `ChevronRight`) untuk folder yang memiliki sub-menu.
  - Tampilan live ikon Lucide dengan visual badge aksen tema.
  - Metadata badge: Urutan sequence (`#N`), badge `GROUP`, badge jumlah sub-menu, URL path monospace, identifier izin ACL key (`KeyRound`), platform icon (`Monitor`/`Smartphone`), dan badge status keaktifan.
  - Aksi baris cepat saat hover: Tambah Sub-Menu (`PlusCircle`), Edit (`Edit`), dan Hapus (`Trash2`).
- **Zero Native Alerts (`ConfirmDialog` Integrasi Penuh)**:
  - Eliminasi seluruh `window.confirm` dengan modal `ConfirmDialog` (`variant="danger"`).
  - Peringatan pintar mendeteksi keberadaan sub-menu di dalamnya (misal: "Menu ini memiliki 4 sub-menu di dalamnya...").
  - Status pemrosesan terkelola dengan `isLoading` spinner untuk mencegah duplikasi request.
- **Overhaul Modal Form Menu (`MenuModal`)**:
  - Layout dialog diperluas menjadi `sm:max-w-2xl` dengan backdrop blur Glassmorphism.
  - Integrasi `IconPicker` visual Lucide yang responsif.
  - Selector Parent Menu hierarkis dengan indentasi visual, perlindungan anti-circular reference (tidak dapat memilih diri sendiri sebagai parent), dan penguncian otomatis saat menambah sub-menu dari baris induk.
  - Pengaturan urutan sequence dan ACL Key identifier untuk pemetaan izin RBAC backend.
  - Pengelola aksi khusus tambahan (*Custom Actions Tag Input*) dengan saran cepat satu klik: `approve`, `reject`, `export`, `print`, `reverse`, `reassign`, `verify`, `download`.
  - Toggles interaktif untuk: Jadikan Grup/Folder (`title`), Status Aktif (`isActive`), Tampil di Web (`isWeb`), dan Tampil di Mobile (`isMobile`).
- **Backend Optimization & Unit Testing Baru (`MenusService`)**:
  - Transform decorator pada `CreateMenuDto` & `UpdateMenuDto` untuk stabilitas tipe (`sequence`, `title`, `isActive`, `isWeb`, `isMobile`, `aclName`).
  - Penambahan proteksi circular reference di `MenusService.update`: mendeteksi dan menolak `parentId === id` dengan `BadRequestException`.
  - Standarisasi decorator `@Roles('SUPER_ADMIN', 'SUPERADMIN', 'ADMIN')` pada seluruh endpoint `MenusController`.
  - Penulisan test suite unit test baru `menus.service.spec.ts` (**14 unit tests passed 100%**) mencakup: getMenuTree hierarkis, findMenusByRole dengan agregasi izin, create dengan metadata lengkap dan relasi modul/parent, update dengan validasi circular reference, remove, dan getPermissionsByRoles dengan identifier ACL.
- **Verifikasi Kualitas Penuh**:
  - Seluruh 33 unit test suites backend (253 unit tests total) lulus 100%.
  - Backend NestJS build `yarn build` sukses 100%.
  - Frontend Vite React build `yarn build` sukses 100% (`✓ built in 1.04s`).

### 2026-11-06: Penyempurnaan Standar Produksi Halaman /roles (Manajemen Peran, Hak Akses & Matriks RBAC) Completed
- **Integrasi Statistik KPI Header Dinamis Real-Time**:
  - 4 Kartu Metrik Header dengan desain Glassmorphism dan border aksen warna tematik:
    1. **Total Peran (`border-l-4 border-l-blue-600`)**: Akumulasi seluruh peran (Roles) yang terdaftar dalam arsitektur RBAC sistem.
    2. **Manajemen & Finansial (`border-l-4 border-l-emerald-600`)**: Peran kepemimpinan dan pembukuan (`SUPER_ADMIN`, `DIRECTOR`, `FINANCE_MANAGER`, `ACCOUNTANT`, `FINANCE_AR_AP`).
    3. **Operasional & Kasir (`border-l-4 border-l-amber-600`)**: Peran operasional lapangan dan rekonsiliasi kasir pool (`OPS_ADMIN`, `POOL_CASHIER`, `FIELD_COORDINATOR`).
    4. **Kru Lapangan Bus (`border-l-4 border-l-purple-600`)**: Peran awak dinas bus (`CREW_DRIVER`, `CREW_CONDUCTOR`, `CREW_STEWARDESS`).
- **Pencarian Live Real-Time (Debounced 300ms) & Reset Filter**:
  - Implementasi *Debounced Search* (300ms) untuk nama peran (misal: "FINANCE", "DRIVER") atau uraian deskripsi tugas dengan tombol pembersih cepat (ikon X).
  - Tombol **Reset Pencarian** dinamis (`RotateCcw`) yang muncul otomatis saat pencarian aktif.
  - Tombol **Segarkan Data** (`RefreshCw`) dengan animasi putar saat memuat data dari server.
- **Tabel Peran & Matriks Akses Berstandar Produksi**:
  - Desain baris rapi dengan badge nama peran berikon perisai (`Shield`), badge *Core Role* untuk peran inti sistem, deskripsi tugas pokok, badge jumlah menu terhubung, dan tombol aksi matriks akses.
  - **Paginasi Terpadu**: Selector limit baris (`10`, `20`, `50`), navigasi halaman Sebelumnya/Berikutnya, serta informasi baris terstandarisasi: *"Menampilkan X - Y dari Z total peran sistem"*.
  - **Empty State Komprehensif**: Tampilan ramah pengguna dengan ikon `Shield`, pesan solutif, dan tombol reset pencarian.
- **Zero Native Alerts (`ConfirmDialog` Integrasi Penuh)**:
  - Dialog konfirmasi hapus peran menggunakan modal `ConfirmDialog` (`variant="danger"`), menampilkan nama peran dan rincian dampak terhadap izin pengguna, lengkap dengan indikator `isLoading`.
  - Proteksi peran inti sistem (`SUPER_ADMIN`, `DIRECTOR`, `FINANCE_MANAGER`): Tombol hapus otomatis terkunci (`Lock` icon) dengan tooltip pencegahan demi integritas sistem.
- **Overhaul Modal Matriks Hak Akses (`RoleModal`)**:
  - Pelebaran modal dialog menjadi `sm:max-w-3xl` (`max-h-[90vh] overflow-y-auto`) dengan layout lega dan header bertema perisai.
  - Input nama peran berformat monospace dan otomatis kapital (`auto-uppercase`).
  - Matriks Izin Menu (Permissions Matrix) berjenjang dengan indentasi hierarki bertingkat (`level`), kotak centang interaktif (Baca, Buat, Ubah, Hapus), logika cerdas otomatisasi centang (centang Buat/Ubah/Hapus otomatis mencentang Baca; hapus centang Baca otomatis menghapus seluruh izin), dan badge penanda aksi kustom (misal: `approve`).
  - Indikator spinner `Loader2` saat proses penyimpanan berlangsung.
- **Backend Optimization & Unit Testing Baru (`RolesService`)**:
  - Penyesuaian decorator `@Roles('SUPER_ADMIN', 'SUPERADMIN', 'ADMIN')` pada seluruh endpoint `RolesController`.
  - Penambahan endpoint penghapusan peran `DELETE /api/v1/roles/:id` dengan proteksi mutlak terhadap penghapusan peran inti sistem (`SUPER_ADMIN`, `DIRECTOR`, `FINANCE_MANAGER`).
  - Penulisan test suite unit test baru `roles.service.spec.ts` (**11 unit tests passed 100%**) mencakup: findAll dengan relasi menus, findOne, create dengan penyimpanan izin `RoleMenusEntity`, update dan sinkronisasi izin, penghapusan peran kustom, penolakan penghapusan peran inti (`BadRequestException`), dan getMenus.
- **Verifikasi Kualitas Penuh**:
  - Seluruh 32 unit test suites backend (239 unit tests total) lulus 100%.
  - Backend NestJS build `yarn build` sukses 100%.
  - Frontend Vite React build `yarn build` sukses 100% (`✓ built in 1.12s`).

### 2026-11-06: Penyempurnaan Standar Produksi Halaman /users (Manajemen Pengguna, Karyawan & RBAC) Completed
- **Integrasi Statistik KPI Header Dinamis Real-Time**:
  - 4 Kartu Metrik Header dengan desain Glassmorphism dan border aksen warna tematik:
    1. **Total Pengguna (`border-l-4 border-l-blue-600`)**: Akumulasi seluruh akun pengguna terdaftar di dalam sistem.
    2. **Pengguna Aktif Operasional (`border-l-4 border-l-emerald-600`)**: Jumlah akun yang memiliki akses login aktif ke sistem ERP.
    3. **Non-Aktif / Ditangguhkan (`border-l-4 border-l-rose-600`)**: Jumlah akun yang dinonaktifkan dari akses sistem.
    4. **Personel Kru Lapangan (`border-l-4 border-l-amber-600`)**: Staf dinas transportasi (Driver, Conductor, Stewardess).
- **Pencarian Live Real-Time (Debounced 300ms) & Multi-Filter Terpadu**:
  - Implementasi *Debounced Search* (300ms) untuk nama pengguna, email, nomor NIP, atau nomor telepon/WA dengan tombol pembersih cepat (ikon X).
  - Multi-filter Kategori Tipe Pengguna (`Semua Kategori`, `Karyawan`, `Administrator`, `Pengguna`).
  - Multi-filter Status Keaktifan Akun (`Semua Status`, `Hanya Aktif`, `Non-Aktif`).
  - Multi-filter Peran (Role RBAC) yang dimuat secara dinamis dari database peran sistem.
  - Tombol **Reset Semua Filter** dinamis (`RotateCcw`) yang muncul otomatis saat salah satu filter atau pencarian aktif.
  - Tombol **Segarkan Data** (`RefreshCw`) dengan animasi putar saat pemuatan data.
- **Tabel Pengguna (`UserTable`) Berstandar Produksi**:
  - Rincian profil visual lengkap: Avatar dengan fallback inisial nama, nama lengkap, email, nomor telepon/WhatsApp, NIP berformat monospace, badge tipe akun, badge peran (Role) berikon perisai (`Shield`), serta badge status aktif/non-aktif.
  - **Paginasi Server-Side Lengkap**: Selector limit baris (`10`, `20`, `50`, `100`), tombol navigasi halaman Sebelumnya/Berikutnya, dan informasi baris terstandarisasi: *"Menampilkan X - Y dari Z pengguna"*.
  - **Empty State Komprehensif**: State kosong ramah pengguna dengan ikon `Users`, deskripsi solutif, dan tombol reset filter.
- **Zero Native Alerts (`ConfirmDialog` Integrasi Penuh)**:
  - Mengeliminasi total `window.confirm()` bawaan browser pada aksi penonaktifan/penghapusan pengguna dengan dialog `ConfirmDialog` (`variant="danger"`), menampilkan nama, email, NIP, serta indikator spinner `isLoading`.
  - Penambahan dialog konfirmasi pengaktifan/penonaktifan status akun pengguna (`variant="warning"` / `variant="primary"`).
- **Overhaul Modal Pengguna & Reset Password**:
  - `UserModal`: Pelebaran modal menjadi `sm:max-w-xl` (`max-w-2xl`) dengan tata letak 2-kolom yang lega, toggle visibilitas password (Eye / EyeOff), selector peran utama, selector status keaktifan, dan indikator spinner `Loader2`.
  - `ResetPasswordModal`: Styling Glassmorphism kontras tinggi, input password admin verifikator, input password baru dan konfirmasi dengan toggle visibilitas, serta indikator spinner `Loader2`.
- **Backend Optimization & Unit Testing Baru (`UsersService`)**:
  - Penyesuaian decorator `@Roles('SUPER_ADMIN', 'SUPERADMIN', 'ADMIN')` pada seluruh endpoint `UsersController` agar hak akses super administrator konsisten di seluruh aplikasi.
  - Peningkatan kueri `findAll` dengan QueryBuilder TypeORM yang mendukung pencarian case-insensitive `ILIKE` (nama, email, NIP, telepon) serta filter `type`, `isActive`, dan `roleId`.
  - Penambahan endpoint ringkasan statistik `GET /api/v1/users/stats`.
  - Penulisan test suite unit test baru `users.service.spec.ts` (12 unit tests passed 100%) mencakup: paginasi default, multi-filter, kalkulasi stats, findOne, create dengan penugasan peran, update dan sinkronisasi peran, pembatalan/penonaktifan, dan toggle status.
- **Verifikasi Kualitas Penuh**:
  - Seluruh 31 unit test suites backend (228 unit tests total) lulus 100%.
  - Backend NestJS build `yarn build` sukses 100%.
  - Frontend Vite React build `yarn build` sukses 100% (`✓ built in 1.15s`).

### 2026-11-06: Penyempurnaan Standar Produksi Modul /reports & /period-closing Completed
- **Laporan Profitabilitas & Margin Trip SPJ (`/reports/trip-profitability`) [Blueprint Bab 7 & Skenario 3]**:
  - Penyajian analisis margin kontribusi perjalanan armada bus (AKAP & Pariwisata) dengan dukungan 2 sudut pandang analitis:
    1. **Per Kelompok Perjalanan (`BY_JOURNEY_GROUP`)**: Mengkonsolidasikan SPJ Induk (armada breakdown di jalan) dan SPJ Pengganti menjadi 1 unit ekonomi perjalanan yang utuh, menggabungkan omzet tiket dengan total beban solar, tol, makan kru, serta beban derek darurat tanpa distorsi margin.
    2. **Per Bus Fisik (`BY_BUS`)**: Menganalisis efisiensi biaya dan performa tiap armada bus secara individual.
  - 4 Kartu Metrik Header Glassmorphism dengan border aksen tematik: Total Omzet Bruto (Border blue), Total Biaya Langsung SPJ (Border rose), Margin Kontribusi Bersih (Border emerald), dan Rata-Rata Rasio Margin (Border amber).
  - Banner panduan Skenario 3 Konsolidasi Perjalanan Ekonomi.
  - Pencarian debounced (300ms) untuk nomor SPJ, nomor polisi armada, atau nama kru/rute, dengan tombol pembersih cepat (X).
  - Filter tipe layanan (Semua, AKAP, WISATA), filter rentang tanggal, tombol **Reset Filter** dinamis, dan tombol segarkan data.
  - Tabel rincian margin dengan skeleton loading, indikator badge persentase margin (Hijau >= 30%, Kuning >= 10%, Merah < 10%), footer ringkasan total perjalanan, serta dialog modal audit mendalam (`TripProfitabilityDetailModal`).
- **Laporan Finansial & Akuntansi 4 Tab (`/reports/general-ledger`) [Blueprint Bab 8.1 - 8.4]**:
  - **Tab 1: Buku Besar (General Ledger)**: Menampilkan mutasi pergerakan akun COA lengkap dengan saldo awal, mutasi debit/kredit, saldo berjalan, nomor jurnal, sumber dokumen, serta uraian transaksi. Filter akun COA dan rentang tanggal dengan tombol Reset Filter dinamis.
  - **Tab 2: Neraca Saldo (Trial Balance)**: Ikhtisar saldo awal, mutasi periode, dan saldo akhir setiap akun COA dengan verifikasi otomatis keseimbangan debit = kredit dan badge status seimbang (Balanced / Unbalanced).
  - **Tab 3: Laba Rugi Komprehensif (Income Statement)**: Format formal PT SS Travelink Official yang menyajikan Pendapatan Operasional, 6 sub-kelompok Beban Operasional (BBM & Fasilitas Armada, Kompensasi Kru, Komisi Rekanan/Agen, Perawatan Bengkel/Derek, Beban Pool, Beban Lain/Selisih Kasir), Laba Kotor, Laba Operasional, dan Laba Bersih Periode Berjalan.
  - **Tab 4: Neraca Keuangan (Balance Sheet)**: Struktur formal Aset (Aktiva Lancar & Tetap), Liabilitas (Utang Usaha & DP Sewa Wisata), dan Ekuitas (Modal & Laba/Rugi Berjalan) dengan verifikasi otomatis formula Akuntansi: Aset = Liabilitas + Ekuitas.
  - Penyelarasan styling Glassmorphism, dark mode tokens (`dark:bg-zinc-900/60`, `dark:border-white/10`, `text-foreground`), dan state kosong terpadu di seluruh tab.
- **Meja Tutup Buku Bulanan (`/period-closing`) [Blueprint Bab 8.4 & Skenario 4]**:
  - Wizard otomatis audit 6-point checklist kepatuhan sebelum periode fiskal dikunci:
    1. `JOURNAL_BALANCE`: Keseimbangan debit-kredit jurnal GL.
    2. `CASHIER_SPJ_STATUS`: Status tuntas rekonsiliasi SPJ di meja kasir pool.
    3. `UNRESOLVED_DISCREPANCY_11999`: Pemeriksaan saldo akun penampung `11999` (Selisih Kas Operasional Sementara).
    4. `CASH_BANK_RECON`: Rekonsiliasi saldo kas pool & rekening bank.
    5. `OPEN_AR_AP`: Status faktur piutang dan utang usaha terbuka.
    6. `TRIAL_BALANCE_EQUAL`: Keseimbangan neraca saldo akhir.
  - Banner edukasi **Skenario 4 (Kemerdekaan Tutup Buku)**: Menegaskan prinsip bahwa perselisihan kasir kas bon kru tidak memblokir penutupan buku bulanan karena saldo sengketa dialihkan sementara ke akun penampung `11999`.
  - Banner kesiapan periode (READY TO CLOSE vs BLOCKED) dengan daftar blocker dan peringatan non-pemblokir.
  - Tombol aksi berotorisasi via `usePermission` (`isUpdate`):
    - `ClosePeriodModal`: Form penguncian periode fiskal dengan penyimpanan catatan penutupan dan snapshot audit permanen.
    - `ReopenPeriodModal`: Form pembukaan kembali periode berstatus `CLOSED` dengan alasan audit wajib dan jejak audit kepatuhan.
- **Verifikasi Kualitas Penuh**:
  - Seluruh 30 unit test suites backend (216 unit tests total) lulus 100%.
  - Backend NestJS build `yarn build` sukses 100%.
  - Frontend Vite React build `yarn build` sukses 100% (`✓ built in 2.21s`).

### 2026-11-06: Penyempurnaan Standar Produksi Halaman /journals (Buku Jurnal Umum GL, Memorial Entry & Reversal) Completed
- **Buku Jurnal Umum Inti GL & Audit Multi-Dimensi (Blueprint Bab 6 & Bab 8.1)**:
  - Layar utama pengawasan transaksi akuntansi atomik perusahaan: mencakup 95% jurnal otomatis yang diterbitkan oleh sistem (SPJ operasional bus, penyelesaian kasir pool, tagihan AP/AR, mutasi transfer bank/kas, kas kecil) serta jurnal memorial manual berimbang.
  - Pemisahan isolasi dimensi unit bisnis mandiri (`AKAP`, `WISATA`, `SHUTTLE`, `Kantor Pusat`) per baris transaksi jurnal GL.
  - Proteksi *Reversal Non-Manual Disabled*: Tombol pembalik jurnal dinonaktifkan secara aman untuk jurnal operasional otomatis dengan tooltip pemandu menuju menu dokumen asalnya guna mencegah desinkronisasi data lapangan.
- **Integrasi Statistik KPI Header Dinamis Real-Time**:
  - 3 Kartu Metrik Header dengan desain Glassmorphism dan border aksen warna tematik: Total Jurnal Terdata (Border blue), Akumulasi Nominal Transaksi Seimbang Debit = Kredit (Border emerald), dan Jurnal Dibalik / Reversed (Border rose).
- **Pencarian Live Real-Time (Debounced 300ms) & Multi-Filter Terpadu**:
  - Implementasi *Debounced Search* (300ms) untuk nomor jurnal (`JV/...`) atau uraian transaksi dengan tombol pembersih instan (ikon X).
  - Multi-filter Status Jurnal (`Semua Status`, `POSTED Aktif`, `REVERSED Dibalik`).
  - Multi-filter Sumber Jurnal (`Semua Sumber`, `MANUAL`, `SPJ`, `AR_INVOICE`, `AP_INVOICE`, `CASH_TRANSACTION`, `BANK_TRANSACTION`, `SETTLEMENT`, `PERIOD_CLOSING`).
  - Multi-filter Unit Bisnis (`Semua Unit`, `AKAP`, `WISATA`, `SHUTTLE`).
  - Filter Rentang Tanggal Jurnal (default: Bulan Berjalan) dengan tombol aksi cepat `Reset (Bulan Ini)` dan `Semua`.
  - Selector urutan data fleksibel: berdasarkan Tanggal Jurnal (`journalDate` DESC/ASC) maupun Waktu Input Sistem (`createdAt` DESC/ASC).
  - Tombol **Reset Semua Filter** dinamis (`FilterX`) yang muncul otomatis saat filter atau pencarian aktif.
- **Paginasi Server-Side Lengkap & Standardisasi Teks Indikator**:
  - Selector baris per halaman: `10`, `15`, `25`, `50`, `100`.
  - Tombol navigasi halaman Sebelumnya/Berikutnya.
  - Informasi baris terstandarisasi: *"Menampilkan X - Y dari Z total transaksi jurnal"*.
- **Penyempurnaan Seluruh Modal Jurnal**:
  - `CreateJournalModal`: Form entri jurnal memorial multi-baris dengan 11 preset transaksi pintar, kalkulator selisih auto-balance, dan live balance checker widget.
  - `JournalDetailModal`: Rincian baris jurnal debet-kredit, informasi akun COA, dimensi unit bisnis/bus/cost center/SPJ, serta banner status reversal.
  - `ReverseJournalModal`: Dialog pembalikan jurnal dengan input tanggal reversal dan alasan wajib (menghasilkan jurnal pembalik atomik dengan posisi debit-kredit tertukar).
- **Empty State Komprehensif**:
  - State kosong ramah pengguna dengan ikon `FileText`, deskripsi solutif, serta tombol reset filter/tampilkan semua periode saat kriteria filter menghasilkan 0 baris.
- **Verifikasi Kualitas Penuh**:
  - Seluruh 30 unit test suites backend (216 unit tests total) lulus 100%.
  - Backend NestJS build `yarn build` sukses 100%.
  - Frontend Vite React build `yarn build` sukses 100% (`✓ built in 1.95s`).

### 2026-11-06: Penyempurnaan Standar Produksi Halaman /ar-invoices (Piutang Usaha AR & Uang Muka Sewa Wisata) Completed
- **Tata Kelola Piutang Usaha & DP Sewa Wisata (Blueprint Bab 8.3 & Skenario 2)**:
  - **Uang Muka (DP 30%) Sewa Bus Wisata**: Pencatatan penerimaan DP sewa wisata melalui Bank BCA Operasional atau Kas Pool yang otomatis membukukan liabilitas ke akun neraca `24101 Pendapatan Diterima di Muka (DP Sewa Wisata)` via `AccountingPostingService`.
  - **Invoice Pelunasan Sewa Wisata (70%)**: Penerbitan faktur tagihan pelunasan sisa kontrak 70% terkait nomor SPJ wisata dan pelanggan CRM ke akun `12101 Piutang Usaha Sewa Charter Bus Wisata` setelah armada tiba (status `COMPLETED`).
  - **Invoice Piutang Umum & Pelunasan (Receipts)**: Penerbitan invoice umum dan pencatatan kwitansi pelunasan piutang dengan alokasi otomatis ke saldo faktur invoice.
- **Integrasi Statistik KPI Header Dinamis Real-Time**:
  - 4 Kartu Metrik Header dengan desain Glassmorphism dan border aksen warna tematik: Total Piutang Belum Tertagih (Border rose), Titipan DP Sewa Wisata 24101 (Border indigo), Piutang Tertagih Pelunasan (Border emerald), dan Total Faktur Terbit (Border blue).
- **Pencarian Live Real-Time (Debounced 300ms) & Multi-Filter Terpadu**:
  - Implementasi *Debounced Search* (300ms) untuk nomor invoice (`INV/...`), nama pelanggan CRM, atau nomor bukti penerimaan (`RCT/...`) dengan tombol pembersih cepat (ikon X).
  - Multi-filter Status Invoice (`Semua Status`, `DRAFT`, `APPROVED`, `PARTIALLY_PAID`, `PAID`, `CANCELLED`).
  - Tombol **Reset Semua Filter** dinamis (`RotateCcw`) yang muncul otomatis saat filter atau pencarian aktif.
- **Paginasi Server-Side Lengkap di Kedua Tab**:
  - Tab 1 (Daftar Faktur Piutang Invoices): Selector baris per halaman (`10`, `20`, `50`, `100`), tombol navigasi halaman Sebelumnya/Berikutnya, dan informasi baris: *"Menampilkan X - Y dari Z faktur"*.
  - Tab 2 (Riwayat Penerimaan Pembayaran Receipts): Selector baris per halaman (`10`, `20`, `50`, `100`), tombol navigasi halaman Sebelumnya/Berikutnya, dan informasi baris: *"Menampilkan X - Y dari Z bukti penerimaan"*.
- **Zero Native Alerts (`ConfirmDialog` Integrasi Penuh)**:
  - Penambahan dialog konfirmasi persetujuan invoice AR (`variant="primary"`) sebelum mengubah status invoice menjadi `APPROVED`, lengkap dengan rincian nomor invoice, nama pelanggan, nominal rupiah, dan spinner `isLoading`.
- **Empty State Komprehensif per Tab**:
  - Tampilan kosong ramah pengguna pada Tab 1 (ikon `Receipt`) dan Tab 2 (ikon `CreditCard`) saat data belum tersedia atau kriteria pencarian menghasilkan 0 baris, lengkap dengan tombol reset filter.
- **Integrasi Penuh Seluruh Modal AR**:
  - `CreateDownPaymentModal`: Form penerimaan DP 30% charter sewa wisata terkait SPJ dan rekening bank tujuan.
  - `CreateCharterPelunasanModal`: Form penerbitan invoice pelunasan sisa 70% dengan kalkulasi sisa otomatis.
  - `CreateGeneralArInvoiceModal`: Form pembuatan invoice piutang umum multi-baris.
  - `CreateArReceiptModal`: Form kwitansi pelunasan piutang via transfer bank atau kas tunai dengan validasi sisa tagihan.
  - `ArInvoiceDetailModal`: Rincian invoice, relasi SPJ/pelanggan, baris pendapatan, dan riwayat penerimaan.
- **Backend Unit Testing Expansion & Verifikasi Kualitas Penuh**:
  - Penambahan 4 unit test baru pada `ArService` (`ar.service.spec.ts`, total 7 unit tests passed 100%) mencakup: persetujuan invoice DRAFT ke APPROVED, paginasi kueri `findAllInvoices`, paginasi kueri `findAllReceipts`, dan kalkulasi status kontrak `getCharterContractStatus`.
  - Seluruh 30 unit test suites backend (216 unit tests total) lulus 100%.
  - Backend NestJS build `yarn build` sukses 100%.
  - Frontend Vite React build `yarn build` sukses 100% (`✓ built in 1.09s`).

### 2026-11-06: Penyempurnaan Standar Produksi Halaman /ap-invoices (Utang Usaha AP & Tagihan Vendor) Completed
- **Tata Kelola Faktur Tagihan Vendor AP (Blueprint Bab 8.3, Skenario 1 & Skenario 3)**:
  - **Servis Makan Restoran Mitra**: Penagihan periodik konsumsi penumpang bus AKAP (RM Taman Selera, RM Kendil Mas, RM Raos Eco) berdasarkan kupon fisik makan vs manifes riil dengan proteksi mutlak **Anti-Double Billing** (SPJ yang sudah ditagihkan otomatis dicegah ditagihkan ulang).
  - **Faktur Bengkel & Derek Tol**: Penagihan perbaikan darurat armada di jalan (radiator bocor, penggantian ban/aki, derek tol) yang dialokasikan langsung ke aset bus (`vehicleId`) untuk analisis margin ritase bus.
  - **Kompensasi Agen & Beban Akrual Lainnya**: Tagihan komisi agen tiket, gaji staf kantor & garasi (`21201`), serta utilitas listrik/air/internet pool (`21202`).
  - **Pelunasan Utang Usaha (AP Payments)**: Pencatatan bukti bayar via Bank BCA korporat atau Kas Tunai Pool dengan alokasi otomatis ke saldo faktur dan pembaruan status `PARTIALLY_PAID` / `PAID`.
- **Integrasi Statistik KPI Header Dinamis Real-Time**:
  - 4 Kartu Metrik Header dengan desain Glassmorphism dan border aksen warna tematik: Total Tagihan Belum Dibayar (Border rose), Utang Servis Makan RM 21101 (Border amber), Utang Bengkel & Sparepart 21102 (Border indigo), dan Total Terbayar Bulan Ini (Border emerald).
- **Pencarian Live Real-Time (Debounced 300ms) & Multi-Filter Terpadu**:
  - Implementasi *Debounced Search* (300ms) untuk nomor tagihan internal (`BILL/...`), nomor fisik faktur vendor, atau nama rekanan dengan tombol pembersih cepat (ikon X).
  - Multi-filter Tipe Vendor (`Semua Tipe`, `Restoran Mitra`, `Bengkel & Suku Cadang`, `Agen Penjualan Tiket`, `Lainnya/Umum`).
  - Multi-filter Status Tagihan (`Semua Status`, `DRAFT`, `APPROVED`, `PARTIALLY_PAID`, `PAID`, `CANCELLED`).
  - Tombol **Reset Semua Filter** dinamis (`RotateCcw`) yang muncul otomatis saat filter atau pencarian aktif.
- **Paginasi Server-Side Lengkap di Kedua Tab**:
  - Tab 1 (Daftar Tagihan Invoices): Selector baris per halaman (`10`, `20`, `50`, `100`), tombol navigasi halaman Sebelumnya/Berikutnya, dan informasi baris: *"Menampilkan X - Y dari Z faktur"*.
  - Tab 2 (Riwayat Pembayaran Payments): Selector baris per halaman (`10`, `20`, `50`, `100`), tombol navigasi halaman Sebelumnya/Berikutnya, dan informasi baris: *"Menampilkan X - Y dari Z pembayaran"*.
- **Zero Native Alerts (`ConfirmDialog` Integrasi Penuh)**:
  - Eliminasi total `window.prompt()` pada pembatalan tagihan AP dengan modal `ConfirmDialog` terstandar (`variant="danger"`) yang dilengkapi input prompt alasan pembatalan wajib dan status spinner `isLoading` (memicu jurnal pembalik/reversal otomatis di GL).
  - Penambahan dialog konfirmasi persetujuan tagihan AP (`variant="primary"`) sebelum memposting jurnal utang usaha ke Buku Besar GL (`AccountingPostingService`).
- **Empty State Komprehensif per Tab**:
  - Tampilan kosong ramah pengguna pada Tab 1 (ikon `Receipt`) dan Tab 2 (ikon `CreditCard`) saat data belum tersedia atau kriteria pencarian menghasilkan 0 baris, lengkap dengan tombol reset filter.
- **Integrasi Penuh Seluruh Modal AP**:
  - `CreateRestaurantBillModal`: Penarikan SPJ unbilled, audit kupon makan vs manifes, catatan selisih, dan kalkulasi tagihan otomatis.
  - `CreateGeneralApBillModal`: Smart preset templates (Gaji, Utilitas, Bengkel, Pajak/KIR/Asuransi, Sewa) dengan akun utang & beban terkonfigurasi.
  - `PayApInvoiceModal`: Pembayaran parsial/lunas via Bank Transfer atau Kas Tunai dengan validasi sisa tagihan.
  - `ApInvoiceDetailModal`: Rincian line items, aset armada tertaut, riwayat pembayaran, serta aksi setujui/batalkan tagihan.
- **Backend Unit Testing Expansion & Verifikasi Kualitas Penuh**:
  - Penambahan 4 unit test baru pada `ApService` (`ap.service.spec.ts`, total 8 unit tests passed 100%) mencakup: pembatalan tagihan DRAFT/APPROVED dengan alasan, penolakan pembatalan faktur terbayar, paginasi kueri `findAllInvoices`, dan paginasi kueri `findAllPayments`.
  - Seluruh 30 unit test suites backend (212 unit tests total) lulus 100%.
  - Backend NestJS build `yarn build` sukses 100%.
  - Frontend Vite React build `yarn build` sukses 100% (`✓ built in 2.18s`).

### 2026-11-06: Penyempurnaan Standar Produksi Halaman /treasury (Mutasi Kas, Rekening Bank, & Approval Desk) Completed
- **Tiga Fungsi Perbankan & Likuiditas Terpadu**:
  - **Tab 1: Rekening Koran Digital (*Bank Statement*)**: Visualisasi kartu rekening induk penerimaan (inflow), rekening operasional armada (outflow UJ & AP), dan kas fisik pool dengan buku kas/bank real-time, filter tanggal preset (*Bulan Ini*, *Bulan Lalu*, *30 Hari*, *Tahun Ini*), filter arah aliran dana (Inflow vs Outflow), filter tipe dokumen, pencarian nomor jurnal `JV/...`, dan cetak rekening koran A4 resmi.
  - **Tab 2: Riwayat Pemindahan Dana (*Fund Transfers*)**: Pencatatan mutasi saldo dropping dana antar rekening korporat dengan format dokumen `TRF/YYMM/XXXX`.
  - **Tab 3: Meja Persetujuan (*Approval Desk*)**: Antrean review permohonan dropping dana berdokumen resmi dengan pemisahan wewenang Maker-Checker yang ketat (`actions?.approve`).
- **Integrasi Statistik KPI Header Dinamis Real-Time**:
  - 4 Kartu Metrik Header dengan desain Glassmorphism dan border aksen warna tematik: Total Likuiditas Kas & Bank (Border hijau emerald), Rekening Induk Penerimaan (Border biru), Rekening Operasional Armada (Border ungu), dan Antrean Persetujuan Dropping (Border kuning amber).
- **Pencarian Live Real-Time (Debounced 300ms) & Multi-Filter Terpadu di Tab Riwayat Mutasi**:
  - Penambahan input live search debounced (300ms) untuk nomor transfer `TRF/...` dan keperluan dropping dana lengkap dengan tombol pembersih cepat (ikon X).
  - Multi-filter Status Dokumen (`Semua Status`, `Menunggu Approval`, `Disetujui`, `Ditolak`).
  - Multi-filter Tipe Mutasi (`Semua Tipe`, `Induk → Ops`, `Antar Ops`, `Setor Kas Pool → Induk`, `Tarik Tunai Bank → Pool`).
  - Tombol **Reset Semua Filter** dinamis (`RotateCcw`) yang muncul otomatis saat filter atau pencarian aktif.
- **Paginasi Tabel Lengkap pada Tab Riwayat Mutasi**:
  - Penambahan kontrol paginasi tabel lengkap: pemilih limit `10`, `20`, `50`, `100` baris per halaman, tombol navigasi Sebelumnya/Berikutnya, dan informasi baris: *"Menampilkan X - Y dari Z mutasi transfer"*.
- **Zero Native Alerts (`ConfirmDialog` Integrasi Penuh)**:
  - Dialog persetujuan transfer dana terposting otomatis ke GL via `AccountingPostingService` menggunakan `ConfirmDialog` (`variant="primary"`) dengan status spinner `isLoading`.
  - Dialog penolakan transfer dana dengan input prompt alasan penolakan wajib menggunakan `ConfirmDialog` (`variant="danger"`) dengan status spinner `isLoading`.
- **Empty State Komprehensif**:
  - Tampilan kosong ramah pengguna pada Tab 2 (ikon `ArrowRightLeft`) dan Tab 3 (ikon `CheckCircle2`) saat tidak ada antrean atau data yang cocok dengan kriteria filter.
- **Backend Unit Testing Baru untuk FundTransfersService**:
  - Menulis test suite komprehensif baru `fund-transfers.service.spec.ts` (11 unit tests passed 100%) mencakup: validasi pembuatan transfer antar-bank/kas, penolakan nominal <= 0, penomoran dokumen `TRF/...`, kueri filter & pencarian, pengambilan detail, eksekusi persetujuan atasan dengan transaksi atomik dan posting jurnal GL, serta penolakan transfer dengan alasan wajib.
  - Seluruh 30 unit test suites backend (208 unit tests total) lulus 100%.
  - Backend NestJS build `yarn build` sukses 100%.
  - Frontend Vite React build `yarn build` sukses 100% (`✓ built in 2.03s`).

### 2026-11-06: Penyempurnaan Standar Produksi Halaman /petty-cash (Kas Kecil Pool & Garasi) Completed
- **Tata Kelola Beban Non-SPJ Garasi Pool (Blueprint Addendum v1.14 & v1.15)**:
  - Isolasi tegas beban operasional taktis pool/garasi non-SPJ: Uang makan standby driver di garasi (`53105`), insentif langsir armada ke bengkel/karoseri (`53106`), pengadaan snack & ameniti kabin onboard (`52104`), cuci bus & ATK pool (`57102`), upah lembur mekanik servis malam (`57107`), dan sparepart darurat (`55102`).
  - Mencegah distorsi rasio ritase bus dengan melarang pembebanan pos non-SPJ ini ke lembar SPJ perjalanan kru.
- **Integrasi Statistik KPI Header Dinamis Real-Time**:
  - 4 Kartu Metrik Header dengan desain Glassmorphism dan border aksen warna tematik: Sisa Saldo Kas Kecil (Border hijau emerald), Pengeluaran Bulan Ini (Border merah mawar), Menunggu Verifikasi Akuntan (Border kuning amber), dan Aktivitas Transaksi Hari Ini (Border biru).
- **Pencarian Live Real-Time (Debounced 300ms) & Multi-Filter Terpadu**:
  - Implementasi *Debounced Search* (300ms) untuk nomor transaksi (`BKK-KAS/...`, `BKM-KAS/...`), nama penerima/supir, toko, uraian, dan nomor nota dengan tombol pembersih cepat (ikon X).
  - Filter Rekening Kas, Kategori Pengeluaran (8 kategori akun COA), dan Status Verifikasi (`SUBMITTED`, `VERIFIED`, `REJECTED`).
  - Tombol **Reset Semua Filter** dinamis (`RotateCcw`) yang muncul otomatis saat filter atau pencarian aktif.
- **Paginasi Tabel Lengkap**:
  - Paginasi tabel lengkap dengan pemilih limit `10`, `20`, `50`, `100` baris per halaman, navigasi halaman Sebelumnya/Berikutnya, dan informasi baris: *"Menampilkan X - Y dari Z transaksi"*.
- **Zero Native Alerts (`ConfirmDialog` Integrasi Penuh)**:
  - Menggantikan `window.confirm()` pada aksi hapus transaksi kas kecil dan aksi verifikasi kilat baris tabel dengan modal dialog `ConfirmDialog` terstandar (`variant="danger"` & `variant="primary"`) lengkap dengan indikator spinner `isLoading`.
- **Empty State Komprehensif**:
  - Tampilan kosong ramah pengguna pada tabel transaksi saat filter menghasilkan 0 baris, lengkap dengan ikon `Receipt`, deskripsi solutif, dan tombol aksi reset filter.
- **Integrasi Penuh Modal Kas Kecil**:
  - `CreatePettyCashModal`: 8 tombol preset cepat SOP akuntansi bus, selector armada bus, format rupiah live, dan opsi langsung posting GL oleh Akuntan.
  - `ReplenishPettyCashModal`: Form pencairan pengisian kembali kas kecil (BKM) dari Bank BCA Operasional atau Kas Induk.
  - `PettyCashDetailModal`: Pratinjau jurnal GL terposting, tanda tangan otorisasi (Penerima, Kasir Pool, Akuntan), tombol verifikasi & tolak bon, serta cetak voucher fisik siap print.
- **Backend Unit Testing Expansion & Verifikasi Kualitas Penuh**:
  - Penambahan unit test untuk `getTransactions` dan `deleteTransaction` (soft-delete & proteksi penolakan penghapusan status VERIFIED) pada `PettyCashService` (`petty-cash.service.spec.ts`, total 11 unit tests passed 100%).
  - Seluruh 29 unit test suites backend (197 tests total) lulus 100%.
  - Backend NestJS build `yarn build` sukses 100%.
  - Frontend Vite React build `yarn build` sukses 100% (`✓ built in 2.08s`).

### 2026-11-06: Penyempurnaan Standar Produksi Halaman /cashier (Meja Kasir Pool & Rekonsiliasi Kas Kru) Completed
- **Kepatuhan Penuh Prinsip Dua Kantong Kas Kru (Anti-Netting — Blueprint Bab 7 & Skenario 4)**:
  - Meja Kasir Pool secara ketat mengisolasi **Kantong 1 (Uang Jalan)** dari **Kantong 2 (Setoran Kas Penumpang/Kargo)** untuk mencegah pencampuran dan pemotongan sepihak (*netting*).
  - Kasir menerima kas fisik bruto 100% dan menerbitkan voucher fisik resmi Bukti Kas Masuk (BKM) dan Bukti Kas Keluar (BKK) bernomor urut terpusat.
- **Integrasi Statistik KPI Header Dinamis Real-Time**:
  - 4 Kartu Metrik Header dengan desain Glassmorphism dan border aksen warna tematik: SPJ Siap Rekonsiliasi (Border biru), Temuan Selisih FM Hub (Border merah mawar), Settlement Terverifikasi (Border hijau emerald), dan Kas Fisik Masuk BKM (Border kuning amber).
- **Pencarian Live Real-Time (Debounced 300ms) & Multi-Filter Terpadu**:
  - Implementasi *Debounced Search* (300ms) untuk nomor SPJ, nomor settlement, atau plat armada bus dengan tombol pembersih cepat (ikon X) untuk mengeliminasi *excessive parallel API calls*.
  - Tombol **Reset Pencarian** dinamis (`RotateCcw`) yang muncul otomatis saat filter atau pencarian aktif.
- **Paginasi Server-Side Lengkap di Seluruh Tab**:
  - Tab 1 (SPJ Siap Rekonsiliasi Pool), Tab 2 (Riwayat Dokumen Settlement), dan Tab 3 (Pusat Investigasi Selisih FM Hub) masing-masing dilengkapi kontrol paginasi server-side lengkap (`page`, pemilih limit `10`, `20`, `50`, `100` baris per halaman, `total`, `totalPages`).
  - Navigasi tombol Halaman Sebelumnya/Berikutnya dan informasi baris: *"Menampilkan X - Y dari Z item"*.
- **Zero Native Alerts (`ConfirmDialog` Integrasi Penuh)**:
  - Aksi *Unblock Tutup Buku Bulanan* (posting selisih kasir ke akun penampung neraca `11999 Selisih Kas Operasional Sementara`) menggunakan modal dialog `ConfirmDialog` terstandar (`variant="warning"`) dengan status `isLoading` spinner.
- **Empty State Komprehensif per Tab**:
  - Tampilan kosong ramah pengguna pada Tab 1 (ikon `Bus`), Tab 2 (ikon `CheckCircle2`), dan Tab 3 (ikon `Scale`), lengkap dengan pesan edukatif dan tombol reset pencarian.
- **Integrasi Penuh Seluruh Modal Meja Kasir**:
  - `CashierSettlementModal`: Rekonsiliasi fisik Dua Kantong Kas Kru (Anti-Netting), selector akun kas tujuan (Kas Pool Ciputat), simulasi kompensasi kru, mode musyawarah kru (Lapis 1), dan eskalasi ke Manajer Keuangan (Lapis 2).
  - `DiscrepancyResolutionModal`: Putusan mutlak Finance Manager atas temuan selisih kas (Skenario 4: Beban Dispensasi Operasional `58101` vs Piutang Klaim Gaji Kru `12901`) disertai catatan telematika GPS.
  - `CashReceiptVoucherModal`: Format cetak cetakan voucher fisik BKM / BKK resmi lengkap dengan identitas perusahaan (*SS Travelink Official*), rincian dua kantong kas, dan tanda tangan kasir/kru.
  - `CreateDiscrepancyModal`: Form pencatatan temuan selisih kas fisik jalur sistemik Lapis 2.
- **Backend Unit Testing Expansion & Verifikasi Kualitas Penuh**:
  - Penambahan unit test untuk paginasi `getPendingSpjs` dan `getSettlements` pada `CashierSettlementService` (`cashier-settlement.service.spec.ts`).
  - Penambahan unit test untuk paginasi dan filter `getDiscrepancies` pada `CashierDiscrepancyService` (`cashier-discrepancy.service.spec.ts`).
  - Seluruh 29 unit test suites backend (194 tests total) lulus 100%.
  - Backend NestJS build `yarn build` sukses 100%.
  - Frontend Vite React build `yarn build` sukses 100% (`✓ built in 1.98s`).

### 2026-11-06: Penyempurnaan Standar Produksi Halaman /spjs (Surat Perintah Jalan Operasional & Finansial) Completed
- **Kepatuhan Penuh Status Ganda Independen SPJ (Blueprint Bab 8.2 & Addendum v1.10)**:
  - Pemisahan independen antara *Status Operasional* (`DRAFT`, `ISSUED`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`) dan *Status Finansial* (`PENDING_SETTLEMENT`, `UNDER_REVIEW`, `DISCREPANCY`, `SETTLED`).
  - Armada yang telah tiba di pool (`COMPLETED`) otomatis bertransisi ke status finansial `UNDER_REVIEW` untuk memulai rekonsiliasi kasir pool di Meja Kasir (`/cashier`).
- **Integrasi Statistik KPI Header Dinamis Real-Time**:
  - 4 Kartu Metrik Header dengan styling Glassmorphism dan border aksen warna tematik: Aktif di Rute (Armada `IN_PROGRESS` di jalan), Siap Berangkat (SPJ `ISSUED`), Menunggu Kasir (Armada tiba `UNDER_REVIEW`), dan Finansial Selesai (Rekonsiliasi `SETTLED`).
- **Pencarian Live Real-Time (Debounced 300ms) & Multi-Filter Terpadu**:
  - Implementasi *Debounced Search* (300ms) untuk nomor SPJ (`SPJ/AKP/...` / `SPJ/WIS/...`), nomor lambung bus, atau nopol dengan tombol pembersih cepat (ikon X).
  - Filter Jenis Layanan (`Semua Layanan`, `AKAP Reguler`, `Sewa Wisata`, `Shuttle`).
  - Filter Status Operasional (`Semua Status Ops`, `DRAFT`, `ISSUED`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`).
  - Filter Status Finansial (`Semua Status Fin`, `PENDING_SETTLEMENT`, `UNDER_REVIEW`, `DISCREPANCY`, `SETTLED`).
  - Filter Rentang Tanggal Terbit dengan preset cepat (*Hari Ini*, *Bulan Ini*, *Reset Tanggal*).
  - Tombol **Reset Semua Filter** dinamis (`RotateCcw`) yang muncul otomatis saat filter atau pencarian aktif.
- **Paginasi Server-Side Lengkap**:
  - Penambahan kontrol paginasi server-side lengkap (`page`, pemilih limit `10`, `20`, `50`, `100` baris per halaman, `total`, `totalPages`).
  - Navigasi tombol Halaman Sebelumnya/Berikutnya dan informasi baris: *"Menampilkan X - Y dari Z dokumen SPJ"*.
- **Zero Native Alerts & Proteksi Konfirmasi Aksi**:
  - Aksi *Berangkatkan Bus* (`handleStart`) dan *Konfirmasi Tiba Pool* (`handleComplete`) menggunakan modal `ConfirmDialog` dengan status `isLoading` spinner untuk mencegah eksekusi ganda.
- **Empty State Komprehensif**:
  - Tampilan kosong ramah pengguna pada tabel SPJ saat filter pencarian menghasilkan 0 baris, lengkap dengan ikon `FileText`, deskripsi informatif, dan tombol aksi reset filter.
- **Integrasi Penuh Modal Operasional Lapangan**:
  - `SpjDetailModal`: Rincian segmen leg perjalanan, manifes penumpang, servis makan RM mitra, dan kartu snapshot tarif hak kru (Makan, Premi, Bonus Full Seat).
  - `SpjFinanceModal`: Amplop Uang Jalan (UJ), nota BBM solar & tol, deklarasi penerimaan kas kru (Anti-Netting), dan komisi kargo 20%.
  - `ReplaceCrewModal`: Pergantian supir sakit mid-trip di kota transit (Skenario 1 Poin 7).
  - `EmergencyReplaceBusModal`: Penanganan insiden breakdown armada di tol dengan estafet UJ rollover dan penautan `parent_spj_id` (Skenario 3).
- **Backend Unit Testing Expansion & Verifikasi Kualitas Penuh**:
  - Penambahan test case untuk `findAll` dan `updateLeg` pada `SpjService` (`spj.service.spec.ts`, total 11 unit tests passed 100%).
  - Seluruh 29 unit test suites backend (191 tests total) lulus 100%.
  - Backend NestJS build `yarn build` sukses 100%.
  - Frontend Vite React build `yarn build` sukses 100% (`✓ built in 2.14s`).

### 2026-11-06: Penyempurnaan Standar Produksi Halaman /schedules (Perencanaan Jadwal & Plotting Armada) Completed
- **Integrasi Statistik KPI Header Dinamis Real-Time**:
  - 4 Kartu Metrik Header dengan indikator warna tematik dan skeleton loader (`MetricCardGridSkeleton`): Total Jadwal Aktif & Terencana (`CONFIRMED` / `IN_PROGRESS`), Dinas AKAP Reguler (Trayek Tangerang - Yogya PP), Sewa Wisata / Charter (Kontrak rombongan), dan Siap Rilis SPJ (Jadwal `CONFIRMED` belum rilis SPJ).
- **Pencarian Live Real-Time (Debounced 300ms) & Multi-Filter Terpadu**:
  - Implementasi *Debounced Search* (300ms) untuk nomor jadwal (`SCH/AKP/...`), rute, nama pemesan wisata, dan kode lambung armada bus dengan tombol pembersih cepat (ikon X).
  - Filter Jenis Layanan (`Semua Layanan`, `AKAP Reguler`, `Sewa Wisata`, `Shuttle`).
  - Filter Status Jadwal (`Semua Status`, `DRAFT`, `CONFIRMED`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`).
  - Filter Rentang Tanggal Keberangkatan dengan tombol preset cepat (*Hari Ini*, *Bulan Ini*, *Reset Tanggal*).
  - Tombol **Reset Semua Filter** dinamis (`RotateCcw`) yang muncul otomatis saat filter atau pencarian aktif.
- **Paginasi Server-Side Lengkap pada Tab Daftar Jadwal (Tabel)**:
  - Kontrol paginasi server-side lengkap (`page`, pemilih limit `10`, `20`, `50`, `100` baris/halaman, `total`, `totalPages`).
  - Navigasi tombol Halaman Sebelumnya/Berikutnya dan informasi status: *"Menampilkan X - Y dari Z jadwal dinas"*.
- **Zero Native Alerts (`ConfirmDialog` Integrasi Penuh)**:
  - Seluruh konfirmasi aksi (Kunci Jadwal, Batalkan Jadwal dengan input alasan wajib, dan Hapus Draf) menggunakan `ConfirmDialog` dengan status `isLoading` spinner untuk mencegah double execution.
- **Empty State Komprehensif**:
  - Tampilan kosong ramah pengguna pada Tab Tabel saat filter pencarian menghasilkan 0 baris, lengkap dengan ikon `Calendar`, deskripsi solutif, dan tombol aksi (Reset Filter / Booking Jadwal Baru).
- **Validasi Anti-Bentrok & Jeda Istirahat (Buffer Rest Time 3 Jam) Terverifikasi**:
  - Validasi ketat overlap jadwal armada dan personel kru serta alert buffer time 180 menit sesuai Blueprint Addendum v1.16.
- **Backend Unit Testing Expansion & Verifikasi Kualitas Penuh**:
  - Penambahan unit test suite untuk `findAll` dan `delete` pada `TripSchedulesService` (`trip-schedules.service.spec.ts`, total 11 unit tests passed 100%).
  - Seluruh 29 unit test suites backend (189 tests total) lulus 100%.
  - Backend NestJS build `yarn build` sukses 100%.
  - Frontend Vite React build `yarn build` sukses 100% (`✓ built in 2.03s`).

### 2026-11-04: Penyempurnaan Standar Produksi Halaman /customers (Database Pelanggan & CRM Prospek Sewa Wisata) Completed
- **Zero Native Alerts (`ConfirmDialog` Integrasi Penuh)**:
  - Menggantikan dialog native `window.confirm()` dengan komponen modal dialog terstandar `ConfirmDialog` (`variant="danger"`).
  - Dialog penghapusan pelanggan mengonfirmasi nama instansi/PIC dan kode unik (`CUST-XXXX`) serta memberikan peringatan bahwa tindakan tidak dapat dibatalkan.
- **Pencarian Live Real-Time (Debounced 300ms) & Multi-Filter Terpadu**:
  - Implementasi *Debounced Search* (300ms) untuk nama instansi/perusahaan, nama PIC, nomor WhatsApp, dan kota domisili dengan tombol pembersih cepat (ikon X) guna memangkas *excessive network requests*.
  - Multi-filter Segmen Pelanggan (`Semua Segmen`, `🏢 Korporat / Pabrik`, `🎓 Sekolah / Kampus`, `🚴 Komunitas / EO`, `🏛️ Instansi Pemerintah`, `👤 Pribadi / Keluarga`).
  - Multi-filter Tier Prioritas Pelanggan (`Semua Tier`, `💎 Platinum`, `🥇 Gold`, `🥈 Silver`, `🥉 Bronze`).
  - Multi-filter Status Keaktifan Pelanggan (`Semua Status`, `Hanya Aktif`, `Non-Aktif`).
  - Tombol **Reset Semua Filter** dinamis (`RotateCcw`) yang muncul otomatis saat salah satu parameter filter atau pencarian aktif.
- **Paginasi Server-Side Lengkap**:
  - Kontrol paginasi server-side lengkap (`page`, `limit` dengan opsi 10, 25, 50, 100 baris per halaman, `total`, `totalPages`).
  - Navigasi tombol Halaman Sebelumnya/Berikutnya dan informasi baris: *"Menampilkan X - Y dari Z pelanggan"*.
- **Statistik KPI Header Dinamis Real-Time**:
  - 4 Kartu Metrik Header dengan aksen warna border dinamis: Total Database Pelanggan & Klien Aktif, Segmen Korporat / Pabrik Industri, Segmen Sekolah & Kampus (Study Tour), dan Pelanggan VIP Platinum & Gold (Prioritas Repeat Order).
- **Aksi Cepat & Salin Kontak (Quick Copy & Direct WhatsApp)**:
  - Tombol salin satu sentuhan (Quick Copy) untuk nomor WhatsApp, email faktur, dan alamat penjemputan armada dengan konfirmasi toast Sonner.
  - Tautan WhatsApp langsung terformat `wa.me/62...` di tabel dan modal detail untuk kecepatan respon tim sales pariwisata.
- **Overhaul Modal Form Pendaftaran Pelanggan (`CustomerModal`)**:
  - Pelebaran modal menjadi `sm:max-w-2xl` (`max-h-[90vh] overflow-y-auto`) dengan tata letak form 2-kolom yang nyaman.
  - Auto-uppercase pada kode pelanggan (`CUST-XXXX`).
  - Penambahan field **Status Keaktifan** (`isActive`: *Aktif Operasional* vs *Non-Aktif*).
  - Indikator status simpan dengan `Loader2` spinner.
- **Overhaul Modal Detail Pelanggan (`CustomerDetailModal`)**:
  - Tampilan Glassmorphism kontras tinggi, ringkasan frekuensi sewa & histori trip, salin kontak instan, serta banner kesiapan integrasi jadwal dinas & kontrak SPJ pariwisata (/schedules & /spjs).
- **DTO Backend Transformation & Backend Unit Test Expansion**:
  - Penambahan decorator `@Transform` pada query filter `isActive` di `CustomerQueryFilterDto` backend agar kebal terhadap konversi string `"true"`/`"false"` dari query URL browser.
  - Penambahan unit test untuk `update` dan `remove` pada `CustomersService` di backend (`customers.service.spec.ts`).
- **Verifikasi Kualitas Penuh**:
  - Seluruh 29 backend test suites (186 unit tests total) lulus 100%.
  - Backend build `yarn build` sukses 100%.
  - Frontend build `yarn build` sukses 100% (`✓ built in 2.17s`).

### 2026-11-04: Penyempurnaan Standar Produksi Halaman /fiscal-periods (Tahun & Periode Fiskal Bulanan) Completed
- **Integrasi Statistik KPI Header Dinamis Real-Time**:
  - 4 Kartu Metrik Header kini menyajikan data riil kalender akuntansi: Tahun Fiskal Aktif (misal: `2026`, status `Tahun OPEN`), Total Periode Terbuka (`OPEN` — aktif menerima posting jurnal GL), Total Periode Ditutup (`CLOSED` — terkunci rapat dari posting transaksi), dan Total Periode Dalam Pengawasan Audit (`CLOSING` atau `REOPENED`).
- **Pencarian Live Real-Time (Debounced 300ms) & Multi-Filter Terpadu**:
  - Implementasi *Debounced Search* (300ms) untuk nama bulan/periode (misal: "Januari", "Juni") dan kode periode (`P-01`, `P-12`), lengkap dengan tombol pembersih cepat (ikon X).
  - Filter Status Periode (`Semua Status`, `Hanya OPEN`, `Hanya CLOSING`, `Hanya CLOSED`, `Hanya REOPENED`).
  - Tombol **Reset Semua Filter** dinamis (`RotateCcw`) yang muncul otomatis saat filter atau pencarian aktif.
- **SOP Banner Pengendalian Fiskal & Pintasan ke /period-closing**:
  - Banner edukatif tata kelola fiskal PT SS Travelink Official (Blueprint Bab 8.4): Menegaskan bahwa posting jurnal GL dari modul SPJ, Kasir, AP/AR otomatis ditolak pada periode berstatus `CLOSED`.
  - Tombol aksi langsung terhubung ke **Meja Tutup Buku Bulanan (`/period-closing`)** untuk menjalankan audit 6-point checklist sebelum mengunci periode.
- **Overhaul Modal Form Kalender Fiskal (`FiscalYearModal` & `UpdateStatusModal`)**:
  - `FiscalYearModal`: Pelebaran modal menjadi `sm:max-w-xl` dengan ikon tematik `CalendarRange`, validasi tahun kalender (2020 - 2100), auto-generate rentang tanggal, dan indikator spinner `Loader2`.
  - `UpdateStatusModal`: Pelebaran modal menjadi `sm:max-w-xl`, kotak peringatan interaktif penolakan posting jurnal saat memilih `CLOSED`, kewajiban input alasan bisnis saat memilih `REOPENED` untuk rekam jejak audit, dan indikator spinner `Loader2`.
- **Empty State Komprehensif**:
  - State kosong ramah pengguna pada tabel periode bulanan saat filter pencarian menghasilkan 0 baris, lengkap dengan ikon `CalendarRange` dan tombol reset filter.
- **Backend Unit Testing Baru & Verifikasi Kualitas Penuh**:
  - Menulis test suite komprehensif baru `fiscal-periods.service.spec.ts` (10 unit tests) mencakup auto-generate 12 bulan (termasuk tahun kabisat), pencegahan duplikasi tahun (`ConflictException`), sorting periode, audit update status `CLOSED`/`REOPENED`, dan validasi pembatasan posting jurnal pada tanggal transaksi tertentu via `findOpenPeriodForDate` (100% PASS).
  - Seluruh 29 unit test suites backend (184 tests total) lulus 100%.
  - Backend build `yarn build` sukses 100%.
  - Frontend build `yarn build` sukses 100% (`✓ built in 2.31s`).

### 2026-11-04: Penyempurnaan Standar Produksi Halaman /organization (Struktur Organisasi & Dimensi) Completed
- **Zero Native Alerts (`ConfirmDialog` Integrasi Penuh)**:
  - Menggantikan seluruh `window.confirm()` bawaan browser pada penghapusan Unit Bisnis, Cost Center, dan Profit Center dengan modal dialog `ConfirmDialog` terstandar (`variant="danger"`).
  - Dialog mengonfirmasi nama entitas serta kode unik secara transparan sebelum aksi penghapusan dieksekusi.
- **Pencarian Live Real-Time (Debounced 300ms) & Multi-Filter Terpadu**:
  - Tab 2 (Unit Bisnis): Implementasi *Debounced Search* (300ms) untuk kode unit bisnis, nama unit, dan deskripsi dengan tombol pembersih cepat (ikon X).
  - Tab 3 (Cost Centers): *Debounced Search* (300ms) untuk kode CC, nama CC, dan filter dropdown hierarki induk (`Semua Tingkatan`, `Pusat / Tanpa Induk`, atau sub dari CC tertentu).
  - Tab 4 (Profit Centers): *Debounced Search* (300ms) untuk kode PC, nama PC, dan filter dropdown penautan Unit Bisnis terkait (`Semua Unit Bisnis` vs unit tertentu).
  - Tombol **Reset Semua Filter** dinamis (`RotateCcw`) pada masing-masing tab yang muncul otomatis saat kriteria pencarian/filter aktif.
- **Statistik KPI Header Dinamis Real-Time**:
  - 4 Kartu Metrik Header kini menyajikan ringkasan riil struktur korporat: Entitas Perusahaan Resmi (`PT SS Travelink Official`, kode `SST`), Total Lini Unit Bisnis (AKAP, Wisata, Shuttle), Total Pusat Biaya Cost Center (Pool, Garasi, HQ, Ops AKAP, Ops Wisata), dan Total Pusat Laba Profit Center.
- **Penyempurnaan Profil Entitas Perusahaan (Tab 1)**:
  - Form profil perusahaan dirapikan dengan ikon tematik (`Building`, `Coins`, `Clock`, `Phone`, `Mail`, `MapPin`, `Globe`), indikator loading spinner `Loader2` saat proses simpan, dan sinkronisasi otomatis ke `useAuth().setCompany`.
- **Overhaul Modal Form Dimensi Organisasi (`BusinessUnitModal`, `CostCenterModal`, `ProfitCenterModal`)**:
  - Pelebaran seluruh modal menjadi `sm:max-w-xl` (`max-w-2xl`) dengan deskripsi bantuan dan penataan form ergonomis.
  - Auto-uppercase pada seluruh input kode (`code.toUpperCase()`).
  - Indikator spinner `Loader2` saat proses penyimpanan berlangsung.
- **Empty State Komprehensif**:
  - State kosong ramah pengguna pada Tab Unit Bisnis, Tab Cost Center, dan Tab Profit Center saat tidak ada data yang cocok dengan kriteria filter, lengkap dengan ikon ilustrasi tematik dan tombol aksi cepat.
- **Backend Unit Testing Baru & Verifikasi Kualitas Penuh**:
  - Menulis test suite komprehensif baru `organization.service.spec.ts` (14 unit tests) mencakup Company Profile, Business Units, Cost Centers, dan Profit Centers (100% PASS).
  - Seluruh 28 unit test suites backend (174 tests total) lulus 100%.
  - Backend build `yarn build` sukses 100%.
  - Frontend build `yarn build` sukses 100% (`✓ built in 2.16s`).

### 2026-11-04: Penyempurnaan Standar Produksi Halaman /partners (Restoran Mitra & Korlap Lapangan) Completed
- **Zero Native Alerts (`ConfirmDialog` Integrasi Penuh)**:
  - Menggantikan seluruh `window.confirm()` bawaan browser pada aksi hapus rumah makan mitra dan hapus aturan fee korlap dengan `ConfirmDialog` terstandar (`variant="danger"`).
  - Dialog mengonfirmasi nama RM, kode RM, atau zona wilayah korlap sebelum penghapusan data dieksekusi.
- **Pencarian Live Real-Time (Debounced 300ms) & Multi-Filter Terpadu**:
  - Tab 1 (Rumah Makan): Implementasi *Debounced Search* (300ms) untuk nama RM, kota, lokasi rest area, atau nama PIC dengan tombol reset X instan.
  - Filter Kota Lokasi RM (`Semua Kota`, `Subang`, `Gringsing`, `Batang`).
  - Filter Mekanisme Pembayaran (`Semua Pembayaran`, `Tagihan AP Bulanan`, `Tunai Kru / UJ SPJ`).
  - Filter Status Keaktifan pada kedua tab (`Semua Status`, `Hanya Aktif`, `Non-Aktif`).
  - Tab 2 (Koordinator Lapangan): Filter Zonasi Wilayah (`Semua Zona`, `Zona WEST`, `Zona EAST`).
  - Tombol **Reset Semua Filter** dinamis (`RotateCcw`) pada masing-masing tab yang muncul otomatis saat filter atau pencarian aktif.
- **Statistik KPI Header Dinamis Real-Time**:
  - 4 Kartu Metrik Header kini menghitung data riil: Total Rumah Makan Mitra & RM Aktif, Rata-Rata Tarif Kupon Makan per Pax dinamis, Fee Korlap Wilayah Barat (Ciputat), dan Fee Korlap Wilayah Timur (Yogya).
- **Overhaul Modal Form Rumah Makan (`RestaurantModal`)**:
  - Pelebaran modal menjadi `sm:max-w-xl` (`max-w-2xl`) dengan layout ergonomis dan ikon tematik `Utensils`.
  - Auto-uppercase pada kode RM dan kota.
  - Live formatted Rupiah preview di samping input tarif kupon makan per pax.
  - Penambahan field **Status Operasional** (`isActive`: *Aktif Operasional* vs *Non-Aktif*).
  - Indikator spinner `Loader2` saat proses penyimpanan berlangsung.
- **Overhaul Modal Form Fee Korlap (`CoordinatorFeeModal`)**:
  - Pelebaran modal menjadi `sm:max-w-xl` dengan ikon tematik `UserCheck`.
  - Live formatted Rupiah preview di samping input fee jasa korlap per pax.
  - Penambahan field **Status Aturan** (`isActive`: *Aktif Berlaku* vs *Non-Aktif*).
  - Indikator spinner `Loader2` saat proses penyimpanan berlangsung.
- **Penyempurnaan Simulator Beban Kupon & Fee Korlap (Tab 3)**:
  - Preset Pax cepat (12, 24, 32, 48 Pax) untuk kemudahan pengujian kalkulasi biaya servis makan dan fee korlap.
  - Kartu hasil kalkulasi kontras tinggi dengan format Rupiah tebal, rincian kupon, dan badge penanda akun pembukuan akuntansi (`21101 Utang Usaha AP` vs `13101 Kasir / UJ Kru SPJ`).
  - Empty State ramah pengguna pada Tab Rumah Makan dan Tab Koordinator Lapangan dengan ilustrasi bertema dan tombol call-to-action.
- **Verifikasi Kualitas Penuh**:
  - Backend unit test `partners.service.spec.ts` lulus 100% (5 tests passed).
  - Backend build `yarn build` sukses 100%.
  - Frontend build `yarn build` sukses 100% (`✓ built in 2.11s`).

### 2026-11-04: Penyempurnaan Standar Produksi Halaman /agents (Mitra Agen & Aturan Komisi Tiket) Completed
- **Zero Native Alerts (`ConfirmDialog` Integrasi Penuh)**:
  - Menggantikan seluruh `window.confirm()` pada penghapusan mitra agen dan penghapusan aturan komisi dengan modal dialog `ConfirmDialog` terstandar (`variant="danger"`).
  - Dialog penghapusan agen mengonfirmasi nama dan kode agen serta memperingatkan bahwa seluruh aturan komisi terkait akan ikut terhapus.
  - Dialog penghapusan aturan komisi mengonfirmasi kelas kabin bus dan skema komisi terkait.
- **Pencarian Live Real-Time (Debounced 300ms) & Multi-Filter Terpadu**:
  - Implementasi *Debounced Search* (300ms) untuk nama agen, kode unik, dan nomor kontak dengan tombol pembersih cepat (ikon X) untuk mengeliminasi *excessive API requests*.
  - Filter Kategori Agen (`Semua Kategori`, `Loket Fisik Terminal`, `Online OTA`).
  - Filter Kota Domisili (`Semua Kota`, `Jakarta`, `Tangerang`, `Yogyakarta`).
  - Filter Status Keaktifan (`Semua Status`, `Hanya Aktif`, `Non-Aktif`).
  - Tombol **Reset Semua Filter** dinamis (`RotateCcw`) yang muncul otomatis saat kriteria filter atau pencarian aktif.
- **Statistik KPI Header Dinamis**:
  - 4 Kartu Metrik Header kini menyajikan data riil: Total Mitra Agen & Agen Aktif, Jumlah Agen Fisik Loket, Jumlah Online OTA Partners, dan Jalur Penyetoran Kas (Titip Kru SPJ, Kasir Pool, Bank Transfer).
- **Overhaul Modal Form Pendaftaran Agen (`AgentModal`)**:
  - Pelebaran modal menjadi `sm:max-w-xl` (`max-w-2xl`) dengan layout ergonomis dan ikon tematik `Building2`.
  - Auto-uppercase pada input kode agen.
  - Penambahan field **Status Operasional** (`isActive`: *Aktif Operasional* vs *Non-Aktif*).
  - Indikator spinner `Loader2` saat proses penyimpanan berlangsung.
- **Penyempurnaan Modal Aturan Komisi (`CommissionRulesModal`)**:
  - Mengeliminasi native alert dengan `ConfirmDialog` pada aksi hapus aturan komisi.
  - Live formatted Rupiah preview di samping input nominal flat komisi.
  - Form penambahan aturan komisi yang rapi dengan indikator pemrosesan `Loader2`.
- **Penyempurnaan Tab Smart Route Filter & Kalkulator Komisi**:
  - Fitur verifikasi Smart Route Filter arah dinas rute bus AKAP (Addendum v1.7) untuk mencegah human error pemilihan agen kota tujuan.
  - Tombol pintas harga tiket (`250k`, `330k`, `420k`) pada kalkulator komisi otomatis.
  - Kartu hasil kalkulasi komisi kontras tinggi dengan rincian potongan komisi agen dan Net Disetor ke Perusahaan.
  - Empty State ramah pengguna pada Tab Daftar Agen dengan ikon bertema dan tombol call-to-action.
- **Verifikasi Kualitas Penuh**:
  - Backend unit test `agents.service.spec.ts` lulus 100% (6 tests passed).
  - Backend build `yarn build` sukses 100%.
  - Frontend build `yarn build` sukses 100% (`✓ built in 2.11s`).

### 2026-11-04: Penyempurnaan Standar Produksi Halaman /crew-rates (Standar Kompensasi & Tarif Kru Bus) Completed
- **Zero Native Alerts (`ConfirmDialog` Integrasi Penuh)**:
  - Mengonfirmasi penghapusan standar kompensasi kru dengan modal `ConfirmDialog` terstandar (`variant="danger"`), menampilkan nama jabatan dan jenis layanan SPJ secara eksplisit.
- **Pencarian Live Real-Time (Debounced 300ms) & Multi-Filter Terpadu**:
  - Implementasi *Debounced Search* (300ms) untuk jabatan kru (Driver Utama, Co-Driver, Kondektur, Pramugari), jenis layanan, dan cakupan rute dengan tombol pembersih cepat (ikon X).
  - Filter Jenis Layanan (`Semua Layanan`, `AKAP Reguler`, `Pariwisata / Charter`).
  - Filter Jabatan Kru (`Semua Jabatan`, `DRIVER`, `CO_DRIVER`, `CONDUCTOR`, `STEWARDESS`).
  - Filter Status Keaktifan (`Semua Status`, `Hanya Aktif`, `Non-Aktif`).
  - Tombol **Reset Semua Filter** dinamis (`RotateCcw`) yang muncul otomatis saat filter atau pencarian aktif.
- **Statistik KPI Header Dinamis Real-Time**:
  - 4 Kartu Metrik Header kini menghitung data riil dari database aturan tarif aktif:
    * AKAP Driver (Per Rit PP): Uang makan + premi ritase riil supir 1.
    * AKAP Kondektur (Per Rit PP): Uang makan + premi ritase riil kondektur.
    * Wisata Driver (Per Hari): Uang makan harian + premi harian riil supir pariwisata.
    * Bonus Full Seat: Insentif okupansi 100% tertinggi untuk trayek AKAP.
- **Overhaul Modal Form Standar Kompensasi (`CrewRateModal`)**:
  - Pelebaran modal menjadi `sm:max-w-xl` (`max-w-2xl`) dengan layout ergonomis.
  - Live formatted Rupiah preview di samping input uang makan, premi ritase/harian, dan bonus full seat.
  - Penambahan field **Status Keaktifan** (`isActive`: *Aktif Berlaku* vs *Non-Aktif*).
  - Validasi otomatis: Bonus Full Seat otomatis dinonaktifkan untuk layanan sewa wisata (`TOURISM`) dan hanya aktif pada trayek AKAP.
  - Indikator live total standar acuan dasar (Uang Makan + Premi) sebelum disimpan.
  - Indikator spinner `Loader2` saat proses penyimpanan berlangsung.
- **Penyempurnaan Simulator Rate Snapshotting SPJ & Empty State**:
  - Tab Simulator dilengkapi tombol pintas durasi sewa wisata (`1h`, `3h`, `5h`, `7h`) untuk kalkulasi instan.
  - Hasil kalkulasi menampilkan breakdown Uang Makan, Premi Dinas, Potensi Bonus Full Seat, dan Total Standar Rekomendasi SPJ berformat Rupiah tebal.
  - Empty State ramah pengguna pada Tab Master dengan ilustrasi koin tematik dan tombol aksi cepat.
- **Verifikasi Kualitas Penuh**:
  - Backend unit test `crew-rates.service.spec.ts` lulus 100% (4 tests passed).
  - Backend build `yarn build` sukses 100%.
  - Frontend build `yarn build` sukses 100% (`✓ built in 955ms`).

### 2026-11-04: Penyempurnaan Standar Produksi Halaman /fares (Matriks Tarif & Kalender Musim Tiket) Completed
- **Zero Native Alerts (`ConfirmDialog` Integrasi Penuh)**:
  - Menggantikan seluruh `window.confirm()` bawaan browser pada penghapusan musim tarif dan matriks tarif tiket dengan `ConfirmDialog` terstandar (`variant="danger"`).
  - Dialog penghapusan musim tarif mengonfirmasi dampak keterikatan seluruh matriks tarif terkait.
  - Dialog penghapusan matriks tarif mengonfirmasi rute kota asal -> tujuan serta kelas kabin kursi.
  - Proteksi bawaan yang mencegah penghapusan musim wajib `REGULER` dengan notifikasi toast error.
- **Pencarian Live Real-Time (Debounced 300ms) & Multi-Filter Terpadu**:
  - Implementasi *Debounced Search* (300ms) untuk rute (kota asal dan tujuan), nama musim, dan kelas kursi dengan tombol pembersih instan (ikon X).
  - Filter Musim Tarif (`Semua Musim`, `Reguler`, `Tuslah Lebaran`, dll.).
  - Filter Kelas Kursi Bus (`Semua Kelas`, `Sleeper`, `Luxury 2-1`, `Executive`, `Standard`).
  - Filter Status Keaktifan (`Semua Status`, `Hanya Aktif`, `Non-Aktif`).
  - Tombol **Reset Semua Filter** dinamis (`RotateCcw`) yang muncul otomatis saat kriteria pencarian/filter aktif.
- **Penyempurnaan KPI Cards & Live Rata-Rata Tarif**:
  - 4 Kartu Metrik Header kini menghitung data riil: Total Musim Tarif & Musim Aktif, Total Matriks Kombinasi Rute Terkonfigurasi, Rata-Rata Tarif Dasar Tiket Reguler, dan Rata-Rata Tarif Musim Khusus/Tuslah format Rupiah.
- **Overhaul Modal Form (`FareMatrixModal` & `FareSeasonModal`)**:
  - Pelebaran modal menjadi `sm:max-w-xl` (`max-w-2xl`) untuk ergonomi input yang lega.
  - Tombol pintas rute populer (*Quick Route Buttons*: `TNG->YOG`, `YOG->TNG`, `JKT->YOG`).
  - Live formatted Rupiah preview di samping label tarif tiket dasar (`Rp XX.XXX.XXX`).
  - Penambahan field **Status Keaktifan** (`isActive`: *Aktif Berlaku* vs *Non-Aktif*) pada kedua modal.
  - Validasi ketat tanggal musim (`startDate <= endDate`) dengan error feedback yang jelas.
  - Indikator spinner `Loader2` saat proses penyimpanan berlangsung.
- **Penyempurnaan Simulator Dynamic Pricing & Empty State**:
  - Simulasi perhitungan tarif real-time otomatis berdasarkan formula Addendum v1.6 & v1.17: $f(\text{Rute}, \text{Tanggal Musim}, \text{Kelas Kursi})$.
  - Desain kartu hasil kalkulasi tiket yang kontras dengan format Rupiah tebal dan penanda musim aktif.
  - State kosong (*Empty State*) ramah pengguna pada Tab Matriks Tarif dan Tab Kalender Musim Tarif dengan ikon bertema dan tombol call-to-action.
- **Verifikasi Kualitas Penuh**:
  - Backend unit test `fares.service.spec.ts` lulus 100% (7 tests passed).
  - Backend build `yarn build` sukses 100%.
  - Frontend build `yarn build` sukses 100% (`✓ built in 1.04s`).

### 2026-11-04: Penyempurnaan Standar Produksi Halaman /cash-bank (Master Kas & Rekening Bank) Completed
- **Zero Native Alerts (`ConfirmDialog` Integrasi Penuh)**:
  - Menggantikan seluruh `window.confirm()` bawaan browser pada aksi penonaktifan rekening kas dan rekening bank dengan `ConfirmDialog` terstandar (`variant="danger"`).
  - Dialog mengonfirmasi nama rekening, kode, dan nomor rekening masked, serta menjelaskan konsekuensi penonaktifan rekening terhadap pencairan SPJ dan transfer kasir.
- **Pencarian Real-Time (Debounced 300ms) & Multi-Filter Terpadu**:
  - Implementasi *Debounced Search* (300ms) untuk kode, nama rekening, nomor rekening, dan deskripsi dengan tombol pembersih instan (ikon X).
  - Filter Status Keaktifan: `Semua Status`, `Hanya Aktif`, `Non-Aktif`.
  - Filter Khusus Tab Kas: Pemilihan berdasarkan unit Cost Center (`CC-OPS-POOL`, `CC-MNT-GARASI`, dll.).
  - Filter Khusus Tab Bank: Pemilihan berdasarkan bank mitra (`BCA`, `Bank Mandiri`, `BRI`, `BNI`).
  - Tombol **Reset Semua Filter** dinamis (`RotateCcw`) yang muncul otomatis saat kriteria pencarian/filter aktif.
- **Integrasi Saldo GL Real-Time & Kartu Likuiditas**:
  - 3 Kartu Metrik Header kini menyajikan saldo berjalan GL riil: Total Saldo Kas Fisik Pool, Total Saldo Bank Korporat, dan Total Likuiditas Kas & Bank Korporat gabungan.
  - Tabel Kas Fisik kini menampilkan kolom **Saldo Berjalan GL** (`currentBalance`) format Rupiah.
  - Kartu Rekening Bank kini menampilkan banner **Saldo GL Berjalan** real-time.
- **Penyempurnaan Modal Form (`CashAccountModal` & `BankAccountModal`)**:
  - Pelebaran modal menjadi `sm:max-w-xl` (`max-w-2xl`) untuk layout input yang lega.
  - Penambahan field **Status Operasional** (`isActive`: *Aktif Operasional* vs *Non-Aktif*).
  - Auto-uppercase pada input kode kas/bank dan pembersihan spasi nomor rekening.
  - Dropdown akun GL terkelompok dan indikator spinner `Loader2` saat proses penyimpanan berlangsung.
- **Penyempurnaan Kartu Bank & Tabel Kas**:
  - Tombol 1-klik **Salin Nomor Rekening Publik** (`Copy` icon) dengan notifikasi toast Sonner.
  - Badge status keaktifan visual (`● Aktif` vs `Non-Aktif`) pada tabel kas dan kartu bank.
  - State kosong ramah pengguna (*Empty State*) pada kedua tab jika tidak ada data yang cocok dengan kriteria pencarian.
- **Verifikasi Kualitas Penuh**:
  - Backend unit test `accounts.service.spec.ts` lulus 100% (9 tests passed).
  - Backend build `yarn build` sukses 100%.
  - Frontend build `yarn build` sukses 100% (`✓ built in 998ms`).

### 2026-11-04: Penyempurnaan Standar Produksi Halaman /vehicles (Armada Bus) Completed
- **Zero Native Alerts (`ConfirmDialog` Integrasi Penuh)**:
  - Mengganti seluruh native browser `confirm()` pada `VehiclesPage` dan `SeatClassMasterModal` dengan `ConfirmDialog` terstandar (`variant="danger"`).
  - Dialog penghapusan bus menampilkan kode lambung, plat nomor, dan peringatan dampak spesifikasi/kabin.
  - Dialog penghapusan master kelas kursi memberikan konfirmasi proteksi terhadap armada bus yang aktif menggunakannya.
- **Pencarian & Multi-Filter Terstandar Produksi**:
  - Implementasi *Debounced Search* (300ms) untuk nomor lambung, plat nomor, dan julukan bus dengan tombol reset instan (ikon X).
  - Penambahan filter Tipe Bus (`ALL`, `BIG_BUS`, `MEDIUM_BUS`, `MINIBUS`).
  - Penambahan filter Status Kepemilikan (`ALL`, `OWNED_PAID_OFF`, `LEASING`, `RENTAL`).
  - Penambahan filter Status Kesiapan Operasional (`ALL`, `ACTIVE`, `INACTIVE`).
  - Tombol **Reset Semua Filter** dinamis yang muncul otomatis saat kriteria pencarian/filter diubah.
- **Paginasi & Total Data**:
  - Integrasi paginasi server-side lengkap (`page`, `limit` selector 6, 12, 24, 48 baris/kartu, `total`, `totalPages`).
  - Indikator informatif: *"Menampilkan X - Y dari Z armada bus"*.
- **Overhaul Modal Form Tambah / Edit Armada (`VehicleModal`)**:
  - Memperlebar modal dialog menjadi `max-w-4xl` dengan tata letak 3 seksi ergonomis (*Identitas & Fisik Kendaraan*, *Zona Kabin Multi-Class*, dan *Galeri Foto Showcase*).
  - Penambahan field **Status Kesiapan Operasional** (`isActive`: *Aktif Beroperasi* vs *Non-Aktif / Perawatan Garasi*).
  - Preview thumbnail foto langsung (*Live Image Thumbnail Preview*) di samping input URL gambar dengan penanganan error.
  - Dukungan penandaan foto sampul utama (*Cover Utama*) dan penambahan/penghapusan dinamis.
- **Penyempurnaan Modal Detail Armada (`VehicleDetailModal`)**:
  - Penanganan fallback gambar error (*graceful image fallback*) pada hero banner bus maupun galeri thumbnail.
  - Penambahan fitur **Salin Ringkasan Bus** (Nomor lambung, nopol, julukan, kapasitas, status) ke clipboard dengan notifikasi toast Sonner.
  - Badge kesiapan operasional dinamis (*Siap Operasi* vs *Perawatan Garasi*) dan status pembiayaan (*Aset Lunas* vs *Cicilan Leasing*).
- **Empty State Komprehensif**:
  - State kosong ramah pengguna pada Card View dan Table View saat tidak ada data armada bus yang cocok dengan filter, dilengkapi ikon ilustrasi bus dan tombol aksi reset filter.
- **Backend & DTO Reliability**:
  - Penambahan decorator `@Transform` pada `isActive` di `VehicleQueryFilterDto` dan query builder `VehiclesService` agar kompatibel menangani parameter boolean maupun string HTTP GET query.
- **Verifikasi Kualitas Penuh**:
  - Backend unit test `vehicles.service.spec.ts` lulus 100% (10 tests passed).
  - Backend build `yarn build` sukses 100%.
  - Frontend build `yarn build` sukses 100% (`✓ built in 1.49s`).

### 2026-11-04: Ekspansi Skeleton UI ke Seluruh Modul Finansial, Akuntansi, Tarif & Master Administratif Completed
- **Modul Keuangan & Utang/Piutang (AP & AR Invoices)**:
  - **Tagihan Vendor / Utang Usaha (`src/pages/ap-invoices/index.tsx`)**: Mengintegrasikan `MetricCardGridSkeleton` pada 4 kartu ringkasan utang vendor dan `TableSkeletonRows` pada Tab Faktur Tagihan serta Tab Riwayat Pembayaran Bank/Kas.
  - **Piutang Usaha & DP Sewa Wisata (`src/pages/ar-invoices/index.tsx`)**: Mengintegrasikan `MetricCardGridSkeleton` pada 4 kartu ringkasan piutang dan `TableSkeletonRows` pada Tab Faktur Piutang serta Tab Riwayat Penerimaan Pembayaran/DP.
- **Modul Kas Kecil Garasi Pool (`src/pages/petty-cash/index.tsx`)**:
  - Mengintegrasikan `MetricCardGridSkeleton` pada 4 kartu metrik (Sisa Saldo Kas Kecil, Pengeluaran Bulan Ini, Menunggu Verifikasi, Transaksi Hari Ini) dan `TableSkeletonRows` 8 kolom pada tabel transaksi BKK/BKM kas kecil garasi.
- **Modul Buku Jurnal Umum & Penutupan Periode (`journals` & `period-closing`)**:
  - **Buku Jurnal Umum (`src/pages/journals/index.tsx`)**: Mengintegrasikan `MetricCardGridSkeleton` pada 3 kartu ringkasan jurnal dan `TableSkeletonRows` 9 kolom dengan sorting indikator.
  - **Tutup Buku Bulanan (`src/pages/period-closing/index.tsx`)**: Menggantikan spinner loading teks dengan skeleton banner kesiapan dan grid 6 kartu audit checklist penutupan fiskal.
  - **Kalender Periode Fiskal (`src/pages/fiscal-periods/index.tsx`)**: Mengintegrasikan `TableSkeletonRows` 6 kolom pada tabel 12 periode bulanan.
- **Laporan Profitabilitas Trip SPJ (`src/pages/reports/trip-profitability/index.tsx`)**:
  - 4 Kartu Ringkasan (Omzet Bruto, Beban Langsung, Margin Kontribusi, Rata-Rata Rasio Margin) menggunakan `MetricCardGridSkeleton`.
  - Tabel Analisis Margin Kontribusi (11 kolom) menggunakan `TableSkeletonRows`.
- **Master Keuangan, Kas & Rekening Bank, dan Bagan Akun (COA)**:
  - **Kas & Rekening Bank (`src/pages/cash-bank/index.tsx`)**: Mengintegrasikan `MetricCardGridSkeleton` pada stats cards, `TableSkeletonRows` pada tab Kas Fisik, dan `BankAccountCardSkeleton` pada tab Rekening Bank Korporat.
  - **Bagan Akun COA (`src/pages/accounts/index.tsx`)**: Mengintegrasikan skeleton 6 kartu kategori akun (Aset, Liabilitas, Ekuitas, Pendapatan, Beban) dan row skeleton berjenjang pada area hierarki pohon / tabel akun.
- **Master Tarif, Komisi Kru, Mitra Servis, & Administrasi Sistem**:
  - **Matriks Tarif & Kalender Musim (`src/pages/fares/index.tsx`)**: Mengintegrasikan `MetricCardGridSkeleton`, `TableSkeletonRows` pada tabel matriks tarif, dan skeleton cards pada tab musim tarif.
  - **Standar Kompensasi & Tarif Kru (`src/pages/crew-rates/index.tsx`)**: Mengintegrasikan `MetricCardGridSkeleton` dan `TableSkeletonRows` pada master tarif dasar kru.
  - **Mitra Agen & Aturan Komisi (`src/pages/agents/index.tsx`)**: Mengintegrasikan `MetricCardGridSkeleton` dan `TableSkeletonRows` pada tabel mitra agen tiket.
  - **Mitra Rumah Makan & Fee Korlap (`src/pages/partners/index.tsx`)**: Mengintegrasikan `MetricCardGridSkeleton` dan `TableSkeletonRows` pada tab Rumah Makan dan tab Fee Korlap.
  - **Manajemen User (`src/pages/users/`)**: Menambahkan prop `isLoading` dan `TableSkeletonRows` pada `UserTable`.
  - **Role & Permissions (`src/pages/roles/index.tsx`)**: Menggantikan spinner teks dengan `TableSkeletonRows` 4 kolom.
  - **Manajemen Menu (`src/pages/menus/index.tsx`)**: Menampilkan skeleton row berjenjang hierarki saat struktur menu dimuat.
  - **Struktur Organisasi & Dimensi (`src/pages/organization/index.tsx`)**: Menghilangkan full-screen loading blocker, menyediakan form skeleton pada profil perusahaan serta `TableSkeletonRows` pada Unit Bisnis, Cost Center, dan Profit Center.
- **Verifikasi Kualitas Penuh**:
  - Kompilasi TypeScript frontend `yarn build` sukses 100% tanpa error (`✓ built in 2.10s`).

### 2026-11-04: Ekspansi Skeleton UI ke Modul Utama (Dashboard, Kasir Pool, SPJ, Jadwal, Armada & CRM) Completed
- **Penambahan Preset Skeleton Khusus (`src/components/shared/skeleton-loaders.tsx`)**:
  - `DashboardKpiCardSkeleton` & `DashboardKpiGridSkeleton`: Skeleton 4 kartu metrik utama dashboard dengan kontras glassmorphism transparan.
  - `SpjTableSkeletonRows`: Skeleton baris tabel pemantauan operasional SPJ lengkap dengan nomor dokumen, bus, rute, kru, dan badge status.
  - `CashierPendingTableSkeletonRows`: Skeleton baris tabel meja kasir rekonsiliasi SPJ kepulangan.
  - `VehicleCardSkeleton` & `VehicleCardGridSkeleton`: Skeleton responsif kartu katalog armada bus (grid 3 kolom) lengkap dengan box foto sampul bus.
- **Implementasi Menyeluruh di Halaman Dashboard (`src/pages/dashboard/index.tsx`)**:
  - 4 Kartu KPI Utama (Status Armada, Supir, SPJ Aktif, Likuiditas Kas/Bank) menampilkan `DashboardKpiGridSkeleton` saat data dimuat (menghilangkan flash nilai 0).
  - Widget Saldo Kas & Bank GL menampilkan skeleton baris akun kas/bank.
  - Widget Alert Keuangan & Pengendalian Internal menampilkan skeleton kartu peringatan.
  - Tabel Monitoring Perjalanan SPJ Terbaru menampilkan skeleton baris dinas bus.
- **Implementasi di Meja Kasir Pool (`src/pages/cashier/index.tsx`)**:
  - 4 Kartu Metrik Kasir Pool (SPJ Siap Rekonsiliasi, Temuan Selisih, Settlement Terverifikasi, Kas Masuk BKM) menggunakan `MetricCardGridSkeleton`.
  - Tab 1 (SPJ Siap Rekonsiliasi): Menampilkan `CashierPendingTableSkeletonRows`.
  - Tab 2 (Riwayat Settlement): Menampilkan `TableSkeletonRows` 8 kolom.
  - Tab 3 (Pusat Investigasi Selisih FM): Menampilkan `TableSkeletonRows` 7 kolom.
- **Implementasi di Modul SPJ (`src/pages/spjs/index.tsx`)**:
  - 4 Kartu Metrik Ringkasan Operasional (Aktif di Rute, Siap Berangkat, Menunggu Kasir, Finansial Selesai) menggunakan `MetricCardGridSkeleton`.
  - Tabel Dokumen SPJ Lapangan (8 kolom) menggunakan `TableSkeletonRows` saat inisialisasi maupun pergantian filter.
- **Implementasi di Modul Plotting Jadwal Bus (`src/pages/schedules/index.tsx`)**:
  - Tabel Daftar Jadwal Bus (8 kolom) menampilkan `TableSkeletonRows` saat query filter tanggal dan pencarian aktif.
- **Implementasi di Modul Armada Bus (`src/pages/vehicles/index.tsx`)**:
  - 4 Kartu Statistik Armada (Total Unit, Big Bus, Milik Sendiri, Leasing) menggunakan `MetricCardGridSkeleton`.
  - Tampilan Kartu Grid menggunakan `VehicleCardGridSkeleton` (6 card skeletons dengan frame foto bus).
  - Tampilan Tabel menggunakan `TableSkeletonRows` 8 kolom.
- **Implementasi di Database Pelanggan & CRM (`src/pages/customers/index.tsx`)**:
  - 4 Kartu Metrik CRM menggunakan `MetricCardGridSkeleton`.
  - Tabel Data Pelanggan menggunakan `TableSkeletonRows` 7 kolom.
- **Verifikasi Kualitas Penuh**:
  - Kompilasi TypeScript frontend `yarn build` sukses 100% bebas error tanpa satupun regression.

### 2026-11-03: Implementasi Skeleton UI & Global API Call Loading Indicator Completed
- **Komponen Atomik Skeleton (`src/components/ui/skeleton.tsx`)**:
  - Membangun komponen dasar `Skeleton` berbasis Tailwind CSS v4 (`animate-pulse`) dengan styling netral transparan elegan (`bg-slate-200/70 dark:bg-zinc-800/70`).
- **Global Network Tracker & Hook Reaktif (`axiosClient.ts` & `use-api-loading.ts`)**:
  - Mengintegrasikan penghitung request in-flight (`activeRequestsCount`) dan listener reactive subscriber pada interceptor request/response/error Axios.
  - Membangun custom hook `useApiLoading()` yang secara sinergis mendengarkan pemanggilan HTTP Axios serta query aktif TanStack Query (`useIsFetching` & `useIsMutating`).
- **Visual Indikator Pemuatan Global**:
  - **Top Progress Bar (`ApiLoadingBar.tsx`)**: Bar loading indeterminate fixed di bagian paling atas layar (`z-[9999]`) bergradasi zamrud (*emerald-to-teal*) dengan animasi *sliding beam* berkecepatan 1.4s.
  - **Header Network Status Badge (`header.tsx`)**: Kapsul status di command bar sisi kanan header yang memunculkan ikon `Loader2` berputar lembut dengan keterangan *"Sinkronisasi..."* secara otomatis setiap ada aktivitas call API.
- **Composite Skeleton Presets (`skeleton-loaders.tsx`)**:
  - Menyediakan preset reusable: `MetricCardSkeleton`, `MetricCardGridSkeleton`, `BankAccountCardSkeleton`, `TableSkeletonRows`, `TransferTableSkeletonRows`, dan `StatementTableSkeletonRows`.
- **Integrasi Penuh Halaman Treasury (`/treasury`)**:
  - Memasang `MetricCardGridSkeleton` pada 4 kartu ringkasan likuiditas untuk mengeliminasi flash nilai Rp 0.
  - Memasang `BankAccountCardSkeleton` pada section Rekening Induk, Rekening Ops Armada, dan Kas Fisik Pool.
  - Mengganti teks spinner statis tabel dengan `TransferTableSkeletonRows` pada Tab Riwayat Mutasi.
  - Menampilkan skeleton kartu pengajuan pada Tab Meja Persetujuan Maker-Checker.
  - Mengintegrasikan `StatementTableSkeletonRows` pada komponen `BankStatementView` saat berganti akun atau filter periode.
- **Verifikasi Kualitas Penuh**:
  - Kompilasi TypeScript frontend `yarn build` sukses 100% bebas error.

### 2026-11-03: Migrasi Branding Global ke PT SS Travelink Official, Dynamic Company Name & Asset Refactoring Completed
- **Global Corporate Branding ("PT SS Travelink Official")**:
  - Melakukan refactoring menyeluruh nama korporasi dari "SS Traveling" / "PT SS Traveling" menjadi "PT SS Travelink Official" (Case Sensitive) di 40+ file UI frontend, backend migrations, seeders, serta database PostgreSQL aktif (entitas perusahaan `companies` dan 8 rekening bank `bank_accounts`).
- **Arsitektur Nama Perusahaan Dinamis (Zero-Hardcode)**:
  - **Backend (`AuthController` & `AuthService`)**:
    * Menyediakan endpoint publik `@Get('auth/company')` yang mengembalikan data profil perusahaan aktif untuk kebutuhan inisialisasi branding sebelum login.
    * Menyertakan objek relasi `company` di payload `login` dan `getMe`.
  - **Frontend (`useAuth` & Service)**:
    * Mengelola state `company: Company | null` pada hook `useAuth`, lengkap dengan helper `refreshCompany` dan caching lokal di `localStorage`.
    * Memodifikasi halaman Sign-in (`SignInPage`) agar secara dinamis menampilkan nama perusahaan dari API/database alih-alih hardcode string.
- **Pembersihan Aset & Standardisasi Paket**:
  - Mengoreksi penamaan folder typo `carausel` menjadi `carousel/` di `src/assets/ss_travel/`.
  - Memperbarui file wordmark resmi ke `ss-travelink-wordmark.webp`.
  - Menghapus file `package-lock.json` yang tidak sengaja terbuat untuk memastikan kepatuhan strict Yarn lockfile.
- **Verifikasi Kualitas Penuh**:
  - Kompilasi backend NestJS (`yarn build`) dan frontend Vite React (`yarn build`) sukses 100% tanpa error.

### 2026-11-03: UI/UX Brand Overhaul — Favicon Pendopo, Dual-Division Showcase, AI Carousel & Obsidian Glass Login Completed
- **Tab Browser Favicon Resmi (Logo Pendopo SS Transport)**:
  - Membuat aset favicon persegi proporsional (*square-padded transparent canvas*) dari `ss-transport-pendopo.webp` untuk mencegah logo gepeng.
  - Menyediakan multi-format lengkap di folder `public/`: `/favicon.webp`, `/favicon.png` (32x32), `/favicon.ico` (multi-size 16x16 s.d. 64x64), dan `/apple-touch-icon.png` (180x180) dengan meta `theme-color: #059669`.
- **Dual-Division Showcase (SS Transport & SS Traveling)**:
  - **Halaman Login (`SignInPage`)**: Memasang showcase visual 2 lini bisnis utama di sisi kiri hero:
    * 🚌 **Divisi AKAP**: Wordmark resmi **SS Transport** dalam badge putih elegan (*Trayek Reguler Tangerang – Yogya PP*).
    * 🌴 **Divisi Wisata**: Wordmark resmi **SS Traveling** dalam badge putih elegan (*Sewa Bus Pariwisata & Tour Charter*).
  - **Navbar Header (`Header`)**: Menambahkan emblem Pendopo di samping logo teks serta *Dual Business Wings Indicator* di area command bar yang menyandingkan kedua unit usaha secara harmonis.
- **Background Carousel AI Sinematik (5 Slide Widescreen 16:9 WebP)**:
  - Mengintegrasikan 5 slide foto armada otentik khusus SS Travel di `src/assets/ss_travel/carausel/`:
    * `slide-akap.webp` (Armada bus AKAP di Tol Trans-Jawa).
    * `slide-interior.webp` (Kabin mewah Sleeper & Luxury Seat 2-1).
    * `slide-wisata.webp` (Layanan pariwisata resort & destinasi wisata).
    * `slide-garage.webp` (Barisan armada di garasi pusat malam hari).
    * `slide-akap-navy.webp` (Lineup armada eksekutif livery navy).
  - Optimalisasi visual: Autoplay 6 detik, skala pembesaran `scale-120` dengan titik fokus `object-[center_35%]`, serta lapisan vignette sinematik (`from-black/80 via-black/35 to-black/75`) agar armada bus tampil lebih dekat, gagah, dan ter-highlight.
- **Redesain Form Login Obsidian Frosted Glass**:
  - Menggantikan kotak putih kaku dengan kartu kaca buram obsidian gelap (`bg-zinc-950/80 backdrop-blur-2xl border border-white/15`).
  - Menanamkan watermark logo **Pendopo SS Transport** berukuran besar (384px s.d. 420px) dengan pendaran hijau zamrud (*emerald glow* & opasitas 18%) di sudut kanan bawah kartu.
  - Input field modern bergaya kapsul kaca dengan ikon `Mail` & `Lock` serta focus ring emerald menyala.
  - Tombol masuk gradasi zamrud (`from-emerald-600 via-teal-600 to-emerald-500`).
  - Tombol login sosial modern bergaya dark glass: Google, Facebook, dan Microsoft.
- **Verifikasi Kualitas Penuh**:
  - Kompilasi TypeScript frontend `yarn build` sukses 100% bebas error.

### 2026-10-30: Pemulihan Menu Sidebar Treasury, Migrasi Fund Transfers & Komponen BrandLoader Khusus SS Traveling Completed
- **Akar Masalah Menu Treasury & Tabel `fund_transfers`**:
  - Menu operasional likuiditas dan transfer antar rekening bank (`/treasury` - *Mutasi Kas & Rekening Bank*) sempat tidak muncul di sidebar menu karena migrasi `1782600000000-add-treasury-menu.ts` sebelumnya dilewati (*skipped*).
  - Endpoint `GET /api/v1/fund-transfers` sempat melempar error `relation "fund_transfers" does not exist` karena migrasi `1782500000000-create-fund-transfers.ts` memiliki pengecekan `isCompanyExists` yang me-return *skip* saat dijalankan sebelum seeder company `SST`.
- **Perbaikan Database, Seeder, & Migrasi Backend**:
  - Memperbarui `1782500000000-create-fund-transfers.ts` agar membuat entitas perusahaan `SST` secara fallback jika belum ada, menjamin tabel `fund_transfers`, enum status, COA bank, dan bank accounts selalu dibuat tanpa pernah terlewat.
  - Mendaftarkan tabel `fund_transfers` dan 6 rekening bank korporat (2 Induk BCA/Mandiri + 4 Operasional AKAP/Wisata) ke database PostgreSQL aktif.
  - Mendaftarkan menu `/treasury` ke database PostgreSQL aktif di bawah induk `Meja Kasir Pool` (sequence: 3, icon: `ArrowRightLeft`, aclName: `CashBank`, availableActions: `["approve"]`).
  - Mengonfigurasi permission `role-menus` untuk role `SUPER_ADMIN`, `DIRECTOR`, `FINANCE_MANAGER` (lengkap dengan `actions: {"approve": true}` untuk otorisasi transfer), serta `ACCOUNTANT`, `FINANCE_AR_AP`, dan `POOL_CASHIER`.
  - Memperbarui seeder dasar `1888888888889-SeedStandardRolesMenusAndUsers.ts` dan `1888888888891-SeedFinanceMaster.ts` agar menyertakan menu `/treasury`, custom actions persetujuan, 6 akun COA bank, dan 6 rekening bank korporat secara permanen.
- **Peningkatan Sinkronisasi Frontend (`use-auth.tsx`)**:
  - Menambahkan *Background Profile & Dynamic Menu Synchronization* pada hook `useAuth` saat inisialisasi sesi pengguna terautentikasi (`AuthService.getMe()`), sehingga pembaruan izin dan menu di backend langsung tersinkronisasi otomatis ke browser tanpa kendala *stale cache* localStorage.
- **Komponen BrandLoader Khusus SS Traveling (`brand-loader.tsx`)**:
  - Membangun komponen loading animasi berdedikasi menampilkan logo pendopo SS Transport (`/asset/ss-transport-pendopo.png` dan `src/assets/ss-transport-pendopo.png`).
  - Ring berputar 280px (`border: 5px solid #dce3f1; border-top-color: #2878f0`) dengan animasi 1,2 detik, mengitari logo pendopo yang berdiri tegak stabil di tengah (`w-[72%] h-[72%] object-contain`).
  - Progress bar animasi dinamis 0% hingga 100% dengan timer durasi minimal 2,2 detik (`minDuration={2200}`).
  - Mengatasi kendala stacking context CSS `backdrop-blur-xl` kartu login dengan merender loader via **React Portal (`createPortal` ke `document.body`)**, menjamin tampilan *fullscreen overlay* murni bebas dari batasan kontainer parent.
  - Alur *Optimistic Transition* pada login (`user-auth-form.tsx`): menahan eksekusi `setAuthData` hingga durasi 2,2 detik selesai dan animasi fade-out tuntas, memberikan pengalaman transisi brand yang mulus menuju Dashboard.
- **Verifikasi Kualitas Penuh**:
  - Seluruh 27 unit test suites backend (160 unit tests) lulus 100% PASS.
  - Build frontend Vite React (`yarn build`) sukses 100% bebas error.
  - Verifikasi kueri database mengonfirmasi tabel `fund_transfers`, 8 rekening bank, dan menu `/treasury` tersaji aktif dengan hak akses approval.

### 2026-10-29: Penambahan Cost Center CC-OPS-AKAP & CC-OPS-WISATA serta Auto-Mapping Finansial SPJ Completed
- **Penambahan 2 Cost Center Operasional Khusus**:
  - `CC-OPS-AKAP` (*Operasional Divisi AKAP*): Menampung seluruh biaya operasional perjalanan AKAP reguler (BBM solar, tol, retribusi terminal, komisi agen, dan servis kupon makan penumpang).
  - `CC-OPS-WISATA` (*Operasional Divisi Pariwisata*): Menampung seluruh biaya operasional perjalanan wisata/charter (BBM solar carter, tol, parkir wisata, komisi rekanan).
  - Menjaga kelengkapan total 5 Cost Center: `CC-ADM-HQ`, `CC-MNT-GARASI`, `CC-OPS-AKAP`, `CC-OPS-POOL`, dan `CC-OPS-WISATA`.
- **Migrasi Database & Backfill Otomatis (`1782800000000-add-ops-cost-centers-and-spj-mapping.ts`)**:
  - Menyisipkan cost center baru ke tabel `cost_centers` jika belum ada.
  - Menambahkan kolom `cost_center_id` (uuid nullable) dengan foreign key ke `cost_centers(id)` pada tabel `trip_schedules` dan tabel `spjs`.
  - Melakukan backfill historis:
    * `trip_schedules` & `spjs` AKAP otomatis terhubung ke `CC-OPS-AKAP`.
    * `trip_schedules` & `spjs` WISATA otomatis terhubung ke `CC-OPS-WISATA`.
    * Seluruh baris jurnal GL (`journal_lines`) yang memiliki `trip_id` otomatis diperbarui dimensi `cost_center_id`, `business_unit_id`, dan `profit_center_id`-nya sesuai service type SPJ.
- **Auto-Mapping Cerdas di Layer Service Backend**:
  - `TripSchedulesService`: Pembuatan rencana jadwal baru otomatis memetakan `costCenterId` berdasarkan `serviceType` (`AKAP` -> `CC-OPS-AKAP`, `WISATA` -> `CC-OPS-WISATA`).
  - `SpjService`: Pembuatan SPJ mandiri maupun penerbitan 1-klik dari jadwal (`generateFromSchedule`) dan penggantian darurat breakdown (`emergencyReplaceBus`) secara otomatis mewariskan `costCenterId`.
  - `CashierSettlementService`: Seluruh baris debit (kas fisik, beban BBM, tol, parkir) dan kredit (pelunasan UJ, pendapatan tiket, pendapatan kargo) pada jurnal rekonsiliasi SPJ pool otomatis dibubuhi `costCenterId`, `businessUnitId`, dan `profitCenterId`.
  - `CashierDiscrepancyService`: Jurnal penyelesaian selisih investigasi (beban dispensasi 58101 atau piutang kru 12901) otomatis terlabeli Cost Center operasional.
  - `ApService`: Faktur tagihan restoran mitra kupon makan penumpang (`ApInvoiceLineEntity`) otomatis memetakan `costCenterId = CC-OPS-AKAP` dan `businessUnitId = AKAP` dari SPJ terkait, mengalir mulus ke jurnal utang usaha AP.
- **Penyelarasan Tipe Frontend (`ss-travel-frontend/src/types/index.ts`)**:
  - Menambahkan `costCenterId?: string` dan relasi `costCenter?: CostCenter` pada antarmuka `TripSchedule` dan `Spj`.
- **Verifikasi Kualitas Penuh**:
  - Migrasi database dieksekusi sukses (`Migration AddOpsCostCentersAndSpjMapping1782800000000 has been executed successfully`).
  - Seluruh 27 unit test suites backend (160 unit tests) lulus 100% PASS.
  - Build frontend Vite React (`yarn build`) sukses 100% bebas error.
  - Verifikasi live API query via JWT auth mengonfirmasi seluruh 5 Cost Center dan dokumen SPJ tersaji lengkap dengan `costCenterId` & `costCenter`.

### 2026-10-28: Redesain UI/UX SiOlive Glassmorphism, Standarisasi Tombol & Tab Global, Dark Mode & Seeder Foto Bus Completed
- **Redesain UI/UX Estetika SiOlive (Glassmorphism, Floating Capsule, & Ambient Glow)**:
  - **Floating Capsule Sidebar**: Transformasi sidebar menjadi kapsul melayang melengkung (`rounded-[2rem] h-[calc(100vh-105px)] my-3 ml-4`) dengan background `bg-white/80 dark:bg-zinc-900/90`, bayangan lembut, dan item menu aktif bergradasi hijau emerald ke teal menyala.
  - **Frosted Glass Header (Navbar)**: Header sticky full-width (`h-20 bg-white/80 dark:bg-zinc-900/90 backdrop-blur-xl border-b border-slate-200/80 dark:border-zinc-800`), logo gradasi brand `SS Traveling ERP`, dan badge *Corporate Alignment (Command Center)* yang sejajar presisi dengan garis vertikal sidebar melayang.
  - **Aktivasi Class-Based Dark Mode Tailwind CSS v4**: Menambahkan deklarasi `@custom-variant dark (&:where(.dark, .dark *));` pada `index.css` agar peralihan class `.dark` pada tag HTML langsung responsif dan menghasilkan kontras visual yang nyata.
  - **Default Light Theme & Indikator Centang**: Menyetel default tema ke `light` pada `AppProvider` dan `use-theme.tsx`. Tombol `ThemeToggle` kini menampilkan ikon mode (*Sun*, *Moon*, *Laptop*) serta tanda centang hijau emerald (`Check`) pada opsi tema yang sedang aktif.
  - **Standarisasi Padding Halaman**: Menyeragamkan seluruh 22 halaman utama ke wrapper konsisten `className="space-y-6 p-6"` (mengacu standar `/petty-cash`).
  - **Tipografi Modern**: Memperbarui font global aplikasi ke **Plus Jakarta Sans**.
- **Sistem Styling Button & Tab Global Terpusat (`index.css`)**:
  - Terinspirasi dari preferensi warna di `/reports/trip-profitability`, dibuat sistem styling terpusat berbasis CSS Variables:
    * `--theme-btn-emerald`, `--theme-btn-emerald-hover`, `--theme-tab-active`, `--theme-tab-active-hover`.
    * Variasi Button Global: `.btn-emerald` (solid emerald), `.btn-gradient` (emerald-teal gradient), `.btn-glass` (frosted glass transparan).
    * Variasi Tab & Toggle Global: `.tabs-container-pill` (kapsul melengkung frosted glass), `.tab-pill-active` (emerald menyala), `.tab-pill-inactive` (slate lembut), `.tab-pill-gradient`.
  - Mengintegrasikan variabel ini ke komponen dasar `<Button>` dan `<Tabs>` (`components/ui/button.tsx` dan `components/ui/tabs.tsx`) sehingga seluruh tombol default dan active tab di seluruh aplikasi otomatis mengadopsi tema emerald yang elegan.
  - Menyeragamkan selector sudut pandang (*viewMode*) pada `/reports/trip-profitability`, `/vehicles` (Kartu vs Tabel), `/accounts` (Hierarki Pohon vs Tabel), dan `/schedules` (Gantt 7 Hari, 14 Hari, 1 Bulan Penuh).
- **Penyelarasan Warna Dark Mode Menyeluruh**:
  - **`/dashboard`**: Seluruh 4 kartu metrik KPI, deretan pintasan cepat, widget rekening kas & bank, widget alert pengendalian internal, dan tabel monitoring operasional SPJ kini adaptif menggunakan `bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10` dengan teks kontras tinggi (`dark:text-white`).
  - **`/vehicles`**: Kartu statistik armada, katalog kartu bus (*Card View*), tabel bus (*Table View*), badge kepemilikan Lunas vs Leasing, serta seluruh modal dialog (spesifikasi fisik `VehicleDetailModal`, konfigurasi kursi kabin `VehicleModal`, dan master kelas kursi `SeatClassMasterModal`) kini 100% bebas dari kebocoran warna abu-abu terang.
  - **`/ap-invoices`**: Kartu metrik utang usaha, tombol servis makan RM dan bengkel, filter status/tipe vendor, serta tabel faktur tagihan dan riwayat pembayaran AP kini adaptif dalam tema gelap.
  - **`/ar-invoices`**: Kartu metrik piutang dan uang muka sewa wisata, tombol penerimaan DP 30% dan pelunasan 70%, serta tabel invoice AR dan kwitansi penerimaan pembayaran kini adaptif dalam tema gelap.
- **Investigasi & Perbaikan Seeder Foto Bus di Database PostgreSQL**:
  - Mengidentifikasi akar masalah mengapa kartu armada bus sebelumnya menampilkan *"Belum ada foto"*: Migrasi tabel `vehicle_images` dijalankan sebelum tabel `vehicles` di-seed sehingga relasi foto tidak terbentuk (0 baris di database).
  - Membuat migrasi seeder baru `ss-travel-backend/src/@configs/database/seeding/1888888888897-SeedVehicleImages.ts` dan mengeksekusinya via `yarn migration:run`.
  - Berhasil menghubungkan 20 foto beresolusi tinggi (eksterior cover dan interior kabin) untuk seluruh 10 armada bus (`SS-01` s.d. `SS-10`), menampilkan foto asli di halaman web dan modal rincian armada.
- **Verifikasi Kualitas Penuh**:
  - Seluruh 27 unit test suites backend (160 unit tests) lulus 100% PASS.
  - Build Frontend Vite TypeScript (`yarn build`) sukses 100% bebas error.

### 2026-10-25: Modul Treasury, Persetujuan Pemindahan Dana & Rekening Koran Digital Completed
- **Pemisahan Tegas Master Data vs Operasional Likuiditas**:
  - Halaman **`/cash-bank`**: Dipertahankan murni sebagai **Master Data Kas & Rekening Bank** (CRUD data rekening kas fisik, rekening bank, pemetaan akun COA, cost center, dan masking nomor rekening).
  - Halaman Baru **`/treasury`**: Terdaftar di bawah induk menu **Meja Kasir Pool** (`sequence: 3`) khusus operasional likuiditas kas & bank:
    * **Desain Visual Bersih & Netral (Clean & Subtle Aesthetics)**:
      - 4 Kartu Ringkasan Likuiditas KPI di bagian atas dengan kotak ikon netral lembut (`bg-muted text-muted-foreground`), angka tebal mono yang elegan, dan subteks informatif.
      - Seluruh ikon menggunakan wadah abu-abu netral (`bg-muted`), menghilangkan warna background kontras tinggi.
      - Seluruh badge menggunakan varian bersih `variant="outline"` dengan teks netral `text-muted-foreground`, serasi dan sejuk di mata pada tema terang maupun gelap.
    * **Tab 1: Rekening Koran Digital (*Bank Statement*)**:
      - Kartu visual rekening induk (penerimaan), operasional (pengeluaran), dan kas pool dengan saldo real-time GL.
      - **Preset Rentang Tanggal Cepat**: Tombol pintas 1-klik (*Bulan Ini*, *Bulan Lalu*, *30 Hari Terakhir*, *Tahun Berjalan*) serta pemilih tanggal kustom.
      - **Pencarian Cepat (*Live Search*)**: Menyaring instan berdasarkan nomor jurnal (`JV/...`), tanggal, dan uraian transaksi.
      - **Filter Tipe Dokumen & Arah Aliran**: Filter multi-kategori (*Semua Dokumen*, *SPJ Kru*, *Mutasi Transfer*, *Piutang AR*, *Utang AP*, *Kas Pool BKK*, *Jurnal Memorial*) serta pemilah arah dana (*Semua*, *Hanya Masuk/Debit*, *Hanya Keluar/Kredit*).
      - **Urutan Kronologis Fleksibel (*Sorting*)**: Beralih urutan tanggal dengan tombol sort atau klik header tabel (*Terlama &rarr; Terbaru / Kronologis* vs *Terbaru &rarr; Terlama*).
      - **Paginasi Lengkap**: Pengatur limit baris (10, 25, 50, 100 baris/halaman), navigasi nomor halaman, tombol Sebelumnya/Berikutnya, serta cetak dokumen A4 resmi.
    * **Tab 2: Riwayat Pemindahan Dana**:
      - Tabel mutasi dana dengan tombol **`[Detail]` (ikon mata `Eye`)** pada setiap baris untuk membuka modal dokumen transfer lengkap.
      - Modal permohonan transfer (`CreateTransferModal`) dengan template cerdas (Dropping Induk &rarr; Ops, Ops &rarr; Ops, Setor Kas Pool, Tarik Tunai Bank).
    * **Tab 3: Meja Persetujuan (Approval Desk)**:
      - Kartu antrean review pengajuan transfer berstatus `PENDING_APPROVAL` dengan tombol **`[Detail]`** untuk audit rincian sebelum tindakan.
      - **Otorisasi Murni Berbasis Custom Permission Menu (`actions?.approve`)**:
        * Menambahkan migrasi database `1782700000000-add-treasury-custom-actions.ts` yang mendaftarkan `availableActions: '["approve"]'` pada menu `/treasury` (`menus`) dan memberikan izin `actions: '{"approve": true}'` pada `role-menus` untuk `SUPER_ADMIN`, `DIRECTOR`, dan `FINANCE_MANAGER`.
        * Menghapus seluruh hardcode pengecekan nama role (`SUPER_ADMIN`, `DIRECTOR`, `FINANCE_MANAGER`) di frontend `TreasuryPage`. Logika otorisasi kini 100% didelegasikan ke `actions?.approve` dari hook `usePermission()`.
        * Memberikan fleksibilitas penuh bagi administrator untuk mengaktifkan atau mencabut hak approval per role secara dinamis melalui antarmuka Manajemen Role (`/roles`).
      - **Dialog Konfirmasi UI Modern (*Zero Native Browser Alert*)**:
        * Menghilangkan seluruh `window.confirm()` bawaan browser.
        * Aksi **`[✓ Setujui & Posting]`**: Membuka `ConfirmDialog` bertema primary dengan rincian nomor transfer, nominal rupiah, dan edukasi posting otomatis ke GL.
        * Aksi **`[✕ Tolak]`**: Membuka `ConfirmDialog` bertema danger lengkap dengan input form alasan penolakan wajib (*prompt input*).
        * Konsisten digunakan baik pada kartu antrean Tab 3 maupun di dalam modal `TransferDetailModal`.
    * **Modal Detail Dokumen Pemindahan Dana (`TransferDetailModal.tsx`)**:
      - Pratinjau dokumen transfer resmi (`TRF/YYMM/XXXX`) dengan alur visual rekening pengirim (kredit) dan penerima (debit).
      - Rincian nominal, tujuan dropping, bukti M-Banking/referensi, audit trail pemohon (*Maker*), tanggal pengajuan, serta informasi jurnal GL terposting (*Checker*).
      - Tombol **`[Cetak Bukti Transfer]`** siap print fisik (`window.print()`), serta tombol approval langsung di dalam modal.
- **Refaktor Query ke Pure TypeORM QueryBuilder (`CashBankService`)**:
  - Menghapus seluruh query SQL mentah (*raw queries*) dan menggantikannya dengan repositori resmi TypeORM `JournalLineEntity` (`lineRepo.createQueryBuilder('line')`).
  - Menangani pemetaan otomatis kolom `"createdAt"` dan relasi `line.journalEntry` secara aman dan portabel tanpa potensi error *column does not exist*.
  - Helper `calculateAccountBalance` menghitung saldo berjalan akun GL dari seluruh jurnal berstatus `POSTED` secara atomik.
- **Struktur Rekening Bank Korporat Terpisah (2 Induk + 4 Operasional) (`ss-travel-backend`)**:
  - Migrasi `1782500000000-create-fund-transfers.ts` menambahkan 6 akun COA baru:
    * `11111` — Bank BCA Induk (Pusat Penerimaan) $\to$ `BANK-BCA-MAIN`
    * `11112` — Bank Mandiri Induk (Pusat Penerimaan) $\to$ `BANK-MANDIRI-MAIN`
    * `11121` — Bank BCA Operasional AKAP $\to$ `BANK-BCA-OPS-AKAP`
    * `11122` — Bank BCA Operasional Wisata $\to$ `BANK-BCA-OPS-WIS`
    * `11123` — Bank Mandiri Operasional AKAP $\to$ `BANK-MANDIRI-OPS-AKAP`
    * `11124` — Bank Mandiri Operasional Wisata $\to$ `BANK-MANDIRI-OPS-WIS`
- **Sistem Pemindahan Dana (*Fund Transfers*) & Persetujuan Atasan (*Maker-Checker*)**:
  - Entitas `FundTransferEntity` (`fund_transfers`) mencatat permohonan dropping dana berdokumen resmi `TRF/YYMM/XXXX`.
  - Siklus status: `PENDING_APPROVAL` $\to$ `APPROVED` (atau `REJECTED`).
  - Posting Jurnal Otomatis via `AccountingPostingService` saat disetujui Manajer Keuangan / Direktur (Debit Rekening Penerima, Kredit Rekening Pengirim).
  - Controller `FundTransfersController` (`/api/v1/fund-transfers`) dengan otorisasi RBAC `CashBank:create` dan `CashBank:approve`.
- **Verifikasi Kualitas**:
  - Seluruh 27 test suites backend (160 unit tests) lulus 100%.
  - Build Backend NestJS dan Frontend Vite TypeScript lulus 100% bebas error.

### 2026-10-25: Dashboard Live & Cetak Dokumen Operasional SPJ / AR Completed (Refinement)
- **Backend Dashboard Module & REST API (`ss-travel-backend`)**:
  - `DashboardService`: Agregasi multi-tabel real-time untuk status armada (aktif di rute, standby garasi, bengkel), operasional SPJ (di jalan, menunggu meja kasir, selesai bulan ini), likuiditas kas fisik garasi + bank operasional (GL saldo berjalan akun `11101`, `11102`, `11103`, `11104`), alert piutang terbuka (AR), alert utang jatuh tempo (AP), kasus selisih kasir akun `11999` dalam investigasi FM, bon kas kecil status `SUBMITTED`, dan daftar perjalanan SPJ terbaru.
  - `DashboardController`: Endpoint `GET /api/v1/dashboard/summary` dengan proteksi otorisasi JWT & RBAC.
  - Unit test `dashboard.service.spec.ts` (2 tests) lulus 100%, total **27 test suites backend (159 unit tests) lulus 100%**.
- **Frontend Dashboard Utama Live (`ss-travel-frontend/src/pages/dashboard/index.tsx`)**:
  - Menggantikan kartu placeholder statis dengan tampilan kendali operasional & finansial real-time berbasis Glassmorphism.
  - 4 Kartu Metrik Utama KPI (Armada Bus di Rute vs Garasi, SPJ Aktif di Jalan vs Kasir, Total Kas & Bank GL, Piutang Terbuka AR).
  - Pintas Operasional Cepat (Booking Jadwal Bus, Monitoring SPJ Lapangan, Meja Kasir Pool, Kas Kecil BKK, Profitabilitas Trip).
  - Kolom Posisi Kas Operasional & Rekening Bank dengan saldo dinamis Rupiah.
  - Kolom Alert Keuangan & Pengendalian Internal (Jatuh tempo AP, piutang AR, selisih kasir akun 11999 Skenario 4, bon kas kecil BKK).
  - Tabel Monitoring Perjalanan SPJ Terbaru dengan link cepat navigasi.
- **Cetak Dokumen Fisik Surat Perintah Jalan (SPJ) Resmi Supir (`SpjPrintModal.tsx`)**:
  - Modal cetak dokumen fisik A4 standar industri transportasi bus PT SS Traveling Official (`window.print()`).
  - Kop surat resmi, tipe layanan (AKAP/Wisata), nomor lambung bus, pelat nomor, kapasitas kursi.
  - Susunan kru dinas (Pengemudi Utama / Driver 1, Pengemudi Pengganti / Driver 2, Kondektur/Pramugari).
  - Segmen rute leg, jam keberangkatan, manifes kursi, dan rumah makan servis makan rekanan (RM Taman Selera).
  - Tata tertib operasional dan kepatuhan keuangan (SOP Anti-Netting dan rekonsiliasi kasir maksimal 2 jam).
  - 4 Kolom paraf resmi: Dispatcher/Pengawas, Kasir Pool, Pengemudi 1, Pengemudi 2.
- **Cetak Faktur Tagihan AR & Kwitansi DP Sewa Wisata (`ArInvoicePrintModal.tsx`)**:
  - Modal cetak faktur invoice / kwitansi resmi PT SS Traveling untuk penagihan ke pelanggan sewa bus.
  - Kop surat resmi, nomor faktur, data instansi penyewa & PIC, referensi SPJ, tanggal faktur, dan tanggal jatuh tempo.
  - Tabel rincian paket sewa armada, subtotal, PPN, nilai faktur, pembayaran DP yang telah diterima, dan sisa tagihan pelunasan.
  - Petunjuk rekening pembayaran transfer Bank BCA Operasional No. Rek `8830-1928-31` a/n PT SS Traveling Official.
  - Kolom tanda tangan resmi Kasir Piutang Usaha (AR) dan Penyewa.
- **Verifikasi Kualitas Penuh**:
  - 27 unit test suites backend (159 unit tests) lulus 100%.
  - Backend NestJS `yarn build` sukses 100% bebas error.
  - Frontend Vite `yarn build` sukses 100% bebas error.

### 2026-10-25: Modul Kas Kecil Pool (Petty Cash) Completed (BE + FE)
- **Model Database & Migrasi PostgreSQL (`cash_transactions`)**:
  - Model `cash_transactions` untuk pencatatan transaksi kas kecil non-SPJ garasi pool (`transaction_no` format `BKK-KAS/YYMM/XXXX` & `BKM-KAS/YYMM/XXXX`, `cash_account_id` relasi ke `cash_accounts`, `type`: `DISBURSEMENT` / `REPLENISHMENT`, `amount`, `recipient`, `expense_account_id`, `source_bank_account_id`, `source_cash_account_id`, `vehicle_id`, `cost_center_id`, `category`, `description`, `receipt_no`, `status`: `DRAFT`, `SUBMITTED`, `VERIFIED`, `REJECTED`, `journal_entry_id`, `created_by_id`, `verified_by_id`, `verified_at`).
  - Enums: `CashTransactionType`, `CashTransactionStatus`, `PettyCashCategory` (`FACILITY_SNACK`, `STANDBY_CREW`, `DEADHEAD_INSENTIF`, `POOL_SUPPLIES`, `OVERTIME_MEKANIK`, `OFFICE_CONSUMPTION`, `OFFICE_TRAVEL`, `WORKSHOP_EMERGENCY`, `OTHER`).
  - Migrasi `1782300000000-create-cash-transactions.ts` sukses dieksekusi 100% pada database PostgreSQL lengkap dengan seeder data riil kas kecil garasi (Replenishment Rp 10jt, snack kabin bus SS-01 Rp 350rb, uang makan standby driver Rp 150rb, insentif langsir SS-03 Rp 200rb, sabun cuci bus Rp 120rb, kopi lembur Rp 180rb).
- **Service Layer & Accounting Core Integration (`ss-travel-backend`)**:
  - `PettyCashService`:
    - `getSummary`: Menghitung saldo berjalan kas kecil dari buku besar GL atau mutasi bersih transaksi, total pengeluaran bulan ini, antrean nota menunggu verifikasi akuntan (`SUBMITTED`), dan transaksi hari ini.
    - `getTransactions`: Kueri daftar mutasi kas kecil dengan filter tanggal, rekening kas, kategori beban, status verifikasi, dan pencarian teks.
    - `createDisbursement`: Menerbitkan Bukti Kas Keluar (BKK) dengan penomoran concurrency-safe `BKK-KAS/YYMM/XXXX` via `DocumentSequenceService`, validasi akun postable, dan opsi langsung posting GL jika `autoVerify`.
    - `createReplenishment`: Pencairan dana pengisian kembali kas kecil (BKM) dari rekening Bank BCA Operasional (`11104`) atau Kas Induk Pool (`11101`) dengan posting jurnal otomatis Debit `11103 Kas Kecil Pool`, Kredit `11104 Bank BCA` / `11101 Kas Induk`.
    - `verifyTransaction`: Otorisasi verifikasi nota oleh Akuntan dan posting jurnal otomatis Debit Akun Beban (52104 / 53105 / 53106 / 57102 / 57107 / 57108), Kredit `11103 Kas Kecil Pool` via `AccountingPostingService`.
    - `rejectTransaction`: Penolakan nota pengeluaran kas kecil dengan alasan wajib.
    - `deleteTransaction`: Pembatalan transaksi jika belum berstatus `VERIFIED`.
  - `PettyCashController`: Endpoint REST API `/api/v1/petty-cash` lengkap dengan dokumentasi Swagger dan proteksi izin `@RequirePermissions('PettyCash:...')`.
  - Unit test `petty-cash.service.spec.ts` (8 tests) lulus 100%, total 26 test suites backend (157 unit tests) lulus 100%.
- **Frontend Halaman & Modal Terpadu (`ss-travel-frontend`)**:
  - API Client Service: `PettyCashService` (`src/services/petty-cash.service.ts`) terstandarisasi tanpa leading slash.
  - Halaman **Kas Kecil Pool (`/petty-cash`)**: 4 kartu metrik live (Sisa Saldo Kas Kecil, Pengeluaran Bulan Ini, Menunggu Verifikasi Akuntan, Aktivitas Hari Ini), toolbar filter kaya, dan tabel riwayat mutasi kas kecil.
  - Modal **Input Pengeluaran Kas Kecil BKK (`CreatePettyCashModal.tsx`)**: 8 tombol preset cepat SOP akuntansi bus (Standby Driver 53105, Langsir Armada 53106, Snack Onboard 52104, Cuci Bus & ATK 57102, Lembur Mekanik 57107, Kopi Piket 57108, Transport Dinas 57109, Sparepart Darurat 55102), selector armada bus, format rupiah titik, dan checkbox langsung posting GL.
  - Modal **Pengisian Kembali Kas Kecil BKM (`ReplenishPettyCashModal.tsx`)**: Form transfer bank atau kas pool induk ke kas kecil garasi.
  - Modal **Detail & Cetak Slip Voucher Resmi Kasir BKK/BKM (`PettyCashDetailModal.tsx`)**: Preview jurnal GL terposting, tanda tangan otorisasi (Penerima, Kasir Pool, Akuntan), tombol verifikasi & tolak bon, serta cetak voucher siap print fisik.
  - Rute `/petty-cash` didaftarkan di `AppRouter`.
- **Verifikasi Kualitas Penuh**:
  - 26 unit test suites backend (157 tests) lulus 100%.
  - Backend NestJS `yarn build` sukses 100% bebas error.
  - Frontend Vite `yarn build` sukses 100% bebas error.

### 2026-10-25: Stage 9 Completed & Stabilized — Laporan Finansial, Trip Profitability (Margin), & Tutup Buku Bulanan (BE + FE)
- **Hotfix & Stabilisasi Relasi / Skema TypeORM**:
  - Memperbaiki pemanggilan relasi kru di `TripProfitabilityService` dan `PeriodClosingService` dari `crewAssignments.user` ke `crewAssignments.crew`.
  - Menyelaraskan filter tanggal jadwal perjalanan ke `schedule.plannedDepartureAt`.
  - Menjalankan migrasi `1782100000000-add-is-active-to-period-close-checks.ts` dan `1782200000000-fix-period-close-checks-timestamps.ts` untuk memastikan kolom `is_active`, `"createdAt"`, dan `"updatedAt"` tersedia sesuai kontrak TypeORM `BaseEntity`.
  - Seluruh fungsionalitas laporan profitabilitas trip, buku besar/neraca, dan checklist tutup buku 6-poin teruji berjalan normal tanpa error di Backend & Frontend.
- **Model Database & Migrasi PostgreSQL (`period_close_checks`, `fiscal_periods.checklist_snapshot`)**:
  - `period_close_checks`: Entitas audit checklist penutupan buku bulanan per periode (`period_id`, `check_code`, `check_name`, `status`: `PASSED`, `WARNING`, `BLOCKED`, `details`: JSONB, `checked_at`, `checked_by`).
  - Kolom `checklist_snapshot` (JSONB) pada tabel `fiscal_periods` untuk menyimpan arsip permanen hasil audit 6-point checklist saat penutupan buku dieksekusi.
  - Migrasi `1782000000000-create-period-closing-and-reports.ts` sukses dieksekusi 100% pada database PostgreSQL.
- **Service Layer & Domain Accounting Engine (`ss-travel-backend`)**:
  - `FinancialReportsService`:
    - `getGeneralLedger`: Menghasilkan Buku Besar (GL) per akun dan rentang tanggal dengan saldo awal sebelum periode, mutasi debit/kredit baris-demi-baris dengan referensi dokumen sumber, dan running balance dinamis berdasarkan saldo normal (`DEBIT` vs `CREDIT`).
    - `getTrialBalance`: Menghasilkan Neraca Saldo lengkap (Saldo Awal Debit/Kredit, Mutasi Periode Debit/Kredit, dan Saldo Akhir Debit/Kredit) dengan validasi matematis keseimbangan total (`isBalanced`).
    - `getIncomeStatement`: Laporan Laba Rugi Komprehensif (Pendapatan Operasional kelompok 4 & 81, Beban Langsung Armada & Fasilitas 51 & 52, Beban Kru 53, Beban Agen/Korlap 54, Beban Bengkel 55, Beban Pool & Lainnya 56-59, Gross Profit, Operating Profit, dan Net Income).
    - `getBalanceSheet`: Neraca Keuangan posisi per tanggal (Aset kelompok 1, Liabilitas kelompok 2, Ekuitas kelompok 3, dan Laba/Rugi Bersih Berjalan, dengan validasi seimbang Aset = Liabilitas + Ekuitas).
  - `TripProfitabilityService`:
    - Laporan Margin Kontribusi Perjalanan Bus dengan 2 sudut pandang sesuai Blueprint Bab 16 & Skenario 3:
      - *Tampilan Per Bus (`BY_BUS`)*: Mengisolasi kinerja armada individual fisik (misal: defisit bus rusak SS-01 yang menanggung derek & bengkel darurat Rp 1.5jt vs margin bus pengganti SS-03 penerus rute).
      - *Tampilan Per Kelompok Perjalanan (`BY_JOURNEY_GROUP`)*: Konsolidasi 1 unit ekonomi perjalanan utuh yang menyatukan SPJ Induk (SS-01) dan SPJ Pengganti (SS-03), menggabungkan omzet tiket + kargo (Rp 6.35jt), biaya solar, tol, makan kru, serta perbaikan darurat untuk menyajikan margin kontribusi rute Tangerang-Yogya yang sebenarnya tanpa distorsi (+Rp 2.25jt s.d. +Rp 2.715jt / ~42.75%).
    - `getTripProfitabilityDetail`: Audit trail lengkap per perjalanan mencakup rincian akun pendapatan, breakdown pos beban langsung, daftar armada terkait, dan seluruh entri jurnal terposting.
  - `PeriodClosingService`:
    - Checklist Otomatis 6-Poin:
      1. `JOURNAL_BALANCE`: Memverifikasi seluruh jurnal berstatus `POSTED` seimbang dan tidak ada jurnal `DRAFT` tertinggal (`PASSED` / `BLOCKED`).
      2. `CASHIER_SPJ_STATUS`: Mendeteksi dokumen SPJ yang belum tuntas di meja kasir pool sebagai exception peringatan sesuai Blueprint Bab 5 (`WARNING`, BUKAN pemblokir tutup buku).
      3. `UNRESOLVED_DISCREPANCY_11999`: Memverifikasi saldo akun penampung `11999` dan kasus investigasi terbuka FM sesuai Skenario 4 (`WARNING`, Kemerdekaan Tutup Buku Unblocked).
      4. `CASH_BANK_RECON`: Merekonsiliasi posisi saldo kas fisik pool (11101, 11102, 11103) dan bank operasional (11104).
      5. `OPEN_AR_AP`: Menyajikan ringkasan saldo terbuka faktur piutang (AR) dan tagihan vendor (AP).
      6. `TRIAL_BALANCE_EQUAL`: Memvalidasi neraca saldo akhir seimbang (`PASSED` / `BLOCKED`).
    - `closePeriod`: Mengunci periode fiskal menjadi `CLOSED`, mencatat `closedBy`, `closedAt`, alasan, dan snapshot audit checklist ke database.
    - `reopenPeriod`: Otorisasi pembukaan kembali periode tertutup untuk Finance Manager dengan kewajiban input alasan audit tertulis.
- **REST Endpoints & Controllers**:
  - `GET /api/v1/reports/general-ledger`, `GET /api/v1/reports/trial-balance`, `GET /api/v1/reports/income-statement`, `GET /api/v1/reports/balance-sheet`.
  - `GET /api/v1/reports/trip-profitability`, `GET /api/v1/reports/trip-profitability/:id`.
  - `GET /api/v1/period-closing/periods`, `GET /api/v1/period-closing/:periodId/checklist`, `POST /api/v1/period-closing/:periodId/run-checklist`, `POST /api/v1/period-closing/:periodId/close`, `POST /api/v1/period-closing/:periodId/reopen`.
- **Frontend Halaman & Modal Terpadu (`ss-travel-frontend`)**:
  - API Client Services: `ReportService` (`src/services/report.service.ts`) dan `PeriodClosingService` (`src/services/period-closing.service.ts`).
  - Halaman **Laporan Profitabilitas Trip (`/reports/trip-profitability`)**: 4 kartu metrik live (Omzet, Beban Langsung, Margin Bersih, % Margin), toolbar filter rute & layanan, toggle sudut pandang *Per Kelompok Perjalanan* vs *Per Bus Fisik*, tabel breakdown performa SPJ, dan modal **Audit Detail Margin Trip (`TripProfitabilityDetailModal.tsx`)**.
  - Halaman **Buku Besar & Neraca Saldo (`/reports/general-ledger`)**: 4 Tab navigasi terpadu (Buku Besar Akun COA dengan running balance, Neraca Saldo Saldo Awal/Mutasi/Saldo Akhir, Laporan Laba Rugi Komprehensif berjenjang, dan Neraca Keuangan Aktiva vs Pasiva).
  - Halaman **Tutup Buku Bulanan (`/period-closing`)**: Selector periode fiskal, banner status periode, kartu kesiapan penutupan (Ready to Close vs Blocked), banner edukasi kepatuhan SOP akuntansi bus PT SS Traveling Official, grid 6-point checklist interaktif, modal konfirmasi **Kunci & Tutup Buku (`ClosePeriodModal.tsx`)**, dan modal otorisasi **Buka Kembali Periode (`ReopenPeriodModal.tsx`)**.
- **Verifikasi Kualitas Penuh**:
  - 25 unit test suites backend (149 tests total) lulus 100%.
  - Backend NestJS `yarn build` sukses 100% bebas error.
  - Frontend Vite `yarn build` sukses 100% bebas error.

### 2026-10-22: Stage 8 Completed — Modul Utang Usaha (AP) & Piutang Usaha (AR) (BE + FE)
- **Model Database & Migrasi PostgreSQL (`ap_invoices`, `ap_invoice_lines`, `ap_payments`, `ap_allocations`, `ar_invoices`, `ar_invoice_lines`, `ar_receipts`, `ar_allocations`)**:
  - `ap_invoices` & `ap_invoice_lines`: Header dan rincian faktur tagihan rekanan vendor (`bill_no`, `vendor_invoice_no`, `vendor_type`: `RESTAURANT`, `WORKSHOP`, `AGENT`, `OTHER`, `ap_account_id`: `21101` RM, `21102` Bengkel, `22101` Agen). Lines mencakup akun beban debit (`51102`, `55101`, `54101`), kupon riil, manifes pax SPJ, catatan selisih, dan dimensi armada/SPJ.
  - `ap_payments` & `ap_allocations`: Pencatatan bukti bayar utang vendor via Bank BCA (`11104`) atau Kas Pool (`11101`) dengan alokasi otomatis ke faktur dan pembaruan status faktur (`PAID` / `PARTIALLY_PAID`).
  - `ar_invoices` & `ar_invoice_lines`: Header dan rincian invoice piutang usaha (`invoice_no`, `customer_id`, `trip_id`, `ar_account_id`: `12101`, status `DRAFT`, `APPROVED`, `PARTIALLY_PAID`, `PAID`, `CANCELLED`).
  - `ar_receipts` & `ar_allocations`: Pencatatan penerimaan pembayaran piutang dan penerimaan DP Sewa Wisata 30% (`is_down_payment = true`, liabilitas akun `24101`).
  - Migrasi `1781900000000-create-ar-and-ap-invoices.ts` dan seeder data riil Skenario 1 (Tagihan RM Taman Selera Rp 1.050.000), Skenario 2 (DP 30% Rp 5.250.000 & Invoice Pelunasan 70% Rp 12.250.000), serta Skenario 3 (Tagihan Bengkel Cirebon Diesel Motor Rp 2.500.000) `1888888888896-SeedArAndApData.ts`.
- **Service Layer & Accounting Engine (`ss-travel-backend`)**:
  - `ApService`:
    - `findUnbilledSpjsForRestaurant`: Tarik daftar SPJ AKAP yang belum pernah ditagihkan oleh restoran mitra dengan validasi ketat Anti-Double Billing.
    - `createRestaurantBill`: Penerbitan tagihan servis makan berkala (Skenario 1) dengan audit jumlah kupon riil vs manifes fisik dan warning over-capacity.
    - `approveApInvoice`: Posting jurnal utang atomik satu pintu via `AccountingPostingService` (Debit Beban `51102` / `55101` / `54101`, Kredit Utang `21101` / `21102` / `22101`).
    - `createPayment`: Pelunasan tagihan AP via transfer bank atau kas pool dengan posting jurnal otomatis.
  - `ArService`:
    - `createDownPaymentReceipt`: Penerimaan DP sewa wisata 30% (Skenario 2) dengan posting jurnal Debit Bank BCA `11104` dan Kredit `24101 Pendapatan Diterima di Muka (DP Sewa Wisata)`.
    - `createCharterPelunasanInvoice`: Penerbitan faktur pelunasan 70% kontrak sewa wisata terkait SPJ dan Customer ke akun `12101`.
    - `createReceipt`: Pencatatan pelunasan piutang dengan alokasi invoice dan posting jurnal Debit Bank `11104`, Kredit Piutang `12101`.
- **REST Endpoints & Controllers**:
  - AP Endpoints: `GET /api/v1/ap/unbilled-spjs/:restaurantId`, `POST /api/v1/ap/restaurant-bill`, `POST /api/v1/ap/invoices`, `GET /api/v1/ap/invoices`, `GET /api/v1/ap/invoices/:id`, `PUT /api/v1/ap/invoices/:id/approve`, `PUT /api/v1/ap/invoices/:id/cancel`, `POST /api/v1/ap/payments`, `GET /api/v1/ap/payments`.
  - AR Endpoints: `POST /api/v1/ar/down-payment`, `POST /api/v1/ar/charter-pelunasan`, `POST /api/v1/ar/invoices`, `GET /api/v1/ar/invoices`, `GET /api/v1/ar/invoices/:id`, `PUT /api/v1/ar/invoices/:id/approve`, `POST /api/v1/ar/receipts`, `GET /api/v1/ar/receipts`, `GET /api/v1/ar/charter-status/:tripId`.
- **Frontend Halaman, Modal Terpadu & Penyempurnaan UI/UX (`ss-travel-frontend`)**:
  - Services `ApService` (`src/services/ap.service.ts`) dan `ArService` (`src/services/ar.service.ts`) terstandarisasi tanpa leading slash.
  - Halaman **Tagihan Vendor / AP Invoices (`/ap-invoices`)**: 4 kartu metrik live, tab daftar tagihan vs riwayat pembayaran, modal **`[+ Tagihan Servis Makan Restoran]`** dengan dialog **`[+ Tarik SPJ Belum Ditagih]`**, modal **`[+ Tagihan Vendor Bengkel / Umum]`**, modal **`[Bayar Faktur AP]`**, dan modal detail faktur AP dengan preview jurnal terposting.
  - Halaman **Piutang Usaha / AR Invoices (`/ar-invoices`)**: 4 kartu metrik piutang & DP, modal **`[+ Terima DP Sewa Wisata (30%)]`** (Skenario 2), modal **`[+ Invoice Pelunasan Wisata (70%)]`**, modal **`[+ Invoice Piutang Umum (AR)]`**, modal **`[Pelunasan Piutang]`**, dan modal detail invoice AR.
  - **Penyempurnaan Ergonomi & Tata Letak Modal (UI/UX Overhaul)**:
    - *Pelebaran Modal Transaksi*: Seluruh modal diperlebar secara proporsional (`max-w-5xl` / `1024px+` untuk faktur tagihan AP, AR umum, dan tagihan berkala RM; `max-w-2xl` / `672px` untuk DP 30%, Pelunasan 70%, Bukti Bayar AP, dan Bukti Terima AR).
    - *Pengelompokan Akun COA Terstruktur (`<optgroup>`)*: Mengatasi kebingungan user dalam memilih akun buku besar dengan menyusun dropdown COA ke dalam kategori fungsional resmi akuntansi bus (51 Beban Langsung Armada, 52 Beban Tol & Parkir, 53 Beban Kru, 54 Beban Keagenan, 55 Beban Perawatan Bengkel & Sparepart, 57 Beban Umum & Pool, 211 Utang Usaha Vendor, 212 Utang Gaji & Akrual, 121 Piutang Usaha, 41 Pendapatan AKAP, 42 Pendapatan Wisata) lengkap dengan badge rekomendasi template otomatis (`★ Rekomendasi Template`).
    - *Layout Kartu Berjenjang (Two-Tier Line Items)*: Menghilangkan kesan sempit dan penumpukan input pada rincian baris biaya dengan memisahkan baris atas (Deskripsi barang/jasa & pilihan armada bus) dan baris bawah (Pilihan Akun COA Debit/Kredit, Qty, Harga Satuan format titik, tombol hapus, dan subtotal dinamis).
    - *Pemisah Ribuan & Shortcut Pelunasan*: Format mata uang otomatis titik (`.`) saat pengetikan nominal dan tombol pintas *"Bayar Lunas"* untuk kalkulasi seketika.
- **Verifikasi Kualitas Penuh**:
  - 22 unit test suites backend (136 tests total) lulus 100%.
  - Frontend TypeScript `yarn build` sukses 100% bebas error.

### 2026-10-21: Stage 7 Completed — Meja Kasir Pool, Settlement Kas Kru, & Resolusi Selisih Kasir (Anti-Netting)
- **Model Database & Migrasi PostgreSQL (`crew_cash_settlements`, `crew_cash_remittances`, `crew_cash_remittance_allocations`, `crew_cash_discrepancies`)**:
  - `crew_cash_settlements`: Header dokumen rekonsiliasi kas meja kasir pool per SPJ (`settlement_no`, `status`: `DRAFT`, `SUBMITTED`, `VERIFIED`, `REJECTED`), status independen Dua Kantong Kas Kru (`uj_status`: `PENDING`, `BALANCED`, `DISCREPANCY`; `revenue_status`: `PENDING`, `MATCHED`, `DISCREPANCY_RECORDED`), pelacakan kas fisik kasir (`total_cash_received`, `total_cash_paid`), nomor voucher resmi kasir (`bkm_no`, `bkk_no`), dan foreign key ke jurnal rekonsiliasi yang terbentuk (`journal_entry_id`).
  - `crew_cash_remittances`: Pencatatan setoran uang fisik aktual bruto penerimaan dari kru bus ke laci kasir pool (`remittance_no`, `depositor_crew_id`, `amount`, `cash_account_id`, `payment_method`: `CASH`, `BANK_TRANSFER`, `status`: `VERIFIED`).
  - `crew_cash_remittance_allocations`: Tabel relasi pelunasan setoran kas aktual ke masing-masing deklarasi tiket fisik dan kargo paket bagasi bus.
  - `crew_cash_discrepancies`: Register temuan selisih kas kasir (Lapis 2 Jalur Sistemik) (`discrepancy_no`, `source_type`: `UJ_EXPENSE_UNVERIFIED`, `REVENUE_SHORTAGE`, `REVENUE_OVERAGE`, `OTHER`), nominal selisih `difference_amount`, alasan kru, kronologi telematika GPS, status resolusi (`PENDING_INVESTIGATION`, `RESOLVED`, `REJECTED`), keputusan Finance Manager (`COMPANY_WAIVER`, `CHARGE_TO_CREW`, `ALLOCATION_CORRECTION`), dan akun buku besar tujuan (`resolution_account_id`: `58101` atau `12901`).
  - Migrasi `1781800000000-create-crew-cash-settlements-and-discrepancies.ts` dan seeder data riil Skenario 1 (AKAP normal seimbang) & Skenario 4 (nota BBM darurat Palimanan hilang Rp 300rb dalam investigasi FM) `1888888888895-SeedCashierSettlementData.ts` sukses dieksekusi 100% pada PostgreSQL.
- **Service Layer & Domain Accounting Engine (`ss-travel-backend`)**:
  - `CashierSettlementService`:
    - Perhitungan real-time Dua Kantong Kas Kru (Anti-Netting) dari mutasi database live.
    - Gerbang validasi kelayakan settlement: hanya dapat berstatus `VERIFIED` bila `uj_status === 'BALANCED'` dan `revenue_status === 'MATCHED' | 'DISCREPANCY_RECORDED'`.
    - Otomatisasi penerbitan nomor Bukti Kas Masuk (BKM) dan Bukti Kas Keluar (BKK) kru via `DocumentSequenceService`.
    - Posting Jurnal Rekonsiliasi SPJ atomik via `AccountingPostingService`: menutup saldo UJ `13101` ke Rp 0, mendebit `11101` Kas Pool untuk kas fisik bersih, mendebit beban-beban operasional sah, dan mengkredit pendapatan.
    - Kemerdekaan Tutup Buku Bulanan (*Period Closing Unblocked*): Pengalihan selisih kas yang masih dalam investigasi ke akun penampung `11999 Selisih Kas Operasional Sementara` sehingga penutupan buku bulanan tidak terblokir.
  - `CashierDiscrepancyService`:
    - Pencatatan temuan selisih transparan (Lapis 2 Jalur Sistemik) dengan pengubahan status SPJ ke `DISCREPANCY`.
    - Otorisasi Putusan Finance Manager:
      - Opsi A (`COMPANY_WAIVER`): Membebankan selisih ke perusahaan (akun `58101 Beban Selisih Kasir Pool`), mengubah status UJ ke `BALANCED`, dan memposting jurnal rekonsiliasi SPJ seimbang (Skenario 4 Kasus 2).
      - Opsi B (`CHARGE_TO_CREW`): Mengakui piutang klaim kru (akun `12901 Piutang Klaim Selisih Kas Kru`), mengubah status UJ ke `BALANCED`, dan memposting jurnal rekonsiliasi SPJ seimbang.
- **REST API Endpoints & RBAC Security**:
  - Cashier Desk: `GET /api/v1/cashier/pending-spjs`, `GET /api/v1/cashier/settlements`, `GET /api/v1/cashier/spjs/:spjId/summary`, `POST /api/v1/cashier/settlements`, `POST /api/v1/cashier/settlements/:id/unblock-period-closing`.
  - Discrepancy Hub: `GET /api/v1/cashier/discrepancies`, `GET /api/v1/cashier/discrepancies/:id`, `POST /api/v1/cashier/discrepancies`, `PUT /api/v1/cashier/discrepancies/:id/resolve`.
- **Frontend Halaman Meja Kasir Pool (`/cashier`) & Modal Terpadu (`ss-travel-frontend`)**:
  - Service `CashierService` (`src/services/cashier.service.ts`) terstandarisasi tanpa leading slash.
  - Halaman **Meja Kasir Pool (`src/pages/cashier/index.tsx`)**: 4 kartu metrik live (SPJ Siap Settle, Menunggu Investigasi FM, Settlement Tuntas, Kas Fisik Masuk Hari Ini) dan 3 Tab navigasi (SPJ Siap Rekonsiliasi, Riwayat Dokumen Settlement, dan Pusat Investigasi Selisih FM Hub).
  - Modal **Rekonsiliasi Kasir Pool (`CashierSettlementModal.tsx`)**:
    - Kartu visual Kantong 1 Uang Jalan (Plafon vs Nota vs Sisa Fisik Kembali) dengan indikator saldo & badge status.
    - Kartu visual Kantong 2 Setoran Kas Kru dengan kalkulator bantuan Musyawarah Kru di Meja Kasir (Lapis 1).
    - Ringkasan fisik laci kasir pool (BKM masuk, BKK keluar pembayaran tunai hak kru, net kas pool).
  - Modal **Otorisasi Putusan Manajer Keuangan (`DiscrepancyResolutionModal.tsx`)**:
    - Layar khusus Finance Manager untuk menelaah temuan kasir, alasan kru, dan bukti telematika GPS.
    - Pilihan putusan radio interaktif (Dispensasi Perusahaan `58101` vs Klaim Piutang Kru `12901`) dan eksekusi posting jurnal SPJ seimbang.
  - Modal **Voucher Resmi Kasir BKM & BKK (`CashReceiptVoucherModal.tsx`)**:
    - Tampilan tanda terima resmi PT SS Traveling Indonesia siap cetak fisik printer (`window.print()`).
  - Modal **Pencatatan Selisih Sistemik Kasir (`CreateDiscrepancyModal.tsx`)**.
  - Pendaftaran rute baru `/cashier` di `AppRouter`.
- **Verifikasi Kualitas Penuh**:
  - 20 unit test suites backend (129 tests total) lulus 100%.
  - Frontend TypeScript `yarn build` sukses 100% bebas error.

### 2026-10-21: Stage 6 Completed — Uang Jalan (UJ), Biaya Operasional SPJ (BBM/Tol), & Deklarasi Penerimaan Kas Kru (Anti-Netting)
- **Model Database & Migrasi PostgreSQL (`spj_expenses`, `spj_uj`, `spj_uj_disbursements`, `spj_uj_expenses`, `spj_uj_returns`, `spj_uj_additional_requests`, `spj_revenue_declarations`, `crew_meal_payments`)**:
  - `spj_expenses`: Pencatatan beban riil perjalanan armada (`expense_type`: `FUEL`, `TOLL`, `PARKING`, `RETRIBUTION`, `RESTAURANT_MEAL_SERVICE`, `COORDINATOR_FEE`, `CREW_LODGING`, `EMERGENCY_REPAIR`, `TOWING`, dll.), metadata solar BBM (volume liter, odometer KM, SPBU lokasi), nomor struk nota, status verifikasi akuntansi (`PENDING`, `APPROVED`, `REJECTED`), dan sumber pendanaan (`UJ`, `OFFICE_CASH`, `OFFICE_BANK`, `CREW_POCKET`, `OFFICE_AP`).
  - `spj_uj`: Rekening amplop pertanggungjawaban UJ per SPJ (`crew_id` pemegang UJ, `status`: `DRAFT`, `DISBURSED`, `BALANCED`, `DISCREPANCY`), akumulasi live (`total_disbursed`, `total_spent`, `total_returned`, `balance`), serta relasi estafet darurat `rollover_from_spj_id` & `rollover_to_spj_id` (Skenario 3).
  - `spj_uj_disbursements`: Pencairan UJ bertahap multi-line (`INITIAL` di pool garasi, `ADDITIONAL` via bank di jalan, `ROLLOVER_IN`), referensi BKK kas keluar, metode pembayaran (`CASH`, `BANK_TRANSFER`, `ROLLOVER`), dan akun sumber.
  - `spj_uj_expenses`: Relasi m:n pemotongan saldo amplop UJ otomatis saat nota lapangan diinput dengan sumber dana UJ.
  - `spj_uj_returns`: Pencatatan fisik pengembalian sisa saldo UJ kru di meja kasir pool saat kepulangan bus (referensi BKM kas masuk, status otomatis `BALANCED` saat saldo habis).
  - `spj_uj_additional_requests`: Form pengajuan tambahan UJ oleh kru di tengah rute dinas dengan persetujuan kasir/dispatcher (`PENDING` ➔ `APPROVED` / `REJECTED`).
  - `spj_revenue_declarations`: Penerapan tegas prinsip **Anti-Netting Kas Kru** (Addendum v1.9 & Skenario 1) untuk tiket tunai langsung naik pool (`TICKET_CASH`), titipan setoran agen terminal (`AGENT_DEPOSIT`), kargo motor (`CARGO_MOTORCYCLE`), kargo paket/kardus (`CARGO_BOX`), dan pelunasan sewa wisata di lapangan (`CHARTER_CASH`).
  - *Dynamic Crew Cargo Commission*: Perhitungan otomatis hak komisi kru kargo (preset 15%, 20%, 25% atau custom) yang otomatis mendaftarkan hak rupiah kru ke tabel `crew_meal_payments` kategori `CARGO_COMMISSION`.
  - `crew_meal_payments`: Manajemen hak kompensasi kru per SPJ (uang makan `MEAL_ALLOWANCE`, premi ritase `TRIP_INCENTIVE`, bonus full-seat `FULL_SEAT_BONUS`, komisi kargo `CARGO_COMMISSION`), status pembayaran (`PENDING`, `PAID`, `CANCELLED`), serta dukungan **Early Payout Mid-Trip** via transfer bank (Skenario 2).
  - Migrasi `1781700000000-create-spj-uj-expenses-and-revenue.ts` dan seeder data riil `1888888888894-SeedSpjFinanceData.ts` sukses dieksekusi 100% pada PostgreSQL.
- **Service Layer & Domain Accounting Logic (`ss-travel-backend`)**:
  - `SpjUjService`: Logika pencairan multi-line, auto-update saldo amplop via `MoneyHelper`, penanganan return fisik, approval tambahan UJ, dan eksekusi estafet **UJ Rollover** saat armada breakdown di tol (Skenario 3).
  - `SpjExpensesService`: Validasi nota fisik & odometer, auto-deduct saldo amplop UJ jika `paymentSource === 'UJ'`, verifikasi kasir, dan pengembalian saldo UJ jika pengeluaran dibatalkan.
  - `SpjRevenueService`: Penegakan prinsip Anti-Netting (kas bruto disetor utuh), perhitungan dinamis komisi kargo kru 20%, dan pendaftaran otomatis kompensasi kru.
  - `CrewMealPaymentsService`: Sinkronisasi otomatis uang makan & premi dari snapshot penugasan kru (`syncFromCrewAssignments`), serta eksekusi transfer uang dapur di tengah perjalanan wisata (`disburseEarlyPayment`, Skenario 2).
- **REST API Endpoints & RBAC Security**:
  - UJ: `GET /api/v1/spjs/:id/uj`, `POST /api/v1/spjs/:id/uj/disburse`, `POST /api/v1/spjs/:id/uj/return`, `POST /api/v1/spjs/:id/uj/additional-request`, `PUT /api/v1/spjs/uj/additional-requests/:requestId/process`, `POST /api/v1/spjs/:id/uj/rollover`.
  - Expenses: `GET /api/v1/spjs/:id/expenses`, `POST /api/v1/spjs/:id/expenses`, `PUT /api/v1/spjs/expenses/:expenseId/verify`, `DELETE /api/v1/spjs/expenses/:expenseId`.
  - Revenues: `GET /api/v1/spjs/:id/revenues`, `POST /api/v1/spjs/:id/revenues`, `PUT /api/v1/spjs/revenues/:revenueId/verify`, `DELETE /api/v1/spjs/revenues/:revenueId`.
  - Crew Payments: `GET /api/v1/spjs/:id/crew-payments`, `POST /api/v1/spjs/:id/crew-payments`, `POST /api/v1/spjs/:id/crew-payments/sync`, `POST /api/v1/spjs/crew-payments/:paymentId/early-disburse`.
- **Frontend `SpjFinanceModal.tsx` & Service Client (`ss-travel-frontend`)**:
  - Service `SpjFinanceService` dengan pemanggilan Axios terstandarisasi tanpa leading slash (`api.get('api/v1/spjs/...')`).
  - Modal komprehensif `SpjFinanceModal` dengan 4 sub-tab:
    1. *Uang Jalan (UJ)*: 4 kartu metrik saldo amplop, tabel multi-line disbursement, riwayat return fisik, dialog pencairan kasir, dan tombol rollover estafet breakdown.
    2. *Biaya Operasional SPJ*: Rincian nota BBM solar (liter + odometer + SPBU), tol, parkir, servis makan, serta tombol verifikasi kasir.
    3. *Deklarasi Penerimaan Kas Kru*: Form tiket langsung & kargo dengan live slider persentase komisi kru (15%, 20%, 25%) dan kalkulator instan net setoran ke kantor.
    4. *Hak Kompensasi Kru*: Daftar hak kompensasi per supir/kondektur, tombol sinkronisasi penugasan, dan modal transfer nafkah keluarga kru di jalan (*Early Payout*).
  - Tombol aksi cepat `[💰 Keuangan & UJ]` pada setiap baris tabel dokumen SPJ dan footer detail SPJ.
- **Verifikasi Kualitas Penuh**:
  - 18 unit test suites backend (121 tests total) lulus 100%.
  - Frontend TypeScript `yarn build` sukses 100% bebas error.

### 2026-10-21: Stage 5 Enhancement — Visualisasi Segmen 2 Leg AKAP, Fleksibilitas Kompensasi Kru (Addendum v1.19), dan Review SPJ Modal
- **Addendum v1.19 Diresmikan di Blueprint**:
  - Membakukan prinsip kesetaraan satuan: Di AKAP $1 \text{ Hari} = 1 \text{ Leg}$ (rute PP = 2 Leg/2 Hari, rute engkel = 1 Leg/1 Hari). Di pariwisata dihitung berdasarkan durasi hari pemakaian kalender ($N \text{ Hari}$).
  - Mengadopsi variabel tipe armada bus (*Unit-Aware Base Rates*): bus mewah (Sleeper/Luxury) memiliki base rate rekomendasi yang berbeda dengan kelas standar.
  - Otorisasi penuh Dispatcher untuk meng-override (*In-SPJ Customizer*) nominal Uang Makan dan Premi Kru secara transparan di modal Review SPJ sesuai kesepakatan lapangan.
  - Opsi waktu pembayaran premi kru: `AT_SETTLEMENT` (bayar di kasir pool saat kepulangan bus) vs `EARLY_DISBURSEMENT` (bayar di muka/transfer saat berangkat).
- **Backend Tri-Module Alignment (`SpjService`, `trip-schedule.dto.ts`, `spj.dto.ts`)**:
  - DTO `GenerateSpjFromScheduleDto` mendukung `isRoundTrip?: boolean` dan array `customCrewRates?: CustomCrewRateDto[]`.
  - DTO `CreateSpjCrewAssignmentDto` mendukung snapshot custom `mealAllowanceSnapshot`, `incentiveSnapshot`, `fullSeatBonusSnapshot`, dan `payoutTiming`.
  - Logika `SpjService.generateFromSchedule` otomatis menghitung multiplier Leg/Hari jika tidak di-override, atau menggunakan nilai kesepakatan dispatcher jika di-override.
- **Frontend `ReviewPublishSpjModal.tsx` & UI Polish**:
  - Visualisasi rute 2 Leg (Arah Berangkat DEPARTURE & Arah Pulang RETURN) vs 1 Leg (ONE-WAY).
  - Tampilan dinamis personel kru yang ditugaskan di masing-masing leg beserta panduan SOP revisi supir di kota transit (Yogyakarta).
  - Panel editor kompensasi kru interaktif: input nominal Uang Makan & Premi per supir/kondektur, toggle waktu pencairan (Kasir Pool vs Bayar Awal), tombol Reset Rekomendasi, dan kalkulator live total kompensasi.
- **Verifikasi Kualitas Penuh**:
  - Frontend TypeScript `yarn build` sukses 100% tanpa error.
  - Backend `yarn build` dan 17 unit test di trips services lulus 100%.

### 2026-10-18: Stage 5 Completed — Perencanaan Jadwal Bus & Eksekusi SPJ (BE + FE)
- **Model Database & Migrasi PostgreSQL (`trip_schedules`, `spjs`, `spj_legs`, `spj_crew_assignments`)**:
  - Model `trip_schedules` sebagai pintu masuk perencanaan jadwal dinas armada (`schedule_no` format `SCH/AKP/YYMM/XXXX`, `service_type`, `vehicle_id`, `planned_departure_at`, `planned_return_at`, `origin`, `destination`, relasi pelanggan CRM wisata `customer_id`, PIC, catatan jemput, `total_package_price`, supir 1, supir 2, kondektur, status `DRAFT`/`CONFIRMED`/`IN_PROGRESS`/`COMPLETED`/`CANCELLED`, dan relasi `spj_id`).
  - Model `spjs` (Surat Perintah Jalan) dengan pemisahan status ganda independen (Blueprint Bab 8.2 & Addendum v1.5): `operational_status` (`DRAFT`, `ISSUED`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`) dan `financial_status` (`PENDING_SETTLEMENT`, `UNDER_REVIEW`, `DISCREPANCY`, `SETTLED`). Penomoran pintar unik `SPJ/AKP/YYMM/XXXX` atau `SPJ/WIS/YYMM/XXXX`, serta relasi darurat self-referencing `parent_spj_id` untuk penanganan breakdown di jalan (Skenario 3).
  - Model `spj_legs` mendukung segmen perjalanan multi-leg (Leg 1 Berangkat & Leg 2 Pulang untuk AKAP, Leg 1 One-Way untuk wisata), waktu keberangkatan/kedatangan, manifes jumlah penumpang (`passenger_count`), kupon servis makan riil restoran mitra (`meal_pax_count`), dan catatan selisih kupon (`meal_discrepancy_notes`, Addendum v1.12).
  - Model `spj_crew_assignments` dengan dukungan 2–4+ kru fleksibel, pergantian kru sakit mid-trip (`replacement_crew_id`), serta *Rate Snapshotting* otomatis hak kompensasi kru (`meal_allowance_snapshot`, `incentive_snapshot`, `full_seat_bonus_snapshot`, Addendum v1.8 & v1.10).
  - Migrasi `1781600000000-create-trip-schedules-and-spjs.ts` dan seeder data riil `1888888888893-SeedSchedulesAndSpjs.ts` sukses dieksekusi di database PostgreSQL.
- **Engine Validasi Anti-Bentrok Jadwal & Buffer Rest Time (`TripSchedulesService`)**:
  - *Overlap Conflict Formula*: Mendeteksi dan menolak tegas jadwal bertabrakan pada rentang waktu `plannedDepartureAt` s.d. `plannedReturnAt` untuk armada bus yang sama maupun personel kru yang sama.
  - *Buffer Rest Time Alert (Minimal 3 Jam)*: Menghitung selisih waktu antara kepulangan dinas sebelumnya dengan keberangkatan dinas baru (< 180 menit) dan menampilkan peringatan transparan agar kru tidak kelelahan.
  - Integrasi CRM Prospek Sewa Wisata: Mengaitkan akun penyewa, memperbarui `totalTripsCount` dan `lastTripDate`, serta mencatat nilai kontrak sewa paket.
- **State Machine Operasional & Modul SPJ Komprehensif (`SpjService`)**:
  - *Penerbitan SPJ Berbasis Review & Preview (`ReviewPublishSpjModal`)*: Alur penerbitan SPJ dari jadwal kini melalui tahap verifikasi dokumen lengkap di mana dispatcher dapat melihat pratinjau bentuk fisik SPJ resmi, menukar armada, menyesuaikan kru Driver 1/Driver 2/Kondektur di menit-menit akhir, dan menambahkan instruksi dinas khusus sebelum SPJ resmi berstatus ISSUED.
  - Validasi ketat penerbitan SPJ (`issue`): Menolak penerbitan jika tidak memiliki minimal 1 personel berstatus `DRIVER`.
  - Transisi operasional: Keberangkatan bus (`start`) mengaktifkan leg 1 dan kru dinas; kepulangan bus (`complete`) menuntaskan seluruh leg aktif, mencatat `operationallyCompletedAt`, dan mengalihkan status finansial ke `UNDER_REVIEW` (siap direkonsiliasi kasir pool di Tahap 7).
  - *Revisi Kru Mid-Trip (`replaceCrew`)*: Mendukung pergantian supir sakit di kota transit, mengunci status kru lama menjadi `REPLACED` dengan alasan wajib, dan menugaskan kru baru dengan snapshot tarif yang berlaku (Skenario 1 Poin 7).
  - *Emergency Breakdown di Tol (`emergencyReplaceBus`)*: Realisasi Skenario 3 (insiden radiator bus SS-01 jebol di KM 214 Tol Cipali), menutup operasional bus mogok, menerbitkan SPJ pengganti bus SS-03 terhubung `parent_spj_id`, memindahkan manifes 24 penumpang tanpa duplikasi pendapatan tiket, dan melanjutkan penugasan kru estafet.
- **REST API Endpoints Lengkap**:
  - `GET/POST/PUT/DELETE` `/api/v1/trip-schedules`, `/api/v1/trip-schedules/calendar`, `/api/v1/trip-schedules/check-conflict`, `/api/v1/trip-schedules/:id/confirm`, `/api/v1/trip-schedules/:id/cancel`, `/api/v1/trip-schedules/:id/generate-spj`
  - `GET/POST` `/api/v1/spjs`, `/api/v1/spjs/:id/issue`, `/api/v1/spjs/:id/start`, `/api/v1/spjs/:id/complete`, `/api/v1/spjs/:id/replace-crew`, `/api/v1/spjs/:id/emergency-replace-bus`, `/api/v1/spjs/legs/:legId`
  - Terproteksi RBAC `@RequirePermissions('TripSchedules:...')` dan `@RequirePermissions('SPJ:...')`.
- **Frontend Interaktif & Lengkap (2 Halaman Baru + 6 Komponen Modal)**:
  - Halaman **Jadwal & Plotting Armada (`/schedules`)**:
    - Tab **Kalender Timeline Armada (Gantt Chart)**: Visualisasi per baris untuk 10 armada bus `SS-01` s.d. `SS-10`, balok warna status dinas (AKAP ungu, Wisata kuning, Shuttle hijau), navigasi rentang tanggal, tooltip detail rute, supir, jam, dan tombol terbitkan SPJ.
    - Tab **Daftar Jadwal (Tabel View)**: Filter layanan, filter status, filter rentang tanggal dengan preset cepat (Hari Ini, Bulan Ini, Reset), live search, dan tombol-tombol aksi cepat.
    - Modal **Booking Jadwal Baru (`ScheduleModal`)**: Layout lega, autocomplete CRM pelanggan wisata, selector armada & 3 kru, serta tombol live `[⚡ Cek Bentrok & Buffer Rest]` dengan kotak peringatan visual.
    - Modal **Review & Terbitkan SPJ (`ReviewPublishSpjModal`)**: Tampilan pratinjau dokumen fisik SPJ resmi, nomor urut preview, editor armada & supir menit terakhir, catatan instruksi perjalanan, dan toast sukses ber-link langsung ke halaman SPJ.
  - Halaman **Operasional SPJ Dispatcher (`/spjs`)**:
    - Kartu metrik ringkasan (Aktif di Rute, Siap Berangkat, Menunggu Kasir, Finansial Selesai).
    - Tabel monitoring SPJ dengan badge status ganda independen (Layanan, Operasional, dan Finansial PENDING SETTLEMENT / UNDER_REVIEW / SETTLED).
    - Modal **Detail SPJ (`SpjDetailModal`)**: Rincian legs, kupon makan RM mitra, kartu snapshot tarif hak kru (Makan, Premi, Bonus Full Seat), serta tombol kontrol operasional (`Jalan`, `Selesai`).
    - Modal **Pergantian Kru Mid-Trip (`ReplaceCrewModal`)**: Form revisi supir sakit di jalan.
    - Modal **Emergency Breakdown di Tol (`EmergencyReplaceBusModal`)**: Form Skenario 3 pemindahan 24 penumpang ke bus pengganti.
  - Komponen **Dialog Konfirmasi Reusable (`ConfirmDialog`)**: Menggantikan seluruh `window.confirm` dan `window.prompt` bawaan browser dengan modal dialog UI bertema harmonis (danger, warning, info, prompt input alasan pembatalan).
- **Verifikasi Kualitas Penuh**:
  - 108 unit tests backend (14 test suites) lulus 100%, termasuk pengujian overlap conflict, buffer time, issue driver validation, dan emergency replacement.
  - Frontend TypeScript `yarn build` sukses 100% tanpa warning/error.

### 2026-10-18: Stage 4 Completed — Accounting Core Engine & Jurnal Umum (BE + FE)
- **Model & Database Migration Jurnal (`journal_entries`, `journal_lines`, `accounting_events`)**:
  - Model `journal_entries` dengan penomoran unik `journal_no` (`JV/YYMM/XXXX`), tanggal jurnal, `source_type` (`MANUAL`, `SPJ`, `AR_INVOICE`, `AP_INVOICE`, `CASH_TRANSACTION`, `BANK_TRANSACTION`, `SETTLEMENT`, `PERIOD_CLOSING`, `DEPRECIATION`), relasi periode fiskal `period_id`, `status` (`POSTED`, `REVERSED`), total debit & kredit numeric(20,2), audit trail posting (`posted_by`, `posted_at`), dan self-referencing reversal `reversal_of_id`.
  - Model `journal_lines` multi-dimensi per baris transaksi: `account_id`, debit, kredit, keterangan, dan dimensi analitik opsional (`business_unit_id`, `cost_center_id`, `profit_center_id`, `trip_id`, `trip_leg_id`, `vehicle_id`, `counterparty_type`, `counterparty_id`).
  - Model `accounting_events` dengan constraint unik `idempotency_key` untuk proteksi mutlak anti-duplikasi posting.
  - Migrasi `1781500000000-create-journals-and-accounting-events.ts` sukses dieksekusi di database PostgreSQL.
- **Posting Satu Pintu Atomik (`AccountingPostingService`)**:
  - Implementasi single entry point transaksi akuntansi dengan `DataSource.transaction()` atau penerimaan `EntityManager` eksternal dari modul operasional (SPJ/Kasir).
  - Validasi ketat invariant akuntansi:
    1. Validasi idempotensi (`idempotency_key`).
    2. Validasi periode terbuka (`FiscalPeriodsService.findOpenPeriodForDate`), otomatis menolak posting ke periode berstatus `CLOSED`.
    3. Validasi minimal 2 baris transaksi, nilai non-negatif, larangan debit dan kredit terisi sekaligus dalam 1 baris, dan larangan baris bernilai nol.
    4. Validasi akun COA: wajib aktif (`isActive = true`) dan wajib berstatus detail (`isPostable = true`), menolak tegas posting ke akun induk/header.
    5. Validasi keseimbangan ganda: Total Debit == Total Kredit via `MoneyHelper.isBalanced()`.
    6. Penomoran dokumen concurrency-safe atomik via `DocumentSequenceService` dengan kode `JOURNAL_ENTRY` format `JV/YYMM/XXXX`.
    7. Perekaman otomatis `accounting_events` untuk auditabilitas.
    8. Dukungan kueri fleksibel: pencarian teks, rentang tanggal (default bulan berjalan), filter unit bisnis (`businessUnitId`), filter armada bus, filter SPJ, serta pengurutan dinamis (`journalDate` / `createdAt` ASC/DESC).
- **Mekanisme Reversal Abadi & Proteksi Anti-Desinkronisasi (`JournalReversalService`)**:
  - Prinsip akuntansi anti-edit/anti-hapus: Jurnal berstatus `POSTED` tidak dapat diedit atau dihapus secara langsung.
  - Reversal otomatis: Memvalidasi jurnal asal, memastikan status `POSTED`, memastikan belum pernah di-reverse, memvalidasi periode terbuka pada tanggal reversal, menukar seluruh baris transaksi (Debit $\to$ Kredit, Kredit $\to$ Debit), menautkan `reversal_of_id`, menandai status jurnal asal menjadi `REVERSED`, menerbitkan jurnal pembalik baru, dan mencatat accounting event `REVERSED`.
  - **Proteksi Jurnal Operasional**: Backend menolak tegas pembatalan manual langsung atas jurnal bersumber operasional (`SPJ`, `AR_INVOICE`, `AP_INVOICE`, `CASH`, `BANK`) jika tanpa flag operasional, mewajibkan koreksi diproses dari menu dokumen asalnya agar data lapangan tetap sinkron.
- **REST API Controller Lengkap (`JournalsController`)**:
  - `GET /api/v1/journals`: Kueri daftar jurnal dengan paginasi, limit selector, dan filter kaya (tanggal, status, sumber, akun, armada bus, unit bisnis, SPJ, live search, sort by date/createdAt).
  - `GET /api/v1/journals/:id`: Detail komprehensif jurnal beserta seluruh baris dan relasi akun/dimensi.
  - `POST /api/v1/journals/manual`: Pembuatan dan posting jurnal memorial seimbang.
  - `POST /api/v1/journals/:id/reverse`: Aksi reversal jurnal terposting dengan alasan wajib.
  - Terproteksi RBAC `@RequirePermissions('Journals:read')`, `'Journals:create'`, `'Journals:update'`.
- **Frontend Interaktif & Lengkap (Halaman `/journals`)**:
  - Halaman **Daftar Jurnal Umum (`/journals`)**:
    - **Filter Default Bulan & Tahun Berjalan**: Otomatis menyaring transaksi tanggal 1 s.d. akhir bulan berjalan dengan badge indikator periode dan tombol aksi cepat `Reset (Bulan Ini)` serta `Semua Periode`.
    - **Pemisahan Unit Bisnis Mandiri**: Kolom khusus **Unit Bisnis** di tabel utama (Badge ungu `AKAP`, badge biru `WISATA`, badge hijau `SHUTTLE`, dan netral `Kantor Pusat`), serta dropdown filter unit bisnis terdedikasi bagi PIC Keuangan AKAP dan PIC Keuangan Wisata.
    - **Pengurutan Ganda Fleksibel**: Header tabel `Tanggal Jurnal` dan `Waktu Input` interaktif dapat diklik langsung untuk beralih ASC/DESC, serta pemilih urutan terkelompok di toolbar.
    - **Pemilih Limit Halaman**: Pilihan 10, 15, 25, 50, dan 100 baris per halaman pada bar paginasi.
    - **SOP & Panduan Edukasi**: Banner interaktif di atas tabel yang menjelaskan bahwa 95% jurnal dibuat otomatis oleh sistem dan dilarang menginput transaksi perjalanan bus secara manual.
    - **Proteksi Tombol Reversal + Tooltip Pemandu**: Untuk jurnal operasional (`SPJ`, `AR_INVOICE`, dsb.), tombol reverse tetap terlihat namun berstatus *disabled* dengan tooltip instruksi menuju menu dokumen asal.
  - Modal **Detail Jurnal (`JournalDetailModal`)**: Rincian baris jurnal debet-kredit, informasi akun COA, badge dimensi terikat (Unit Bisnis, armada bus, cost center, SPJ), banner status reversal, dan proteksi tombol reversal yang konsisten.
  - Modal **Entri Jurnal Memorial (`CreateJournalModal`)**:
    - Desain Spacious Card Layout yang lega (bukan tabel padat).
    - 11 template transaksi operasional cepat dengan mekanisme auto-reset input.
    - Dropdown COA terkelompok (Grouped Select) berdasarkan 6 kategori utama (Aset, Liabilitas, Ekuitas, Pendapatan, Beban, Non-Ops).
    - Dropdown dimensi Unit Bisnis (`AKAP` / `WISATA` / `Kantor Pusat`) di tiap baris.
    - Tombol cerdas **"Setimbang"** (Auto-balance) untuk menghitung selisih otomatis.
    - Real-time Balance Checker Widget interaktif.
    - Kotak peringatan anti-salah penggunaan di bagian atas form.
  - Modal **Pembalik Jurnal (`ReverseJournalModal`)**: Dialog konfirmasi pembalikan jurnal dengan input alasan wajib dan tanggal reversal.
  - Service client `journal.service.ts` terstandarisasi tanpa leading slash sesuai aturan CORS.
- **Verifikasi Kualitas Penuh**:
  - 91 unit tests backend (12 test suites) lulus 100%, termasuk pengujian penolakan reversal non-manual.
  - 12 E2E tests (3 test suites) lulus 100% dengan mekanisme self-cleaning teardown di `afterAll`.
  - Frontend TypeScript `yarn build` sukses 100% tanpa warning/error.

### 2026-10-17: Stage 3 Completed — Master Aturan Bisnis & Tarif Lapangan (BE + FE)
- **Kalender Musim & Matriks Tarif Tiket Dinamis (`fare_seasons` & `fare_matrix`)**:
  - Model & tabel `fare_seasons` (Reguler, Tuslah Lebaran 1447H, Peak Season Liburan Sekolah) dan `fare_matrix` berversi multi-dimensi per rute, kelas kursi bus (`seat_classes`), dan tanggal perjalanan.
  - Implementasi `FaresService.calculateFare`: Dynamic pricing calculation engine: `Harga Tiket = f(Rute, Musim/Tuslah, Kelas Kursi)` dengan fallback otomatis ke musim REGULER jika tidak ada tuslah khusus (Addendum v1.6 & v1.17).
- **Mitra Agen Penjualan & Aturan Komisi (`agents` & `agent_commission_rules`)**:
  - Model & tabel `agents` (Agen Fisik Loket vs Online OTA) dan `agent_commission_rules` berjenjang per kelas kursi (Flat Rp / tiket) maupun persentase (10% platform OTA).
  - Smart Filter Arah Rute Leg (`findAgentsByRoute`): Mencegah kru bus salah memilih agen kota tujuan di leg keberangkatan saat deklarasi manifest (Addendum v1.7).
  - Engine kalkulasi komisi otomatis: Menghitung hak potongan komisi agen dan net penerimaan disetor ke perusahaan.
- **Standar Kompensasi & Tarif Kru (`crew_rate_rules`)**:
  - Model & tabel `crew_rate_rules` untuk supir 1, supir 2, kondektur, dan pramugari bus.
  - Dua basis skema: AKAP PP Trayek (`PER_TRIP` - Uang Makan + Premi Ritase + Bonus Full Seat 100%) vs Sewa Wisata (`PER_DAY` - Uang Makan Harian + Premi Harian dikali durasi hari sewa tanpa bonus full seat).
  - Engine *Rate Snapshotting* SPJ: Menjamin hak kru di-snapshot saat SPJ terbit sehingga kebal terhadap fluktuasi master data tarif di kemudian hari (Addendum v1.8).
- **Restoran Mitra & Fee Koordinator Lapangan (`restaurants` & `coordinator_fee_rules`)**:
  - Model & tabel `restaurants` mitra servis makan AKAP (RM Taman Selera Subang, RM Raos Eco Gringsing, RM Kendil Mas Batang) dengan tarif kupon Rp 25.000/pax dan pemisahan mekanisme pembayaran (Invoice AP Bulanan vs Tunai Kasir/UJ Kru).
  - Model & tabel `coordinator_fee_rules` membedakan Zone WEST (Jabodetabek) dan Zone EAST (Jateng & DIY) dengan fee standar Rp 10.000/pax (Addendum v1.9).
- **Seeder & Database Migration**:
  - Migrasi `1781400000000-create-pricing-and-rules.ts` mengeksekusi 8 enum & 7 tabel TypeORM.
  - Seeder `1888888888892-SeedPricingAndMasterRules.ts` mengisi seluruh data real-world: 3 musim tarif, 48 matriks tarif rute Tangerang/Jakarta <-> Yogya untuk 4 kelas kursi, 4 agen terminal fisik + 2 OTA, aturan komisi flat & 10%, 8 master rate kru AKAP & Wisata, 3 RM mitra, dan aturan korlap 2 zona.
- **Frontend Interaktif & Lengkap (4 Halaman Baru)**:
  - Halaman **Matriks Tarif & Musim Tiket (`/fares`)**: Matriks harga tiket, kalender musim, dan widget **Kalkulator Dinamis Simulator**.
  - Halaman **Mitra Agen & Aturan Komisi (`/agents`)**: Manajemen agen loket vs OTA, modal aturan komisi, serta **Validasi Smart Filter Arah Rute Leg & Kalkulator Komisi**.
  - Halaman **Standar Kompensasi Kru (`/crew-rates`)**: Tabel tarif kompensasi kru dan widget **Simulasi Rate Snapshotting SPJ**.
  - Halaman **Restoran Mitra & Korlap (`/partners`)**: Manajemen rumah makan servis makan, fee korlap zona Barat/Timur, serta widget **Simulasi Servis Makan & Fee Korlap**.
  - 4 API service clients baru (`fare.service.ts`, `agent.service.ts`, `crew-rate.service.ts`, `partner.service.ts`).
- **Verifikasi Kualitas Penuh**:
  - 71 unit tests backend (10 test suites) lulus 100%.
  - Frontend TypeScript `yarn build` sukses 100% tanpa warning/error.

### 2026-10-16: Stage 2 Completed — Master Keuangan, Hierarki COA (Kelompok 1-8), Kas/Bank & Periode Fiskal (BE + FE)
- **Bagan Akun Akuntansi / COA (`accounts`)**:
  - Model & tabel `accounts` dengan hierarki parent-child, tipe (`ASSET`, `LIABILITY`, `EQUITY`, `REVENUE`, `EXPENSE`), saldo normal (`DEBIT`, `CREDIT`), dan indikator `is_postable`.
  - Migrasi `1781300000000-create-finance-master.ts` & seeder `1888888888891-SeedFinanceMaster.ts` mengonfigurasi seluruh 55+ akun standar industri bus (Kelompok 11101 s.d. 82101 sesuai Blueprint Bab 6.2), termasuk akun penampung selisih kasir `11999` dan piutang klaim kru `12901` (Skenario 4).
  - Backend `AccountsService` & `AccountsController`: Validasi kode unik, pencegahan circular relation antar-akun parent-child, kueri pohon hierarki dinamis, dan proteksi hapus jika memiliki sub-akun.
- **Manajemen Kas & Rekening Bank Korporat (`cash_accounts` & `bank_accounts`)**:
  - Rekening kas fisik (`cash_accounts`) terikat ke GL Account (`11101`, `11102`, `11103`), petugas kasir custodian, dan cost center (Pool Ciputat, Cabang Yogya, Kas Kecil Garasi).
  - Rekening bank korporat (`bank_accounts`) terikat ke akun GL `11104` dengan proteksi masking otomatis pada nomor rekening publik (`account_number_masked`, misal `•••• •••• 4370`) untuk keamanan audit & privasi.
- **Tahun & Periode Fiskal Bulanan (`fiscal_years` & `fiscal_periods`)**:
  - Model & tabel kalender akuntansi bulanan (Januari s.d. Desember 2026) dengan status `OPEN`, `CLOSING`, `CLOSED`, dan `REOPENED`.
  - Metode `findOpenPeriodForDate`: Memvalidasi tanggal transaksi jurnal secara ketat dan otomatis menolak posting transaksi pada periode yang berstatus `CLOSED`.
  - Otomasi pembuatan 12 periode bulanan saat pembuatan tahun fiskal baru.
- **Generator Nomor Transaksi Concurrency-Safe (`document_sequences`)**:
  - Mengimplementasikan `DocumentSequenceService` dengan *pessimistic write lock* (`pessimistic_write`) pada tabel `document_sequences` untuk generator nomor transaksi atomik tanpa risiko duplikasi atau race condition (misal `SPJ/AKP/2610/0001`, `BKM/2610/0001`, `JV/2610/0001`).
- **Frontend Interaktif & Lengkap (3 Halaman Baru)**:
  - Halaman **Bagan Akun / COA (`/accounts`)**: Toggle visual antara **Pohon Hierarki (Tree View)** dengan cabang expandable dan **Daftar Tabel (Flat View)**, kartu statistik akun per kelompok, filter tipe akun, dan modal tambah/edit akun.
  - Halaman **Kas & Rekening Bank (`/cash-bank`)**: Tab Kas Operasional Pool vs Tab Rekening Bank Korporat dengan tampilan kartu perbankan modern dan modal form CRUD lengkap.
  - Halaman **Periode Fiskal Akuntansi (`/fiscal-periods`)**: Dropdown pemilih tahun fiskal, tabel 12 periode bulanan, status badge warna-warni, serta modal ubah status periode (kunci/tutup periode dan buka kembali dengan alasan wajib).
  - Service clients (`account.service.ts`, `cash-bank.service.ts`, `fiscal-period.service.ts`) terstandarisasi tanpa leading slash sesuai aturan CORS.
- **Verifikasi Kualitas Penuh**:
  - 49 unit test backend (6 test suites) lulus 100% termasuk suite baru `accounts.service.spec.ts` dan `document-sequence.service.spec.ts`.
  - 6/6 E2E tests lulus 100%.
  - Frontend TypeScript `vite build` 100% sukses tanpa warning/error.

### 2026-10-16: Stage 1 Feature Expansion — Customer Detail Modal & Preparation for SPJ Order History
- **Modal Detail Pelanggan CRM (`CustomerDetailModal`)**:
  - Diterapkan pada halaman `/customers`: Mengklik baris tabel pelanggan atau tombol mata (*Eye*) membuka modal detail yang komprehensif.
  - Profil Klien & Penanggung Jawab (PIC): Menampilkan nama instansi, nama PIC panitia, nomor kontak WhatsApp (lengkap dengan tombol aksi langsung `Chat WA` via tautan `wa.me`), email penawaran, serta alamat lengkap titik kumpul penjemputan armada.
  - Metrik Loyalitas CRM: Kartu ringkasan total frekuensi sewa wisata (`totalTripsCount`), tanggal sewa terakhir (`lastTripDate`), dan asal sumber prospek (`leadSource`).
  - Preferensi Sewa Khusus: Menampilkan *special notes* (seperti bus langganan atau supir favorit).
  - Seksi Riwayat Kontrak SPJ Wisata (*History Order*): Disiapkan wadah integrasi untuk otomatis menampilkan manifes nomor SPJ, armada yang ditugaskan, dan invoice pelunasan sewa begitu modul operasional SPJ diaktifkan pada **Tahap 5**.
- **Verifikasi Kualitas Penuh**:
  - Kompilasi TypeScript frontend `yarn build` lulus 100% tanpa error.

### 2026-10-16: Stage 1 Feature Expansion — Galeri Foto Multi-Image Armada Bus (`vehicle_images`), Modal Detail Bus, & Blueprint Addendum v1.18 Locked
- **Galeri Foto Multi-Image Armada (`vehicle_images`)**:
  - Model & tabel `vehicle_images` terhubung *One-to-Many* (1:N) dengan `vehicles` (`onDelete: 'CASCADE'`).
  - Atribut lengkap: `imageUrl`, `caption`, `is_primary` (penanda foto cover utama), `sequence` (urutan carousel), dan `is_active`.
  - Migrasi `1781200000000-create-vehicle-images.ts` mengeksekusi skema dan men-seed foto eksterior modern (Jetbus 5) serta interior kabin mewah untuk seluruh 10 armada bus existing.
  - Endpoint REST API: `POST /api/v1/vehicles/:id/images`, `DELETE /api/v1/vehicles/:id/images/:imageId` dan penanganan multi-image di form create/update vehicle.
- **Kartu Armada Visual & Cover Showcase**:
  - Kartu bus di `/vehicles` kini menampilkan foto cover beresolusi tinggi dengan rasio sinematik, badge nomor lambung & nopol melayang, serta badge indikator jumlah foto galeri (`X Foto`).
  - Efek hover interaktif dan pointer mouse mengundang user untuk mengklik kartu.
- **Modal Detail Armada Bus (`VehicleDetailModal`)**:
  - Dialog modal mewah terbuka saat kartu bus diklik:
    - Banner foto bus berukuran besar dengan *Thumbnail Selector* untuk beralih foto dengan mulus.
    - Informasi spesifikasi fisik: Tipe bus, total kapasitas, tahun rakit, chasis mesin, karoseri bodi, dan status kepemilikan aset (Lunas / Leasing).
    - Kartu rincian zona kelas kursi (*Multi-Class*): Menampilkan rincian kuota kursi, layout denah, dan deskripsi fasilitas kabin (AVOD, bantal, selimut, legrest, dsb.) bersumber dari master `seat_classes`.
    - Badge penanda kesiapan katalog website (*Website Catalog Ready*).
    - Tombol cepat untuk langsung beralih ke form *Edit Data Bus* (jika memiliki hak akses).
- **Form Galeri Foto pada Tambah / Edit Bus (`VehicleModal`)**:
  - Seksi baru: *Galeri Foto Armada (Landing Page Catalog)* untuk menambah URL gambar, keterangan foto (caption), dan tombol *Set Cover* untuk memilih foto sampul utama.
- **Blueprint Addendum v1.18 Locked**:
  - Menambahkan bab **Addendum v1.18 — Galeri Foto Multi-Image Armada Bus (`vehicle_images`) untuk Kesiapan Landing Page Publik SS Traveling** di `.gemini/blueprint/blueprint-sistem-keuangan-perusahaan-bus-v1.3.md`.
- **Verifikasi Kualitas Penuh**:
  - 34 unit test backend (termasuk mock suite baru image repository) lulus 100%.
  - 6/6 E2E tests lulus 100%.
  - Frontend `vite build` lulus 100% tanpa warning/error.

### 2026-10-16: Stage 1 Refinement — Master Data Standar Kelas Kursi (`seat_classes`) & Blueprint Addendum v1.17 Locked
- **Master Data Kelas Kursi Mandiri (`seat_classes`)**:
  - Memisahkan master kelas kursi dari enum lokal menjadi entitas tersendiri (`seat_classes`) dengan atribut `id`, `company_id`, `code` (unik), `name`, `default_layout`, `description`, dan `is_active`.
  - Mengintegrasikan relasi Foreign Key pada `vehicle_seat_classes.seat_class_id` dengan `ON DELETE RESTRICT` untuk mencegah inkonsistensi data saat penetapan matriks tarif tiket dan komisi agen.
  - Seeder default 4 kelas kursi bawaan SS Traveling: `SLEEPER` (Sleeper Class, 1-1), `LUXURY_2_1` (Luxury Seat 2-1, 2-1), `EXECUTIVE` (Executive Class, 2-2), dan `STANDARD` (Standard Class, 2-2). Seluruh 10 armada otomatis terhubung ke master data baru.
- **REST API Endpoints Lengkap**:
  - `GET /api/v1/seat-classes`, `GET /api/v1/seat-classes/:id`, `POST /api/v1/seat-classes`, `PUT /api/v1/seat-classes/:id`, `DELETE /api/v1/seat-classes/:id` terproteksi RBAC dan Swagger documentation.
- **Frontend Interaktif & Dinamis**:
  - Form armada bus (`vehicle-modal.tsx`) kini menarik pilihan kelas kursi secara dinamis dari API master data (`VehicleService.getSeatClasses()`) dan mengisi otomatis format layout denah bawaan.
  - Komponen modal baru **`SeatClassMasterModal`** (`/vehicles`) untuk mengelola, menambah, mengedit, dan menghapus master kelas kursi secara visual di antarmuka admin.
- **Blueprint Addendum v1.17 Locked**:
  - Menambahkan bab **Addendum v1.17 — Standardisasi Master Data Kelas Kursi (`seat_classes`) & Integrasi Matriks Tarif Tiket** di `.gemini/blueprint/blueprint-sistem-keuangan-perusahaan-bus-v1.3.md`.
- **Verifikasi Kualitas Penuh**:
  - Seluruh 34 unit test backend (termasuk mock suite baru untuk master kelas kursi) lulus 100%.
  - 6/6 E2E tests lulus 100%.
  - Frontend `vite build` 100% sukses tanpa warning atau error kompilasi.

### 2026-10-16: Stage 1 Completed — Master Organisasi, Dimensi, Armada Bus (10 Unit), & Pelanggan / CRM Leads (BE + FE)
- **Struktur Organisasi & Dimensi Multi-Entitas**:
  - Model & tabel `companies` (PT SS Traveling Official, kode `SST`, currency `IDR`, timezone `Asia/Jakarta`).
  - Unit Bisnis operasional: `AKAP` (Reguler PP Tangerang-Yogya), `WISATA` (Pariwisata / Charter), dan `SHUTTLE` (Bandara CGK/YIA).
  - Cost Centers berhierarki: `CC-OPS-POOL` (Operasional Pool Ciputat), `CC-MNT-GARASI` (Bengkel Garasi & Pemeliharaan), dan `CC-ADM-HQ` (Administrasi Kantor Pusat).
  - Profit Centers: `PC-AKAP` dan `PC-WISATA` untuk analisis margin kontribusi bisnis.
- **10 Unit Armada Bus Existing & Konfigurasi Multi-Class Kursi (`vehicles` & `vehicle_seat_classes`)**:
  - Terdaftar dan ter-seed lengkap: 7 bus lunas (`SS-01` s.d. `SS-07`) dan 3 bus leasing (`SS-08` s.d. `SS-10`).
  - Fitur multi-class kursi terintegrasi (Sleeper 4 pax + Luxury 2-1 20 pax pada `SS-01`, `SS-08`, `SS-09`, Executive 28 pax pada `SS-03`, `SS-04`, `SS-10`, Suites 22 pax pada `SS-05`, dsb.).
  - Total kapasitas kursi terhitung otomatis dari konfigurasi kelas kursi sebagai batas fisik (*hard ceiling*) tiket dan manifes.
- **Database Pelanggan & CRM Leads Penyewa Wisata (`customers`)**:
  - Master prospek terstruktur: segmen `CORPORATE`, `SCHOOL`, `COMMUNITY`, `GOVERNMENT`, dan `INDIVIDUAL`.
  - Tiering komersial: `PLATINUM`, `GOLD`, `SILVER`, dan `BRONZE`.
  - Auto-generate kode `CUST-XXXX` dan endpoint pencarian cepat `GET /api/v1/customers/autocomplete` untuk persiapan integrasi booking jadwal bus.
- **Frontend UI Lengkap & Interaktif**:
  - Halaman **Manajemen Armada Bus (`/vehicles`)**: Grid Kartu visual & Tabel view, badge status kepemilikan (Lunas vs Leasing), rincian kelas kursi, dan modal form tambah/edit dengan kalkulator dinamis kapasitas kursi.
  - Halaman **Database Pelanggan & CRM Leads (`/customers`)**: Filter segmen, tiering, live search, kartu statistik, dan form tambah/edit.
  - Halaman **Pengaturan Struktur Organisasi (`/organization`)**: Tab Profil Perusahaan, Unit Bisnis, Cost Center, dan Profit Center.
  - Service clients (`vehicle.service.ts`, `customer.service.ts`, `organization.service.ts`) terstandarisasi tanpa leading slash sesuai aturan CORS.
- **Verifikasi Kualitas Penuh**:
  - 4 test suites unit test backend (32 tests) 100% lulus (termasuk `vehicles.service.spec.ts` dan `customers.service.spec.ts`).
  - E2E tests backend 100% lulus.
  - Build frontend Vite TypeScript 100% lulus bebas error.

### 2026-10-15: Stage 0 Completed — RBAC 11 Roles, 14 Test Users (Password Asd123), & Comprehensive Sidebar Menu Tree Seeded
- **11 Role Standar Resmi**: Mendaftarkan role lengkap mencakup `SUPER_ADMIN`, `DIRECTOR`, `FINANCE_MANAGER`, `ACCOUNTANT`, `FINANCE_AR_AP`, `POOL_CASHIER`, `OPS_ADMIN`, `FIELD_COORDINATOR`, `CREW_DRIVER`, `CREW_CONDUCTOR`, dan `CREW_STEWARDESS` (Pramugari Bus).
- **14 Akun Pengguna Testing Lapangan**: Menyiapkan akun siap uji dengan password seragam `Asd123` untuk Direktur (`director@`), Finance Manager (`finance.manager@`), Akuntan (`accountant@`), Kasir Pool (`cashier.ciputat@`), Dispatcher (`ops.admin@`), Korlap (`field.coordinator@`), 3 Pengemudi Driver (`driver.budi@`, `driver.joko@`, `driver.hendra@`), Kondektur (`conductor.anto@`), dan 2 Pramugari (`stewardess.siti@`, `stewardess.maya@`).
- **Pohon Navigasi Sidebar Komprehensif**: Mengonfigurasi pohon menu lengkap dengan ikon Lucide untuk Master Data & CRM (9 sub-menu), Jadwal & Operasional SPJ (2 sub-menu), Meja Kasir Pool (2 sub-menu), Keuangan & Akuntansi (6 sub-menu), dan Manajemen Sistem (3 sub-menu).
- **Otorisasi Role-Menus Terpetakan**: Seluruh izin akses baca, buat, ubah, dan hapus telah dikonfigurasi per peran kerja sesuai Separation of Duties (SoD).
- **Verifikasi E2E 100% Lolos**: Menjalankan pengujian integrasi E2E login multi-role dan penarikan pohon menu di `test/rbac-auth.e2e-spec.ts`.

### 2026-10-15: Backend & Frontend Configuration Alignment & Phase 3 Master Plan Locked
- **Master Plan 10 Tahap Terkunci**: Membakukan roadmap eksekusi 10 tahap Fase 3 di `.gemini/plan/Plan.md` yang terstruktur berbasis dependensi arsitektur modular.
- **Safe Decimal & MoneyHelper**: Menginstal `decimal.js` dan mengimplementasikan utilitas moneter terpusat `MoneyHelper` (`src/@common/helpers/money.helper.ts`) lengkap dengan 11 skenario unit test berstatus 100% lulus.
- **Standardisasi Timestamptz (UTC)**: Memperbarui `BaseEntity` dan `UsersEntity` agar menggunakan tipe data `timestamptz` untuk keakuratan audit trail dan tanggal operasional.
- **Global API Prefix `/api/v1`**: Membakukan prefix `/api/v1` dan Swagger `/api/v1/docs` di backend NestJS, serta menyelaraskan seluruh service frontend (`axiosClient`, `auth`, `menu`, `role`, `user`) tanpa leading slash sesuai aturan CORS.
- **Verifikasi Build & Test**: Memastikan kompilasi TypeScript backend dan frontend 100% bebas dari error.

## Phase 2: Fleet Management, Operations (SPJ) & Accounting (Design Completed & Locked)

### 2026-10-15: Blueprint Addendum v1.16 Locked — Perencanaan Jadwal Bus (trip_schedules) sebagai Entry Point SPJ & Modul Leads CRM Penyewa Wisata (customers)
- **Pemisahan Perencanaan vs Eksekusi**: Membakukan bahwa SPJ tidak dibuat mendadak dari nol, melainkan diterbitkan via aksi 1-klik dari dokumen jadwal dinas armada (`trip_schedules`).
- **Validasi Anti-Bentrok & Jeda Istirahat (*Buffer Rest Time*)**: Mengunci aturan penolakan jadwal tumpang-tindih (*overlap conflict*) per bus dan per kru, serta alert buffer waktu istirahat armada/kru minimal 3 jam sebelum jadwal berikutnya.
- **Database CRM Leads Penyewa Wisata (`customers`)**: Mengintegrasikan database penyewa bus pariwisata (Corporate, School, EO, Community) sebagai aset komersial jangka panjang (*Customer Lifetime Value*), dengan fitur auto-link dari form jadwal, pelacakan frekuensi sewa, dan filter retargeting sales musiman.

### 2026-10-15: Blueprint Addendum v1.15 Locked — Standardisasi Kompensasi Kru Standby/Langsir, Gaji Karyawan, Upah Lembur & Dinas Luar Kantor
- **Kompensasi Kru Non-SPJ di Pool Garasi**: Mengunci pemisahan beban uang makan standby driver di garasi (`53105 Beban Uang Makan Standby Kru (Non-SPJ Garasi)`) yang dikeluarkan via Kas Kecil Pool dan dilarang masuk SPJ agar tidak mendistorsi margin ritase bus.
- **Insentif Langsir & Dinas Teknis Kru (`53106`)**: Menetapkan akun `53106 Beban Insentif Langsir & Dinas Teknis Kru (Non-SPJ Bengkel/Karoseri)` untuk uang saku tugas driver mengantar bus kosong ke karoseri/bengkel/uji KIR, dengan kewajiban dimensi `vehicle_id` agar riwayat biaya perawatan unit terakumulasi utuh.
- **Pemisahan Penggajian (Payroll)**: Memisahkan akun gaji bulanan karyawan kantor/manajemen (`57105`) dengan teknisi bengkel pool (`57106 Beban Gaji Mekanik & Teknisi Bengkel Pool`) untuk menganalisis rasio in-house maintenance cost secara objektif.
- **Upah Lembur & Biaya Dinas Staf**: Mengunci akun `57107 Beban Upah Lembur Karyawan & Mekanik (Overtime)` saat lonjakan peak season atau perbaikan malam, `57108 Beban Uang Makan & Konsumsi Staf Kantor/Garasi`, serta `57109 Beban Perjalanan Dinas & Transport Staf Kantor` untuk mobilitas legal/kantor ke Dishub/Samsat/Bank.

### 2026-10-15: Blueprint Addendum v1.14 Locked — Tata Kelola Snack Penumpang & Fasilitas Onboard Bus (Metode Pembebanan Langsung Non-SPJ)
- **Metode Pembebanan Langsung (*Direct Expense Method*)**: Membakukan bahwa pengadaan snack penumpang kulakan grosir (kacang telur bal-balan, dus air mineral, roti) dan ameniti kabin bus berjalan (kopi/teh sachet, gula, baterai mic, parfum semprot, kuota internet modem Wi-Fi) diakui langsung sebagai beban operasional saat transaksi belanja terjadi, tanpa membebani kru dan kasir di lembar SPJ perjalanan.
- **Akun COA Khusus**: Menambahkan akun `52104 Beban Snack, Amenity, & Fasilitas Onboard Bus` (kelompok 52 - Fasilitas Perjalanan).
- **Pintu Input Transaksi**: Dibelanjakan melalui Kas Kecil Pool (`cash_transactions`) atau transfer bank operasional kantor, dengan verifikasi oleh Accountant saat rekap kas kecil pool (*Petty Cash Replenishment*).
- **Dimensi Fleksibel**: Belanja kolektif garasi dialokasikan ke Cost Center `Operasional Pool`; pengeluaran khusus unit bus (seperti paket data modem Wi-Fi armada tertentu) ditempelkan dimensi opsional `vehicle_id` untuk analisis performa aset.

### 2026-10-15: Blueprint Addendum v1.13 Locked — Tata Kelola Aset Tetap Armada, Saldo Awal Migrasi, Utang Leasing & Penyusutan
- **Saldo Awal Migrasi 10 Bus (*Opening Balance*)**: Membakukan pendaftaran 10 unit bus ke master armada (`vehicles` & `fixed_assets`), pemisahan perlakuan 7 bus lunas (murni aset bersih & ekuitas) vs 3 bus cicilan (aset fisik diimbangi utang pokok leasing `26101`).
- **Pemisahan Angsuran Leasing Bank**: Mengunci aturan pemisahan voucher cicilan bulanan: porsi pokok pinjaman mengurangi utang di Neraca (`26101`), porsi bunga diakui pemotong laba rugi (`59101 Beban Bunga Pinjaman Bank / Leasing Armada`).
- **Otomasi & Entry Point Penyusutan**: Mengunci fitur eksekusi depresiasi bulanan otomatis (*Run Depreciation* ke akun beban `56101` dan kontra-aset `16101`), serta menyediakan action endpoint di UI untuk perpanjangan umur aset (pasca-overhaul/turun mesin), penurunan nilai (impairment), dan pelepasan aset (disposal untung/rugi `81102`/`82101`).
- **Setoran Modal Non-Operasional & Non-Tunai**: Membakukan pencatatan penambahan modal via transfer bank (`11104` $\to$ `31101` / `27101`) dan inbreng fisik bus/sparepart via jurnal memorial (`15101`/`14101` $\to$ `31101`).

### 2026-10-15: Blueprint Addendum v1.12 Locked — Standardisasi Akun COA Pengeluaran Non-SPJ & Catatan Selisih Kupon Makan
- **Rincian COA Beban Non-SPJ (Kelompok 55, 56, 57, 58)**: Membakukan akun COA pengeluaran kantor, pool, dan perawatan armada (55101–55106 untuk servis/sparepart/oli/ban/AC/karoseri dengan dimensi wajib `vehicle_id`, 56101–56102 untuk penyusutan, 57101–57108 untuk legalitas armada/asuransi/listrik/gaji mekanik/ATK/konsumsi garasi, dan 58101 untuk selisih kasir pool dispensasi).
- **Audit Selisih Servis Makan Per Leg**: Menambahkan kolom `meal_pax_count` dan `meal_discrepancy_notes` pada tabel `spj_legs` untuk memvalidasi deviasi antara kupon makan riil rumah makan mitra vs manifes kursi penumpang secara transparan.

### 2026-10-14: Test Case Skenario 4 Locked — Rekonsiliasi Kasir Bermasalah, Musyawarah Kru & Resolusi Selisih Kas
- **Penerbitan Dokumen Test Case Skenario 4**: Menyusun dan mengunci dokumen pengujian komprehensif di `.gemini/blueprint/test-cases/skenario-4-rekonsiliasi-discrepancy-kasir.md`.
- **Budaya Lapangan vs Kontrol Sistem (2 Lapis Resolusi)**: Mengakomodasi resolusi operasional kekeluargaan (Lapis 1: musyawarah antar-kru dan talangan langsung di meja kasir untuk kekurangan kembalian tiket Rp 200rb $\to$ status penerimaan `MATCHED` tanpa jejak minus), serta jalur pencatatan resmi sistemik (Lapis 2: nota BBM hilang Rp 300rb $\to$ `financial_status = DISCREPANCY`).
- **Workflow Investigasi & Otorisasi Finance Manager**: Mengunci pemisahan wewenang (SoD) di mana kasir hanya mencatat temuan fisik di `crew_cash_discrepancies`, dan `FINANCE_MANAGER` memutuskan status akhir pasca-cek GPS/odometer (Opsi 1: Dispensasi Perusahaan `58101 Beban Selisih Kasir` vs Opsi 2: Klaim kelalaian `12901 Piutang Kru`).
- **Kemerdekaan Tutup Buku Bulanan (*Period Closing Unblocked*)**: Mengunci aturan proteksi akuntansi agar SPJ berselisih tidak memblokir penutupan periode fiskal bulanan melalui pemanfaatan akun neraca penampung sementara (`11999 Selisih Kas Operasional Sementara`) dan penyesuaian di periode berikutnya.
- **Verifikasi Invariant Akuntansi**: Mengonfirmasi keseimbangan jurnal debet-kredit atomik rekonsiliasi SPJ berselisih (Rp 11.860.000) dan penutupan saldo UJ kru menjadi Rp 0.

### 2026-10-14: Test Case Skenario 3 Locked — Anomali AKAP Breakdown, Penggantian Armada (parent_spj_id) & Estafet UJ
- **Penerbitan Dokumen Test Case Skenario 3**: Menyusun dan mengunci dokumen pengujian komprehensif di `.gemini/blueprint/test-cases/skenario-3-anomali-breakdown-penggantian-armada.md`.
- **Penguncian Relasi `parent_spj_id` & Anti-Double Revenue**: Mengunci alur penerbitan SPJ Pengganti (`SPJ-002` Bus `SS-03`) yang ditautkan ke SPJ Induk (`SPJ-001` Bus `SS-01`), mengalihkan manifes 24 penumpang dengan jaminan pendapatan tiket (Rp 6jt) dan kargo (Rp 350rb) hanya diakui 1 kali secara sah.
- **Mekanisme UJ Rollover / Handover Antar-SPJ**: Mengunci alur mutasi serah-terima sisa fisik UJ (Rp 2.000.000) dari SPJ lama ke SPJ baru, menutup saldo UJ SPJ-001 menjadi seimbang (`BALANCED` Rp 0), dan memulai dinas SPJ-002 dengan modal UJ lanjutan tanpa beban kasir pool.
- **Pemisahan Dimensi Biaya Kerusakan Darurat**: Memisahkan secara tegas biaya derek tol resmi (Rp 1.500.000) dan perbaikan radiator bengkel (Rp 2.500.000) ke akun `55101 Beban Perawatan Armada` dengan dimensi `vehicle_id = SS-01`, mencegah distorsi biaya operasional pada bus pengganti `SS-03`.
- **Laporan Laba Rugi Multi-Dimensi (Per Bus vs Journey Group)**: Mengonfirmasi kemampuan sistem menyajikan laporan ganda: isolasi performa aset individual (Defisit SS-01: -Rp 5.5jt vs Margin SS-03: +Rp 4.215jt) serta performa ekonomi perjalanan gabungan (Margin Operasional: +Rp 2.715jt / ~42.75% sebelum beban insidental).
- **Verifikasi Invariant Akuntansi**: Mengonfirmasi keseimbangan jurnal debet-kredit atomik SPJ-001 (Rp 3.500.000) dan SPJ-002 (Rp 9.335.000), serta pelunasan sisa UJ fisik di kasir pool pool menjadi Rp 0.

### 2026-10-13: Test Case Skenario 2 Locked — Operasional Sewa Bus Pariwisata / Charter Multi-Day & Siklus Finansial Penuh
- **Penerbitan Dokumen Test Case Skenario 2**: Menyusun dan mengunci dokumen pengujian komprehensif di `.gemini/blueprint/test-cases/skenario-2-operasional-wisata-charter.md`.
- **Penguncian Alur Kontrak Charter & Accrual Revenue**: Mengunci alur penerimaan Uang Muka DP sewa 30% (`24101 Pendapatan Diterima di Muka`), pelunasan 70% via AR Invoice & Bank BCA, serta pengakuan pendapatan sewa 100% (`42101`) pasca-perjalanan tuntas (`operational_status = COMPLETED`).
- **Master Rate Kru Harian (`PER_DAY`)**: Mengunci formula perhitungan otomatis hak uang makan dan premi kru berdasarkan durasi hari penugasan (5 Hari Tour).
- **Workflow Pencairan Sebagian Premi di Jalan (*Mid-Trip Early Payout*)**: Mengunci tombol aksi dan pencairan dana via transfer bank operasional ke rekening kru di tengah tour, pembaruan status `partially_paid`, serta proteksi anti-dobel bayar otomatis di kasir pool saat kepulangan armada.
- **Biaya Khusus Wisata**: Mengakomodasi beban parkir kawasan wisata (`PARKING_TOURISM`) dan sewa homestay kru (`CREW_LODGING`) sebagai beban sah dari UJ dengan verifikasi nota kasir.
- **Komisi / Cashback Rekanan B2B Wisata**: Mengunci perlakuan akuntansi komisi/cashback travel agent rekanan (sewa wisata/shuttle bandara) sebagai **Beban SPJ Kantor Non-UJ** (`54103`) yang dibayar via transfer bank (`11104`), berbasis omzet bruto utuh, dan terserap ke margin kontribusi trip.
- **Verifikasi Invariant Akuntansi**: Mengonfirmasi keseimbangan jurnal debet-kredit atomik (Rp 27.075.000), penyelesaian saldo UJ kru menjadi Rp 0, penutupan saldo DP menjadi Rp 0, dan perhitungan kontribusi laba bersih trip wisata (+Rp 8.525.000 / ~48.71%).

### 2026-10-07: Test Case Skenario 1 Locked — Operasional Normal AKAP PP, Tagihan Servis Makan AP Berkala & Komisi Dinamis Kargo Kru
- **Penerbitan Dokumen Test Case Skenario 1**: Menyusun dan mengunci dokumen pengujian komprehensif di `.gemini/blueprint/test-cases/skenario-1-operasional-normal-akap.md`.
- **Penguncian Alur Tagihan Restoran Berkala**: Mengunci spesifikasi penagihan servis makan mitra (2x seminggu via AP Vendor) dengan fitur form khusus tarik SPJ belum ditagih, bebas beban kas/UJ kru, toleransi under-capacity, serta peringatan over-capacity.
- **Skema Komisi Dinamis Kargo Kru (`53104`)**: Mengunci aturan persentase fleksibel (preset kantor 15%, 20%, 25% + custom percentage) pada `spj_revenue_declarations`, setoran tunai 100% bruto ke kasir pool, serta pencairan hak komisi tunai via BKK kasir saat settlement.
- **Multi-Line Disbursement & Tambahan UJ**: Mengunci pola Header–Lines pada pencairan UJ (`spj_uj_disbursements`), dukungan multi-amplop UJ per SPJ ($1:N$), serta penanganan talangan darurat kru (nombok) via BKK kasir pool.
- **Penjualan Tiket Bruto & Komisi Agen Berjenjang**: Mengunci SOP setoran bruto 100% oleh agen offline terminal, aturan komisi berjenjang per kelas armada (`agent_commission_rules`: Sleeper Rp 30.000 vs Luxury Rp 20.000), serta pembayaran komisi berkala via transfer bank (`22101 Utang Komisi Agen`).
- **Fleksibilitas Kru Dinamis & Revisi Per-Leg**: Mengunci dukungan 2–4+ kru per SPJ, validasi minimal 1 Driver, penugasan kru independen per-leg rute, serta mekanisme revisi pembatalan/pergantian kru sakit di tengah jalan dengan audit trail lengkap.
- **Pencairan Bertahap / Di Muka Premi Kru**: Mengunci mekanisme pencairan premi sebagian di tengah perjalanan multi-hari (Wisata) via transfer bank dengan pelacakan sisa bersih otomatis saat final settlement di pool.
- **Verifikasi Invariant Akuntansi**: Mengonfirmasi keseimbangan jurnal debet-kredit atomik (Rp 16.680.000), penyelesaian sisa saldo UJ menjadi Rp 0, dan kalkulasi kontribusi laba bersih trip multi-dimensi secara akurat.

### 2026-10-05: Blueprint Addendum v1.11 — Standardisasi RBAC, Multi-Role, SoD & Pengeluaran Non-SPJ
- **Konfirmasi Backend Multi-Role**: Mengonfirmasi bahwa backend NestJS (`ss-travel-backend`) telah 100% mendukung multi-role via `user_roles` dengan agregasi izin berbasis *Union* di `MenusService.getPermissionsByRoles()`. Pengguna dengan peran ganda tidak memerlukan role gabungan baru, melainkan diberikan multi-role modular.
- **Matriks 10 Role Standar**: Memetakan struktur peran baku: `SUPER_ADMIN`, `DIRECTOR`, `FINANCE_MANAGER`, `ACCOUNTANT`, `FINANCE_AR_AP`, `POOL_CASHIER`, `OPS_ADMIN`, `FIELD_COORDINATOR`, `CREW_DRIVER`, dan `CREW_CONDUCTOR`.
- **Aturan Separation of Duties (SoD)**: Menetapkan kombinasi aman (misal: `OPS_ADMIN` + `FIELD_COORDINATOR`, `FINANCE_AR_AP` + `ACCOUNTANT`) dan kombinasi terlarang anti-fraud (❌ `OPS_ADMIN` + `POOL_CASHIER`, ❌ `CREW_DRIVER` + `POOL_CASHIER`, serta larangan *self-approval*).
- **Klasifikasi 3 Pintu Pengeluaran Non-SPJ**:
  1. *Kas Kecil Pool (Petty Cash)*: Biaya harian garasi/perlengkapan diinput oleh `POOL_CASHIER` (`cash_transactions`).
  2. *Tagihan Vendor Tempo (AP Invoices)*: Pembelian sparepart, ban, servis karoseri, dan oli diinput oleh `FINANCE_AR_AP` (`ap_invoices`) teralokasi ke `vehicle_id`.
  3. *Legalitas Armada & Biaya Kantor (Bank Transaksi)*: Pajak, KIR, asuransi, dan utilitas diinput oleh `FINANCE_AR_AP` / `ACCOUNTANT` dengan approval wajib `FINANCE_MANAGER`.
  3. *Legalitas Armada & Biaya Kantor (Bank Transaksi)*: Pajak, KIR, asuransi, dan utilitas diinput oleh `FINANCE_AR_AP` / `ACCOUNTANT` dengan approval wajib `FINANCE_MANAGER`.

### 2026-10-05: Harmonisasi Menyeluruh Blueprint v1.3 & Addendum v1.10
- **Status Ganda SPJ Tunggal**: Menetapkan secara definitif pemisahan independen antara `operational_status` (`DRAFT`, `ISSUED`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`) dan `financial_status` (`PENDING_SETTLEMENT`, `UNDER_REVIEW`, `DISCREPANCY`, `SETTLED`). Menggantikan dan menyelaraskan seluruh draft status sebelumnya di Bab 8.2 dan Addendum v1.1.
- **Standarisasi Akun Beban COA**: Memisahkan secara tegas COA akun Beban Layanan Makan Restoran Penumpang (`51102`), Beban Tol/Fasilitas (`521xx`), Beban Hak/Kompensasi Kru Bus (`531xx`: Uang Makan `53101`, Premi `53102`, Bonus Full Seat `53103`), serta Beban Keagenan & Jasa Koordinator (`541xx`: Komisi Agen `54101`, Uang Jasa Koordinator `54102`).
- **Penyelesaian Kas Yogyakarta**: Menetapkan 2 SOP resmi untuk pergantian kru di Yogyakarta (Mekanisme A: Settlement cabang via BKM vs Mekanisme B: Handover estafet sisa UJ antar-kru dengan verifikasi akhir di pool Jakarta).
- **Zonasi Koordinator & Bonus Full Seat Per-Leg**: Mengotomasi penentuan koordinator wilayah Barat (Berangkat) vs Timur (Pulang) dan evaluasi bonus okupansi 100% per-leg perjalanan.
- **Integritas Setoran Kargo Bruto**: Penegasan kewajiban penyetoran 100% penerimaan kargo manual tanpa pemotongan pribadi oleh kru.

### 2026-10-05: Blueprint Addendum v1.9 — Service Makan Restoran, Bonus Full Seat, Uang Koordinator & Klasifikasi Kargo
- **Master Restoran Mitra (`restaurants`)**: Master data rumah makan rekanan untuk fasilitas service makan penumpang AKAP (tarif per pax, lokasi kota, dan metode penyelesaian: tunai via UJ kru vs tagihan bulanan kantor via AP vendor).
- **Bonus Kru Full Seat (Okupansi 100%)**: Pemicu otomatis di SPJ saat seluruh kursi terisi penuh, menambahkan nominal bonus performa ke hak kompensasi kru (`crew_meal_payments`) yang bersumber dari kolom `full_seat_bonus` pada `crew_rate_rules`.
- **Fee Koordinator Wilayah (`coordinator_fee_rules`)**: Aturan fee jasa koordinator lapangan Barat (Jabodetabek) dan Timur (Jogja/Jateng-DIY) berbasis jumlah penumpang (default Rp10.000/pax, dinamis dapat diubah di master) yang dicatat ke biaya SPJ `COORDINATOR_FEE`.
- **Klasifikasi Kargo Manual (`spj_revenue_declarations`)**: Pemisahan tegas penerimaan paket bagasi bus ke dalam `CARGO_MOTORCYCLE` (sepeda motor) dan `CARGO_BOX` (kardus/titipan barang) dengan tarif yang diinput secara manual per resi/surat jalan.

### 2026-10-05: Blueprint Addendum v1.8 — Standardisasi Kompensasi & Master Tarif Kru
- **Master Rate Kru (`crew_rate_rules`)**: Menetapkan standar nominal Uang Makan (`meal_allowance`) dan Premi Ritase (`trip_incentive`) berjenjang berdasarkan peran (`DRIVER`, `CO_DRIVER`, `CONDUCTOR`) dan jenis penugasan (AKAP `PER_TRIP` vs Pariwisata `PER_DAY`).
- **Otomasi Snapshot ke SPJ**: Saat kru ditugaskan pada `spj_crew_assignments`, sistem otomatis menarik dan menyalin permanen (*snapshot*) rate hak kru ke transaksi `crew_meal_payments` dengan dukungan *manual override* berizin supervisor.
- **Pemisahan Finansial**: Hak kru dipisahkan secara tegas dari UJ operasional bus dan dibukukan ke akun beban akuntansi masing-masing (`Beban Uang Makan Kru` dan `Beban Premi Kru`).

### 2026-10-05: Blueprint Addendum v1.7 — Pengelolaan Agen (Online vs Offline), Rute Asal/Zonasi & Komisi Penjualan
- **Klasifikasi Agen (`agents`)**: Membedakan `OFFLINE` (loket terminal fisik) dan `ONLINE_OTA` (RedBus, Traveloka), atribut kota (`city`: `JAKARTA`, `YOGYAKARTA`, `ALL`), serta cara penyelesaian kas (`settlement_type`).
- **Smart Filter Arah Rute**: Sistem otomatis memfilter pilihan agen sesuai arah leg SPJ (Jkt $\to$ Jogja hanya menampilkan agen Jakarta + OTA; Jogja $\to$ Jkt hanya agen Jogja + OTA) untuk mencegah kesalahan input manifest.
- **Matriks Komisi Fleksibel (`agent_commission_rules`)**: Mendukung komisi flat per tiket maupun persentase potongan fee platform per kelas kursi.
- **Pemisahan Finansial OTA vs Kru**: Kru bus terbebas dari beban setoran uang tiket OTA; tiket OTA dialokasikan langsung ke piutang AR OTA, sedangkan kru hanya menyetorkan penerimaan fisik tiket offline.

### 2026-10-05: Blueprint Addendum v1.6 — Multi-Class Kursi, Dynamic Pricing & Integritas Keuangan
- **Multi-Class Kursi per Bus (`vehicle_seat_classes`)**: Memfasilitasi konfigurasi kabin majemuk dalam 1 armada (misal: gabungan 4 kabin Sleeper + 20 kursi Luxury Seat 2-1) sekaligus bertindak sebagai *hard ceiling* kuota penumpang saat manifes/SPJ.
- **Dynamic Seasonal Pricing (`fare_seasons` & `fare_matrix`)**: Memfasilitasi kalender tarif musiman (reguler, tuslah Lebaran, peak season liburan/weekend) dengan rentang tanggal berlaku dinamis.
- **Price Snapshotting & Immutable Journals**: Menjamin 100% catatan keuangan masa lalu tetap abadi menggunakan harga saat transaksi dibuat, terlepas dari adanya perubahan harga master di masa depan.

## Phase 1: Infrastructure & Auth (Completed)

### 2026-10-01: Dual-Strategy Auth (HttpOnly Cookie + Bearer), Machine-Readable Errors & Security Hardening
- **Hybrid Token Extraction**: Refactored `JwtAuthGuard` to support dual token extraction: Authorization Header (`Bearer <token>`) for Mobile Apps and API clients, with seamless fallback to `HttpOnly` Cookie (`token`) for Web Browsers to provide complete immunity against XSS.
- **Cookie-Parser & CORS Hardening**: Integrated `cookie-parser` with CommonJS-compliant module import (`import * as cookieParser`) and configured CORS with `credentials: true` and dynamic origin reflection.
- **Machine-Readable Error Codes**: Standardized all 401 Unauthorized responses with structured error codes: `TOKEN_EXPIRED` (the sole trigger for client-side refresh), `MISSING_DEVICE_ID`, `UNAUTHORIZED`, `INVALID_DEVICE_CONTEXT` (anti-hijacking anomaly), `INVALID_TOKEN`, `INVALID_SESSION`, and `REFRESH_TOKEN_EXPIRED`.
- **Session Revocation & Logout API**: Implemented `POST /api/auth/logout` that invalidates active sessions (`sessionToken = null`, `refreshToken = null`) in the database and clears the browser cookie.
- **Automated Verification**: Added comprehensive unit test suite in `src/auth/guards/jwt-auth.guard.spec.ts` covering 6 critical security scenarios with 100% pass rate.
- **Developer Documentation & FE Guide**: Published complete blueprint and implementation guide with copy-paste Axios client interceptors in `.gemini/plan/AUTH_SPECIFICATION_AND_FE_GUIDE.md`.

### 2026-06-04: Session Binding Stability & Security Anomaly Resolution
- **Device ID Standardization**: Resolved an issue where users were unexpectedly logged out due to "Security Anomaly" errors. The root cause was storing the `deviceId` in encrypted storage, which could trigger a re-generation if decryption failed. Moved `deviceId` to plain `localStorage` for absolute fingerprint stability across sessions and browser restarts.
- **Enhanced Security Logging**: Added granular server-side logging in `AuthService.refreshToken` to track token, origin, and fingerprint matches, enabling rapid diagnosis of session binding issues.
- **Robust Error Interceptor**: Refined the frontend Axios interceptor with detailed error reporting to distinguish between missing tokens, failed refresh calls, and retry failures.

### 2026-06-03: Security Hardening & Session Integrity (Triple-Lock Auth)
- **Token Rotation Architecture**: Implemented a robust Access/Refresh token system. Access Token (1h, stateless) for performance, Refresh Token (7d, stateful) for session continuity.
- **Single Device Login (SDL)**: Introduced `sessionToken` validation in the backend. New logins automatically invalidate previous sessions on other devices.
- **Stateless Fingerprint Validation**: Integrated device fingerprinting (hash of `deviceId` + `User-Agent`) into the JWT payload. Requests are validated statelessly in `JwtAuthGuard` against client headers (`x-device-id`).
- **Encrypted LocalStorage**: Integrated `secure-ls` with AES encryption and LZ compression to safeguard tokens and user data in the browser. Developed a centralized `storage` utility for consistent encryption/decryption.
- **Environment Variable Standardization**: Centralized all configurable strings (API URL, Storage Secret, App Name, Theme Keys) into `.env` and `.env.example`. Removed all hardcoded fallbacks from the source code to ensure strict configuration management.
- **Robust Auto-Refresh Interceptor**: Optimized the Axios interceptor to handle concurrent requests, implement a 3-second delay for stability, and ensure seamless retry with refreshed credentials.
- **Background Sync Stabilization**: Fixed a critical bug where background synchronization (`/auth/me`) was inadvertently clearing session tokens from storage.
- **Entity & DTO Synchronization**: Refactored `UsersEntity` and Auth DTOs to support new security columns (`session_token`, `refresh_token`, `last_origin`) with strict data exclusion (`select: false`).

### 2026-05-26: Distributed Authorization & Local-First Stability
- **Architecture Pivot**: Adopted a "Distributed but Independent" authorization strategy. Logic is implemented locally in each service to avoid monorepo dependency complexities while maintaining a unified security standard.
- **Enriched JWT Payload**: Refactored AuthService and MenusService to include granular permission strings (format aclName:action) directly in the JWT payload.
- **Granular PermissionsGuard**: Implemented a local PermissionsGuard and @RequirePermissions decorator that provides detailed feedback on missing permissions during 403 Forbidden errors.
- **Full Controller Integration**: Standardized Users, Menus, and Roles controllers with the new authorization SOP (Dual-layer: Roles + Permissions).
- **Frontend Error Interceptor**: Updated axiosClient.ts to display specific missing permissions in toast notifications, improving admin UX and transparency.

### 2026-05-25: Menu Management UX & Global State Robustness
- **Interactive Icon Picker**: Developed a high-performance, searchable icon gallery with 1,400+ Lucide icons.
- **Contextual Menu Creation**: Refactored Menu Management UI to support smart parent assignments.
- **Folder-like Group Menus**: Implemented non-redirecting "Group" menus using the title field.
- **Global Auth State (Context)**: Migrated local state to a unified AuthContext for real-time UI reactions.

### 2026-05-22: Auth System Perfection & Hybrid Permissions
- **Hierarchical Menu Management**: Implemented recursive tree fetching and UI.
- **Hybrid Action-based Permissions**: Added support for dynamic JSONB permissions (approve, export, etc.).
- **Dynamic Permission Sync**: Implemented background synchronization via /auth/me.
