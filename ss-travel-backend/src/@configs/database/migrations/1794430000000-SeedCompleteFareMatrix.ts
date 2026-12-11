import { MigrationInterface, QueryRunner } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';

export class SeedCompleteFareMatrix1794430000000 implements MigrationInterface {
  name = 'SeedCompleteFareMatrix1794430000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. Ambil Company ID
    const companies = await queryRunner.query(
      `SELECT id FROM "companies" LIMIT 1`,
    );
    const companyId = companies?.[0]?.id;
    if (!companyId) return;

    // 2. Ambil Season REGULER
    const seasons = await queryRunner.query(
      `SELECT id FROM "fare_seasons" WHERE code = 'REGULER' LIMIT 1`,
    );
    const regulerSeasonId = seasons?.[0]?.id;
    if (!regulerSeasonId) return;

    // 3. Ambil Seat Classes
    const seatClasses = await queryRunner.query(
      `SELECT id, code FROM "seat_classes"`,
    );
    const scMap: Record<string, string> = {};
    for (const sc of seatClasses) {
      scMap[sc.code] = sc.id;
    }

    // Standard rates
    const rates: Record<string, number> = {
      SLEEPER: 400000.0,
      LUXURY_2_1: 275000.0,
      EXECUTIVE: 250000.0,
      STANDARD: 200000.0,
      EXECUIVE_PLUS: 300000.0,
    };

    // 4. Ambil seluruh routes
    const routes = await queryRunner.query(
      `SELECT id, code, origin, destination FROM "routes"`,
    );

    for (const r of routes) {
      for (const [classCode, amount] of Object.entries(rates)) {
        const scId = scMap[classCode];
        if (!scId) continue;

        // Cek apakah sudah ada tarif untuk rute dan kelas ini
        const existing = await queryRunner.query(
          `SELECT id FROM "fare_matrix" WHERE route_id = $1 AND seat_class_id = $2 AND fare_season_id = $3 LIMIT 1`,
          [r.id, scId, regulerSeasonId],
        );

        if (existing.length === 0) {
          await queryRunner.query(
            `INSERT INTO "fare_matrix" ("id", "company_id", "fare_season_id", "route_id", "origin", "destination", "seat_class_id", "amount", "effective_from", "is_active")
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, CURRENT_TIMESTAMP, true)`,
            [
              uuidv4(),
              companyId,
              regulerSeasonId,
              r.id,
              r.origin,
              r.destination,
              scId,
              amount,
            ],
          );
        }
      }
    }

    // 5. Tambahkan fallback kota tanpa route_id spesifik (Tangerang / Jakarta <-> Yogyakarta)
    const fallbackPairs = [
      { origin: 'JAKARTA', destination: 'YOGYAKARTA' },
      { origin: 'YOGYAKARTA', destination: 'JAKARTA' },
      { origin: 'TANGERANG', destination: 'YOGYAKARTA' },
      { origin: 'YOGYAKARTA', destination: 'TANGERANG' },
    ];

    for (const pair of fallbackPairs) {
      for (const [classCode, amount] of Object.entries(rates)) {
        const scId = scMap[classCode];
        if (!scId) continue;

        const existing = await queryRunner.query(
          `SELECT id FROM "fare_matrix" WHERE origin = $1 AND destination = $2 AND seat_class_id = $3 AND fare_season_id = $4 AND route_id IS NULL LIMIT 1`,
          [pair.origin, pair.destination, scId, regulerSeasonId],
        );

        if (existing.length === 0) {
          await queryRunner.query(
            `INSERT INTO "fare_matrix" ("id", "company_id", "fare_season_id", "route_id", "origin", "destination", "seat_class_id", "amount", "effective_from", "is_active")
             VALUES ($1, $2, $3, NULL, $4, $5, $6, $7, CURRENT_TIMESTAMP, true)`,
            [
              uuidv4(),
              companyId,
              regulerSeasonId,
              pair.origin,
              pair.destination,
              scId,
              amount,
            ],
          );
        }
      }
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Tidak perlu drop semua karena fare_matrix digunakan data lain
  }
}
