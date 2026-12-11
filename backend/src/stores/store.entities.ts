import { Column, Entity, PrimaryColumn } from "typeorm";

export type LocationPrecision = "exact" | "approximate" | "missing";

@Entity("locator_stores")
export class LocatorStore {
  @PrimaryColumn({ type: "varchar", length: 64 }) id!: string;
  @Column({ type: "varchar", length: 160 }) name!: string;
  @Column({ type: "varchar", length: 100 }) country!: string;
  @Column({ type: "varchar", length: 100 }) region!: string;
  @Column({ type: "varchar", length: 100 }) city!: string;
  @Column({ type: "varchar", length: 250 }) address!: string;
  @Column({ type: "varchar", length: 40, nullable: true }) phone!: string | null;
  @Column({ type: "double", nullable: true }) latitude!: number | null;
  @Column({ type: "double", nullable: true }) longitude!: number | null;
  @Column({ type: "varchar", length: 16 }) precisionLevel!: LocationPrecision;
  @Column({ type: "boolean", default: false }) active!: boolean;
  @Column({ type: "int", default: 1 }) version!: number;
  @Column({ type: "datetime", precision: 3, nullable: true }) deletedAt!: Date | null;
}

@Entity("locator_store_products")
export class LocatorStoreProduct {
  @PrimaryColumn({ type: "varchar", length: 64 }) storeId!: string;
  @PrimaryColumn({ type: "varchar", length: 64 }) productId!: string;
  @Column({ type: "boolean", default: false }) demo!: boolean;
}
