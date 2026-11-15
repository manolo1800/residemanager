import { describe, it, expect, vi } from "vitest";
import { UnauthorizedException } from "@nestjs/common";
import { AuthService } from "../modules/identity/application/services/auth.service";
import { ProvisioningService } from "../modules/identity/application/services/provisioning.service";
import { UserRepository } from "../modules/identity/infrastructure/repositories/user.repository";
import { SessionRepository } from "../modules/identity/infrastructure/repositories/session.repository";
import { TenantRepository } from "../modules/identity/infrastructure/repositories/tenant.repository";
import { PasswordService } from "../common/security/password.service";
import { TokenService } from "../common/security/token.service";
import { DatabaseService } from "../common/database/database.service";
import { AuthDbService } from "../common/database/auth-db.service";
import { ShardConnectionManager } from "../common/database/shard-connection-manager.service";
import {
  TenantContextData,
  TenantContextService,
} from "../common/context/tenant-context.service";
import { ConfigService } from "@nestjs/config";

describe("Central Auth DB & Per-Tenant PostgreSQL Schema Provisioning", () => {
  it("routes DatabaseService.db dynamically to the active tenant schema via TenantContextService and ShardConnectionManager", () => {
    const configService = {
      get: vi.fn().mockReturnValue(undefined),
    } as unknown as ConfigService;

    const mockTenantADb = { __schema: "tenant_condo_a" } as any;
    const mockTenantBDb = { __schema: "tenant_condo_b" } as any;

    const shardManager: Partial<ShardConnectionManager> = {
      getOrCreateConnectionForContext: vi.fn((ctx: TenantContextData) => {
        if (ctx.schemaName === "tenant_condo_a") {
          return { db: mockTenantADb, queryClient: {} as any, schemaName: ctx.schemaName, context: ctx };
        }
        return { db: mockTenantBDb, queryClient: {} as any, schemaName: ctx.schemaName, context: ctx };
      }),
    };

    const dbService = new DatabaseService(
      configService,
      shardManager as ShardConnectionManager
    );

    const ctxA: TenantContextData = {
      tenantId: "t-a",
      subdominio: "condo-a",
      schemaName: "tenant_condo_a",
      dbHost: "postgres",
      dbPort: 5432,
      dbDatabase: "sgc",
      dbUsername: "postgres",
    };

    const ctxB: TenantContextData = {
      tenantId: "t-b",
      subdominio: "condo-b",
      schemaName: "tenant_condo_b",
      dbHost: "postgres",
      dbPort: 5432,
      dbDatabase: "sgc",
      dbUsername: "postgres",
    };

    TenantContextService.run(ctxA, () => {
      expect((dbService.db as any).__schema).toBe("tenant_condo_a");
      expect(TenantContextService.getSchema()).toBe("tenant_condo_a");
    });

    TenantContextService.run(ctxB, () => {
      expect((dbService.db as any).__schema).toBe("tenant_condo_b");
      expect(TenantContextService.getSchema()).toBe("tenant_condo_b");
    });
  });

  it("provisions a new tenant and dedicated PostgreSQL schema when an administrator registers from the landing page", async () => {
    const tenantCtx: TenantContextData = {
      tenantId: "tenant-uuid-new",
      subdominio: "avila-suites-ab12",
      schemaName: "tenant_avila_suites_ab12",
      dbHost: "postgres",
      dbPort: 5432,
      dbDatabase: "sgc",
      dbUsername: "postgres",
    };

    const provisioningServiceMock: Partial<ProvisioningService> = {
      provisionTenant: vi.fn().mockResolvedValue({
        tenant: {
          id: "tenant-uuid-new",
          nombreEmpresa: "Administradora Avila Suites",
          subdominio: "avila-suites-ab12",
          schemaName: "tenant_avila_suites_ab12",
        },
        tenantContext: tenantCtx,
        globalUser: {
          id: "global-user-uuid-1",
          email: "nuevo.admin@condo.com",
          fullName: "Carlos Administrador",
          locale: "es",
          isSuperAdmin: false,
        },
        localUser: {
          id: "global-user-uuid-1",
          email: "nuevo.admin@condo.com",
        },
      }),
    };

    let activeSchemaDuringRegistration: string | undefined;

    const dbServiceMock: Partial<DatabaseService> = {
      get db(): any {
        activeSchemaDuringRegistration = TenantContextService.getSchema();
        return {
          select: () => ({
            from: () => ({
              where: vi.fn().mockResolvedValue([{ id: "role-tenant-admin", code: "tenant_admin" }]),
            }),
          }),
        };
      },
    };

    const userRepoMock: Partial<UserRepository> = {
      findByEmail: vi.fn().mockResolvedValue(null),
      getPermissionsForRoles: vi.fn().mockResolvedValue(["condominiums:create", "condominiums:read"]),
      recordLoginAudit: vi.fn().mockResolvedValue(undefined),
    };

    const sessionRepoMock: Partial<SessionRepository> = {
      create: vi.fn().mockResolvedValue({ id: "session-1" }),
    };

    const passwordServiceMock: Partial<PasswordService> = {
      hash: vi.fn().mockResolvedValue("hashed_pw"),
    };

    const tokenServiceMock: Partial<TokenService> = {
      signAccessToken: vi.fn().mockResolvedValue("jwt-access-token"),
      generateOpaqueRefreshToken: vi.fn().mockReturnValue({
        token: "raw-refresh",
        hash: "hash-refresh",
      }),
    };

    const authService = new AuthService(
      userRepoMock as UserRepository,
      sessionRepoMock as SessionRepository,
      {} as TenantRepository,
      passwordServiceMock as PasswordService,
      tokenServiceMock as TokenService,
      dbServiceMock as DatabaseService,
      undefined,
      {} as AuthDbService,
      provisioningServiceMock as ProvisioningService,
      {} as ShardConnectionManager
    );

    const res = await authService.registerCondominium({
      adminEmail: "nuevo.admin@condo.com",
      adminPassword: "Password123!",
      adminFullName: "Carlos Administrador",
      tenantName: "Administradora Avila Suites",
      createCondo: false,
      condoType: "buildings",
      condoAddress: "",
      baseCurrency: "USD",
    });

    expect(provisioningServiceMock.provisionTenant).toHaveBeenCalledTimes(1);
    expect(activeSchemaDuringRegistration).toBe("tenant_avila_suites_ab12");
    expect(res.tenant.id).toBe("tenant-uuid-new");
    expect(res.tenant.slug).toBe("avila-suites-ab12");
    expect(tokenServiceMock.signAccessToken).toHaveBeenCalledWith(
      expect.objectContaining({
        sub: "global-user-uuid-1",
        tenantId: "tenant-uuid-new",
        subdominio: "avila-suites-ab12",
        schemaName: "tenant_avila_suites_ab12",
      })
    );
  });

  it("blocks login if global user in central auth DB is locked (bloqueado_hasta > now) and records failed login audit", async () => {
    const futureLock = new Date(Date.now() + 15 * 60 * 1000);
    const recordLoginAudit = vi.fn().mockResolvedValue(undefined);

    const userRepoMock: Partial<UserRepository> = {
      findByEmail: vi.fn().mockResolvedValue({
        id: "user-locked-1",
        email: "locked@sgc.app",
        status: "active",
        bloqueadoHasta: futureLock,
        passwordHash: "hash",
      }),
      recordLoginAudit,
    };

    const authService = new AuthService(
      userRepoMock as UserRepository,
      {} as SessionRepository,
      {} as TenantRepository,
      {} as PasswordService,
      {} as TokenService,
      {} as DatabaseService
    );

    await expect(
      authService.login({
        email: "locked@sgc.app",
        password: "Password123!",
      })
    ).rejects.toThrow(UnauthorizedException);

    expect(recordLoginAudit).toHaveBeenCalledWith(
      expect.objectContaining({
        email: "locked@sgc.app",
        idUsuario: "user-locked-1",
        exitoso: false,
      })
    );
  });
});
