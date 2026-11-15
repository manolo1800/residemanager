import {
  Injectable,
  ConflictException,
  InternalServerErrorException,
  Logger,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import {
  authTenants,
  usuariosGlobales,
  usuariosTenants,
  tenantMigrations,
  tenants,
  users,
  roles,
  userTenantRoles,
  runTenantSchemaMigrations,
  seedTenantRolesAndPermissions,
} from "@sgc/database";
import { eq, sql } from "drizzle-orm";
import { AuthDbService } from "../../../../common/database/auth-db.service";
import { ShardConnectionManager } from "../../../../common/database/shard-connection-manager.service";
import { PasswordService } from "../../../../common/security/password.service";
import { TenantContextData } from "../../../../common/context/tenant-context.service";

export interface ShardConfig {
  host: string;
  port: number;
  database: string;
  username: string;
  password?: string;
}

export interface ProvisionTenantParams {
  nombreEmpresa: string;
  subdominio: string;
  primaryLocale?: string;
  primaryTimezone?: string;
  dateFormat?: string;
  plan?: string;
  adminEmail?: string;
  adminPassword?: string;
  adminPasswordHash?: string;
  adminFullName?: string;
  adminPhone?: string | null;
  isSuperAdmin?: boolean;
}

@Injectable()
export class ProvisioningService {
  private readonly logger = new Logger(ProvisioningService.name);

  constructor(
    private readonly authDbService: AuthDbService,
    private readonly shardConnectionManager: ShardConnectionManager,
    private readonly passwordService: PasswordService,
    private readonly configService: ConfigService
  ) {}

  public sanitize(subdomain: string): string {
    const clean = subdomain
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9_]/g, "_")
      .replace(/_+/g, "_")
      .replace(/^_|_$/g, "");
    return clean || "default";
  }

  public getAvailableShards(): ShardConfig[] {
    const fallbackUrl =
      this.configService.get<string>("DATABASE_URL") ||
      "postgresql://postgres:postgres@localhost:5432/sgc";

    let defaultHost = "localhost";
    let defaultPort = 5432;
    let defaultDatabase = "sgc";
    let defaultUser = "postgres";
    let defaultPassword = "postgres";

    try {
      const u = new URL(fallbackUrl);
      defaultHost = u.hostname || defaultHost;
      defaultPort = u.port ? parseInt(u.port, 10) : defaultPort;
      defaultDatabase = u.pathname.replace(/^\//, "") || defaultDatabase;
      defaultUser = decodeURIComponent(u.username || defaultUser);
      defaultPassword = decodeURIComponent(u.password || defaultPassword);
    } catch {
      // ignore parse errors
    }

    const shards: ShardConfig[] = [];

    shards.push({
      host: this.configService.get<string>("SHARD_1_HOST") || defaultHost,
      port:
        Number(this.configService.get<number | string>("SHARD_1_PORT")) ||
        defaultPort,
      database:
        this.configService.get<string>("SHARD_1_DATABASE") || defaultDatabase,
      username:
        this.configService.get<string>("SHARD_1_USERNAME") || defaultUser,
      password:
        this.configService.get<string>("SHARD_1_PASSWORD") || defaultPassword,
    });

    const shard2Host = this.configService.get<string>("SHARD_2_HOST");
    if (shard2Host) {
      shards.push({
        host: shard2Host,
        port:
          Number(this.configService.get<number | string>("SHARD_2_PORT")) ||
          defaultPort,
        database:
          this.configService.get<string>("SHARD_2_DATABASE") || defaultDatabase,
        username:
          this.configService.get<string>("SHARD_2_USERNAME") || defaultUser,
        password:
          this.configService.get<string>("SHARD_2_PASSWORD") || defaultPassword,
      });
    }

    return shards;
  }

  public async selectShard(shards: ShardConfig[]): Promise<ShardConfig> {
    if (shards.length <= 1) {
      return shards[0];
    }

    const tenantCounts = await this.authDbService.db
      .select({
        dbHost: authTenants.dbHost,
        count: sql<number>`count(${authTenants.id})::int`,
      })
      .from(authTenants)
      .groupBy(authTenants.dbHost);

    const countsMap = new Map<string, number>();
    for (const shard of shards) {
      countsMap.set(shard.host, 0);
    }
    for (const tc of tenantCounts) {
      if (countsMap.has(tc.dbHost)) {
        countsMap.set(tc.dbHost, Number(tc.count) || 0);
      }
    }

    const sortedShards = [...shards].sort(
      (a, b) => (countsMap.get(a.host) || 0) - (countsMap.get(b.host) || 0)
    );

    return sortedShards[0];
  }

  async provisionTenant(params: ProvisionTenantParams) {
    const subdominio = params.subdominio.toLowerCase().trim();

    // 1. Validate subdominio not in auth.tenants
    const [existingTenant] = await this.authDbService.db
      .select()
      .from(authTenants)
      .where(eq(authTenants.subdominio, subdominio));

    if (existingTenant) {
      throw new ConflictException(
        `El subdominio / slug "${subdominio}" ya se encuentra en uso.`
      );
    }

    // 2. Select shard (least tenants count)
    const shards = this.getAvailableShards();
    const selectedShard = await this.selectShard(shards);

    // 3. schemaName = tenant_${sanitize(subdominio)}
    const schemaName = `tenant_${this.sanitize(subdominio)}`;

    // 4. Create schema on shard using temporary connection
    const rootConn = this.shardConnectionManager.createTempDataSource({
      host: selectedShard.host,
      port: selectedShard.port,
      database: selectedShard.database,
      username: selectedShard.username,
      password: selectedShard.password,
    });

    try {
      await rootConn.queryClient.unsafe(
        `CREATE SCHEMA IF NOT EXISTS "${schemaName}"`
      );
    } catch (err: any) {
      throw new InternalServerErrorException(
        `Error al crear el schema del tenant en PostgreSQL: ${err.message}`
      );
    } finally {
      await rootConn.queryClient.end();
    }

    // 5. Insert tenant config into auth.tenants
    const [tenant] = await this.authDbService.db
      .insert(authTenants)
      .values({
        nombreEmpresa: params.nombreEmpresa,
        subdominio,
        schemaName,
        dbHost: selectedShard.host,
        dbPort: selectedShard.port,
        dbDatabase: selectedShard.database,
        dbUsername: selectedShard.username,
        dbPassword: selectedShard.password,
        maxPoolSize: 10,
        estado: "active",
        plan: params.plan || "mvp",
        primaryLocale: params.primaryLocale || "es",
        primaryTimezone: params.primaryTimezone || "America/Caracas",
        dateFormat: params.dateFormat || "DD/MM/YYYY",
      })
      .returning();

    // 6. Run migrations & seed system roles/permissions on the new tenant schema
    const migrationConn = this.shardConnectionManager.createTempDataSource({
      host: selectedShard.host,
      port: selectedShard.port,
      database: selectedShard.database,
      username: selectedShard.username,
      password: selectedShard.password,
      schema: schemaName,
    });

    try {
      await seedTenantRolesAndPermissions(this.authDbService.db);

      const executedMigrations = await runTenantSchemaMigrations(
        migrationConn.queryClient,
        schemaName
      );

      for (const migrationName of executedMigrations) {
        await this.authDbService.db.insert(tenantMigrations).values({
          idTenant: tenant.id,
          migrationName,
        });
      }

      let globalUser: typeof usuariosGlobales.$inferSelect | null = null;
      let localUser: typeof users.$inferSelect | null = null;

      if (params.adminEmail) {
        const cleanEmail = params.adminEmail.toLowerCase().trim();
        const passwordHash =
          params.adminPasswordHash ||
          (await this.passwordService.hash(params.adminPassword || "Admin1234*!"));

        // 7. Create or find global user in auth.usuarios_globales (synced to auth.users)
        const [existingGlobal] = await this.authDbService.db
          .select()
          .from(usuariosGlobales)
          .where(eq(usuariosGlobales.email, cleanEmail));

        if (existingGlobal) {
          globalUser = existingGlobal;
        } else {
          const [createdGlobal] = await this.authDbService.db
            .insert(usuariosGlobales)
            .values({
              email: cleanEmail,
              passwordHash,
              fullName: params.adminFullName?.trim() || "Administrador",
              phone: params.adminPhone?.trim() || null,
              locale: tenant.primaryLocale,
              timezone: tenant.primaryTimezone,
              isSuperAdmin: Boolean(params.isSuperAdmin),
              status: "active",
            })
            .returning();
          globalUser = createdGlobal;
        }

        // Ensure user row is also present in auth.users
        await this.authDbService.db
          .insert(users)
          .values({
            id: globalUser.id,
            email: cleanEmail,
            fullName: params.adminFullName?.trim() || globalUser.fullName,
            phone: params.adminPhone?.trim() || globalUser.phone,
            passwordHash,
            isSuperAdmin: Boolean(params.isSuperAdmin),
            locale: tenant.primaryLocale,
            timezone: tenant.primaryTimezone,
            status: "active",
          })
          .onConflictDoNothing();

        const [syncedAuthUser] = await this.authDbService.db
          .select()
          .from(users)
          .where(eq(users.id, globalUser.id));
        localUser = syncedAuthUser || null;

        // 8. Insert auth.usuarios_tenants link
        await this.authDbService.db
          .insert(usuariosTenants)
          .values({
            idUsuario: globalUser.id,
            idTenant: tenant.id,
            idUsuarioLocal: globalUser.id,
            rolAcceso: params.isSuperAdmin ? "super_admin" : "tenant_admin",
            estaActivo: true,
          });

        // 9. Assign tenant_admin role in central auth.user_tenant_roles
        const [tenantAdminRole] = await this.authDbService.db
          .select()
          .from(roles)
          .where(eq(roles.code, "tenant_admin"));

        if (tenantAdminRole) {
          await this.authDbService.db.insert(userTenantRoles).values({
            userId: globalUser.id,
            tenantId: tenant.id,
            roleId: tenantAdminRole.id,
            status: "active",
          });
        }
      }

      const tenantContext: TenantContextData =
        this.authDbService.mapTenantToContext(tenant);
      this.authDbService.setCache(
        `tenant:config:${tenant.id}`,
        tenantContext,
        300
      );
      this.authDbService.setCache(
        `tenant:config:subdomain:${tenant.subdominio}`,
        tenantContext,
        300
      );
      this.shardConnectionManager.getOrCreateConnectionForContext(tenantContext);

      this.logger.log(
        `Provisioned tenant "${tenant.nombreEmpresa}" (${tenant.subdominio}) in schema "${schemaName}"`
      );

      return {
        tenant,
        tenantContext,
        globalUser,
        localUser,
      };
    } catch (err: any) {
      // Rollback auth.tenants and drop schema if provisioning fails
      await this.authDbService.db
        .delete(authTenants)
        .where(eq(authTenants.id, tenant.id));
      try {
        await migrationConn.queryClient.unsafe(
          `DROP SCHEMA IF EXISTS "${schemaName}" CASCADE`
        );
      } catch {
        // ignore cleanup error
      }
      throw new InternalServerErrorException(
        `Error durante el aprovisionamiento del schema del tenant: ${err.message}`
      );
    } finally {
      await migrationConn.queryClient.end();
    }
  }
}
