import type { MigrationInterface, QueryRunner } from "typeorm";

const columns = [
  ["catalog_terms", "de", 100],
  ["catalog_packages", "sizeDe", 100],
  ["catalog_packages", "packagingDe", 150],
  ["content_media", "altDe", 300],
] as const;

export class GermanEditorialLabels1797069600000 implements MigrationInterface {
  name = "GermanEditorialLabels1797069600000";
  transaction = false;

  async up(runner: QueryRunner) {
    for (const [table, column, length] of columns) {
      if (!(await runner.hasColumn(table, column)))
        await runner.query(`ALTER TABLE ${table} ADD COLUMN ${column} VARCHAR(${length}) NULL`);
    }
  }

  async down(runner: QueryRunner) {
    for (const [table, column] of columns) {
      if (!(await runner.hasColumn(table, column))) continue;
      const [row] = await runner.query(`SELECT COUNT(*) AS total FROM ${table} WHERE ${column} IS NOT NULL`);
      if (Number(row.total)) throw new Error("Export German editorial labels before reverting this migration.");
    }
    for (const [table, column] of [...columns].reverse()) {
      if (await runner.hasColumn(table, column)) await runner.dropColumn(table, column);
    }
  }
}
