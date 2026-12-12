import { regionalLocale } from "../locales.js";
import {
  ConflictException, Inject, Injectable, NotFoundException, BadRequestException,
  ServiceUnavailableException,
} from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { In, IsNull, type DataSource, type EntityManager } from "typeorm";
import { CatalogService } from "../catalog/catalog.service.js";
import { DATABASE_SOURCE, DatabaseService } from "../database/database.service.js";
import { LocatorStore, LocatorStoreProduct } from "./store.entities.js";
import { matchesStore, parseStore, parseStoreAction, publicFilters, staffFilters } from "./store.input.js";

function displayStore(store: LocatorStore) {
  const { id, name, address, country, region, city, phone, latitude, longitude, precisionLevel } = store;
  return { id, name, address, country, region, city, phone, latitude, longitude, precisionLevel };
}

@Injectable()
export class StoreService {
  constructor(
    @Inject(DATABASE_SOURCE) private readonly source: DataSource,
    private readonly database: DatabaseService,
    private readonly catalog: CatalogService,
  ) {}

  private async ready() {
    if (!(await this.database.isReady())) throw new ServiceUnavailableException();
  }

  private async productLinks(manager: EntityManager, ids: string[]) {
    const links = new Map<string, LocatorStoreProduct[]>();
    if (!ids.length) return links;
    const rows = await manager.find(LocatorStoreProduct, {
      where: { storeId: In(ids) }, order: { productId: "ASC" },
    });
    for (const row of rows) {
      if (!links.has(row.storeId)) links.set(row.storeId, []);
      links.get(row.storeId)!.push(row);
    }
    return links;
  }

  async publicList(query: Record<string, unknown>) {
    const filters = publicFilters(query);
    await this.ready();
    const products = (await this.catalog.locatorProducts(filters.lang))
      .map(({ id, slug, name, image }) => ({ id, slug, name, image }));
    const visible = new Set(products.map((product) => product.id));
    return this.source.transaction("REPEATABLE READ", async (manager) => {
      const candidates = await manager.find(LocatorStore, {
        where: { active: true, deletedAt: IsNull() }, order: { name: "ASC", id: "ASC" },
      });
      const areas = new Map<string, Set<string>>();
      for (const { region, city } of candidates) {
        if (!areas.has(region)) areas.set(region, new Set());
        areas.get(region)!.add(city);
      }
      const stores = candidates.filter((store) =>
        (!filters.region || filters.region === store.region) &&
        (!filters.city || filters.city === store.city) &&
        matchesStore(store, filters.q));
      const links = await this.productLinks(manager, stores.map(({ id }) => id));
      const items = stores.map((store) => ({
        ...displayStore(store),
        productIds: (links.get(store.id) ?? []).flatMap(({ productId }) =>
          visible.has(productId) ? [productId] : []),
      })).filter((store) => !filters.product || store.productIds.includes(filters.product));
      return {
        items,
        total: items.length,
        areas: [...areas].map(([region, cities]) => ({ region, cities: [...cities].sort((a, b) => a.localeCompare(b, regionalLocale[filters.lang])) }))
          .sort((a, b) => a.region.localeCompare(b.region, regionalLocale[filters.lang])),
        products,
      };
    });
  }

  async staffList(query: Record<string, unknown>) {
    const { q, status, page } = staffFilters(query);
    const pageSize = 12;
    await this.ready();
    return this.source.transaction("REPEATABLE READ", async (manager) => {
      const records = await manager.find(LocatorStore, {
        where: { deletedAt: IsNull(), ...(status ? { active: status === "active" } : {}) },
        order: { name: "ASC", id: "ASC" },
      });
      const matches = records.filter((store) => matchesStore(store, q));
      const stores = matches.slice((page - 1) * pageSize, page * pageSize);
      const links = await this.productLinks(manager, stores.map(({ id }) => id));
      return {
        items: stores.map((store) => ({
          ...displayStore(store),
          active: store.active,
          version: store.version,
          products: (links.get(store.id) ?? []).map(({ productId, demo }) => ({ productId, demo })),
        })),
        total: matches.length,
        totalPages: Math.max(1, Math.ceil(matches.length / pageSize)),
        page,
      };
    });
  }

  private async visibleProductIds() {
    const [ar, en] = await Promise.all([
      this.catalog.locatorProducts("ar"), this.catalog.locatorProducts("en"),
    ]);
    return new Set([...ar, ...en].map(({ id }) => id));
  }

  private async syncProducts(
    manager: EntityManager, id: string, productIds: string[], visible: Set<string>,
  ) {
    const existing = await manager.findBy(LocatorStoreProduct, { storeId: id });
    const previous = new Set(existing.map(({ productId }) => productId));
    const add = productIds.filter((productId) => !previous.has(productId));
    if (add.some((productId) => !visible.has(productId)))
      throw new BadRequestException({ code: "INVALID_STORE_FIELD", field: "productIds" });
    const remove = existing.flatMap(({ productId }) => productIds.includes(productId) ? [] : [productId]);
    if (remove.length) await manager.delete(LocatorStoreProduct, { storeId: id, productId: In(remove) });
    if (add.length) await manager.insert(LocatorStoreProduct, add.map((productId) => ({
      storeId: id, productId, demo: false,
    })));
  }

  async create(body: unknown) {
    const { productIds, ...fields } = parseStore(body);
    await this.ready();
    const visible = productIds.length ? await this.visibleProductIds() : new Set<string>();
    const id = randomUUID();
    return this.source.transaction(async (manager) => {
      await manager.insert(LocatorStore, { id, ...fields, active: false, version: 1, deletedAt: null });
      await this.syncProducts(manager, id, productIds, visible);
      return { id, version: 1 };
    });
  }

  async change(id: string, body: unknown) {
    const action = parseStoreAction(body);
    await this.ready();
    const visible = action.action === "save" && action.store.productIds.length
      ? await this.visibleProductIds() : new Set<string>();
    return this.source.transaction(async (manager) => {
      const store = await manager.findOne(LocatorStore, {
        where: { id, deletedAt: IsNull() }, lock: { mode: "pessimistic_write" },
      });
      if (!store) throw new NotFoundException();
      if (store.version !== action.version) throw new ConflictException({ code: "STORE_CHANGED" });
      const version = store.version + 1;
      if (action.action === "delete") {
        await manager.update(LocatorStore, id, { active: false, deletedAt: new Date(), version });
      } else if (action.action === "active") {
        await manager.update(LocatorStore, id, { active: action.active, version });
      } else {
        const { productIds, ...fields } = action.store;
        await this.syncProducts(manager, id, productIds, visible);
        await manager.update(LocatorStore, id, { ...fields, version });
      }
      return { id, version };
    });
  }
}
