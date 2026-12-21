import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddHotelAllowanceToCrewMealPaymentCategory1794530000000
  implements MigrationInterface
{
  name = 'AddHotelAllowanceToCrewMealPaymentCategory1794530000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TYPE "crew_meal_payment_category_enum" ADD VALUE IF NOT EXISTS 'HOTEL_ALLOWANCE';
    `);
  }

  public async down(_queryRunner: QueryRunner): Promise<void> {
    // PostgreSQL enum values cannot be easily removed without recreating the type
  }
}
