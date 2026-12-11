import type { MigrationInterface, QueryRunner } from "typeorm";

export class StoreLocator1796983200000 implements MigrationInterface {
  name = "StoreLocator1796983200000";
  transaction = false;

  async up(runner: QueryRunner) {
    await runner.query(`CREATE TABLE locator_stores (
      id VARCHAR(64) PRIMARY KEY, name VARCHAR(160) NOT NULL,
      country VARCHAR(100) NOT NULL, region VARCHAR(100) NOT NULL, city VARCHAR(100) NOT NULL,
      address VARCHAR(250) NOT NULL, phone VARCHAR(40) NULL,
      latitude DOUBLE NULL, longitude DOUBLE NULL, precisionLevel VARCHAR(16) NOT NULL,
      active BOOLEAN NOT NULL DEFAULT FALSE, version INT NOT NULL DEFAULT 1, deletedAt DATETIME(3) NULL,
      INDEX locator_public_stores (active, deletedAt),
      CONSTRAINT locator_valid_position CHECK (
        (precisionLevel = 'missing' AND latitude IS NULL AND longitude IS NULL) OR
        (precisionLevel IN ('exact', 'approximate') AND latitude IS NOT NULL AND longitude IS NOT NULL
          AND latitude BETWEEN -85 AND 85 AND longitude BETWEEN -180 AND 180)
      )
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);
    await runner.query(`CREATE TABLE locator_store_products (
      storeId VARCHAR(64) NOT NULL, productId VARCHAR(64) NOT NULL, demo BOOLEAN NOT NULL DEFAULT FALSE,
      PRIMARY KEY (storeId, productId),
      CONSTRAINT locator_store_fk FOREIGN KEY (storeId) REFERENCES locator_stores(id),
      CONSTRAINT locator_product_fk FOREIGN KEY (productId) REFERENCES catalog_products(id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);
  }

  async down(runner: QueryRunner) {
    const [{ total }] = await runner.query("SELECT COUNT(*) total FROM locator_stores");
    if (Number(total)) throw new Error("Store locator rollback requires retaining existing store records.");
    await runner.query("DROP TABLE locator_store_products");
    await runner.query("DROP TABLE locator_stores");
  }
}
