import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddColorToVehicles1794510000000 implements MigrationInterface {
  name = 'AddColorToVehicles1794510000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "vehicles"
      ADD COLUMN IF NOT EXISTS "color" character varying(30) DEFAULT '#0284c7';
    `);

    // Inisialisasi warna default untuk armada bus yang sudah ada agar langsung memiliki identitas visual
    await queryRunner.query(`
      UPDATE "vehicles" SET "color" = '#0284c7' WHERE "code" = 'SS-01' AND ("color" IS NULL OR "color" = '#0284c7');
      UPDATE "vehicles" SET "color" = '#7c3aed' WHERE "code" = 'SS-02';
      UPDATE "vehicles" SET "color" = '#059669' WHERE "code" = 'SS-03';
      UPDATE "vehicles" SET "color" = '#d97706' WHERE "code" = 'SS-04';
      UPDATE "vehicles" SET "color" = '#e11d48' WHERE "code" = 'SS-05';
      UPDATE "vehicles" SET "color" = '#4f46e5' WHERE "code" = 'SS-06';
      UPDATE "vehicles" SET "color" = '#0d9488' WHERE "code" = 'SS-07';
      UPDATE "vehicles" SET "color" = '#ea580c' WHERE "code" = 'SS-08';
      UPDATE "vehicles" SET "color" = '#c026d3' WHERE "code" = 'SS-09';
      UPDATE "vehicles" SET "color" = '#2563eb' WHERE "code" = 'SS-10';
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "vehicles"
      DROP COLUMN IF EXISTS "color";
    `);
  }
}
