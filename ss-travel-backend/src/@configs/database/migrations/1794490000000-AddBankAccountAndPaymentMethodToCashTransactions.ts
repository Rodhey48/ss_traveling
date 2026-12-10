import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddBankAccountAndPaymentMethodToCashTransactions1794490000000
  implements MigrationInterface
{
  name = 'AddBankAccountAndPaymentMethodToCashTransactions1794490000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. Izinkan cash_account_id bernilai NULL agar transaksi BKK via Transfer Bank tidak wajib kas fisik
    await queryRunner.query(`
      ALTER TABLE "cash_transactions"
      ALTER COLUMN "cash_account_id" DROP NOT NULL;
    `);

    // 2. Tambah kolom payment_method pada cash_transactions (default CASH)
    await queryRunner.query(`
      ALTER TABLE "cash_transactions"
      ADD COLUMN IF NOT EXISTS "payment_method" character varying(20) DEFAULT 'CASH';
    `);

    // 3. Tambah kolom bank_account_id pada cash_transactions untuk pengeluaran BKK via Transfer Bank
    await queryRunner.query(`
      ALTER TABLE "cash_transactions"
      ADD COLUMN IF NOT EXISTS "bank_account_id" uuid;
    `);

    // 4. Tambah index IDX_cash_transactions_bank_account
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_cash_transactions_bank_account"
      ON "cash_transactions" ("bank_account_id");
    `);

    // 5. Tambah Foreign Key constraint cash_transactions -> bank_accounts
    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'FK_cash_transactions_bank_account') THEN
          ALTER TABLE "cash_transactions"
          ADD CONSTRAINT "FK_cash_transactions_bank_account"
          FOREIGN KEY ("bank_account_id") REFERENCES "bank_accounts"("id") ON DELETE SET NULL;
        END IF;
      END $$;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "cash_transactions"
      DROP CONSTRAINT IF EXISTS "FK_cash_transactions_bank_account";
    `);

    await queryRunner.query(`
      DROP INDEX IF EXISTS "IDX_cash_transactions_bank_account";
    `);

    await queryRunner.query(`
      ALTER TABLE "cash_transactions"
      DROP COLUMN IF EXISTS "bank_account_id";
    `);

    await queryRunner.query(`
      ALTER TABLE "cash_transactions"
      DROP COLUMN IF EXISTS "payment_method";
    `);

    await queryRunner.query(`
      ALTER TABLE "cash_transactions"
      ALTER COLUMN "cash_account_id" SET NOT NULL;
    `);
  }
}
