import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreatePublicHolidays1794520000000 implements MigrationInterface {
  name = 'CreatePublicHolidays1794520000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "public_holidays" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "company_id" uuid,
        "holiday_date" date NOT NULL,
        "name" character varying(150) NOT NULL,
        "type" character varying(50) NOT NULL DEFAULT 'NATIONAL_HOLIDAY',
        "is_leave" boolean NOT NULL DEFAULT false,
        "source" character varying(30) NOT NULL DEFAULT 'MANUAL',
        "description" text,
        "is_active" boolean NOT NULL DEFAULT true,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        CONSTRAINT "PK_public_holidays_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_public_holidays_date" UNIQUE ("holiday_date"),
        CONSTRAINT "FK_public_holidays_company" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE SET NULL
      );

      CREATE INDEX IF NOT EXISTS "IDX_public_holidays_date" ON "public_holidays" ("holiday_date");
    `);

    // Inisialisasi daftar Hari Libur Nasional & Cuti Bersama Resmi 2026 (SKB 3 Menteri)
    await queryRunner.query(`
      INSERT INTO "public_holidays" ("holiday_date", "name", "type", "is_leave", "source")
      VALUES
        ('2026-01-01', 'Tahun Baru 2026 Masehi', 'NATIONAL_HOLIDAY', false, 'SYNC'),
        ('2026-01-16', 'Isra Mi''raj Nabi Muhammad SAW', 'NATIONAL_HOLIDAY', false, 'SYNC'),
        ('2026-02-16', 'Cuti Bersama Tahun Baru Imlek 2577 Kongzili', 'JOINT_LEAVE', true, 'SYNC'),
        ('2026-02-17', 'Tahun Baru Imlek 2577 Kongzili', 'NATIONAL_HOLIDAY', false, 'SYNC'),
        ('2026-03-18', 'Cuti Bersama Hari Suci Nyepi Tahun Baru Saka 1948', 'JOINT_LEAVE', true, 'SYNC'),
        ('2026-03-19', 'Hari Suci Nyepi Tahun Baru Saka 1948', 'NATIONAL_HOLIDAY', false, 'SYNC'),
        ('2026-03-20', 'Cuti Bersama Hari Raya Idul Fitri 1447 Hijriah', 'JOINT_LEAVE', true, 'SYNC'),
        ('2026-03-21', 'Hari Raya Idul Fitri 1447 Hijriah', 'NATIONAL_HOLIDAY', false, 'SYNC'),
        ('2026-03-22', 'Hari Raya Idul Fitri 1447 Hijriah', 'NATIONAL_HOLIDAY', false, 'SYNC'),
        ('2026-03-23', 'Cuti Bersama Hari Raya Idul Fitri 1447 Hijriah', 'JOINT_LEAVE', true, 'SYNC'),
        ('2026-03-24', 'Cuti Bersama Hari Raya Idul Fitri 1447 Hijriah', 'JOINT_LEAVE', true, 'SYNC'),
        ('2026-04-03', 'Wafat Yesus Kristus', 'NATIONAL_HOLIDAY', false, 'SYNC'),
        ('2026-04-05', 'Hari Kebangkitan Yesus Kristus (Paskah)', 'NATIONAL_HOLIDAY', false, 'SYNC'),
        ('2026-05-01', 'Hari Buruh Internasional', 'NATIONAL_HOLIDAY', false, 'SYNC'),
        ('2026-05-14', 'Kenaikan Yesus Kristus', 'NATIONAL_HOLIDAY', false, 'SYNC'),
        ('2026-05-31', 'Hari Raya Waisak 2570 BE', 'NATIONAL_HOLIDAY', false, 'SYNC'),
        ('2026-06-01', 'Hari Lahir Pancasila', 'NATIONAL_HOLIDAY', false, 'SYNC'),
        ('2026-06-16', 'Hari Raya Idul Adha 1447 Hijriah', 'NATIONAL_HOLIDAY', false, 'SYNC'),
        ('2026-07-07', 'Tahun Baru Islam 1448 Hijriah', 'NATIONAL_HOLIDAY', false, 'SYNC'),
        ('2026-08-17', 'Hari Kemerdekaan Republik Indonesia', 'NATIONAL_HOLIDAY', false, 'SYNC'),
        ('2026-09-15', 'Maulid Nabi Muhammad SAW', 'NATIONAL_HOLIDAY', false, 'SYNC'),
        ('2026-12-24', 'Cuti Bersama Hari Raya Natal', 'JOINT_LEAVE', true, 'SYNC'),
        ('2026-12-25', 'Hari Raya Natal', 'NATIONAL_HOLIDAY', false, 'SYNC')
      ON CONFLICT ("holiday_date") DO UPDATE
      SET
        "name" = EXCLUDED."name",
        "type" = EXCLUDED."type",
        "is_leave" = EXCLUDED."is_leave",
        "source" = EXCLUDED."source",
        "updatedAt" = CURRENT_TIMESTAMP(6);
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP TABLE IF EXISTS "public_holidays";
    `);
  }
}
