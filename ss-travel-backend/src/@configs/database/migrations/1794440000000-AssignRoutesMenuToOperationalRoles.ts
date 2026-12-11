import { MigrationInterface, QueryRunner } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';

export class AssignRoutesMenuToOperationalRoles1794440000000 implements MigrationInterface {
  name = 'AssignRoutesMenuToOperationalRoles1794440000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const routeMenu = await queryRunner.query(
      `SELECT id FROM "menus" WHERE "url" = '/routes' LIMIT 1`,
    );
    if (!routeMenu || routeMenu.length === 0) return;
    const menuId = routeMenu[0].id;

    // Berikan hak CRUD untuk OPS_ADMIN dan OPS_MANAGER
    const opsRoles = await queryRunner.query(
      `SELECT id FROM "roles" WHERE name IN ('OPS_ADMIN', 'OPS_MANAGER')`,
    );
    for (const role of opsRoles) {
      await queryRunner.query(
        `INSERT INTO "role-menus" ("id", "roleId", "menuId", "isRead", "isCreate", "isUpdate", "isDelete", "createdAt", "updatedAt")
         VALUES ($1, $2, $3, true, true, true, false, NOW(), NOW())
         ON CONFLICT ("roleId", "menuId") DO UPDATE
         SET "isRead" = true, "isCreate" = true, "isUpdate" = true`,
        [uuidv4(), role.id, menuId],
      );
    }

    // Berikan hak Read untuk DIRECTOR, ACCOUNTANT, FIELD_COORDINATOR
    const viewRoles = await queryRunner.query(
      `SELECT id FROM "roles" WHERE name IN ('DIRECTOR', 'ACCOUNTANT', 'FIELD_COORDINATOR')`,
    );
    for (const role of viewRoles) {
      await queryRunner.query(
        `INSERT INTO "role-menus" ("id", "roleId", "menuId", "isRead", "isCreate", "isUpdate", "isDelete", "createdAt", "updatedAt")
         VALUES ($1, $2, $3, true, false, false, false, NOW(), NOW())
         ON CONFLICT ("roleId", "menuId") DO UPDATE
         SET "isRead" = true`,
        [uuidv4(), role.id, menuId],
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DELETE FROM "role-menus" rm
      USING "menus" m, "roles" r
      WHERE rm."menuId" = m."id"
        AND rm."roleId" = r."id"
        AND m."url" = '/routes'
        AND r."name" IN ('OPS_ADMIN', 'OPS_MANAGER', 'DIRECTOR', 'ACCOUNTANT', 'FIELD_COORDINATOR')
    `);
  }
}
