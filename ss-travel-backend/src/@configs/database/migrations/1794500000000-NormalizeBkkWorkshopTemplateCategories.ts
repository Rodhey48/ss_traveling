import { MigrationInterface, QueryRunner } from 'typeorm';

export class NormalizeBkkWorkshopTemplateCategories1794500000000
  implements MigrationInterface
{
  name = 'NormalizeBkkWorkshopTemplateCategories1794500000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // BKK accepts PettyCashCategory enum values, while template.category is
    // intentionally free-form. Normalize workshop COA templates so older/custom
    // values such as "WORKSHOP" or "SPAREPART_DIRECT" cannot break submission.
    await queryRunner.query(`
      UPDATE "transaction_templates" AS t
      SET "category" = 'WORKSHOP_EMERGENCY'
      FROM "accounts" AS a
      WHERE t."default_account_id" = a."id"
        AND t."document_type" = 'BKK_DISBURSEMENT'
        AND a."code" IN ('55101', '55102')
        AND t."category" IS DISTINCT FROM 'WORKSHOP_EMERGENCY';
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // The previous free-form category value cannot be reliably reconstructed.
    // Keep the normalized enum-compatible category on rollback.
    void queryRunner;
  }
}
