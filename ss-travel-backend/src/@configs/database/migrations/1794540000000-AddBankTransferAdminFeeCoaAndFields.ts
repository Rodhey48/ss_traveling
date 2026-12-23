import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddBankTransferAdminFeeCoaAndFields1794540000000
  implements MigrationInterface
{
  name = 'AddBankTransferAdminFeeCoaAndFields1794540000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. Tambahkan Akun COA 59103 - Beban Administrasi Transfer Bank (Admin Transfer)
    await queryRunner.query(`
      INSERT INTO "accounts" (
        "id", "is_active", "createdAt", "updatedAt", "company_id", "code", "name", "type", "normal_balance", "parent_id", "is_postable", "description"
      )
      SELECT 
        gen_random_uuid(), 
        true, 
        NOW(), 
        NOW(), 
        COALESCE((SELECT "company_id" FROM "accounts" WHERE "code" = '59' LIMIT 1), (SELECT "company_id" FROM "accounts" LIMIT 1)),
        '59103', 
        'Beban Administrasi Transfer Bank (Admin Transfer)', 
        'EXPENSE', 
        'DEBIT', 
        (SELECT "id" FROM "accounts" WHERE "code" = '59' LIMIT 1), 
        true, 
        'Biaya administrasi transfer bank (BI-Fast / Kliring / Realtime Online) untuk setiap transaksi bank keluar (Bank Out).'
      WHERE NOT EXISTS (
        SELECT 1 FROM "accounts" WHERE "code" = '59103'
      );
    `);

    // 2. Tambahkan kolom admin_fee pada tabel-tabel transaksi Bank Out
    await queryRunner.query(`
      ALTER TABLE "restaurant_settlement_batches" 
      ADD COLUMN IF NOT EXISTS "admin_fee" numeric(15,2) NOT NULL DEFAULT 0;
    `);

    await queryRunner.query(`
      ALTER TABLE "coordination_fee_batches" 
      ADD COLUMN IF NOT EXISTS "admin_fee" numeric(15,2) NOT NULL DEFAULT 0;
    `);

    await queryRunner.query(`
      ALTER TABLE "spj_uj_disbursements" 
      ADD COLUMN IF NOT EXISTS "admin_fee" numeric(15,2) NOT NULL DEFAULT 0;
    `);

    await queryRunner.query(`
      ALTER TABLE "crew_meal_payments" 
      ADD COLUMN IF NOT EXISTS "admin_fee" numeric(15,2) NOT NULL DEFAULT 0;
    `);

    await queryRunner.query(`
      ALTER TABLE "fund_transfers" 
      ADD COLUMN IF NOT EXISTS "admin_fee" numeric(15,2) NOT NULL DEFAULT 0;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "fund_transfers" DROP COLUMN IF EXISTS "admin_fee";
      ALTER TABLE "crew_meal_payments" DROP COLUMN IF EXISTS "admin_fee";
      ALTER TABLE "spj_uj_disbursements" DROP COLUMN IF EXISTS "admin_fee";
      ALTER TABLE "coordination_fee_batches" DROP COLUMN IF EXISTS "admin_fee";
      ALTER TABLE "restaurant_settlement_batches" DROP COLUMN IF EXISTS "admin_fee";
      DELETE FROM "accounts" WHERE "code" = '59103';
    `);
  }
}
