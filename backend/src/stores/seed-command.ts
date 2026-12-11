import "reflect-metadata";
import { writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { In, DataSource } from "typeorm";
import { CatalogService } from "../catalog/catalog.service.js";
import { loadEnvironment } from "../config/environment.js";
import { DatabaseService } from "../database/database.service.js";
import { databaseOptions } from "../database/options.js";
import { initialStores, seedProductIds } from "./initial-stores.js";
import { LocatorStore, LocatorStoreProduct } from "./store.entities.js";

async function run() {
  const [action, file] = process.argv.slice(2);
  if (!["backup", "seed", "check"].includes(action ?? "") ||
      (action === "backup" && !file)) throw new Error("Command preconditions.");
  const env = loadEnvironment();
  const local = env.nodeEnv === "development" && env.dbDatabase === "voic_development" && env.dbPort === 3306;
  const fixture = env.nodeEnv === "test" && env.dbDatabase === "voic_store_locator_test" && env.dbPort !== 3306;
  if (env.dbHost !== "127.0.0.1" || (!local && !fixture)) throw new Error("Database identity.");
  const source = new DataSource(databaseOptions(env));
  const ids = initialStores.map(({ id }) => id);
  try {
    await source.initialize();
    const [identity] = await source.query("SELECT DATABASE() db, @@port port, @@default_storage_engine engine");
    if (identity.db !== env.dbDatabase || Number(identity.port) !== env.dbPort ||
        String(identity.engine).toLowerCase() !== "innodb") throw new Error("Database identity.");
    if (action === "backup") {
      const tables = await source.query(`SELECT TABLE_NAME name FROM INFORMATION_SCHEMA.TABLES
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME IN ('locator_stores','locator_store_products')`);
      const names = new Set(tables.map(({ name }: { name: string }) => name));
      const stores = names.has("locator_stores")
        ? await source.manager.findBy(LocatorStore, { id: In(ids) }) : [];
      const links = names.has("locator_store_products")
        ? await source.manager.findBy(LocatorStoreProduct, { storeId: In(ids) }) : [];
      const catalog = new CatalogService(source, new DatabaseService(source, env), env);
      const products = await catalog.locatorProducts("en");
      await writeFile(resolve(file!), JSON.stringify({
        database: identity.db, port: identity.port, tables: [...names], stores, links,
        eligibleProductIds: products.map(({ id }) => id),
      }, null, 2), { flag: "wx", mode: 0o600 });
      console.log(`Backup complete for ${identity.db}:${identity.port}; ${stores.length} existing seed records.`);
      return;
    }

    if (action === "check") {
      const rows = await source.manager.findBy(LocatorStore, { id: In(ids) });
      const links = await source.manager.findBy(LocatorStoreProduct, { storeId: In(ids) });
      console.log(JSON.stringify({
        database: identity.db, port: identity.port, stores: rows.length, active: rows.filter((r) => r.active).length,
        exact: rows.filter((r) => r.precisionLevel === "exact").length,
        approximate: rows.filter((r) => r.precisionLevel === "approximate").length,
        missing: rows.filter((r) => r.precisionLevel === "missing").length,
        demoAssociations: links.filter((row) => row.demo).length,
      }));
      return;
    }

    const catalog = new CatalogService(source, new DatabaseService(source, env), env);
    const [english, arabic] = await Promise.all([catalog.locatorProducts("en"), catalog.locatorProducts("ar")]);
    const bilingual = new Set(arabic.map(({ id }) => id));
    const products = english.filter(({ id }) => bilingual.has(id)).sort((a, b) => a.id.localeCompare(b.id));
    if (!products.some(({ categoryKey }) => categoryKey === "vegetable-ghee"))
      throw new Error("Published ghee products are required.");
    const inserted = await source.transaction(async (manager) => {
      const existing = new Set((await manager.findBy(LocatorStore, { id: In(ids) })).map(({ id }) => id));
      let count = 0;
      for (const [index, store] of initialStores.entries()) {
        if (existing.has(store.id)) continue;
        await manager.insert(LocatorStore, { ...store, active: true, version: 1, deletedAt: null });
        await manager.insert(LocatorStoreProduct, seedProductIds(products, index).map((productId) => ({
          storeId: store.id, productId, demo: true,
        })));
        count++;
      }
      return count;
    });
    console.log(`Inserted ${inserted} initial stores into ${identity.db}:${identity.port}.`);
  } finally {
    if (source.isInitialized) await source.destroy();
  }
}

run().catch(() => {
  console.error("Store import command failed. Check the approved local database, migrations and published ghee catalog.");
  process.exitCode = 1;
});
