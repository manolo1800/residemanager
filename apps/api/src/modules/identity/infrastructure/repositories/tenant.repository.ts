import { Injectable, Optional } from "@nestjs/common";
import { DatabaseService } from "../../../../common/database/database.service";
import { AuthDbService } from "../../../../common/database/auth-db.service";
import { authTenants, tenantConfigHistory, tenants } from "@sgc/database";
import { eq, and, isNull } from "drizzle-orm";

@Injectable()
export class TenantRepository {
  constructor(
    private readonly dbService: DatabaseService,
    @Optional() private readonly authDbService?: AuthDbService
  ) {}

  private mapAuthTenant(row: typeof authTenants.$inferSelect) {
    return {
      id: row.id,
      name: row.nombreEmpresa,
      slug: row.subdominio,
      status: row.estado,
      plan: row.plan,
      primaryLocale: row.primaryLocale,
      primaryTimezone: row.primaryTimezone,
      dateFormat: row.dateFormat,
      nombreEmpresa: row.nombreEmpresa,
      subdominio: row.subdominio,
      schemaName: row.schemaName,
      dbHost: row.dbHost,
      dbPort: row.dbPort,
      dbDatabase: row.dbDatabase,
      dbUsername: row.dbUsername,
      dbPassword: row.dbPassword,
      maxPoolSize: row.maxPoolSize,
      estado: row.estado,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      deletedAt: row.deletedAt,
    };
  }

  async findById(id: string) {
    if (this.authDbService?.db) {
      const results = await this.authDbService.db
        .select()
        .from(authTenants)
        .where(and(eq(authTenants.id, id), isNull(authTenants.deletedAt)));
      return results[0] ? this.mapAuthTenant(results[0]) : null;
    }

    const results = await this.dbService.db
      .select()
      .from(tenants)
      .where(and(eq(tenants.id, id), isNull(tenants.deletedAt)));
    return results[0] || null;
  }

  async findBySlug(slug: string) {
    const clean = slug.toLowerCase().trim();
    if (this.authDbService?.db) {
      const results = await this.authDbService.db
        .select()
        .from(authTenants)
        .where(and(eq(authTenants.subdominio, clean), isNull(authTenants.deletedAt)));
      return results[0] ? this.mapAuthTenant(results[0]) : null;
    }

    const results = await this.dbService.db
      .select()
      .from(tenants)
      .where(and(eq(tenants.slug, clean), isNull(tenants.deletedAt)));
    return results[0] || null;
  }

  async findAll() {
    if (this.authDbService?.db) {
      const rows = await this.authDbService.db
        .select()
        .from(authTenants)
        .where(isNull(authTenants.deletedAt));
      return rows.map((r) => this.mapAuthTenant(r));
    }

    return this.dbService.db
      .select()
      .from(tenants)
      .where(isNull(tenants.deletedAt));
  }

  async create(data: {
    name: string;
    slug: string;
    primaryLocale?: string;
    primaryTimezone?: string;
    dateFormat?: string;
    schemaName?: string;
    dbHost?: string;
    dbPort?: number;
    dbDatabase?: string;
    dbUsername?: string;
    dbPassword?: string;
  }) {
    if (this.authDbService?.db) {
      const cleanSlug = data.slug.toLowerCase().trim();
      const schemaName =
        data.schemaName ||
        `tenant_${cleanSlug.replace(/[^a-z0-9_]/g, "_")}`;
      const authCfg = this.authDbService.getAuthDbConfig();

      const [inserted] = await this.authDbService.db
        .insert(authTenants)
        .values({
          nombreEmpresa: data.name,
          subdominio: cleanSlug,
          schemaName,
          dbHost: data.dbHost || authCfg.host,
          dbPort: data.dbPort || authCfg.port,
          dbDatabase: data.dbDatabase || "sgc",
          dbUsername: data.dbUsername || authCfg.username,
          dbPassword: data.dbPassword || authCfg.password,
          maxPoolSize: 10,
          estado: "active",
          primaryLocale: data.primaryLocale || "es",
          primaryTimezone: data.primaryTimezone || "America/Caracas",
          dateFormat: data.dateFormat || "DD/MM/YYYY",
        })
        .returning();

      return this.mapAuthTenant(inserted);
    }

    const [inserted] = await this.dbService.db
      .insert(tenants)
      .values({
        name: data.name,
        slug: data.slug,
        primaryLocale: data.primaryLocale || "es",
        primaryTimezone: data.primaryTimezone || "America/Caracas",
        dateFormat: data.dateFormat || "DD/MM/YYYY",
        status: "active",
      })
      .returning();
    return inserted;
  }

  async update(id: string, data: Partial<typeof tenants.$inferInsert>, changedBy?: string) {
    if (this.authDbService?.db) {
      const [previous] = await this.authDbService.db
        .select()
        .from(authTenants)
        .where(and(eq(authTenants.id, id), isNull(authTenants.deletedAt)));

      const updatePayload: Partial<typeof authTenants.$inferInsert> = {
        updatedAt: new Date(),
      };
      if (data.name !== undefined) updatePayload.nombreEmpresa = data.name;
      if (data.slug !== undefined) updatePayload.subdominio = data.slug;
      if (data.status !== undefined) updatePayload.estado = data.status;
      if (data.plan !== undefined) updatePayload.plan = data.plan;
      if (data.primaryLocale !== undefined) updatePayload.primaryLocale = data.primaryLocale;
      if (data.primaryTimezone !== undefined) updatePayload.primaryTimezone = data.primaryTimezone;
      if (data.dateFormat !== undefined) updatePayload.dateFormat = data.dateFormat;

      const [updated] = await this.authDbService.db
        .update(authTenants)
        .set(updatePayload)
        .where(and(eq(authTenants.id, id), isNull(authTenants.deletedAt)))
        .returning();

      if (previous && updated) {
        await this.authDbService.db.insert(tenantConfigHistory).values({
          idTenant: id,
          configAnterior: previous,
          configNueva: updated,
          cambiadoPor: changedBy || null,
        });
        this.authDbService.invalidateTenantCache(id, previous.subdominio);
      }

      return updated ? this.mapAuthTenant(updated) : null;
    }

    const [updated] = await this.dbService.db
      .update(tenants)
      .set({ ...data, updatedAt: new Date() })
      .where(and(eq(tenants.id, id), isNull(tenants.deletedAt)))
      .returning();
    return updated;
  }
}
