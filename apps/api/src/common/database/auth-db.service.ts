import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import {
  authTenants,
  createDatabaseClient,
  Database,
  ensureAuthDatabaseExists,
} from "@sgc/database";
import { eq, and, isNull } from "drizzle-orm";
import postgres from "postgres";
import { TenantContextData } from "../context/tenant-context.service";

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

@Injectable()
export class AuthDbService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(AuthDbService.name);
  public db!: Database;
  private queryClient!: postgres.Sql;
  private readonly cache = new Map<string, CacheEntry<any>>();

  constructor(private readonly configService: ConfigService) {}

  public getAuthDbConfig() {
    const fallbackUrl =
      this.configService.get<string>("DATABASE_URL") ||
      "postgresql://postgres:postgres@localhost:5432/sgc";

    let parsedHost = "localhost";
    let parsedPort = 5432;
    let parsedDatabase = "sgc";
    let parsedUser = "postgres";
    let parsedPassword = "postgres";

    try {
      const u = new URL(fallbackUrl);
      parsedHost = u.hostname || parsedHost;
      parsedPort = u.port ? parseInt(u.port, 10) : parsedPort;
      parsedDatabase = u.pathname.replace(/^\//, "") || parsedDatabase;
      parsedUser = decodeURIComponent(u.username || parsedUser);
      parsedPassword = decodeURIComponent(u.password || parsedPassword);
    } catch {
      // ignore URL parse error
    }

    const host = this.configService.get<string>("AUTH_DB_HOST") || parsedHost;
    const port =
      Number(this.configService.get<number | string>("AUTH_DB_PORT")) || parsedPort;
    const database =
      this.configService.get<string>("AUTH_DB_DATABASE") || parsedDatabase;
    const username =
      this.configService.get<string>("AUTH_DB_USERNAME") || parsedUser;
    const password =
      this.configService.get<string>("AUTH_DB_PASSWORD") || parsedPassword;

    const connectionString =
      this.configService.get<string>("AUTH_DATABASE_URL") ||
      `postgresql://${encodeURIComponent(username)}:${encodeURIComponent(password)}@${host}:${port}/${database}`;

    return {
      host,
      port,
      database,
      username,
      password,
      connectionString,
    };
  }

  async onModuleInit() {
    const config = this.getAuthDbConfig();
    try {
      await ensureAuthDatabaseExists(config);
    } catch (err: any) {
      this.logger.warn(
        `Could not auto-provision auth database (${err.message}), connecting directly...`
      );
    }

    const { db, queryClient } = createDatabaseClient(config.connectionString, {
      schemaName: "auth",
      maxPoolSize: 10,
    });
    this.db = db;
    this.queryClient = queryClient;
  }

  async onModuleDestroy() {
    if (this.queryClient) {
      await this.queryClient.end();
    }
  }

  setCache<T>(key: string, value: T, ttlSeconds = 300): void {
    this.cache.set(key, {
      value,
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
  }

  getCache<T>(key: string): T | null {
    const entry = this.cache.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      return null;
    }
    return entry.value as T;
  }

  invalidateTenantCache(tenantId: string, subdominio?: string): void {
    this.cache.delete(`tenant:config:${tenantId}`);
    if (subdominio) {
      this.cache.delete(`tenant:config:subdomain:${subdominio}`);
    }
  }

  mapTenantToContext(tenant: typeof authTenants.$inferSelect): TenantContextData {
    const authConfig = this.getAuthDbConfig();
    let resolvedHost = tenant.dbHost;
    if (
      authConfig.host === "postgres" &&
      (resolvedHost === "localhost" || resolvedHost === "127.0.0.1")
    ) {
      resolvedHost = "postgres";
    } else if (
      (authConfig.host === "localhost" || authConfig.host === "127.0.0.1") &&
      resolvedHost === "postgres"
    ) {
      resolvedHost = authConfig.host;
    }

    return {
      tenantId: tenant.id,
      subdominio: tenant.subdominio,
      schemaName: tenant.schemaName,
      dbHost: resolvedHost,
      dbPort: tenant.dbPort,
      dbDatabase: tenant.dbDatabase,
      dbUsername: tenant.dbUsername,
      dbPassword: tenant.dbPassword || undefined,
      maxPoolSize: tenant.maxPoolSize || 10,
    };
  }

  async resolveTenantById(tenantId: string): Promise<TenantContextData | null> {
    const cacheKey = `tenant:config:${tenantId}`;
    const cached = this.getCache<TenantContextData>(cacheKey);
    if (cached) return cached;

    if (!this.db) return null;
    const [tenant] = await this.db
      .select()
      .from(authTenants)
      .where(and(eq(authTenants.id, tenantId), isNull(authTenants.deletedAt)));

    if (!tenant || tenant.estado !== "active") {
      return null;
    }

    const context = this.mapTenantToContext(tenant);
    this.setCache(cacheKey, context, 300);
    this.setCache(`tenant:config:subdomain:${context.subdominio}`, context, 300);
    return context;
  }

  async resolveTenantBySubdomain(subdominio: string): Promise<TenantContextData | null> {
    const clean = subdominio.toLowerCase().trim();
    const cacheKey = `tenant:config:subdomain:${clean}`;
    const cached = this.getCache<TenantContextData>(cacheKey);
    if (cached) return cached;

    if (!this.db) return null;
    const [tenant] = await this.db
      .select()
      .from(authTenants)
      .where(and(eq(authTenants.subdominio, clean), isNull(authTenants.deletedAt)));

    if (!tenant || tenant.estado !== "active") {
      return null;
    }

    const context = this.mapTenantToContext(tenant);
    this.setCache(cacheKey, context, 300);
    this.setCache(`tenant:config:${context.tenantId}`, context, 300);
    return context;
  }
}
