import {
  Body, Controller, Get, Injectable, Module, Param, Post, Query, UseGuards,
  type CanActivate, type ExecutionContext,
} from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { AuthService, type AuthRequest } from "../auth/auth.service.js";
import { CatalogModule } from "../catalog/catalog.module.js";
import { DatabaseModule } from "../database/database.module.js";
import { StoreService } from "./store.service.js";

@Injectable()
class StoreAdministrationGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<AuthRequest>();
    await this.auth.boundary(request, request.method === "GET");
    this.auth.permission(request, "stores:manage");
    return true;
  }
}

@Controller("stores")
class PublicStoreController {
  constructor(private readonly stores: StoreService) {}

  @Get()
  list(@Query() filters: Record<string, unknown>) {
    return this.stores.publicList(filters);
  }
}

@Controller("staff/stores")
@UseGuards(StoreAdministrationGuard)
class StaffStoreController {
  constructor(private readonly stores: StoreService) {}

  @Get()
  list(@Query() filters: Record<string, unknown>) {
    return this.stores.staffList(filters);
  }

  @Post()
  create(@Body() body: unknown) {
    return this.stores.create(body);
  }

  @Post(":id/actions")
  change(@Param("id") id: string, @Body() body: unknown) {
    return this.stores.change(id, body);
  }
}

@Module({
  imports: [AuthModule, CatalogModule, DatabaseModule],
  controllers: [PublicStoreController, StaffStoreController],
  providers: [StoreService, StoreAdministrationGuard],
})
export class StoreModule {}
