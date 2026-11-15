import { Injectable, Logger } from "@nestjs/common";
import {
  authTenants,
  tenantMigrations,
  runTenantSchemaMigrations,
  seedTenantRolesAndPermissions,
} from "@sgc/database";
import { eq, and, isNull } from "drizzle-orm";
import { AuthDbService } from "./auth-db.service";
import { ShardConnectionManager } from "./shard-connection-manager.service";
import { TenantContextService } from "../context/tenant-context.service";

@Injectable()
export class MigrationRunnerService {
  private readonly logger = new Logger(MigrationRunnerService.name);

  constructor(
    private readonly authDbService: AuthDbService,
    private readonly shardConnectionManager: ShardConnectionManager
  ) {}

  async runForAll(): Promise<void> {
    const tenants = await this.authDbService.db
      .select()
      .from(authTenants)
      .where(and(eq(authTenants.estado, "active"), isNull(authTenants.deletedAt)));

    this.logger.log(`Found ${tenants.length} active tenants for migration.`);

    const batchSize = 5;
    for (let i = 0; i < tenants.length; i += batchSize) {
      const batch = tenants.slice(i, i + batchSize);
      this.logger.log(
        `Processing migration batch ${Math.floor(i / batchSize) + 1}...`
      );
      await Promise.all(batch.map((tenant) => this.migrateOne(tenant)));
    }
  }

  async migrateOne(tenant: typeof authTenants.$inferSelect): Promise<void> {
    const context = this.authDbService.mapTenantToContext(tenant);

    await TenantContextService.run(context, async () => {
      try {
        const conn = await this.shardConnectionManager.getDataSource(tenant.id);
        this.logger.log(
          `Running migrations for tenant schema: ${tenant.schemaName}`
        );

        const executedMigrations = await runTenantSchemaMigrations(
          conn.queryClient,
          tenant.schemaName
        );
        await seedTenantRolesAndPermissions(this.authDbService.db);

        for (const migrationName of executedMigrations) {
          await this.authDbService.db.insert(tenantMigrations).values({
            idTenant: tenant.id,
            migrationName,
          });
        }

        this.logger.log(`Successfully migrated tenant: ${tenant.subdominio}`);
      } catch (err: any) {
        this.logger.error(
          `Failed to migrate tenant ${tenant.subdominio}: ${err.message}`,
          err.stack
        );
        throw err;
      }
    });
  }
}
