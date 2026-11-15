import { Injectable, OnModuleDestroy, OnModuleInit, Optional } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { createDatabaseClient, Database, setTenantSessionContext } from "@sgc/database";
import { RequestContextStore } from "../context/request-context";
import { TenantContextService } from "../context/tenant-context.service";
import { ShardConnectionManager } from "./shard-connection-manager.service";
import postgres from "postgres";

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private fallbackDb!: Database;
  private queryClient!: postgres.Sql;

  constructor(
    private readonly configService: ConfigService,
    @Optional() private readonly shardConnectionManager?: ShardConnectionManager
  ) {}

  onModuleInit() {
    const connectionString =
      this.configService.get<string>("DATABASE_URL") ||
      "postgresql://postgres:postgres@localhost:5432/sgc";
    const defaultSchema =
      this.configService.get<string>("DEFAULT_TENANT_SCHEMA") || "tenant_demo";
    const { db, queryClient } = createDatabaseClient(connectionString, {
      schemaName: defaultSchema,
      maxPoolSize: 10,
    });
    this.fallbackDb = db;
    this.queryClient = queryClient;
  }

  /**
   * Dynamically returns the Drizzle Database instance scoped to the active tenant's PostgreSQL schema
   * via ShardConnectionManager & TenantContextService, falling back to the default database connection.
   */
  public get db(): Database {
    if (this.shardConnectionManager) {
      const tenantCtx = TenantContextService.get();
      if (tenantCtx) {
        const conn = this.shardConnectionManager.getOrCreateConnectionForContext(tenantCtx);
        return conn.db;
      }

      const reqCtx = RequestContextStore.get();
      if (reqCtx?.tenantId) {
        const cached = this.shardConnectionManager.getCachedConnection(reqCtx.tenantId);
        if (cached) {
          return cached.db;
        }
      }
    }
    return this.fallbackDb;
  }

  public set db(value: Database) {
    this.fallbackDb = value;
  }

  async onModuleDestroy() {
    if (this.queryClient) {
      await this.queryClient.end();
    }
  }

  /**
   * Runs an operation inside a database transaction with the active tenant's schema search_path
   * and PostgreSQL Row Level Security (RLS) session variables automatically configured.
   */
  async withContext<T>(fn: (tx: any) => Promise<T>): Promise<T> {
    const ctx = RequestContextStore.get();
    const tenantCtx = TenantContextService.get();
    const activeDb = this.db;

    return activeDb.transaction(async (tx) => {
      const tenantId = tenantCtx?.tenantId || ctx?.tenantId;
      const schemaName = tenantCtx?.schemaName || ctx?.schemaName;
      if (tenantId) {
        await setTenantSessionContext(tx, {
          tenantId,
          condominiumId: ctx?.activeCondominiumId || undefined,
          schemaName,
        });
      }
      return fn(tx);
    });
  }
}
