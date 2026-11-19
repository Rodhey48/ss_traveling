import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddSettlementTypeToArInvoices1794430000000
  implements MigrationInterface
{
  name = 'AddSettlementTypeToArInvoices1794430000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. Tambahkan kolom settlement_type pada tabel ar_invoices
    await queryRunner.query(`
      ALTER TABLE "ar_invoices"
      ADD COLUMN IF NOT EXISTS "settlement_type" character varying(50);
    `);

    // 2. Buat index untuk optimasi filtering metode setoran di modul AR
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_ar_invoices_settlement_type"
      ON "ar_invoices" ("settlement_type");
    `);

    // 3. Sinkronkan data historis yang sudah ada dari deklarasi SPJ
    await queryRunner.query(`
      UPDATE "ar_invoices" inv
      SET "settlement_type" = rev."settlement_type"
      FROM "spj_revenue_declarations" rev
      WHERE inv."source_id" = rev."id" AND rev."settlement_type" IS NOT NULL;
    `);

    // 4. Fallback bagi invoice yang memiliki catatan metode
    await queryRunner.query(`
      UPDATE "ar_invoices"
      SET "settlement_type" = 'BANK_TRANSFER'
      WHERE "settlement_type" IS NULL AND (
        "notes" ILIKE '%BANK_TRANSFER%' OR "source_type" = 'OTA_SETTLEMENT'
      );
    `);

    await queryRunner.query(`
      UPDATE "ar_invoices"
      SET "settlement_type" = 'CASH_TO_OFFICE'
      WHERE "settlement_type" IS NULL AND "notes" ILIKE '%CASH_TO_OFFICE%';
    `);

    await queryRunner.query(`
      UPDATE "ar_invoices"
      SET "settlement_type" = 'CASH_TO_CREW'
      WHERE "settlement_type" IS NULL AND "notes" ILIKE '%CASH_TO_CREW%';
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP INDEX IF EXISTS "IDX_ar_invoices_settlement_type";
    `);
    await queryRunner.query(`
      ALTER TABLE "ar_invoices"
      DROP COLUMN IF EXISTS "settlement_type";
    `);
  }
}
