import { MigrationInterface, QueryRunner } from 'typeorm';

export class DropCashAccountFkOnSettlementBatches1794460000000
  implements MigrationInterface
{
  name = 'DropCashAccountFkOnSettlementBatches1794460000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. Hapus FK constraint kaku ke cash_accounts pada tabel restaurant_settlement_batches
    // agar kolom bank_account_id dapat menyimpan ID rekening Bank (bank_accounts) maupun Kas (cash_accounts)
    await queryRunner.query(`
      ALTER TABLE "restaurant_settlement_batches"
      DROP CONSTRAINT IF EXISTS "restaurant_settlement_batches_bank_account_id_fkey";
    `);

    // 2. Hapus FK constraint kaku ke cash_accounts pada tabel coordination_fee_batches
    await queryRunner.query(`
      ALTER TABLE "coordination_fee_batches"
      DROP CONSTRAINT IF EXISTS "coordination_fee_batches_bank_account_id_fkey";
    `);

    // 3. Pastikan role ACCOUNTANT memiliki izin akses baca dan kelola modul ArInvoices dan ApInvoices
    await queryRunner.query(`
      INSERT INTO "role-menus" ("id", "roleId", "menuId", "isRead", "isCreate", "isUpdate", "isDelete", "is_active", "createdAt", "updatedAt")
      SELECT 
        gen_random_uuid(),
        r.id,
        m.id,
        true,
        true,
        true,
        false,
        true,
        NOW(),
        NOW()
      FROM "roles" r
      CROSS JOIN "menus" m
      WHERE r."name" = 'ACCOUNTANT'
        AND m."aclName" IN ('ArInvoices', 'ApInvoices')
      ON CONFLICT ("roleId", "menuId") DO UPDATE SET
        "isRead" = true,
        "isCreate" = true,
        "isUpdate" = true,
        "updatedAt" = NOW();
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "restaurant_settlement_batches"
      ADD CONSTRAINT "restaurant_settlement_batches_bank_account_id_fkey"
      FOREIGN KEY ("bank_account_id") REFERENCES "cash_accounts"("id") ON DELETE SET NULL;
    `);

    await queryRunner.query(`
      ALTER TABLE "coordination_fee_batches"
      ADD CONSTRAINT "coordination_fee_batches_bank_account_id_fkey"
      FOREIGN KEY ("bank_account_id") REFERENCES "cash_accounts"("id") ON DELETE SET NULL;
    `);
  }
}
