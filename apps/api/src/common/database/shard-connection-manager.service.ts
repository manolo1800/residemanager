import { Injectable, OnApplicationShutdown, OnModuleDestroy } from "@nestjs/common";
import { createDatabaseClient, Database } from "@sgc/database";
import postgres from "postgres";
import { TenantContextData, TenantContextService } from "../context/tenant-context.service";
import { AuthDbService } from "./auth-db.service";

export interface TenantConnection {
  db: Database;
  queryClient: postgres.Sql;
  schemaName: string;
  context: TenantContextData;
}

@Injectable()
export class ShardConnectionManager implements OnModuleDestroy, OnApplicationShutdown {
  private readonly connections = new Map<string, TenantConnection>();

  constructor(private readonly authDbService: AuthDbService) {}

  private buildConnectionString(config: {
    host: string;
    port: number;
    database: string;
    username: string;
    password?: string;
  }): string {
    return `postgresql://${encodeURIComponent(config.username)}:${encodeURIComponent(
      config.password || ""
    )}@${config.host}:${config.port}/${config.database}`;
  }

  /**
   * Synchronously gets or creates a Drizzle connection pool for the given TenantContextData.
   */
  getOrCreateConnectionForContext(context: TenantContextData): TenantConnection {
    const existing = this.connections.get(context.tenantId);
    if (existing && existing.schemaName === context.schemaName) {
      return existing;
    }

    const connectionString = this.buildConnectionString({
      host: context.dbHost,
      port: context.dbPort,
      database: context.dbDatabase,
      username: context.dbUsername,
      password: context.dbPassword,
    });

    const { db, queryClient } = createDatabaseClient(connectionString, {
      schemaName: context.schemaName,
      maxPoolSize: context.maxPoolSize || 10,
    });

    const conn: TenantConnection = {
      db,
      queryClient,
      schemaName: context.schemaName,
      context,
    };

    this.connections.set(context.tenantId, conn);
    return conn;
  }

  getCachedConnection(tenantId: string): TenantConnection | undefined {
    return this.connections.get(tenantId);
  }

  async getDataSource(tenantId: string): Promise<TenantConnection> {
    const existing = this.connections.get(tenantId);
    if (existing) {
      return existing;
    }

    let context = TenantContextService.get();
    if (!context || context.tenantId !== tenantId) {
      const resolved = await this.authDbService.resolveTenantById(tenantId);
      if (!resolved) {
        throw new Error(
          `Tenant context mismatch or tenant not found in central auth DB for tenantId: ${tenantId}`
        );
      }
      context = resolved;
    }

    return this.getOrCreateConnectionForContext(context);
  }

  createTempDataSource(config: {
    host: string;
    port: number;
    database: string;
    username: string;
    password?: string;
    schema?: string;
  }): { db: Database; queryClient: postgres.Sql } {
    const connectionString = this.buildConnectionString(config);
    return createDatabaseClient(connectionString, {
      schemaName: config.schema,
      maxPoolSize: 3,
    });
  }

  async closeAll(): Promise<void> {
    for (const conn of this.connections.values()) {
      try {
        await conn.queryClient.end();
      } catch {
        // ignore close errors
      }
    }
    this.connections.clear();
  }

  async onModuleDestroy(): Promise<void> {
    await this.closeAll();
  }

  async onApplicationShutdown(): Promise<void> {
    await this.closeAll();
  }
}
