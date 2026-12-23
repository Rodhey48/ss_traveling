import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddAdminFeeToApPaymentsAndCashTransactions1794550000000
  implements MigrationInterface
{
  name = 'AddAdminFeeToApPaymentsAndCashTransactions1794550000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "ap_payments" 
      ADD COLUMN IF NOT EXISTS "admin_fee" numeric(15,2) NOT NULL DEFAULT 0;
    `);

    await queryRunner.query(`
      ALTER TABLE "cash_transactions" 
      ADD COLUMN IF NOT EXISTS "admin_fee" numeric(15,2) NOT NULL DEFAULT 0;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "cash_transactions" DROP COLUMN IF EXISTS "admin_fee";
      ALTER TABLE "ap_payments" DROP COLUMN IF EXISTS "admin_fee";
    `);
  }
}
