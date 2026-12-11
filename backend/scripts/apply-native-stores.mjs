import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import mysql from "mysql2/promise";
import { StoreLocator1796983200000 } from "../dist/database/migrations/1796983200000-StoreLocator.js";

const schema = "voic_development";
const tableNames = ["locator_stores", "locator_store_products"];
const migration = new StoreLocator1796983200000();
const priorMigrations = [
  "PublicCatalog1795435200000",
  "CustomerAccounts1795478400000",
  "CustomerInquiries1795521600000",
  "StaffInquiryWorkflow1795525200000",
  "ContentWorkspace1795532400000",
  "StaffSecurity1795608000000",
  "OperationalLimits1795611600000",
  "EmailCodes1795942800000",
];

async function apply() {
  const runtime = parseEnv(readFileSync(".env", "utf8"));
  assert.equal(runtime.NODE_ENV, "development");
  assert.equal(runtime.DB_DATABASE, schema);
  assert.equal(runtime.DB_HOST, "127.0.0.1");
  assert.equal(runtime.DB_PORT, "3306");
  assert.equal(runtime.DB_USERNAME, "voic_app");
  const backup = JSON.parse(readFileSync(process.argv[2], "utf8"));
  assert.equal(backup.database, schema);
  assert.equal(Number(backup.port), 3306);
  assert.ok(Array.isArray(backup.stores) && Array.isArray(backup.links));

  let input = "";
  for await (const chunk of process.stdin) input += chunk.toString("utf8");
  const [user, password] = input.split("\0");
  assert.ok(user && password);
  const admin = await mysql.createConnection({
    host: "127.0.0.1", port: 3306, database: schema, user, password, connectTimeout: 6000,
    multipleStatements: false,
  });
  try {
    const [[identity]] = await admin.query("SELECT DATABASE() schemaName, @@port port");
    assert.equal(identity.schemaName, schema);
    assert.equal(Number(identity.port), 3306);
    const [rows] = await admin.query("SELECT name FROM voic_migrations ORDER BY id");
    const history = rows.map(({ name }) => name);
    const [tables] = await admin.query(
      "SELECT TABLE_NAME name FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME IN (?,?)",
      tableNames,
    );
    if (history.length === priorMigrations.length) {
      assert.deepEqual(history, priorMigrations);
      assert.equal(tables.length, 0, "Partial DDL requires review");
      await migration.up({ query: async (sql, parameters) => (await admin.query(sql, parameters))[0] });
      await admin.query("INSERT INTO voic_migrations(timestamp,name) VALUES(?,?)", [1796983200000, migration.name]);
    } else {
      assert.deepEqual(history, [...priorMigrations, migration.name]);
      assert.equal(tables.length, 2);
    }
    for (const table of tableNames) {
      await admin.query("GRANT SELECT,INSERT,UPDATE,DELETE ON `voic_development`.`" + table + "` TO 'voic_app'@'localhost'");
    }
    console.log("Locator migration and table-specific runtime grants verified.");
  } finally {
    await admin.end();
  }
}

apply().catch((error) => {
  const code = /^[A-Z0-9_]+$/.test(error?.code || "") ? " (" + error.code + ")" : "";
  console.error("Locator migration stopped. Check operator access, database identity and migration history." + code);
  process.exitCode = 1;
});
