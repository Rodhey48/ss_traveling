# Master Plan: SS Traveling ERP

## Phase 1: Infrastructure & Auth (Completed)
- [x] API Gateway & Monolith Core Setup.
- [x] Auth Service (User, Role, Hierarchical Menus).
- [x] Frontend Shell & Management UI.
- [x] **Hybrid Action-based Permissions** (Dynamic custom actions like approve, export).
- [x] **Dual-Strategy Auth & Security Hardening**:
  - [x] HttpOnly Cookie (Web) + Bearer Token (Mobile).
  - [x] Single Device Login (SDL) & Stateless Device Fingerprinting (`x-device-id` + `User-Agent`).
  - [x] Standardized Machine-Readable Error Codes (`TOKEN_EXPIRED`, `INVALID_DEVICE_CONTEXT`, etc.).
  - [x] Logout API (`POST /api/v1/auth/logout`) with server-side session revocation and cookie clearing.
  - [x] Complete Frontend Implementation Guide: [AUTH_SPECIFICATION_AND_FE_GUIDE.md](./AUTH_SPECIFICATION_AND_FE_GUIDE.md).
- [x] **Backend & Frontend Foundation Alignment (2026-10-15)**:
  - [x] Standardized global API prefix to `/api/v1` and Swagger to `/api/v1/docs`.
  - [x] Installed `decimal.js` and implemented `MoneyHelper` (`src/@common/helpers/money.helper.ts`) with 100% test pass rate.
  - [x] Migrated `BaseEntity` and `UsersEntity` timestamp columns to `timestamptz`.
  - [x] Aligned frontend API services to `/api/v1` without leading slashes.

---

## Phase 2: Design Verification & Simulation Test Cases (Completed & Locked)
- [x] **Skenario 1: Operasional Normal AKAP PP & Siklus Keuangan Penuh** (LOCKED)
  - Detail: [skenario-1-operasional-normal-akap.md](../blueprint/test-cases/skenario-1-operasional-normal-akap.md)
  - Tagihan servis makan berkala (2x seminggu via AP vendor, bebas beban UJ kru), komisi kargo dinamis 20%, multi-line UJ & talangan nombok kru, komisi agen berjenjang (Sleeper Rp30rb vs Luxury Rp20rb), fleksibilitas 2–4+ kru per SPJ.
- [x] **Skenario 2: Sewa Wisata / Charter Multi-Day & B2B Partner Cashback** (LOCKED)
  - Detail: [skenario-2-operasional-wisata-charter.md](../blueprint/test-cases/skenario-2-operasional-wisata-charter.md)
  - Kontrak charter 5 hari, DP sewa 30% (`24101`), pelunasan AR 70%, pengakuan pendapatan accrual saat selesai, master rate kru harian (`PER_DAY`), pencairan sebagian premi di jalan (*early payout*), beban parkir wisata & homestay kru, komisi/cashback rekanan B2B non-UJ via transfer bank kantor.
- [x] **Skenario 3: Anomali AKAP — Emergency Breakdown & Penggantian Armada di Tol** (LOCKED)
  - Detail: [skenario-3-anomali-breakdown-penggantian-armada.md](../blueprint/test-cases/skenario-3-anomali-breakdown-penggantian-armada.md)
  - Breakdown KM 214 Tol Cipali, SPJ Pengganti via `parent_spj_id`, proteksi anti-double revenue manifes, mutasi serah-terima sisa UJ (*UJ Rollover*), pemisahan biaya derek & bengkel ke aset bus rusak (`SS-01`), laporan ganda per bus vs kelompok perjalanan (*journey group*).
- [x] **Skenario 4: Rekonsiliasi Kasir Bermasalah, Musyawarah Kru & Resolusi Selisih Kas** (LOCKED)
  - Detail: [skenario-4-rekonsiliasi-discrepancy-kasir.md](../blueprint/test-cases/skenario-4-rekonsiliasi-discrepancy-kasir.md)
  - Prinsip 2 lapis: Lapis 1 Musyawarah kru di meja kasir (talangan tiket kurang Rp200rb $\to$ status penerimaan `MATCHED`) vs Lapis 2 Jalur sistemik nota BBM hilang Rp300rb (`financial_status = DISCREPANCY`), investigasi telematika/GPS, otorisasi Finance Manager (Dispensasi `58101` vs Klaim `12901`), penutupan periode fiskal unblocked via akun penampung `11999`.

---

## Phase 3: Core Implementation (Vertical Slice Roadmap — BE + FE per Tahap)

Setiap tahap dikerjakan secara paralel per fitur (*Vertical Slice*): **Database $\to$ Backend API (DTO, Service, Controller, Unit Test) $\to$ Frontend UI (Halaman, Komponen, Service Client)** sehingga setiap tahap langsung menghasilkan fitur fungsional yang dapat dicoba di browser.

---

### 📌 Tahap 0: Fondasi RBAC, Matriks 11 Role Standar, User Testing, & Seeder Menu Sidebar (Completed)
* [x] **Backend RBAC & Seeder Implementation (`ss-travel-backend`)**:
  * [x] **Matriks 11 Role Standar Terdaftar**: `SUPER_ADMIN`, `DIRECTOR`, `FINANCE_MANAGER`, `ACCOUNTANT`, `FINANCE_AR_AP`, `POOL_CASHIER`, `OPS_ADMIN`, `FIELD_COORDINATOR`, `CREW_DRIVER`, `CREW_CONDUCTOR`, `CREW_STEWARDESS` (Pramugari Bus).
  * [x] **14 Akun Pengguna Testing Siap Pakai** (Password seragam: `Asd123`):
    * `superadmin@sstravel.com` (Super Admin, role: `SUPER_ADMIN`)
    * `director@sstravel.com` (Pak Wira, role: `DIRECTOR`)
    * `finance.manager@sstravel.com` (Pak Hendro, role: `FINANCE_MANAGER`)
    * `accountant@sstravel.com` (Mbak Dewi, role: `ACCOUNTANT`)
    * `finance.arap@sstravel.com` (Staff AR/AP, role: `FINANCE_AR_AP`)
    * `cashier.ciputat@sstravel.com` (Mas Deni, role: `POOL_CASHIER`)
    * `ops.admin@sstravel.com` (Dispatcher Ops, role: `OPS_ADMIN`)
    * `field.coordinator@sstravel.com` (Korlap Barat, role: `FIELD_COORDINATOR`)
    * `driver.budi@sstravel.com` (Pak Budi, role: `CREW_DRIVER`)
    * `driver.joko@sstravel.com` (Pak Joko, role: `CREW_DRIVER`)
    * `driver.hendra@sstravel.com` (Pak Hendra, role: `CREW_DRIVER`)
    * `conductor.anto@sstravel.com` (Mas Anto, role: `CREW_CONDUCTOR`)
    * `stewardess.siti@sstravel.com` (Mbak Siti, role: `CREW_STEWARDESS`)
    * `stewardess.maya@sstravel.com` (Mbak Maya, role: `CREW_STEWARDESS`)
  * [x] **Struktur Pohon Menu Sidebar Lengkap & Ikon Lucide Terpasang**:
    * Dashboard (`/dashboard`)
    * Master Data & CRM (`/vehicles`, `/customers`, `/accounts`, `/cash-bank`, `/fares`, `/agents`, `/partners`, `/fiscal-periods`, `/organization`)
    * Jadwal & Operasional (`/schedules`, `/spjs`)
    * Meja Kasir Pool (`/cashier`, `/petty-cash`)
    * Keuangan & Akuntansi (`/ap-invoices`, `/ar-invoices`, `/journals`, `/reports/trip-profitability`, `/reports/general-ledger`, `/period-closing`)
    * Manajemen Sistem (`/users`, `/roles`, `/menu-management`)
  * [x] **Matriks Otorisasi Role-Menus Terpetakan Lengkap**:
    * `SUPER_ADMIN`: 100% full akses CRUD ke seluruh menu.
    * Pemetaan izin role lainnya sesuai SoD dan tupoksi operasional masing-masing.
  * [x] **Automated Testing**: 5/5 skenario E2E test suite lulus di `test/rbac-auth.e2e-spec.ts`.

---

### 📌 Tahap 1: Master Organisasi, Dimensi, Armada Bus, & Pelanggan / CRM Leads (BE + FE) (Completed)
* [x] **Backend Implementation (`ss-travel-backend`)**:
  * [x] **Models & Entities (`src/@models/`)**:
    * [x] `companies`: Entitas hukum PT SS Traveling (`code`, `name`, `currency`, `timezone`).
    * [x] `business_units`: Unit usaha operasional (`AKAP`, `PARIWISATA`, `SHUTTLE`).
    * [x] `cost_centers`: Tempat terjadinya biaya (`Pool Ciputat`, `Bengkel Garasi`, `Kantor Pusat`).
    * [x] `profit_centers`: Unit analisis pendapatan per lini bisnis.
    * [x] `seat_classes`: Master Data Standar Kelas Kursi (`id`, `company_id`, `code`, `name`, `default_layout`, `description`, `is_active`) sebagai *single source of truth* untuk konfigurasi armada dan matriks harga tiket (Addendum v1.17).
    * [x] `vehicles`: Data fisik armada bus (`code`/nomor lambung, `nickname`, `plate_number`, `vehicle_type`, `capacity`, `isActive`).
    * [x] `vehicle_images`: Galeri foto multi-image armada bus (1:N) dengan penanda foto sampul utama (`is_primary`) dan urutan galeri (`sequence`) untuk kesiapan etalase landing page publik SS Traveling (Addendum v1.18).
    * [x] `vehicle_seat_classes`: Konfigurasi multi-class kursi per bus (*Sleeper*, *Luxury 2-1*, *Executive*) dengan relasi FK ke `seat_classes` sebagai batas fisik (*hard ceiling*) manifes.
    * [x] `customers`: Master pelanggan & database CRM leads penyewa wisata (`code`, `customer_type`, `institution_name`, `pic_name`, `phone`, `email`, `address`, `city`, `lead_source`, `customer_tier`, `last_trip_date`, `total_trips_count`, `special_notes`, `isActive`).
  * [x] **DTOs & Validations (`src/@dto/`)**:
    * [x] DTO Organisasi: `CreateCompanyDto`, `CreateBusinessUnitDto`, `CreateCostCenterDto`, `CreateProfitCenterDto`.
    * [x] DTO Kelas Kursi & Armada: `CreateSeatClassDto`, `UpdateSeatClassDto`, `CreateVehicleDto`, `UpdateVehicleDto`, `CreateVehicleSeatClassDto`, `CreateVehicleImageDto`, `VehicleQueryFilterDto`.
    * [x] DTO Pelanggan: `CreateCustomerDto`, `UpdateCustomerDto`, `CustomerQueryFilterDto`.
  * [x] **Services & Domain Logic**:
    * [x] `OrganizationService`: Pengelolaan unit bisnis, hierarki cost center, dan profit center.
    * [x] `VehiclesService`: Validasi nopol & kode lambung unik, CRUD master `seat_classes`, relasi multi-image `vehicle_images`, pendaftaran multi-class kursi terikat FK, kalkulasi kapasitas fisik total bus.
    * [x] `CustomersService`: Pengelolaan database prospek/leads, pencarian autocomplete nama/telepon, auto-update riwayat trip dan frekuensi sewa.
  * [x] **Controllers & REST Endpoints**:
    * [x] `GET/POST/PUT` `/api/v1/companies`, `/api/v1/business-units`, `/api/v1/cost-centers`, `/api/v1/profit-centers`
    * [x] `GET/POST/PUT/DELETE` `/api/v1/seat-classes` (Master Kelas Kursi)
    * [x] `GET/POST/PUT/DELETE` `/api/v1/vehicles`, `/api/v1/vehicles/:id/seat-classes`, `/api/v1/vehicles/:id/images`
    * [x] `GET/POST/PUT/DELETE` `/api/v1/customers`
  * [x] **Seeder & Migration**:
    * [x] Migration skema tabel organisasi, armada, dan pelanggan/leads (`1781000000000-create-org-fleet-customer.ts`).
    * [x] Migration skema tabel `seat_classes`, relasi FK ke `vehicle_seat_classes`, dan seeder default 4 kelas kursi (`1781100000000-create-seat-classes.ts`).
    * [x] Migration skema tabel `vehicle_images` dan seeder foto eksterior/interior 10 armada bus (`1781200000000-create-vehicle-images.ts`).
    * [x] Seeder: PT SS Traveling, Unit AKAP & Wisata, Cost Centers (Ciputat, Bengkel, Kantor).
    * [x] Seeder: 10 Unit Bus Existing SS Traveling (7 lunas, 3 cicilan leasing sesuai Addendum v1.13) lengkap dengan relasi ke master kursi Sleeper & Luxury 2-1 serta galeri foto.
    * [x] Seeder: Data awal pelanggan B2B (misal: PT Mitra Sejahtera Abadi, SMA 1 Tangerang).
  * [x] **Automated Tests**:
    * [x] Unit test `VehiclesService` (termasuk seat classes & vehicle images) dan `CustomersService` (34 passed).
* [x] **Frontend Implementation (`ss-travel-frontend`)**:
  * [x] **API Service Clients (`src/services/`)**:
    * [x] `vehicle.service.ts`: Panggilan API `/api/v1/vehicles` & `/api/v1/seat-classes` & gambar armada.
    * [x] `customer.service.ts`: Panggilan API `/api/v1/customers`.
    * [x] `organization.service.ts`: Panggilan API unit bisnis & cost centers.
  * [x] **Pages & Components (`src/pages/`)**:
    * [x] Halaman **Manajemen Armada Bus (`/vehicles`)**: Grid Kartu visual menampilkan foto cover bus modern, badge foto galeri, badge kepemilikan, modal tambah/edit armada dengan form galeri foto dan konfigurasi kursi ber-header, serta modal **Master Kelas Kursi**.
    * [x] Modal **Detail Armada Bus (`VehicleDetailModal`)**: Muncul saat kartu bus diklik, menampilkan galeri foto besar resolusi tinggi dengan thumbnail selector, spesifikasi bodi/chasis, rincian kelas kursi & fasilitas kabin dari master data, dan badge kesiapan landing page.
    * [x] Halaman **Database Pelanggan & CRM Leads (`/customers`)**: Tabel prospek penyewa wisata, filter segmen (Sekolah, Korporat, Komunitas), status tier lead, dan riwayat trip sewa.
    * [x] Halaman **Pengaturan Organisasi & Cost Center (`/organization`)**.

---

### 📌 Tahap 2: Master Keuangan, Hierarki COA (Kelompok 1-8), & Kas/Bank (BE + FE) (Completed)
* [x] **Backend Implementation (`ss-travel-backend`)**:
  * [x] **Models & Entities (`src/@models/`)**:
    * [x] `accounts`: COA hierarkis (parent-child, `is_postable`, `normal_balance`, `type`).
    * [x] `cash_accounts`: Kas fisik (`Kas Operasional Pool Ciputat`, `Kas Cabang Yogya`, `Kas Kecil Petty Cash`).
    * [x] `bank_accounts`: Rekening korporat (`Bank BCA Operasional`, `Bank Mandiri`).
    * [x] `fiscal_years` & `fiscal_periods`: Kalender akuntansi bulanan (`OPEN`, `CLOSING`, `CLOSED`).
    * [x] `document_sequences`: Generator nomor transaksi anti-tabrakan berbasis row lock.
  * [x] **DTOs & Validations**:
    * [x] `CreateAccountDto`, `UpdateAccountDto`, `AccountQueryFilterDto`.
    * [x] `CreateCashAccountDto`, `CreateBankAccountDto`, `CreateFiscalPeriodDto`, `GenerateSequenceDto`.
  * [x] **Services & Controllers**:
    * [x] `AccountsService` & `AccountsController`: Validasi parent-child akun, pencegahan circular relation, kueri hierarki tree COA.
    * [x] `CashBankService`, `CashAccountsController`, & `BankAccountsController`: Pengelolaan kasir pool penanggung jawab dan masking rekening bank.
    * [x] `FiscalPeriodsService` & `FiscalPeriodsController`: Validasi periode aktif dan pencegahan overlap tanggal.
    * [x] `DocumentSequenceService` & `DocumentSequenceController`: Algoritma nomor transaksi concurrency-safe.
  * [x] **Seeder & Migration**:
    * [x] Migration skema tabel COA, kas/bank, dan periode fiskal (`1781300000000-create-finance-master.ts`).
    * [x] Seeder: COA Standar Lengkap Perusahaan Bus (Akun 11101 s.d. 82101 sesuai Blueprint Bab 6.2).
    * [x] Seeder: Kas Pool Ciputat, Cabang Yogya, Kas Kecil, Bank BCA & Mandiri, serta Kalender Fiskal Aktif Tahun Berjalan (`1888888888891-SeedFinanceMaster.ts`).
  * [x] **Automated Tests**:
    * [x] Unit test `AccountsService` dan `DocumentSequenceService` (49 tests total passed).
* [x] **Frontend Implementation (`ss-travel-frontend`)**:
  * [x] **API Service Clients (`src/services/`)**:
    * [x] `account.service.ts`: Panggilan API `/api/v1/accounts` (tree kueri).
    * [x] `cash-bank.service.ts`: Panggilan API `/api/v1/cash-accounts` & `/api/v1/bank-accounts`.
    * [x] `fiscal-period.service.ts`: Panggilan API `/api/v1/fiscal-periods`.
  * [x] **Pages & Components (`src/pages/`)**:
    * [x] Halaman **Bagan Akun / COA (`/accounts`)**: Tampilan visual pohon hierarki akun parent-child, badge tipe akun, indikator header vs postable, dan modal tambah/edit akun.
    * [x] Halaman **Kas & Rekening Bank (`/cash-bank`)**: Manajemen kas pool, kas kecil garasi, dan rekening korporat perusahaan.
    * [x] Halaman **Periode Fiskal Akuntansi (`/fiscal-periods`)**: Kalender akuntansi bulanan dan status periode (Open/Closed).

---

### 📌 Tahap 3: Master Aturan Bisnis & Tarif Lapangan (BE + FE)
* [x] **Backend Implementation (`ss-travel-backend`)**:
  * [x] **Models & Entities (`src/@models/`)**:
    * [x] `fare_seasons`, `fare_matrix`: Kalender musim tarif & matriks tarif dinamis berversi.
    * [x] `agents`, `agent_commission_rules`: Master agen offline loket vs online OTA (RedBus, Traveloka), filter kota, dan aturan komisi berjenjang per kelas kursi.
    * [x] `crew_rate_rules`: Standar uang makan, premi ritase, dan bonus full seat kru (AKAP `PER_TRIP` vs Wisata `PER_DAY`).
    * [x] `restaurants`: Master rumah makan mitra servis makan AKAP.
    * [x] `coordinator_fee_rules`: Aturan fee koordinator wilayah Barat & Timur.
  * [x] **DTOs, Services, & Controllers**:
    * [x] `FareMatrixService`: Penentuan tarif tiket dinamis sesuai tanggal dan kelas kursi.
    * [x] `AgentsService`: Smart filter agen sesuai arah leg rute (Jakarta vs Yogya).
    * [x] `CrewRatesService`: Aturan rate snapshotting kompensasi kru.
    * [x] Controller untuk masing-masing master aturan dengan Swagger dan `@RequirePermissions`.
  * [x] **Seeder & Migration**:
    * [x] Migration tabel tarif, agen, komisi, kompensasi kru, dan restoran (`1781400000000-create-pricing-and-rules.ts`).
    * [x] Seeder: Matriks tarif awal Jakarta-Yogya, komisi agen loket vs OTA, rate kompensasi kru, dan RM Taman Selera (`1888888888892-SeedPricingAndMasterRules.ts`).
  * [x] **Automated Tests**:
    * [x] Unit test kalkulasi tarif musiman, filter arah rute agen, komisi flat/persen, snapshot kompensasi kru, servis makan, dan fee korlap (71/71 tests passing).
* [x] **Frontend Implementation (`ss-travel-frontend`)**:
  * [x] **API Service Clients (`src/services/`)**:
    * [x] `fare.service.ts`, `agent.service.ts`, `crew-rate.service.ts`, `partner.service.ts`.
  * [x] **Pages & Components (`src/pages/`)**:
    * [x] Halaman **Matriks Tarif & Musim Tiket (`/fares`)**: Pengaturan kalender musim (Reguler, Tuslah, Liburan) dan matriks harga tiket per kelas kursi dengan simulator kalkulasi dinamis.
    * [x] Halaman **Mitra Agen & Aturan Komisi (`/agents`)**: Pengelolaan agen loket fisik vs OTA, pengaturan komisi (flat per tiket vs persentase), dan validasi smart filter rute SPJ.
    * [x] Halaman **Standar Kompensasi Kru (`/crew-rates`)**: Tabel tarif uang makan & premi harian/ritase supir dan kondektur dengan engine snapshotting kompensasi SPJ.
    * [x] Halaman **Restoran Mitra & Korlap (`/partners`)**: Manajemen rumah makan servis makan dan fee koordinator lapangan lengkap dengan kalkulator pengeluaran akuntansi.

---

### 📌 Tahap 4: Accounting Core Engine & Jurnal Umum (BE + FE) (Completed)
* [x] **Backend Implementation (`ss-travel-backend`)**:
  * [x] **Models & Entities (`src/@models/`)**:
    * [x] `journal_entries`, `journal_lines`, `accounting_events`.
  * [x] **DTOs & Validations**:
    * [x] `CreateManualJournalDto`, `JournalLineInputDto`, `ReverseJournalDto`, `JournalFilterQueryDto`.
  * [x] **Services & Domain Logic**:
    * [x] `AccountingPostingService`: Posting satu pintu via `DataSource.transaction()`, row lock, validasi akun postable & aktif, validasi periode terbuka, validasi debet=kredit dengan `MoneyHelper.isBalanced()`, dan proteksi idempotency key.
    * [x] `JournalReversalService`: Pembuatan jurnal pembalik (*reversal*) otomatis tanpa edit/hapus jurnal lama.
  * [x] **Controllers & REST Endpoints**:
    * [x] `GET` `/api/v1/journals`, `GET` `/api/v1/journals/:id`
    * [x] `POST` `/api/v1/journals/manual` (pembuatan jurnal memorial berizin khusus)
    * [x] `POST` `/api/v1/journals/:id/reverse` (eksekusi reversal jurnal)
  * [x] **Automated Tests**:
    * [x] Unit test posting jurnal seimbang, penolakan jurnal tak seimbang, proteksi periode closed, dan reversal (90/90 tests passing).
    * [x] E2E test lifecycle jurnal dan reversal (`test/journals.e2e-spec.ts`, 12/12 E2E tests passing).
* [x] **Frontend Implementation (`ss-travel-frontend`)**:
  * [x] **API Service Clients (`src/services/`)**:
    * [x] `journal.service.ts`: Panggilan API `/api/v1/journals`.
  * [x] **Pages & Components (`src/pages/`)**:
    * [x] Halaman **Daftar Jurnal Umum (`/journals`)**: Tabel jurnal terposting, filter rentang tanggal, filter status, filter sumber transaksi, filter akun/dimensi, kartu statistik transaksi, dan paginasi.
    * [x] Modal **Detail Jurnal (`JournalDetailModal`)**: Rincian baris jurnal debet-kredit, informasi akun COA, dimensi terikat (armada, cost center, SPJ), dan banner status reversal.
    * [x] Modal **Entri Jurnal Memorial (`CreateJournalModal`)**: Form pembuatan jurnal multi-line dengan kalkulator live debet-kredit balance indicator.
    * [x] Modal **Reversal Jurnal (`ReverseJournalModal`)**: Dialog konfirmasi alasan pembatalan dan penerbitan jurnal pembalik.

---

### 📌 Tahap 5: Perencanaan Jadwal Bus & Eksekusi SPJ (BE + FE) (Completed)
* [x] **Backend Implementation (`ss-travel-backend`)**:
  * [x] **Models & Entities (`src/@models/`)**:
    * [x] `trip_schedules`: Dokumen rencana jadwal dinas bus (`schedule_no`, `service_type`, `vehicle_id`, `planned_departure_at`, `planned_return_at`, `origin`, `destination`, `customer_id`, `pic_name`, `pic_phone`, `pickup_notes`, `planned_driver_1_id`, `planned_driver_2_id`, `planned_conductor_id`, `status`, `spj_id`).
    * [x] `spjs`: Dokumen Surat Perintah Jalan (`spj_no`, `service_type`, `parent_spj_id`, `operational_status`, `financial_status`).
    * [x] `spj_legs`, `spj_crew_assignments`.
  * [x] **Services & Domain Logic**:
    * [x] `TripSchedulesService`: Generator nomor jadwal, validasi anti-bentrok armada & kru (*Overlap Conflict*), peringatan buffer rest time (minimal 3 jam), auto-link customer/lead wisata, dan aksi 1-klik *Generate SPJ*.
    * [x] `SpjService`: State machine status operasional SPJ (`DRAFT` $\to$ `ISSUED` $\to$ `IN_PROGRESS` $\to$ `COMPLETED`), validasi kapasitas kursi, validasi minimal 1 Driver, snapshot rate hak kru, dan penautan darurat `parent_spj_id` (Skenario 3).
  * [x] **Controllers & REST Endpoints**:
    * [x] `GET/POST/PUT/DELETE` `/api/v1/trip-schedules`, `/api/v1/trip-schedules/calendar`, `/api/v1/trip-schedules/check-conflict`
    * [x] `POST` `/api/v1/trip-schedules/:id/confirm`, `/api/v1/trip-schedules/:id/cancel`, `/api/v1/trip-schedules/:id/generate-spj`
    * [x] `GET/POST` `/api/v1/spjs`, `/api/v1/spjs/:id/issue`, `/api/v1/spjs/:id/start`, `/api/v1/spjs/:id/complete`, `/api/v1/spjs/:id/replace-crew`, `/api/v1/spjs/:id/emergency-replace-bus`, `/api/v1/spjs/legs/:legId`
  * [x] **Seeder & Database Migration**:
    * [x] Migration skema tabel jadwal dan SPJ (`1781600000000-create-trip-schedules-and-spjs.ts`).
    * [x] Seeder data real-world: Jadwal AKAP SS-01, Jadwal Wisata SS-02, SPJ aktif SS-01 dan SPJ breakdown pengganti SS-03 (`1888888888893-SeedSchedulesAndSpjs.ts`).
  * [x] **Automated Tests**:
    * [x] Unit test deteksi bentrok jadwal bus & kru, buffer time alert, transisi lifecycle SPJ, revisi kru, dan emergency replacement (108/108 passing).
* [x] **Frontend Implementation (`ss-travel-frontend`)**:
  * [x] **API Service Clients (`src/services/`)**:
    * [x] `trip-schedule.service.ts`, `spj.service.ts`.
  * [x] **Pages & Components (`src/pages/`)**:
    * [x] Halaman **Jadwal & Plotting Armada (`/schedules`)**: Visualisasi **Kalender Timeline Armada (Gantt Chart)** per bus `SS-01` s.d. `SS-10`, indikator warna status, peringatan jadwal bentrok / sisa istirahat mepet.
    * [x] Form **Booking Jadwal Wisata & AKAP Mingguan (`ScheduleModal`)**: Input bus, kru, titik jemput/drop, live conflict/buffer checker, dan pencarian instan nama/nomor WA penyewa (CRM auto-complete).
    * [x] Halaman **Operasional SPJ Dispatcher (`/spjs`)**: Monitoring bus aktif di jalan, kartu metrik ringkasan, tombol aksi 1-klik terbitkan SPJ dari jadwal, tombol keberangkatan (`IN_PROGRESS`), kepulangan (`COMPLETED`), modal pergantian kru darurat (`ReplaceCrewModal`), modal penanganan breakdown di tol (`EmergencyReplaceBusModal`), serta modal rincian leg & snapshot kompensasi (`SpjDetailModal`).

---

### 📌 Tahap 6: Uang Jalan (UJ), Biaya SPJ, & Deklarasi Penerimaan (BE + FE) (Completed)
* [x] **Backend Implementation (`ss-travel-backend`)**:
  * [x] **Models & Entities (`src/@models/`)**:
    * [x] `spj_expenses` (BBM solar + liter + odometer, tol, parkir, retribusi).
    * [x] `spj_uj`, `spj_uj_disbursements` (multi-line), `spj_uj_expenses`, `spj_uj_returns`, `spj_uj_additional_requests`.
    * [x] `spj_revenue_declarations` (tiket tunai, kargo motor, kargo kardus dengan komisi dinamis kru 20%).
    * [x] `crew_meal_payments` (hak makan, premi, bonus full seat, komisi kargo).
  * [x] **Services & Domain Logic**:
    * [x] `SpjUjService`: Multi-line disbursement, pencatatan otomatis debit UJ `13101`, dan estafet UJ (*UJ Rollover*) saat breakdown (Skenario 3).
    * [x] `SpjExpensesService`: Validasi nota fisik & odometer.
    * [x] `SpjRevenueService`: Penegakan prinsip Anti-Netting kas bruto.
    * [x] `CrewMealPaymentsService`: Snapshotting kompensasi kru, sync penugasan, dan early payout mid-trip (Skenario 2).
  * [x] **Controllers & Endpoints**:
    * [x] `SpjFinanceController`: Endpoint pencairan UJ, pengajuan tambahan UJ, input biaya SPJ, deklarasi penerimaan tiket/kargo, dan early payout.
  * [x] **Database Migration & Seeder**:
    * [x] Migrasi `1781700000000-create-spj-uj-expenses-and-revenue.ts` dan seeder riil Skenario 1 & 2 `1888888888894-SeedSpjFinanceData.ts`.
  * [x] **Automated Tests**:
    * [x] Unit test multi-line disbursement, UJ rollover, fuel expense odometer validation, komisi dinamis kargo 20%, dan early transfer (121/121 passing).
* [x] **Frontend Implementation (`ss-travel-frontend`)**:
  * [x] **API Service Clients (`src/services/`)**:
    * [x] `spj-finance.service.ts`: Panggilan API UJ, expenses, revenue declarations, dan crew meal payments tanpa leading slash.
  * [x] **Pages & Components (`src/pages/`)**:
    * [x] Modal **Keuangan & UJ SPJ (`SpjFinanceModal`)**:
      * [x] Tab 1: **Uang Jalan (UJ)**: 4 kartu metrik saldo amplop UJ (Total Dicairkan, Terpakai di Jalan, Dikembalikan Kasir, Sisa Saldo UJ), riwayat pencairan multi-line, riwayat pengembalian fisik, form pengajuan tambahan UJ, dan estafet rollover UJ saat breakdown di tol (Skenario 3).
      * [x] Tab 2: **Biaya Operasional SPJ**: Rincian nota BBM solar (liter + odometer KM + SPBU), tol, parkir, retribusi, servis makan, serta verifikasi kasir.
      * [x] Tab 3: **Deklarasi Penerimaan Kas Kru (Anti-Netting)**: Input tiket tunai langsung naik pool dan resi kargo (pilihan kargo motor vs kardus + slider/preset persentase komisi kru 20%).
      * [x] Tab 4: **Hak Kompensasi Kru & Early Payout**: Daftar hak uang makan, premi ritase, bonus full seat, komisi kargo, serta tombol pencairan nafkah premi di jalan via transfer bank (Skenario 2).
    * [x] Integrasi tombol aksi cepat `[💰 Keuangan & UJ]` pada setiap baris tabel dokumen SPJ (`/spjs`) dan modal detail SPJ.
    * [x] **Halaman Mandiri Full-Page Keuangan SPJ (`/spjs/:id/finance`)**:
      * [x] Layout lapang vertikal bersusun tanpa tab: Header KPI Live, Section 1 (Amplop UJ & Pencairan/Pengembalian), Section 2 (Biaya Operasional BBM & Tol), Section 3 (Penerimaan Kas & Penjualan Tiket Agen), Section 4 (Hak Kompensasi Kru & Early Payout).
      * [x] Form Cerdas Penjualan Tiket Mitra Agen (`Dialog A`): Smart Route Filter, kuota pax, kelas kursi, kalkulasi komisi otomatis master `agent_commission_rules`, dan pilihan metode setoran (`CASH_TO_CREW`, `BANK_TRANSFER`, `CASH_TO_OFFICE`).
      * [x] Modal Konfirmasi & Preview Jurnal Akuntansi (`Dialog B`): Simulasi instan mutasi Debit Piutang Agen `12103`/`12102` & Beban Komisi `54101` vs Kredit Pendapatan Tiket `41101` & Utang Komisi `22101` sebelum posting permanen.
      * [x] Penyesuaian backend atomik di `SpjRevenueService` dan `CashierSettlementService` tanpa double-counting omzet.

---

### 📌 Tahap 7: Meja Kasir Pool, Settlement Kas Kru, & Resolusi Selisih (BE + FE) (Completed)
* [x] **Backend Implementation (`ss-travel-backend`)**:
  * [x] **Models & Entities (`src/@models/`)**:
    * [x] `crew_cash_settlements`, `crew_cash_remittances`, `crew_cash_remittance_allocations`, `crew_cash_discrepancies`.
  * [x] **Services & Domain Logic**:
    * [x] `CashierSettlementService`: Gerbang validasi UJ=BALANCED & Revenue=MATCHED/DISCREPANCY_RECORDED, alur musyawarah kru (Lapis 1) vs pencatatan sistemik (Lapis 2), otorisasi FM dispensasi `58101` vs klaim kru `12901`, penampung neraca `11999` (tutup buku unblocked), dan pengiriman instruksi posting jurnal rekonsiliasi SPJ ke `AccountingPostingService` (menutup saldo UJ `13101` menjadi Rp 0).
    * [x] `CashierDiscrepancyService`: Investigasi selisih kasir, pencatatan kronologi telematika GPS, otorisasi putusan FM (`COMPANY_WAIVER`, `CHARGE_TO_CREW`, `ALLOCATION_CORRECTION`), dan posting jurnal penyesuaian selisih otomatis.
  * [x] **Controllers & Endpoints**:
    * [x] Endpoint meja kasir pool: `GET /api/v1/cashier/pending-spjs`, `GET /api/v1/cashier/settlements`, `GET /api/v1/cashier/spjs/:spjId/summary`, `POST /api/v1/cashier/settlements`, `POST /api/v1/cashier/settlements/:id/unblock-period-closing`.
    * [x] Endpoint resolusi selisih: `GET /api/v1/cashier/discrepancies`, `GET /api/v1/cashier/discrepancies/:id`, `POST /api/v1/cashier/discrepancies`, `PUT /api/v1/cashier/discrepancies/:id/resolve`.
  * [x] **Database Migration & Seeder**:
    * [x] Migrasi `1781800000000-create-crew-cash-settlements-and-discrepancies.ts`.
    * [x] Seeder data riil Skenario 1 (AKAP normal seimbang) & Skenario 4 (nota BBM darurat Palimanan hilang Rp 300rb dalam investigasi FM) `1888888888895-SeedCashierSettlementData.ts`.
  * [x] **Automated Tests**:
    * [x] Unit test simulasi Skenario 1 (normal imbang BKM & BKK Rp 1.7jt), Skenario 4 (selisih nota hilang Rp 300rb & dispensasi FM akun 58101), klaim kru akun 12901, serta unblock tutup buku via akun 11999 (129/129 passing 100%).
* [x] **Frontend Implementation (`ss-travel-frontend`)**:
  * [x] **API Service Clients (`src/services/`)**:
    * [x] `cashier.service.ts`: Panggilan API meja kasir pool & resolusi selisih tanpa leading slash.
  * [x] **Pages & Components (`src/pages/`)**:
    * [x] Halaman **Meja Kasir Pool (`/cashier`)**: Antarmuka kasir pool saat bus tiba di garasi dengan 4 kartu metrik dan 3 Tab (SPJ Siap Rekonsiliasi, Riwayat Dokumen Settlement, dan Pusat Investigasi Selisih FM Hub).
    * [x] Modal **Rekonsiliasi Kasir Pool (`CashierSettlementModal`)**:
      * [x] Visualisasi **Dua Kantong Kas Kru (Anti-Netting)**:
        * Kantong 1: Pertanggungjawaban UJ (Plafon vs Nota vs Sisa Fisik Dikembalikan $\to$ Status UJ `BALANCED` vs `DISCREPANCY`).
        * Kantong 2: Setoran Bruto Penerimaan Tiket & Kargo (Target Manifes vs Uang Fisik Diserahkan $\to$ Status Setoran `MATCHED` vs `DISCREPANCY_RECORDED`).
      * [x] Mode **Musyawarah Kru di Meja Kasir (Lapis 1)**: Kalkulator patungan/talangan tunai kru di tempat untuk menggenapkan kekurangan kembalian kecil.
      * [x] Posisi fisik laci kasir pool (BKM masuk vs BKK hak kru dibayar di tempat vs net fisik kasir).
    * [x] Cetak **Bukti Kas Masuk (BKM) & Bukti Kas Keluar (BKK)** fisik kasir (`CashReceiptVoucherModal`): Format resmi voucher tanda terima PT SS Traveling Indonesia siap print.
    * [x] Modal **Resolusi Selisih Kasir & Investigasi (`DiscrepancyResolutionModal`)**: Layar otorisasi khusus Finance Manager untuk memeriksa kronologi telematika GPS dan memilih putusan (Dispensasi Perusahaan `58101` vs Klaim Gaji Kru `12901`).
    * [x] Modal **Pencatatan Selisih Sistemik Kasir (`CreateDiscrepancyModal`)**: Layar Lapis 2 Kasir untuk meneruskan perselisihan kas ke meja Finance Manager.
    * [x] **Sub-Modul Treasury & Rekening Koran Digital (`/treasury`)**:
      * [x] Terdaftar di sidebar bawah "Meja Kasir Pool" khusus operasional likuiditas.
      * [x] 6 Rekening Bank Terpisah (2 Induk Inflow BCA/Mandiri + 4 Operasional Outflow AKAP/Wisata).
      * [x] Rekening Koran Digital (*Bank Statement*) berbasis pure TypeORM QueryBuilder (`JournalLineEntity`).
      * [x] Pemindahan Dana (*Fund Transfers*) & Persetujuan Atasan (*Maker-Checker*).
      * [x] Halaman Master Data terpisah tetap berada di `/cash-bank`.

---

### 📌 Tahap 8: Modul Piutang (AR) & Utang (AP) (BE + FE) (Completed)
* [x] **Backend Implementation (`ss-travel-backend`)**:
  * [x] **Models & Entities (`src/@models/`)**:
    * [x] `ar_invoices`, `ar_invoice_lines`, `ar_receipts`, `ar_allocations`.
    * [x] `ap_invoices`, `ap_invoice_lines`, `ap_payments`, `ap_allocations`.
  * [x] **Services & Controllers**:
    * [x] `ApService`: Tagihan berkala servis makan restoran mitra (tarik SPJ belum ditagih, validasi kupon riil vs manifes `meal_pax_count`, anti-double bill, bebas beban kas kru), tagihan vendor bengkel/derek bus rusak (Skenario 3), dan pembayaran komisi agen.
    * [x] `ArService`: Siklus DP sewa wisata 30% (`24101`), pelunasan invoice 70%, AR OTA RedBus/Traveloka, dan pengakuan pendapatan sewa 100% saat SPJ completed.
  * [x] **Database Migration & Seeder**:
    * [x] Migrasi tabel AR/AP `1781900000000-create-ar-and-ap-invoices.ts`.
    * [x] Seeder data riil Skenario 1 (Tagihan RM Taman Selera Rp 1.050.000), Skenario 2 (DP 30% Rp 5.250.000 & Pelunasan AR 70% Rp 12.250.000), dan Skenario 3 (Tagihan Bengkel Cirebon Diesel Motor Rp 2.500.000) `1888888888896-SeedArAndApData.ts`.
  * [x] **Automated Tests**:
    * [x] Unit test siklus AR wisata (Skenario 2) dan tagihan servis makan AP berkala (Skenario 1) (136/136 tests passing 100%).
* [x] **Frontend Implementation (`ss-travel-frontend`)**:
  * [x] **API Service Clients (`src/services/`)**:
    * [x] `ar.service.ts`, `ap.service.ts`.
  * [x] **Pages & Components (`src/pages/`)**:
    * [x] Halaman **Tagihan Vendor / AP Invoices (`/ap-invoices`)**: 4 kartu metrik, filter status/tipe vendor/pencarian, daftar tagihan dan riwayat pembayaran, modal **`[+ Tagihan Servis Makan Restoran]`** dengan dialog **`[+ Tarik SPJ Belum Ditagih]`** anti-double billing, kupon riil vs manifes warning, modal **`[+ Tagihan Vendor Bengkel]`**, modal **`[Bayar Faktur AP]`** kas/bank, dan modal detail tagihan AP.
    * [x] Halaman **Piutang Usaha / AR Invoices (`/ar-invoices`)**: 4 kartu metrik piutang & DP, modal **`[+ Terima DP Sewa Wisata (30%)]`** (Skenario 2 akun `24101`), modal **`[+ Invoice Pelunasan Wisata (70%)]`** (Skenario 2 akun `12101`), modal **`[Pelunasan Piutang]`** bank/kas, dan modal detail invoice AR.
    * [x] Pendaftaran rute `/ap-invoices` dan `/ar-invoices` di `AppRouter`.

---

### 📌 Tahap 9: Laporan Finansial, Trip Profitability (Margin), & Tutup Buku (BE + FE) (Completed)
* [x] **Backend Implementation (`ss-travel-backend`)**:
  * [x] **Models & Entities (`src/@models/`)**:
    * [x] `period_close_checks`: Entitas audit checklist penutupan periode fiskal (`period_id`, `check_code`, `check_name`, `status`, `details`, `checked_at`, `checked_by`).
    * [x] `fiscal_periods.checklist_snapshot`: Kolom JSONB untuk snapshot permanen hasil checklist saat tutup buku.
    * [x] Migrasi TypeORM `1782000000000-create-period-closing-and-reports.ts`.
  * [x] **Services & Controllers**:
    * [x] `FinancialReportsService`: Buku Besar (GL) dengan opening & running balance, Neraca Saldo (Trial Balance) seimbang, Laporan Laba Rugi Komprehensif berjenjang (Gross Profit, Operating Profit, Net Income), dan Neraca Keuangan (Aset = Liabilitas + Ekuitas).
    * [x] `TripProfitabilityService`: Laporan Margin Kontribusi SPJ:
      * Tampilan per Bus (`vehicle_id`): Isolasi kinerja aset individual (defisit bus rusak `SS-01` vs margin bus pengganti `SS-03` pada Skenario 3).
      * Tampilan per Kelompok Perjalanan (`journey_group_id`): Konsolidasi 1 perjalanan ekonomi utuh yang menggabungkan parent SPJ dan child SPJ pengganti tanpa distorsi.
    * [x] `PeriodClosingService`: Checklist otomatis 6-poin tutup buku bulanan, kepatuhan Kemerdekaan Tutup Buku unblocked via akun penampung `11999` (Skenario 4), penguncian periode `CLOSED`, dan otorisasi `REOPEN`.
  * [x] **Automated Tests**:
    * [x] Unit test kalkulasi GL, neraca saldo, margin trip (By Bus vs Journey Group), dan checklist tutup buku (149/149 tests passing 100%).
* [x] **Frontend Implementation (`ss-travel-frontend`)**:
  * [x] **API Service Clients (`src/services/`)**:
    * [x] `report.service.ts`, `period-closing.service.ts`.
  * [x] **Pages & Components (`src/pages/`)**:
    * [x] Halaman **Laporan Profitabilitas Trip (`/reports/trip-profitability`)**: 4 kartu metrik live, toolbar filter rute & layanan, toggle sudut pandang (Per Bus vs Per Kelompok Perjalanan), tabel breakdown omzet vs biaya langsung vs margin (%), dan modal **Audit Detail Margin Trip (`TripProfitabilityDetailModal.tsx`)**.
    * [x] Halaman **Buku Besar & Neraca Saldo (`/reports/general-ledger`)**: 4 Tab navigasi terpadu (Buku Besar Akun COA, Neraca Saldo Trial Balance, Laba Rugi, dan Neraca Keuangan).
    * [x] Halaman **Tutup Buku Bulanan (`/period-closing`)**: Selector periode fiskal, status badge, kartu kesiapan Ready to Close vs Blocked, banner SOP akuntansi bus PT SS Traveling Official, grid 6-point checklist interaktif, modal konfirmasi **Kunci & Tutup Buku (`ClosePeriodModal.tsx`)**, dan modal otorisasi **Buka Kembali Periode (`ReopenPeriodModal.tsx`)**.
    * [x] Pendaftaran rute `/reports/trip-profitability`, `/reports/general-ledger`, dan `/period-closing` di `AppRouter`.

---

### 📌 Modul Kas Kecil Pool (Petty Cash) (BE + FE) (Completed)
* [x] **Backend Implementation (`ss-travel-backend`)**:
  * [x] **Models & Entities (`src/@models/`)**:
    * [x] `cash_transactions`: Entitas transaksi kas kecil pool (`transaction_no` format `BKK-KAS` & `BKM-KAS`, `cash_account_id`, `type`: `DISBURSEMENT` / `REPLENISHMENT`, `amount`, `recipient`, `expense_account_id`, `source_bank_account_id`, `source_cash_account_id`, `vehicle_id`, `cost_center_id`, `category`, `description`, `receipt_no`, `status`: `DRAFT`/`SUBMITTED`/`VERIFIED`/`REJECTED`, `journal_entry_id`).
    * [x] Enums: `CashTransactionType`, `CashTransactionStatus`, `PettyCashCategory` (`FACILITY_SNACK`, `STANDBY_CREW`, `DEADHEAD_INSENTIF`, `POOL_SUPPLIES`, `OVERTIME_MEKANIK`, `OFFICE_CONSUMPTION`, `OFFICE_TRAVEL`, `WORKSHOP_EMERGENCY`, `OTHER`).
    * [x] Migrasi `1782300000000-create-cash-transactions.ts` dengan seeder data riil kas kecil garasi (Replenishment Rp 10jt, snack kabin SS-01 Rp 350rb, uang makan standby driver Rp 150rb, insentif langsir SS-03 Rp 200rb, sabun cuci bus Rp 120rb, kopi piket lembur Rp 180rb).
  * [x] **Services & Controllers**:
    * [x] `PettyCashService`: Ringkasan saldo berjalan kas kecil, rekap pengeluaran bulanan, input BKK pengeluaran garasi, input BKM pengisian kembali (replenishment) dari bank/kas induk, verifikasi akuntan dengan posting jurnal otomatis ke GL (`postJournal`), penolakan (reject), dan pembatalan (delete).
    * [x] `PettyCashController`: REST endpoints `/api/v1/petty-cash` terproteksi RBAC `@RequirePermissions('PettyCash:...')`.
  * [x] **Automated Tests**:
    * [x] 8 unit tests di `petty-cash.service.spec.ts` (157/157 tests total passing 100%).
* [x] **Frontend Implementation (`ss-travel-frontend`)**:
  * [x] **API Service Client**: `PettyCashService` (`src/services/petty-cash.service.ts`).
  * [x] **Halaman Kas Kecil Pool (`/petty-cash`)**:
    * [x] 4 kartu metrik live (Sisa Saldo Kas Kecil, Pengeluaran Bulan Ini, Menunggu Verifikasi Akuntan, Aktivitas Hari Ini).
    * [x] Toolbar filter kas, kategori pengeluaran, status verifikasi, dan live search.
    * [x] Tabel mutasi kas kecil dengan badge kategori warna-warni, badge status, nominal, dan aksi cepat.
    * [x] Modal **Input Pengeluaran Kas Kecil BKK (`CreatePettyCashModal.tsx`)** dengan 8 tombol preset cepat SOP bus (Standby Driver 53105, Langsir 53106, Snack Onboard 52104, Cuci Bus 57102, Lembur Mekanik 57107, Kopi Piket 57108, Transport Dinas 57109, Sparepart 55102), selector armada bus, dan opsi langsung posting GL.
    * [x] Modal **Pengisian Kembali Kas Kecil BKM (`ReplenishPettyCashModal.tsx`)** dari Bank BCA atau Kas Induk Pool.
    * [x] Modal **Detail & Cetak Voucher Resmi Kasir BKK/BKM (`PettyCashDetailModal.tsx`)** dengan preview jurnal GL terposting dan slip tanda terima resmi siap print.
    * [x] Pendaftaran rute `/petty-cash` di `AppRouter`.

---

### 📌 Penyempurnaan Dashboard Live & Cetak Dokumen Operasional (BE + FE) (Completed)
* [x] **Backend Implementation (`ss-travel-backend`)**:
  * [x] `DashboardModule`, `DashboardService`, `DashboardController`:
    * [x] Agregasi real-time status armada bus (aktif di rute, standby garasi, bengkel).
    * [x] Monitoring perjalanan SPJ (di jalan, menunggu meja kasir, selesai bulan ini).
    * [x] Saldo likuiditas buku besar GL akun kas fisik garasi (11101, 11102, 11103) dan rekening bank operasional (11104).
    * [x] Alert finansial: piutang terbuka (AR), tagihan vendor jatuh tempo (AP), selisih kasir akun 11999 (Skenario 4), dan bon kas kecil garasi (BKK submitted).
    * [x] Daftar perjalanan SPJ terbaru dengan relasi armada, pengemudi, rute, dan status ganda.
    * [x] Endpoint `GET /api/v1/dashboard/summary` terproteksi JWT & RBAC.
  * [x] **Automated Tests**:
    * [x] Unit test `dashboard.service.spec.ts` (159/159 tests total passing 100%).
* [x] **Frontend Implementation (`ss-travel-frontend`)**:
  * [x] `DashboardService` (`src/services/dashboard.service.ts`).
  * [x] Halaman **Dashboard Utama Live (`/dashboard`)**:
    * [x] Menggantikan data mock/placeholder statis dengan tampilan kendali operasional & finansial real-time.
    * [x] 4 Kartu KPI Utama, Pintas Operasional Cepat, Posisi Saldo Kas & Bank, Alert Keuangan & Pengendalian Internal, serta Tabel Monitoring SPJ Terbaru.
  * [x] **Cetak Fisik Surat Perintah Jalan Resmi (`SpjPrintModal.tsx`)**:
    * [x] Modal cetak format fisik A4 standar operasional bus PT SS Traveling Official (`window.print()`).
    * [x] Kop surat resmi, tipe layanan, nomor lambung, nopol, kapasitas, susunan 3 kru dinas, rute leg, servis makan RM mitra, SOP keselamatan, dan 4 kolom tanda tangan resmi.
    * [x] Terintegrasi tombol **`[Cetak SPJ Fisik]`** di `SpjDetailModal.tsx`.
  * [x] **Cetak Faktur Tagihan AR & Kwitansi DP Wisata (`ArInvoicePrintModal.tsx`)**:
    * [x] Modal cetak faktur invoice / kwitansi resmi PT SS Traveling untuk penagihan ke pelanggan sewa bus.
    * [x] Kop surat resmi, data instansi penyewa & PIC, rincian biaya sewa, sisa pelunasan, instruksi transfer Bank BCA, dan kolom tanda tangan kasir AR & penyewa.
    * [x] Terintegrasi tombol **`[Cetak Faktur (Invoice)]`** di `ArInvoiceDetailModal.tsx`.

---

### 📌 Modul Treasury, Persetujuan Pemindahan Dana & Rekening Koran Digital (BE + FE) (Completed)
* [x] **Backend Implementation (`ss-travel-backend`)**:
  * [x] **Master Rekening Bank Korporat Terpisah**:
    * [x] 2 Rekening Induk: BCA Induk `11111` & Mandiri Induk `11112` (Pusat Penerimaan/Inflow).
    * [x] 4 Rekening Operasional: BCA Ops AKAP `11121`, BCA Ops Wisata `11122`, Mandiri Ops AKAP `11123`, Mandiri Ops Wisata `11124`.
    * [x] Migrasi TypeORM `1782500000000-create-fund-transfers.ts`.
  * [x] **Entitas & Workflow Pemindahan Dana (Maker-Checker)**:
    * [x] `FundTransferEntity` (`fund_transfers`): Dokumen pemindahan dana `TRF/YYMM/XXXX`, sumber & tujuan rekening kas/bank, nominal, keperluan, referensi bukti transfer, dan status (`PENDING_APPROVAL`, `APPROVED`, `REJECTED`).
    * [x] `FundTransfersService`: Pengajuan mutasi dana, penomoran urut atomik, dan persetujuan dengan posting jurnal otomatis ke Buku Besar GL (Debit Rekening Penerima, Kredit Rekening Pengirim).
    * [x] `FundTransfersController`: Endpoint `/api/v1/fund-transfers` terproteksi izin `CashBank:create` dan `CashBank:approve`.
  * [x] **Custom Permission Menu Database (`1782700000000-add-treasury-custom-actions.ts`)**:
    * [x] Pendaftaran `availableActions: '["approve"]'` pada menu `/treasury` di tabel `menus`.
    * [x] Pendaftaran izin `actions: '{"approve": true}'` pada `role-menus` untuk `SUPER_ADMIN`, `DIRECTOR`, dan `FINANCE_MANAGER`.
  * [x] **Refaktor Pure TypeORM QueryBuilder (`CashBankService`)**:
    * [x] Mengganti seluruh raw SQL di `calculateAccountBalance` dan `generateStatement` dengan `JournalLineEntity.createQueryBuilder` untuk integritas pemetaan kolom timestamptz.
  * [x] **Automated Tests**:
    * [x] Seluruh 27 unit test suites (160 tests passing 100%).
* [x] **Frontend Implementation (`ss-travel-frontend`)**:
  * [x] **Halaman Operasional Mutasi Kas & Bank (`/treasury`)**:
    * [x] 4 Kartu KPI Likuiditas Berdesain Bersih & Netral (*Clean & Subtle Aesthetics*, wadah ikon abu-abu `bg-muted` dan badge `variant="outline"`).
    * [x] **Tab 1: Rekening Koran Digital (*Bank Statement*)**: Saldo real-time GL, preset tanggal cepat (Bulan Ini, Bulan Lalu, 30 Hari Terakhir, YTD), live search instan, filter multi-kategori (SPJ, Transfer, AR, AP, Kas Pool, Memorial), pengurutan ASC/DESC, paginasi (10/25/50/100 baris), dan cetak slip statement A4.
    * [x] **Tab 2: Riwayat Pemindahan Dana**: Tabel mutasi transfer antar-rekening dan tombol **`[Detail]`** di setiap baris.
    * [x] **Tab 3: Meja Persetujuan (*Approval Desk*)**: Antrean pengajuan transfer menunggu persetujuan atasan dengan tombol **`[Detail]`**, **`[✓ Setujui & Posting]`**, dan **`[✕ Tolak]`**.
    * [x] **Otorisasi Approval Murni Berbasis Permission (`actions?.approve`)**: Pengecekan dinamis via hook `usePermission()` tanpa hardcoded peran kerja.
    * [x] **Modal Detail Pemindahan Dana (`TransferDetailModal.tsx`)**: Visual alur pengirim/penerima, nominal, audit trail pemohon/penyetuju, referensi transfer, tombol approval langsung, dan cetak slip bukti transfer fisik (`window.print()`).
    * [x] **Dialog Konfirmasi UI Modern (`ConfirmDialog`)**: Menghilangkan seluruh `window.confirm` bawaan browser untuk persetujuan (primary) dan penolakan ber-prompt input alasan (danger).
    * [x] Kompilasi frontend Vite TypeScript 100% bebas error.

---

### 📌 Penyempurnaan Dimensi Finansial: Pemisahan Cost Center AKAP & Wisata serta Auto-Mapping SPJ (Completed)
* [x] **Backend Implementation (`ss-travel-backend`)**:
  * [x] **2 Cost Center Operasional Khusus**:
    * [x] `CC-OPS-AKAP` (*Operasional Divisi AKAP*): Seluruh biaya operasional perjalanan AKAP reguler.
    * [x] `CC-OPS-WISATA` (*Operasional Divisi Pariwisata*): Seluruh biaya operasional perjalanan wisata/charter.
    * [x] Melengkapi struktur 5 Cost Center: `CC-ADM-HQ`, `CC-MNT-GARASI`, `CC-OPS-POOL`, `CC-OPS-AKAP`, dan `CC-OPS-WISATA`.
  * [x] **Migrasi Database & Backfill (`1782800000000-add-ops-cost-centers-and-spj-mapping.ts`)**:
    * [x] Seeding 2 cost center baru ke tabel `cost_centers`.
    * [x] Penambahan kolom `cost_center_id` (UUID, nullable, FK `cost_centers`) pada `spjs` dan `trip_schedules`.
    * [x] Backfill otomatis data historis `spjs`, `trip_schedules`, dan `journal_lines` berdasarkan `serviceType`.
  * [x] **Auto-Mapping Cerdas Dimensi Finansial**:
    * [x] `TripSchedulesService` & `SpjService`: Otomatis memetakan `costCenterId` saat pembuatan jadwal baru, penerbitan SPJ (`generateFromSchedule`), dan penggantian darurat breakdown (`emergencyReplaceBus`).
    * [x] `CashierSettlementService`: Jurnal rekonsiliasi SPJ pool otomatis menyertakan dimensi `costCenterId`, `businessUnitId`, dan `profitCenterId` pada seluruh baris debit beban operasional dan kredit pendapatan.
    * [x] `CashierDiscrepancyService`: Jurnal penyesuaian selisih investigasi kasir mewarisi dimensi Cost Center dari SPJ terkait.
    * [x] `ApService`: Faktur tagihan restoran mitra kupon makan otomatis memetakan `costCenterId = CC-OPS-AKAP` dan `businessUnitId = AKAP` dari SPJ terkait.
  * [x] **Automated Tests**:
    * [x] 160 unit tests backend passing 100%.
* [x] **Frontend Implementation (`ss-travel-frontend`)**:
  * [x] **Penyelarasan Tipe (`src/types/index.ts`)**: Penambahan field `costCenterId?: string` dan `costCenter?: CostCenter` pada interface `TripSchedule` dan `Spj`.
  * [x] Build frontend Vite TypeScript bebas error.

---

### 📌 UI/UX Brand Overhaul & Identitas Visual Korporat (Completed — 2026-11-03)
* [x] **Aset Resmi & Favicon Pendopo**:
  * [x] Favicon proporsional persegi (*square-padded*) multi-format (`favicon.webp`, `favicon.png`, `favicon.ico`, `apple-touch-icon.png`) di folder `public/`.
* [x] **Showcase Dua Divisi Bisnis (AKAP & Wisata)**:
  * [x] Showcase visual di halaman login hero: 🚌 Divisi AKAP (**SS Transport**) dan 🌴 Divisi Wisata (**SS Traveling**).
  * [x] Header Navbar: Emblem Pendopo dan *Dual Business Wings Indicator* di command bar.
* [x] **Background Carousel AI Sinematik (5 Slide Widescreen 16:9 WebP)**:
  * [x] 5 slide autentik armada bus di `src/assets/ss_travel/carousel/`: `slide-akap.webp`, `slide-interior.webp`, `slide-wisata.webp`, `slide-garage.webp`, `slide-akap-navy.webp`.
  * [x] Autoplay 6 detik, perbesaran `scale-120`, posisi fokus `object-[center_35%]`, dan vignette sinematik gelap.
* [x] **Redesain Form Login Obsidian Frosted Glass**:
  * [x] Obsidian dark glass card (`bg-zinc-950/80 backdrop-blur-2xl border border-white/15`).
  * [x] Watermark logo Pendopo SS Transport (420px) dengan pendaran zamrud (*emerald glow* 18% opacity).
  * [x] Input field modern dengan ikon `Mail` & `Lock` serta focus ring emerald menyala.
  * [x] Tombol login sosial modern (Google, Facebook, Microsoft).
* [x] **BrandLoader Khusus SS Travelink**:
  * [x] Loader animasi 2,2 detik dengan ring berputar 280px dan logo pendopo stabil di tengah.
  * [x] Render via React Portal (`document.body`) untuk mencegah pemotongan stacking context backdrop blur.

---

### 📌 Migrasi Branding ke PT SS Travelink Official & Dynamic Company Architecture (Completed — 2026-11-03)
* [x] **Global Corporate Branding ("PT SS Travelink Official")**:
  * [x] Refactoring nama perusahaan dari "SS Traveling" / "PT SS Traveling" menjadi "PT SS Travelink Official" (Case Sensitive) di 40+ file frontend.
  * [x] Sinkronisasi data live di database PostgreSQL: tabel `companies` (ID: `7b62f929-969b-4d5f-8be2-bf927fb2afb0`) dan 8 record `bank_accounts`.
  * [x] Pembaruan migrations (`1781200000000-create-vehicle-images.ts`, `1782500000000-create-fund-transfers.ts`) dan seeders (`1888888888890-SeedOrgFleetAndCustomers.ts`, `1888888888891-SeedFinanceMaster.ts`).
* [x] **Arsitektur Dynamic Company Name (Zero-Hardcode)**:
  * [x] **Backend**: Endpoint publik `@Get('auth/company')` di `AuthController` dan method `getPublicCompany` di `AuthService`.
  * [x] **Backend Payload**: Menyertakan relasi profil `company` pada payload `login` dan `getMe`.
  * [x] **Frontend `useAuth`**: Mengelola state `company: Company | null`, sinkronisasi ke `localStorage`, dan helper `refreshCompany()`.
  * [x] **Konsumsi UI Dinamis**: Halaman login (`SignInPage`), layout dokumen cetak (`SpjPrintModal`, `ArInvoicePrintModal`), dan header navbar membaca langsung dari database.
* [x] **Pembersihan Aset & Standardisasi Paket**:
  * [x] Memperbaiki nama folder typo `carausel` menjadi `carousel/` di `src/assets/ss_travel/`.
  * [x] Mengganti wordmark lama ke `ss-travelink-wordmark.webp`.
  * [x] Menghapus `package-lock.json` untuk menjaga kepatuhan aturan strict Yarn lockfile.
* [x] **Kompilasi & Pengujian**:
  * [x] Backend NestJS (`yarn build`) sukses 100%.
  * [x] Frontend Vite React (`yarn build`) sukses 100%.

---

### 📌 Ekspansi Skeleton UI ke 27 Modul Operasional, Finansial, & Master (Completed — 2026-11-04)
* [x] **Global Loading Bar & Header Indicator**:
  * [x] Top indeterminate loading bar (`ApiLoadingBar.tsx`) dengan animasi emerald-to-teal.
  * [x] Live sync indicator pada Header command bar (`Loader2` spinner reaktif via `useApiLoading`).
* [x] **Modular Skeleton Presets (`skeleton-loaders.tsx`)**:
  * [x] `MetricCardSkeleton`, `MetricCardGridSkeleton`, `BankAccountCardSkeleton`.
  * [x] `TableSkeletonRows`, `SpjTableSkeletonRows`, `CashierPendingTableSkeletonRows`, `VehicleCardGridSkeleton`.
* [x] **Integrasi Menyeluruh di Seluruh Halaman**:
  * [x] Dashboard (`/dashboard`), Kasir Pool (`/cashier`), SPJ (`/spjs`), Jadwal (`/schedules`), Armada (`/vehicles`), Pelanggan (`/customers`).
  * [x] AP Invoices (`/ap-invoices`), AR Invoices (`/ar-invoices`), Kas Kecil (`/petty-cash`), Jurnal (`/journals`), Tutup Buku (`/period-closing`), Laporan Trip (`/reports/trip-profitability`).
  * [x] Master COA (`/accounts`), Kas & Bank (`/cash-bank`), Tarif (`/fares`), Kru (`/crew-rates`), Agen (`/agents`), Mitra (`/partners`), Organisasi (`/organization`), Fiskal (`/fiscal-periods`), User (`/users`), Role (`/roles`), Menu (`/menus`).

---

### 📌 Penyempurnaan Standar Produksi Seluruh Modul Master, CRM & Fiskal (Completed — 2026-11-04)
* [x] **Eliminasi Total Native Alerts (Zero Native Alerts)**:
  * [x] Integrasi `ConfirmDialog` terstandarisasi (`variant="danger"` / `variant="warning"`) menggantikan 100% `window.confirm()` dan `window.prompt()`.
* [x] **Pencarian Live Debounced (300ms) & Multi-Filter Terpadu**:
  * [x] Menerapkan pencarian instan debounced di `/vehicles`, `/cash-bank`, `/fares`, `/crew-rates`, `/agents`, `/partners`, `/organization`, `/fiscal-periods`, `/customers`.
  * [x] Tombol reset filter dinamis (`RotateCcw`) yang muncul otomatis saat filter aktif.
* [x] **Fitur Unggulan per Modul**:
  * [x] `/vehicles`: Galeri foto multi-image armada (`vehicle_images`), selector layout kabin, modal detail resolusi tinggi, paginasi server-side.
  * [x] `/cash-bank`: Saldo berjalan GL riil, nomor rekening publik masked dengan tombol 1-klik salin, preset transfer dana.
  * [x] `/fares`: Kalkulator simulator harga tiket dinamis berbasis $f(\text{Rute}, \text{Musim}, \text{Kelas})$, proteksi musim `REGULER`.
  * [x] `/crew-rates`: Unit-aware base rates, live total kompensasi, simulator rate snapshotting SPJ.
  * [x] `/agents`: Smart Route Filter (arah rute leg perjalanan), live komisi calculator dengan preset harga tiket, klasifikasi fisik loket vs OTA.
  * [x] `/partners`: Simulasi beban kupon makan & fee korlap, preset pax cepat (12, 24, 32, 48 Pax), badge akun AP vs UJ kasir.
  * [x] `/organization`: Sinkronisasi entitas PT SS Travelink Official, modal CRUD BU/CC/PC dengan auto-uppercase kode.
  * [x] `/fiscal-periods`: SOP akuntansi kalender, audit reason wajib untuk status `REOPENED`, pintasan ke meja tutup buku.
  * [x] `/customers`: CRM database leads, tiering Platinum/Gold, quick WhatsApp direct wa.me link & copy actions.

---

### 📌 Penyempurnaan Standar Produksi Modul Finansial, Laporan & Administrasi Sistem (Completed — 2026-11-06)
* [x] **Modul Akuntansi & Keuangan**:
  * [x] `/journals`: 11 template preset cerdas jurnal memorial, kalkulator auto-balance, proteksi reversal non-manual ber-tooltip pemandu, filter unit bisnis.
  * [x] `/ap-invoices`: Penagihan servis makan berkala RM anti-double billing, verifikasi kupon riil vs manifes pax, template preset tagihan bengkel/gaji/utilitas, modal bukti bayar AP.
  * [x] `/ar-invoices`: Siklus DP wisata 30% akun `24101`, pelunasan 70% akun `12101`, modal kwitansi terima kas/bank, paginasi lengkap pada Tab Invoices & Receipts.
  * [x] `/petty-cash`: 8 preset SOP akuntansi kas kecil garasi (Standby Driver, Langsir, Cuci Bus, Lembur Mekanik, dll.), modal BKK pengeluaran & BKM replenishment.
  * [x] `/treasury`: Rekening koran digital GL real-time, antrean transfer dana Maker-Checker berbasis custom permission `actions?.approve`.
* [x] **Modul Laporan & Tutup Buku**:
  * [x] `/reports/trip-profitability`: Tampilan ganda (Per Bus vs Per Kelompok Perjalanan Skenario 3), margin badge indikator, modal audit breakdown transaksi.
  * [x] `/reports/general-ledger`: 4 Tab terpadu (Buku Besar running balance, Neraca Saldo Trial Balance, Laba Rugi Komprehensif PT SS Travelink Official, Neraca Keuangan Aset = Liabilitas + Ekuitas).
  * [x] `/period-closing`: Audit wizard 6-point checklist kepatuhan, implementasi Skenario 4 (Kemerdekaan Tutup Buku unblocked via akun `11999`), modal penguncian `CLOSED` & pembukaan `REOPENED`.
* [x] **Modul Manajemen Sistem & RBAC**:
  * [x] `/users`: 4 kartu metrik header, pencarian debounced ILIKE, filter tipe/status/role, modal user ergonomis, secure admin password reset modal.
  * [x] `/roles`: Matriks izin RBAC hierarkis berjenjang (Baca, Buat, Ubah, Hapus), auto-check logika Baca, proteksi hapus peran inti sistem (`SUPER_ADMIN`, `DIRECTOR`, `FINANCE_MANAGER`).
  * [x] `/menu-management`: Visualisasi pohon hierarki rekursif, IconPicker Lucide, proteksi circular reference parent, custom actions tag input (`approve`, `export`, dll.).

---

### 📌 SPJ Full-Page Finance, Kompensasi Kru, Uang Koordinasi & Restoran Gelondongan (Completed — 2026-11-07)
* [x] **Halaman Mandiri Keuangan SPJ (`/spjs/:id/finance`)**:
  * [x] Layout lapang vertikal bersusun 6 bagian tanpa tab dengan kartu metrik ringkasan dinamis pada masing-masing header bagian.
  * [x] Bagian 1: Amplop UJ, pencairan multi-line, pengembalian sisa kas fisik supir, dan rollover bus breakdown.
  * [x] Bagian 2: Pengeluaran nota fisik BBM solar (liter + KM), tol Trans-Jawa, retribusi terminal, parkir, dan perbaikan darurat.
  * [x] Bagian 3: Deklarasi penerimaan kas kru & integrasi cerdas penjualan tiket mitra agen (100% Bruto, kalkulasi komisi otomatis, preview jurnal akuntansi atomik).
  * [x] Bagian 4: Tagihan servis makan restoran mitra (pilihan RM, kupon riil pax fleksibel editable, snapshot tarif per pax dengan edit manual, akrual Beban 51102 vs Utang 21101, status transfer gelondongan, dan tombol hapus).
  * [x] Bagian 5: Beban koordinasi lapangan (snapshot tiket terjual per leg, matching principle Beban 52105 vs Utang 22102, filter ketat zona Barat/Timur tanpa kebocoran leg 0-tiket, tombol sinkronisasi, link ke halaman gelondongan, dan tombol hapus).
  * [x] Bagian 6: Hak kompensasi kru khusus operasional lapangan:
    * [x] **Uang Perpal Kru (`PERPAL_ALLOWANCE`)**: Kompensasi uang makan tambahan & biaya tunggu menginap di terminal tujuan (Beban `53101`), input hari, lokasi terminal, nominal harian, checklist personil, opsi early payout transfer bank vs kasir pool.
    * [x] **Bonus Full Seat Kru (`FULL_SEAT_BONUS`)**: Apresiasi okupansi 100% penuh (Beban `53103`), live counter kapasitas bus vs tiket terjual, nominal bonus per orang, checklist penerima.
    * [x] **Fleksibilitas Komisi Kru Kargo**: Dua arah persentase $\leftrightarrow$ nominal rupiah, tombol preset (10%, 15%, 20%, 25%, 30%), kalkulasi net kantor, dropdown supir penerima.
    * [x] **Sinkronisasi Kasir Meja Pool**: Debit langsung ke akun beban yang tepat (`53101`, `53102`, `53103`, `53104`) saat kasir membayar tunai di garasi sehingga jurnal rekonsiliasi kasir seimbang 100%.
* [x] **Modul Uang Koordinasi Lapangan Berbasis Tiket Terjual (`/finance/coordination-fees`)**:
  * [x] Akun COA resmi: `52105 — Beban Koordinasi Lapangan & Pengurus Jalur` vs `22102 — Utang Jasa Koordinator Lapangan`.
  * [x] Snapshot tiket per leg: `Tiket Terjual x Tarif per Pax (Rp 10.000)`. Filter ketat Barat/Timur.
  * [x] Halaman mandiri 3 tab: Tagihan Siap Bayar Gelondongan (checklist SPJ, summary bar, modal bulk transfer bank), Riwayat Pembayaran Gelondongan (detail batch & generator Salin Teks WhatsApp ke koordinator), dan Pengaturan Tarif Master Rules.
* [x] **Modul Pembayaran Servis Makan Restoran Mitra Gelondongan (`/finance/restaurant-settlements`)**:
  * [x] Akun COA resmi: `51102 — Beban Servis Makan Penumpang` vs `21101 — Utang Usaha Vendor Restoran Mitra`.
  * [x] Snapshot tarif per pax dari master dengan kemampuan edit manual porsi khusus & jumlah pax riil fleksibel.
  * [x] Halaman mandiri 3 tab: Tagihan Restoran Siap Bayar Gelondongan (filter RM, checklist SPJ, summary bar, modal bulk transfer bank), Riwayat Pembayaran Gelondongan (detail batch & generator Salin Teks WhatsApp ke pemilik RM), dan Profil Restoran Mitra Resmi.
* [x] **Fitur Reversal Jurnal Otomatis & Pembersihan Record**:
  * [x] Setiap penghapusan record koordinasi atau kupon makan manual otomatis mengeksekusi reversal jurnal akrual via `JournalReversalService`.
* [x] **Perbaikan Hirarki COA Akun 52105**:
  * [x] Migrasi `1783700000000-set-parent-id-for-account-52105.ts`: Menetapkan `parent_id` akun `52105` ke akun header `52` di bawah Kepala `5 BEBAN`.
* [x] **Automated Testing & Build**:
  * [x] 35 unit test suites backend (264 unit tests total) lulus 100%.
  * [x] Backend NestJS `yarn build` sukses 100%.

---

### 📌 Tahap 10: E2E Simulation Testing & System Polish (Final Verification)
* [ ] **Simulasi End-to-End Penuh di Browser**:
  * [ ] **Simulasi Skenario 1**: Penerbitan Jadwal & SPJ AKAP PP Bus SS-01 $\to$ Pencairan UJ Rp 3.5jt $\to$ Penjualan Tiket Bruto & Kargo Motor Komisi 20% $\to$ Rekonsiliasi Kasir Pool (Kantong UJ Balanced Rp 0 + Kantong Setoran Matched) $\to$ Posting Jurnal SPJ Rp 16.68jt $\to$ Penagihan AP Servis Makan RM Taman Selera Subang $\to$ Cek Laporan Margin Trip (+Rp 6.57jt).
  * [ ] **Simulasi Skenario 2**: Booking Sewa Wisata 5 Hari PT Mitra Sejahtera $\to$ DP 30% Rp 5.25jt $\to$ Penerbitan SPJ Wisata $\to$ Pencairan UJ Rp 6jt $\to$ Tambahan UJ Bank Rp 1jt $\to$ Early Payout Premi di Jalan Rp 800rb $\to$ Pelunasan AR 70% Rp 12.25jt $\to$ Settlement Kasir Pool $\to$ Pengakuan Pendapatan Accrual Rp 17.5jt & Jurnal Rp 27.075jt $\to$ Pembayaran Cashback Rekanan B2B Wisata Rp 300rb.
  * [ ] **Simulasi Skenario 3**: AKAP Berangkat Bus SS-01 Mogok di KM 214 Tol Cipali $\to$ Penerbitan SPJ Pengganti Bus SS-03 (`parent_spj_id`) $\to$ UJ Rollover Rp 2jt $\to$ Derek Tol & Tagihan Bengkel Cirebon ke Bus SS-01 $\to$ Tiba di Yogya & Settlement $\to$ Cek Laporan Laba Rugi Ganda (Defisit SS-01 -Rp 5.5jt vs Margin SS-03 +Rp 4.215jt vs Margin Gabungan Perjalanan +Rp 2.715jt).
  * [ ] **Simulasi Skenario 4**: SPJ Tiba di Kasir Pool $\to$ Kasus 1: Selisih Tiket Kurang Rp 200rb selesai via Musyawarah Kru di Meja Kasir (Status Matched) $\to$ Kasus 2: Struk BBM Hilang Rp 300rb dicatat transparan di `crew_cash_discrepancies` (`financial_status = DISCREPANCY`) $\to$ Investigasi GPS $\to$ Otorisasi FM Dispensasi Perusahaan `58101` $\to$ Jurnal SPJ Seimbang Rp 11.86jt $\to$ Eksekusi Tutup Buku Bulanan Unblocked via akun `11999`.
* [ ] **Final System Polish**:
  * [ ] Pemeriksaan keamanan, sanitize input, dan audit logging.
  * [ ] Backend build & frontend build 100% bebas warning/error.
  * [ ] Dokumentasi user manual lengkap.

---

## Phase 4: Modernisasi Dinamis Modul Kontrak Sewa Wisata & Direct 1-Click Settlement (Completed — 2026-12-07)
Berdasarkan arahan & kesepakatan pengujian operasional riil, modul Kontrak Sewa Wisata & Penagihan (Section 3 pada `/spjs/:id/finance`) telah disempurnakan menjadi arsitektur dinamis:

1. [x] **Fleksibilitas Termin Pembayaran & Dukungan "Lunas 100% di Muka"**:
   - [x] Jika pelanggan melunasi 100% di muka (`dpReceived >= totalPackagePrice`): Kartu Termin 2 (Pelunasan) **otomatis tidak ditampilkan**; cukup 1 kartu tunggal `Pembayaran Kontrak (Lunas 100% di Muka)` berbadge hijau `✓ LUNAS 100%`.
   - [x] Nominal DP fleksibel di modal DP: Disediakan tombol preset cepat `[30%]`, `[50%]`, dan `[Lunas 100%]` serta input nominal bebas berformat Rupiah otomatis.
   - [x] Sisa kontrak pelunasan dihitung dinamis: $\text{Sisa Piutang} = \text{Total Kontrak} - \text{Total DP Diterima}$. Kartu pelunasan Termin 2 hanya muncul jika $\text{Sisa} > 0$.

2. [x] **Kondisionalitas Cashback / Komisi Rekanan B2B (Opsional)**:
   - [x] Kartu Termin 3 (Cashback) **tidak tampil permanen default**. Untuk pesanan langsung (*direct order*, keluarga/komunitas tanpa perantara), bagian cashback disembunyikan agar tampilan bersih dan ringkas.
   - [x] Tombol opsional `[+ Tambah Kesepakatan Komisi / Cashback Rekanan B2B (Opsional)]` disediakan di bawah kartu kontrak untuk membuka form cashback bila ada kesepakatan komisi rekanan.
   - [x] Tombol `[✕]` untuk menyembunyikan kembali kartu bila belum ada transaksi. Kartu otomatis tetap terkunci tampil jika sudah ada transaksi cashback riil atau tagihan AP terbuka.

3. [x] **Otomasi 1-Klik Pelunasan Sisa Kontrak (*Direct In-Place Settlement*)**:
   - [x] Menghilangkan friksi pembuatan faktur manual dan navigasi bolak-balik ke modul `/ar-invoices`.
   - [x] Tombol cerdas `[⚡ Pelunasan 1-Klik]` di kartu Termin 2 membuka modal dialog `SettleCharterContractModal`.
   - [x] Eksekusi atomik backend (`POST /api/v1/ar/charter-direct-settle`): Menerbitkan nomor faktur `INV/WIS/...`, mengakui omzet pendapatan sewa 100% (`42101`), membebaskan DP `24101`, mencatat mutasi kas/bank penerimaan pelunasan (`RCT/AR/...`), dan mengalokasikan piutang `12101` berstatus `PAID` secara instan dalam 1 transaksi PostgreSQL.
   - [x] Mendukung juga pengakuan pendapatan 100% instan untuk kontrak yang telah lunas 100% di muka via tombol `[⚡ Akui Pendapatan Sewa (Rilis DP 100%)]`.

