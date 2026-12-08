import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddTripAndBusinessUnitToCashTransactions1794470000000
  implements MigrationInterface
{
  name = 'AddTripAndBusinessUnitToCashTransactions1794470000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. Tambah kolom trip_id dan business_unit_id pada cash_transactions jika belum ada
    await queryRunner.query(`
      ALTER TABLE "cash_transactions"
      ADD COLUMN IF NOT EXISTS "trip_id" uuid;
    `);

    await queryRunner.query(`
      ALTER TABLE "cash_transactions"
      ADD COLUMN IF NOT EXISTS "business_unit_id" uuid;
    `);

    // 2. Buat index terstandarisasi untuk optimasi query SPJ dan Unit Bisnis di Kas Kecil
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_cash_transactions_trip"
      ON "cash_transactions" ("trip_id");
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_cash_transactions_business_unit"
      ON "cash_transactions" ("business_unit_id");
    `);

    // Hapus indeks sementara bila sebelumnya dibuat dengan nama ad-hoc
    await queryRunner.query(`
      DROP INDEX IF EXISTS "idx_cash_transactions_trip";
      DROP INDEX IF EXISTS "idx_cash_transactions_business_unit";
    `);

    // 3. Tambahkan Foreign Key constraint cash_transactions -> spjs
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'cash_transactions_trip_id_fkey') THEN
          ALTER TABLE "cash_transactions" DROP CONSTRAINT "cash_transactions_trip_id_fkey";
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'FK_cash_transactions_trip') THEN
          ALTER TABLE "cash_transactions"
          ADD CONSTRAINT "FK_cash_transactions_trip"
          FOREIGN KEY ("trip_id") REFERENCES "spjs"("id") ON DELETE SET NULL;
        END IF;
      END $$;
    `);

    // 4. Tambahkan Foreign Key constraint cash_transactions -> business_units
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'cash_transactions_business_unit_id_fkey') THEN
          ALTER TABLE "cash_transactions" DROP CONSTRAINT "cash_transactions_business_unit_id_fkey";
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'FK_cash_transactions_business_unit') THEN
          ALTER TABLE "cash_transactions"
          ADD CONSTRAINT "FK_cash_transactions_business_unit"
          FOREIGN KEY ("business_unit_id") REFERENCES "business_units"("id") ON DELETE SET NULL;
        END IF;
      END $$;
    `);

    // 5. Tambahkan Foreign Key constraint journal_lines -> spjs untuk relasi TripEntity
    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'FK_journal_lines_trip') THEN
          ALTER TABLE "journal_lines"
          ADD CONSTRAINT "FK_journal_lines_trip"
          FOREIGN KEY ("trip_id") REFERENCES "spjs"("id") ON DELETE SET NULL;
        END IF;
      END $$;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "journal_lines"
      DROP CONSTRAINT IF EXISTS "FK_journal_lines_trip";
    `);

    await queryRunner.query(`
      ALTER TABLE "cash_transactions"
      DROP CONSTRAINT IF EXISTS "FK_cash_transactions_business_unit";
    `);

    await queryRunner.query(`
      ALTER TABLE "cash_transactions"
      DROP CONSTRAINT IF EXISTS "FK_cash_transactions_trip";
    `);

    await queryRunner.query(`
      DROP INDEX IF EXISTS "IDX_cash_transactions_business_unit";
    `);

    await queryRunner.query(`
      DROP INDEX IF EXISTS "IDX_cash_transactions_trip";
    `);

    await queryRunner.query(`
      ALTER TABLE "cash_transactions"
      DROP COLUMN IF EXISTS "business_unit_id";
    `);

    await queryRunner.query(`
      ALTER TABLE "cash_transactions"
      DROP COLUMN IF EXISTS "trip_id";
    `);
  }
}
