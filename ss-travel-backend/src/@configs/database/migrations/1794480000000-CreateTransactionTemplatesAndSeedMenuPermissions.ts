import { MigrationInterface, QueryRunner } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';

export class CreateTransactionTemplatesAndSeedMenuPermissions1794480000000 implements MigrationInterface {
  name = 'CreateTransactionTemplatesAndSeedMenuPermissions1794480000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. Buat ENUM template_document_type_enum jika belum ada
    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'template_document_type_enum') THEN
          CREATE TYPE "public"."template_document_type_enum" AS ENUM(
            'AP_INVOICE',
            'AR_INVOICE',
            'BKK_DISBURSEMENT',
            'BKM_RECEIPT'
          );
        END IF;
      END$$;
    `);

    // 2. Buat tabel transaction_templates
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "transaction_templates" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "company_id" uuid,
        "code" character varying(50) NOT NULL,
        "name" character varying(150) NOT NULL,
        "document_type" "public"."template_document_type_enum" NOT NULL,
        "category" character varying(50),
        "description" text,
        "icon_name" character varying(50),
        "badge_color" character varying(100),
        "default_account_id" uuid,
        "default_offset_account_id" uuid,
        "default_cost_center_id" uuid,
        "requires_vehicle" boolean NOT NULL DEFAULT false,
        "requires_trip" boolean NOT NULL DEFAULT false,
        "requires_cost_center" boolean NOT NULL DEFAULT false,
        "requires_recipient_or_vendor" boolean NOT NULL DEFAULT false,
        "line_description_placeholder" character varying(255),
        "notes_placeholder" character varying(255),
        "is_system" boolean NOT NULL DEFAULT false,
        "sequence" integer NOT NULL DEFAULT 1,
        "is_active" boolean NOT NULL DEFAULT true,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        CONSTRAINT "PK_transaction_templates" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_transaction_templates_code" UNIQUE ("code"),
        CONSTRAINT "FK_transaction_templates_company" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_transaction_templates_default_account" FOREIGN KEY ("default_account_id") REFERENCES "accounts"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_transaction_templates_default_offset_account" FOREIGN KEY ("default_offset_account_id") REFERENCES "accounts"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_transaction_templates_default_cost_center" FOREIGN KEY ("default_cost_center_id") REFERENCES "cost_centers"("id") ON DELETE RESTRICT
      );
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_transaction_templates_code" ON "transaction_templates" ("code");
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_transaction_templates_doc_type" ON "transaction_templates" ("document_type");
    `);

    // 3. Tambahkan kolom template_id ke ap_invoices, ar_invoices, dan cash_transactions
    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name = 'ap_invoices' AND column_name = 'template_id'
        ) THEN
          ALTER TABLE "ap_invoices" ADD COLUMN "template_id" uuid;
          ALTER TABLE "ap_invoices" ADD CONSTRAINT "FK_ap_invoices_template" FOREIGN KEY ("template_id") REFERENCES "transaction_templates"("id") ON DELETE SET NULL;
          CREATE INDEX "IDX_ap_invoices_template_id" ON "ap_invoices" ("template_id");
        END IF;
      END$$;
    `);

    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name = 'ar_invoices' AND column_name = 'template_id'
        ) THEN
          ALTER TABLE "ar_invoices" ADD COLUMN "template_id" uuid;
          ALTER TABLE "ar_invoices" ADD CONSTRAINT "FK_ar_invoices_template" FOREIGN KEY ("template_id") REFERENCES "transaction_templates"("id") ON DELETE SET NULL;
          CREATE INDEX "IDX_ar_invoices_template_id" ON "ar_invoices" ("template_id");
        END IF;
      END$$;
    `);

    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name = 'cash_transactions' AND column_name = 'template_id'
        ) THEN
          ALTER TABLE "cash_transactions" ADD COLUMN "template_id" uuid;
          ALTER TABLE "cash_transactions" ADD CONSTRAINT "FK_cash_transactions_template" FOREIGN KEY ("template_id") REFERENCES "transaction_templates"("id") ON DELETE SET NULL;
          CREATE INDEX "IDX_cash_transactions_template_id" ON "cash_transactions" ("template_id");
        END IF;
      END$$;
    `);

    // 4. Ambil ID Akun & Cost Center untuk seeder template
    const accounts = await queryRunner.query(`SELECT id, code FROM "accounts"`);
    const accMap = new Map<string, string>();
    for (const a of accounts) {
      accMap.set(a.code, a.id);
    }

    const costCenters = await queryRunner.query(
      `SELECT id, code FROM "cost_centers"`,
    );
    const ccMap = new Map<string, string>();
    for (const cc of costCenters) {
      ccMap.set(cc.code, cc.id);
    }

    const companies = await queryRunner.query(
      `SELECT id FROM "companies" LIMIT 1`,
    );
    const companyId =
      companies && companies.length > 0 ? companies[0].id : null;

    // Helper seeder
    const insertTemplate = async (
      code: string,
      name: string,
      docType: string,
      category: string,
      desc: string,
      iconName: string,
      badgeColor: string,
      defAccCode: string | null,
      defOffsetAccCode: string | null,
      defCcCode: string | null,
      reqVeh: boolean,
      reqTrip: boolean,
      reqCc: boolean,
      reqRecipOrVend: boolean,
      lineDesc: string,
      notes: string,
      seq: number,
    ) => {
      const exist = await queryRunner.query(
        `SELECT id FROM "transaction_templates" WHERE code = $1 LIMIT 1`,
        [code],
      );
      if (exist && exist.length > 0) return;

      const defAccId = defAccCode ? accMap.get(defAccCode) || null : null;
      const defOffsetAccId = defOffsetAccCode
        ? accMap.get(defOffsetAccCode) || null
        : null;
      const defCcId = defCcCode ? ccMap.get(defCcCode) || null : null;

      await queryRunner.query(
        `INSERT INTO "transaction_templates" (
          "id", "company_id", "code", "name", "document_type", "category", "description",
          "icon_name", "badge_color", "default_account_id", "default_offset_account_id", "default_cost_center_id",
          "requires_vehicle", "requires_trip", "requires_cost_center", "requires_recipient_or_vendor",
          "line_description_placeholder", "notes_placeholder", "is_system", "sequence", "is_active", "createdAt", "updatedAt"
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7,
          $8, $9, $10, $11, $12,
          $13, $14, $15, $16,
          $17, $18, true, $19, true, NOW(), NOW()
        )`,
        [
          uuidv4(),
          companyId,
          code,
          name,
          docType,
          category,
          desc,
          iconName,
          badgeColor,
          defAccId,
          defOffsetAccId,
          defCcId,
          reqVeh,
          reqTrip,
          reqCc,
          reqRecipOrVend,
          lineDesc,
          notes,
          seq,
        ],
      );
    };

    // A. AP INVOICES (Tagihan Vendor)
    await insertTemplate(
      'AP_WORKSHOP',
      'Bengkel & Sparepart Armada',
      'AP_INVOICE',
      'WORKSHOP',
      'Pengeluaran perawatan rutin mesin, overhaul, oli drum, aki, ban bus, dan suku cadang rekanan.',
      'Wrench',
      'bg-blue-50 text-blue-700 border-blue-200',
      '55101', // Beban Servis & Perawatan Rutin Armada
      '21102', // Utang Vendor Suku Cadang & Bengkel Rekanan
      'CC-MNT-GARASI',
      true, // Wajib Armada Bus!
      false, // Tidak wajib SPJ
      true, // Wajib Cost Center!
      true, // Wajib Nama Vendor Bengkel!
      'Overhaul pendingin radiator & servis berkala mesin',
      'No. Surat Perintah Kerja (SPK) bengkel atau rincian nota sparepart...',
      1,
    );

    await insertTemplate(
      'AP_PAYROLL',
      'Gaji & Upah Personalia',
      'AP_INVOICE',
      'PAYROLL',
      'Daftar kewajiban transfer gaji staf kantor pusat, mekanik pool, dan uang lembur.',
      'Users',
      'bg-indigo-50 text-indigo-700 border-indigo-200',
      '57105', // Beban Gaji Karyawan Kantor & Manajemen
      '21101', // Utang Usaha Vendor / Karyawan
      'CC-ADM-HQ',
      false,
      false,
      true, // Wajib Cost Center!
      true, // Wajib Keterangan Penerima / Payroll!
      'Payroll gaji pokok staf kantor & teknisi pool bulan ini',
      'Rincian rekap payroll karyawan kantor dan bengkel...',
      2,
    );

    await insertTemplate(
      'AP_UTILITY',
      'Listrik, Air & Internet',
      'AP_INVOICE',
      'UTILITY',
      'Tagihan bulanan PLN pool garasi, PDAM, dan internet WiFi kantor operasional.',
      'Zap',
      'bg-amber-50 text-amber-700 border-amber-200',
      '57104', // Beban Listrik, Air, & Internet Pool/Kantor
      '21101',
      'CC-ADM-HQ',
      false,
      false,
      true,
      true,
      'Tagihan listrik PLN pool Ciputat & internet fiber optic kantor',
      'ID Pelanggan PLN / Nomor Tagihan Internet...',
      3,
    );

    await insertTemplate(
      'AP_LEGAL',
      'Pajak STNK, KIR & Izin Trayek',
      'AP_INVOICE',
      'LEGAL',
      'Biaya kepatuhan hukum armada: perpanjangan STNK Samsat, uji berkala KIR Dishub, dan izin KP.',
      'FileText',
      'bg-emerald-50 text-emerald-700 border-emerald-200',
      '57101', // Beban Legalitas, Pajak STNK, & KIR Armada
      '21101',
      'CC-MNT-GARASI',
      true, // Wajib Armada Bus!
      false,
      true,
      true,
      'Perpanjangan pajak tahunan STNK & buku uji berkala KIR Dishub',
      'No. Rangka / No. Mesin / Wilayah Samsat...',
      4,
    );

    await insertTemplate(
      'AP_CREW_EMERGENCY_SPJ',
      'Penanganan Darurat & Derek Tol SPJ',
      'AP_INVOICE',
      'CREW_SPJ',
      'Tagihan resmi derek tol Jasa Marga atau evakuasi darurat saat SPJ perjalanan dinas.',
      'Truck',
      'bg-rose-50 text-rose-700 border-rose-200',
      '55101',
      '21101',
      'CC-OPS-AKAP',
      true, // Wajib Armada Bus!
      true, // Wajib SPJ!
      true, // Wajib Cost Center!
      true, // Wajib Vendor Derek!
      'Biaya derek resmi tol Trans Jawa evakuasi armada mogok',
      'Nomor surat jalan derek tol dan nomor SPJ darurat...',
      5,
    );

    // B. BKK DISBURSEMENTS (Voucher Kas Kecil Garasi)
    await insertTemplate(
      'BKK_CREW_ADDITIONAL_SPJ',
      'Operasional Tambahan Kru SPJ',
      'BKK_DISBURSEMENT',
      'CREW_SPJ',
      'Pencairan dana darurat/tambahan uang jalan kru di perjalanan (tol tambahan, solar darurat, perbaikan darurat).',
      'Truck',
      'bg-purple-50 text-purple-700 border-purple-200',
      '53101', // Beban Uang Makan Kru Bus (SPJ)
      null,
      'CC-OPS-AKAP',
      true, // Wajib Armada Bus!
      true, // Wajib SPJ Terkait!
      true, // Wajib Cost Center!
      true, // Wajib Penerima Kru!
      'Tambahan uang saku/tol operasional kru perjalanan dinas',
      'Catatan alasan penambahan UJ di jalan...',
      1,
    );

    await insertTemplate(
      'BKK_STANDBY_CREW',
      'Uang Makan Standby Kru Garasi',
      'BKK_DISBURSEMENT',
      'STANDBY_CREW',
      'Uang makan piket harian pengemudi/kru yang standby di pool garasi menunggu jadwal (Non-SPJ).',
      'Coffee',
      'bg-blue-50 text-blue-700 border-blue-200',
      '53105', // Beban Uang Makan Standby Kru (Non-SPJ Garasi)
      null,
      'CC-OPS-POOL',
      false,
      false,
      true,
      true,
      'Uang makan kru standby piket pool garasi 1 hari',
      'Daftar nama kru piket standby...',
      2,
    );

    await insertTemplate(
      'BKK_DEADHEAD_INSENTIF',
      'Insentif Langsir Armada Bus',
      'BKK_DISBURSEMENT',
      'DEADHEAD_INSENTIF',
      'Uang saku insentif driver membawa bus kosong ke karoseri, bengkel rekanan, atau uji KIR.',
      'Bus',
      'bg-teal-50 text-teal-700 border-teal-200',
      '53106', // Beban Insentif Langsir & Dinas Teknis Kru
      null,
      'CC-MNT-GARASI',
      true, // Wajib Bus yang dilangsir!
      false,
      true,
      true,
      'Uang saku langsir bus kosongan ke bengkel rekanan',
      'Tujuan langsir (Bengkel/Karoseri/Dishub)...',
      3,
    );

    await insertTemplate(
      'BKK_FACILITY_SNACK',
      'Snack & Amenitas Onboard Bus',
      'BKK_DISBURSEMENT',
      'FACILITY_SNACK',
      'Belanja grosir snack bal-balan, dus air mineral, teh/kopi sachet, & parfum semprot kabin bus.',
      'Package',
      'bg-amber-50 text-amber-700 border-amber-200',
      '52104', // Beban Snack, Amenity, & Fasilitas Onboard Bus
      null,
      'CC-OPS-POOL',
      false,
      false,
      true,
      true,
      'Pembelian grosir snack penumpang, kopi, & air mineral kabin',
      'Nota toko kelontong/grosir bahan kabin...',
      4,
    );

    await insertTemplate(
      'BKK_WORKSHOP_EMERGENCY',
      'Perawatan & Servis Kecil Pool',
      'BKK_DISBURSEMENT',
      'WORKSHOP',
      'Pembelian baut, klem selang, lem gasket, minyak rem, atau perbaikan darurat ringan di garasi.',
      'Wrench',
      'bg-rose-50 text-rose-700 border-rose-200',
      '55101',
      null,
      'CC-MNT-GARASI',
      true, // Wajib Armada Bus!
      false,
      true,
      true,
      'Pembelian sparepart kecil & servis darurat bengkel garasi',
      'Struk toko onderdil atau kwitansi bengkel...',
      5,
    );

    await insertTemplate(
      'BKK_POOL_SUPPLIES',
      'Perlengkapan & Cuci Bus Garasi',
      'BKK_DISBURSEMENT',
      'POOL_SUPPLIES',
      'Pembelian sabun cuci bus, spon, kuas semir ban, sapu, & perlengkapan kebersihan pool.',
      'Sparkles',
      'bg-emerald-50 text-emerald-700 border-emerald-200',
      '57102', // Akun Perlengkapan / Operasional Pool
      null,
      'CC-OPS-POOL',
      false,
      false,
      true,
      true,
      'Pembelian shampoo cuci bus, semir ban, & alat kebersihan pool',
      'Nota toko kimia / perlengkapan cuci bus...',
      6,
    );

    // C. AR INVOICES (Piutang & Penagihan)
    await insertTemplate(
      'AR_CHARTER',
      'Sewa Bus Pariwisata / Kontrak Carter',
      'AR_INVOICE',
      'CHARTER',
      'Penagihan kontrak sewa bus pariwisata rombongan tour, corporate outing, atau sekolah.',
      'Bus',
      'bg-indigo-50 text-indigo-700 border-indigo-200',
      '42101', // Pendapatan Sewa Bus Pariwisata / Charter
      '12101', // Piutang Sewa Charter Bus Wisata
      'CC-OPS-WISATA',
      true, // Wajib Armada Bus!
      true, // Wajib SPJ Wisata Terkait!
      true,
      true, // Wajib Customer!
      'Sewa bus pariwisata drop-off bandara & tour wisata',
      'Nomor surat perjanjian kontrak sewa pariwisata...',
      1,
    );

    await insertTemplate(
      'AR_AGENT_TICKET',
      'Piutang Penjualan Tiket Agen',
      'AR_INVOICE',
      'AGENT',
      'Tagihan penjualan tiket bus AKAP oleh mitra agen offline terminal maupun platform tiket online.',
      'Ticket',
      'bg-emerald-50 text-emerald-700 border-emerald-200',
      '41101', // Pendapatan Tiket AKAP Reguler
      '12101',
      'CC-OPS-AKAP',
      false,
      true, // Wajib SPJ Penjualan Tiket!
      true,
      true, // Wajib Nama Mitra Agen!
      'Setoran penjualan tiket penumpang bus AKAP periode berjalan',
      'Rekap nomor seri tiket penumpang agen...',
      2,
    );

    await insertTemplate(
      'AR_CARGO',
      'Piutang Ekspedisi Kargo Paket',
      'AR_INVOICE',
      'CARGO',
      'Tagihan pengiriman kargo rutin paket kardus & sepeda motor pelanggan korporat ekspedisi.',
      'Package',
      'bg-amber-50 text-amber-700 border-amber-200',
      '43101', // Pendapatan Kargo & Paket Bagasi Bus
      '12101',
      'CC-OPS-AKAP',
      false,
      false,
      true,
      true, // Wajib Pengirim / Klien Kargo!
      'Tagihan pengiriman paket kargo & sepeda motor bagasi bus',
      'Daftar nomor resi pengiriman kargo...',
      3,
    );

    await insertTemplate(
      'AR_RENTAL_AD',
      'Sewa Lahan & Iklan Bodi Bus',
      'AR_INVOICE',
      'RENTAL_AD',
      'Pendapatan sewa kios/kantin pool garasi Ciputat atau penempatan iklan stiker bodi armada.',
      'Store',
      'bg-cyan-50 text-cyan-700 border-cyan-200',
      '81101', // Pendapatan Non-Operasional
      '12101',
      'CC-OPS-POOL',
      false,
      false,
      true,
      true, // Wajib Penyewa Lahan/Pengiklan!
      'Sewa bulanan ruang kios garasi Ciputat & promosi iklan bus',
      'Nomor kontrak sewa lahan atau perjanjian periklanan...',
      4,
    );

    // D. BKM RECEIPTS (Voucher Kas Masuk Kasir)
    await insertTemplate(
      'BKM_CASH_IN',
      'Penerimaan Kas Masuk Kasir Pool',
      'BKM_RECEIPT',
      'CASH_IN',
      'Setoran kas fisik masuk meja kasir dari pendapatan tunai, pengembalian sisa UJ, atau kas lainnya.',
      'Receipt',
      'bg-emerald-50 text-emerald-700 border-emerald-200',
      null,
      null,
      'CC-OPS-POOL',
      false,
      false,
      true,
      true,
      'Penerimaan setoran kas fisik meja kasir pool',
      'Kwitansi fisik nomor tanda terima kas...',
      1,
    );

    // 5. Tambahkan Sidebar Menu "Template Transaksi Keuangan"
    const financeGroup = await queryRunner.query(
      `SELECT id, "moduleId" FROM "menus" WHERE name ILIKE '%Keuangan%' AND title = true LIMIT 1`,
    );

    let parentId: string | null = null;
    let moduleId: string | null = null;

    if (financeGroup && financeGroup.length > 0) {
      parentId = financeGroup[0].id;
      moduleId = financeGroup[0].moduleId;
    }

    const existingMenu = await queryRunner.query(
      `SELECT id FROM "menus" WHERE url = '/finance/transaction-templates' LIMIT 1`,
    );

    let menuId: string;
    if (existingMenu && existingMenu.length > 0) {
      menuId = existingMenu[0].id;
    } else {
      menuId = uuidv4();
      await queryRunner.query(
        `INSERT INTO "menus"
          ("id", "name", "url", "icon", "sequence", "title", "isWeb", "is_active", "aclName", "parentId", "moduleId", "createdAt", "updatedAt")
         VALUES ($1, 'Template Transaksi Keuangan', '/finance/transaction-templates', 'Sliders', 9, false, true, true, 'Finance', $2, $3, NOW(), NOW())`,
        [menuId, parentId, moduleId],
      );
    }

    // 6. Konfigurasi Role-Menus Permissions
    const roles = await queryRunner.query(`SELECT id, name FROM "roles"`);
    const roleMap = new Map<string, string>();
    for (const r of roles) {
      roleMap.set(r.name, r.id);
    }

    const targetRoles = [
      {
        name: 'SUPER_ADMIN',
        perms: { isRead: true, isCreate: true, isUpdate: true, isDelete: true },
      },
      {
        name: 'DIRECTOR',
        perms: {
          isRead: true,
          isCreate: false,
          isUpdate: false,
          isDelete: false,
        },
      },
      {
        name: 'FINANCE_MANAGER',
        perms: { isRead: true, isCreate: true, isUpdate: true, isDelete: true },
      },
      {
        name: 'ACCOUNTANT',
        perms: { isRead: true, isCreate: true, isUpdate: true, isDelete: true },
      },
      {
        name: 'FINANCE_AR_AP',
        perms: {
          isRead: true,
          isCreate: true,
          isUpdate: true,
          isDelete: false,
        },
      },
      {
        name: 'POOL_CASHIER',
        perms: {
          isRead: true,
          isCreate: false,
          isUpdate: false,
          isDelete: false,
        },
      },
    ];

    for (const tr of targetRoles) {
      const rId = roleMap.get(tr.name);
      if (rId) {
        const existPerm = await queryRunner.query(
          `SELECT id FROM "role-menus" WHERE "roleId" = $1 AND "menuId" = $2 LIMIT 1`,
          [rId, menuId],
        );
        if (!existPerm || existPerm.length === 0) {
          await queryRunner.query(
            `INSERT INTO "role-menus"
              ("id", "roleId", "menuId", "isRead", "isCreate", "isUpdate", "isDelete", "is_active", "createdAt", "updatedAt")
             VALUES ($1, $2, $3, $4, $5, $6, $7, true, NOW(), NOW())`,
            [
              uuidv4(),
              rId,
              menuId,
              tr.perms.isRead,
              tr.perms.isCreate,
              tr.perms.isUpdate,
              tr.perms.isDelete,
            ],
          );
        }
      }
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // 1. Hapus Role-Menus & Menu
    const menu = await queryRunner.query(
      `SELECT id FROM "menus" WHERE url = '/finance/transaction-templates' LIMIT 1`,
    );
    if (menu && menu.length > 0) {
      const menuId = menu[0].id;
      await queryRunner.query(`DELETE FROM "role-menus" WHERE "menuId" = $1`, [
        menuId,
      ]);
      await queryRunner.query(`DELETE FROM "menus" WHERE id = $1`, [menuId]);
    }

    // 2. Hapus Kolom template_id di ap_invoices, ar_invoices, dan cash_transactions
    await queryRunner.query(`
      ALTER TABLE IF EXISTS "cash_transactions" DROP CONSTRAINT IF EXISTS "FK_cash_transactions_template";
      ALTER TABLE IF EXISTS "cash_transactions" DROP COLUMN IF EXISTS "template_id";
    `);
    await queryRunner.query(`
      ALTER TABLE IF EXISTS "ar_invoices" DROP CONSTRAINT IF EXISTS "FK_ar_invoices_template";
      ALTER TABLE IF EXISTS "ar_invoices" DROP COLUMN IF EXISTS "template_id";
    `);
    await queryRunner.query(`
      ALTER TABLE IF EXISTS "ap_invoices" DROP CONSTRAINT IF EXISTS "FK_ap_invoices_template";
      ALTER TABLE IF EXISTS "ap_invoices" DROP COLUMN IF EXISTS "template_id";
    `);

    // 3. Drop table transaction_templates
    await queryRunner.query(`DROP TABLE IF EXISTS "transaction_templates";`);

    // 4. Drop Enum
    await queryRunner.query(
      `DROP TYPE IF EXISTS "public"."template_document_type_enum";`,
    );
  }
}
