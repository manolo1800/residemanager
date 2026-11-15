import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Optional,
  UnauthorizedException,
} from "@nestjs/common";
import { AuditService } from "../../../audit/application/services/audit.service";
import { UserRepository } from "../../infrastructure/repositories/user.repository";
import { SessionRepository } from "../../infrastructure/repositories/session.repository";
import { TenantRepository } from "../../infrastructure/repositories/tenant.repository";
import { PasswordService } from "../../../../common/security/password.service";
import { TokenService } from "../../../../common/security/token.service";
import { EmailService } from "../../../../common/email/email.service";
import { DatabaseService } from "../../../../common/database/database.service";
import { AuthDbService } from "../../../../common/database/auth-db.service";
import { ShardConnectionManager } from "../../../../common/database/shard-connection-manager.service";
import { TenantContextService } from "../../../../common/context/tenant-context.service";
import { ProvisioningService } from "./provisioning.service";
import {
  usuariosGlobales,
  usuariosTenants,
  condominiums,
  tenants,
  users,
  roles,
  userTenantRoles,
  userCondominiumAccess,
  persons,
  residentProfiles,
  residentLinkRequests,
} from "@sgc/database";
import { eq, and, isNull } from "drizzle-orm";
import {
  LoginRequest,
  LoginResponse,
  RefreshTokenRequest,
  AuthTokens,
  CheckEmailResponse,
  RegisterCondominiumRequest,
  RegisterResidentRequest,
  ForgotPasswordRequest,
  ForgotPasswordResponse,
  VerifyResetCodeRequest,
  VerifyResetCodeResponse,
  ResetPasswordRequest,
  ResetPasswordResponse,
} from "@sgc/contracts";

@Injectable()
export class AuthService {
  constructor(
    private readonly userRepo: UserRepository,
    private readonly sessionRepo: SessionRepository,
    private readonly tenantRepo: TenantRepository,
    private readonly passwordService: PasswordService,
    private readonly tokenService: TokenService,
    private readonly dbService: DatabaseService,
    @Optional() private readonly auditService?: AuditService,
    @Optional() private readonly authDbService?: AuthDbService,
    @Optional() private readonly provisioningService?: ProvisioningService,
    @Optional() private readonly shardConnectionManager?: ShardConnectionManager,
    @Optional() private readonly emailService?: EmailService
  ) {}

  async checkEmail(email: string): Promise<CheckEmailResponse> {
    const trimmed = (email || "").toLowerCase().trim();
    const existing = await this.userRepo.findByEmail(trimmed);
    return {
      exists: !!existing,
      email: trimmed,
    };
  }

  /**
   * Registers a new principal administrator from the landing page, creates a new tenant
   * in central auth.tenants, provisions the tenant's isolated PostgreSQL schema (tenant_<slug>),
   * runs tenant migrations & system roles seed, and optionally creates the first condominium.
   */
  async registerCondominium(
    dto: RegisterCondominiumRequest,
    ip?: string,
    userAgent?: string
  ): Promise<LoginResponse> {
    const email = dto.adminEmail.toLowerCase().trim();
    const existingUser = await this.userRepo.findByEmail(email);
    if (existingUser) {
      throw new BadRequestException(
        "El correo ya está registrado en el sistema. Inicie sesión para asociar o crear el condominio con su cuenta."
      );
    }

    const passwordHash = await this.passwordService.hash(dto.adminPassword);
    const shouldCreateCondo = Boolean(dto.createCondo && dto.condoName?.trim());

    const tenantName =
      dto.tenantName?.trim() ||
      (dto.condoName?.trim()
        ? `Administradora ${dto.condoName.trim()}`
        : `Administradora ${dto.adminFullName.trim()}`);

    const baseSlug = (
      dto.condoCode ||
      dto.condoName ||
      dto.tenantName ||
      dto.adminFullName ||
      "admin"
    )
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 30);
    const uniqueSlug = `${baseSlug || "admin"}-${Math.random()
      .toString(36)
      .substring(2, 7)}`;

    let newTenant: { id: string; name: string; slug: string; schemaName?: string };
    let newUser: {
      id: string;
      email: string;
      fullName: string;
      locale: string;
      isSuperAdmin: boolean;
    };
    let tenantContext = undefined;

    if (this.provisioningService) {
      // Provision new tenant in central auth DB + dedicated PostgreSQL schema
      const provisioned = await this.provisioningService.provisionTenant({
        nombreEmpresa: tenantName,
        subdominio: uniqueSlug,
        primaryLocale: "es",
        primaryTimezone: "America/Caracas",
        adminEmail: email,
        adminPasswordHash: passwordHash,
        adminFullName: dto.adminFullName.trim(),
        adminPhone: dto.adminPhone?.trim() || null,
        isSuperAdmin: false,
      });

      newTenant = {
        id: provisioned.tenant.id,
        name: provisioned.tenant.nombreEmpresa,
        slug: provisioned.tenant.subdominio,
        schemaName: provisioned.tenant.schemaName,
      };
      newUser = {
        id: provisioned.globalUser!.id,
        email: provisioned.globalUser!.email,
        fullName: provisioned.globalUser!.fullName,
        locale: provisioned.globalUser!.locale,
        isSuperAdmin: false,
      };
      tenantContext = provisioned.tenantContext;
    } else {
      // Fallback for mocked unit test environment without ProvisioningService
      const [createdTenant] = await this.dbService.db
        .insert(tenants)
        .values({
          name: tenantName,
          slug: uniqueSlug,
          primaryLocale: "es",
          primaryTimezone: "America/Caracas",
          status: "active",
        })
        .returning();
      newTenant = createdTenant;

      const [createdUser] = await this.dbService.db
        .insert(users)
        .values({
          email,
          fullName: dto.adminFullName.trim(),
          phone: dto.adminPhone?.trim() || null,
          passwordHash,
          isSuperAdmin: false,
          locale: "es",
          timezone: "America/Caracas",
          status: "active",
        })
        .returning();
      newUser = createdUser;

      const [tenantAdminRole] = await this.dbService.db
        .select()
        .from(roles)
        .where(eq(roles.code, "tenant_admin"));

      if (tenantAdminRole) {
        await this.dbService.db.insert(userTenantRoles).values({
          userId: newUser.id,
          tenantId: newTenant.id,
          roleId: tenantAdminRole.id,
          status: "active",
        });
      }
    }

    const executeInTenantSchema = async (): Promise<LoginResponse> => {
      const [tenantAdminRole] = await this.dbService.db
        .select()
        .from(roles)
        .where(eq(roles.code, "tenant_admin"));

      const [condoAdminRole] = await this.dbService.db
        .select()
        .from(roles)
        .where(eq(roles.code, "condo_admin"));

      // Create Condominium (Optional) inside the newly provisioned tenant schema
      let newCondo: any = null;

      if (shouldCreateCondo) {
        let condoCode = (dto.condoCode || "").toUpperCase().trim();
        if (!condoCode) {
          const cleanName =
            (dto.condoName || "CONDO")
              .normalize("NFD")
              .replace(/[\u0300-\u036f]/g, "")
              .replace(/[^a-zA-Z0-9]/g, "")
              .toUpperCase()
              .slice(0, 25) || "CONDO";

          const now = new Date();
          const yyyy = now.getFullYear();
          const mm = String(now.getMonth() + 1).padStart(2, "0");
          const dd = String(now.getDate()).padStart(2, "0");
          const dateStr = `${yyyy}${mm}${dd}`;

          const baseCode = `RES-${cleanName}${dateStr}`;
          condoCode = baseCode;
          let counter = 1;

          while (true) {
            const [exists] = await this.dbService.db
              .select()
              .from(condominiums)
              .where(
                and(
                  eq(condominiums.code, condoCode),
                  eq(condominiums.tenantId, newTenant.id)
                )
              );
            if (!exists) break;
            condoCode = `${baseCode}-${String(counter).padStart(2, "0")}`;
            counter++;
          }
        }

        const [created] = await this.dbService.db
          .insert(condominiums)
          .values({
            tenantId: newTenant.id,
            code: condoCode,
            name: dto.condoName!.trim(),
            type: dto.condoType || "buildings",
            address: (dto.condoAddress || "").trim(),
            country: "VE",
            timezone: "America/Caracas",
            baseCurrency: dto.baseCurrency || "USD",
            status: "active",
          })
          .returning();

        newCondo = created;

        if (condoAdminRole && newCondo) {
          await this.dbService.db.insert(userCondominiumAccess).values({
            userId: newUser.id,
            condominiumId: newCondo.id,
            roleId: condoAdminRole.id,
            status: "active",
          });
        }
      }

      const roleIds = [
        tenantAdminRole?.id,
        shouldCreateCondo ? condoAdminRole?.id : null,
      ].filter(Boolean) as string[];

      const permissionsList = await this.userRepo.getPermissionsForRoles(roleIds);
      const rolesList = shouldCreateCondo
        ? ["tenant_admin", "condo_admin"]
        : ["tenant_admin"];

      const activeCondoId = newCondo ? newCondo.id : null;

      const accessToken = await this.tokenService.signAccessToken({
        sub: newUser.id,
        tenantId: newTenant.id,
        subdominio: newTenant.slug,
        schemaName: newTenant.schemaName,
        activeCondominiumId: activeCondoId,
        email: newUser.email,
        isSuperAdmin: false,
        roles: rolesList,
        permissions: permissionsList,
      });

      const { token: rawRefreshToken, hash: refreshHash } =
        this.tokenService.generateOpaqueRefreshToken();
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 7);

      await this.sessionRepo.create({
        userId: newUser.id,
        tenantId: newTenant.id,
        activeCondominiumId: activeCondoId,
        refreshTokenHash: refreshHash,
        expiresAt,
        ip,
        userAgent,
      });

      await this.userRepo.recordLoginAudit?.({
        email: newUser.email,
        idUsuario: newUser.id,
        idTenant: newTenant.id,
        exitoso: true,
        ipAddress: ip,
        userAgent,
      });

      return {
        tokens: {
          accessToken,
          refreshToken: rawRefreshToken,
          expiresIn: 900,
          tokenType: "Bearer",
        },
        user: {
          id: newUser.id,
          email: newUser.email,
          fullName: newUser.fullName,
          locale: newUser.locale,
          isSuperAdmin: false,
        },
        tenant: {
          id: newTenant.id,
          name: newTenant.name,
          slug: newTenant.slug,
        },
        condominium: newCondo
          ? {
              id: newCondo.id,
              name: newCondo.name,
              code: newCondo.code,
              type: newCondo.type,
              timezone: newCondo.timezone,
              baseCurrency: newCondo.baseCurrency,
            }
          : null,
        roles: rolesList,
        permissions: permissionsList,
      };
    };

    if (tenantContext) {
      return TenantContextService.run(tenantContext, executeInTenantSchema);
    }
    return executeInTenantSchema();
  }

  async registerResident(
    dto: RegisterResidentRequest,
    ip?: string,
    userAgent?: string
  ): Promise<LoginResponse> {
    const email = dto.email.toLowerCase().trim();
    const existingUser = await this.userRepo.findByEmail(email);
    if (existingUser) {
      throw new BadRequestException(
        "El correo ya está registrado en el sistema. Inicie sesión directamente con sus credenciales."
      );
    }

    const passwordHash = await this.passwordService.hash(dto.password);

    // 1. Resolve target tenant and target condominium across active tenants
    const allTenants = await this.tenantRepo.findAll();
    if (allTenants.length === 0) {
      throw new BadRequestException(
        "No existen administradoras activas en el sistema"
      );
    }

    let targetTenant: any = allTenants[0];
    let targetCondo: any = null;

    if (dto.condominiumId) {
      for (const t of allTenants) {
        const ctx = await this.authDbService?.resolveTenantById(t.id);
        const searchCondo = async () => {
          const [found] = await this.dbService.db
            .select()
            .from(condominiums)
            .where(
              and(
                eq(condominiums.id, dto.condominiumId!),
                isNull(condominiums.deletedAt)
              )
            );
          return found;
        };

        try {
          const found = ctx
            ? await TenantContextService.run(ctx, searchCondo)
            : await searchCondo();
          if (found) {
            targetTenant = t;
            targetCondo = found;
            break;
          }
        } catch {
          // continue checking next tenant schema
        }
      }
    }

    const targetTenantId = targetTenant.id;
    const tenantContext = await this.authDbService?.resolveTenantById(
      targetTenantId
    );

    let globalUserId: string | undefined;

    if (this.authDbService?.db) {
      const [createdGlobal] = await this.authDbService.db
        .insert(usuariosGlobales)
        .values({
          email,
          fullName: dto.fullName.trim(),
          phone: dto.phone?.trim() || null,
          passwordHash,
          isSuperAdmin: false,
          locale: "es",
          timezone: "America/Caracas",
          status: "active",
        })
        .returning();

      globalUserId = createdGlobal.id;

      await this.authDbService.db.insert(usuariosTenants).values({
        idUsuario: createdGlobal.id,
        idTenant: targetTenantId,
        idUsuarioLocal: createdGlobal.id,
        rolAcceso: "resident",
        estaActivo: true,
      });
    }

    const executeResidentSetup = async (): Promise<LoginResponse> => {
      // 2. Ensure User row in auth.users
      const [newUser] = await this.dbService.db
        .insert(users)
        .values({
          ...(globalUserId ? { id: globalUserId } : {}),
          email,
          fullName: dto.fullName.trim(),
          phone: dto.phone?.trim() || null,
          passwordHash,
          isSuperAdmin: false,
          locale: "es",
          timezone: "America/Caracas",
          status: "active",
        })
        .onConflictDoUpdate({
          target: users.email,
          set: {
            fullName: dto.fullName.trim(),
            phone: dto.phone?.trim() || null,
            updatedAt: new Date(),
          },
        })
        .returning();

      // 3. Find resident system role
      const [residentRole] = await this.dbService.db
        .select()
        .from(roles)
        .where(eq(roles.code, "resident"));

      if (residentRole) {
        await this.dbService.db.insert(userTenantRoles).values({
          userId: newUser.id,
          tenantId: targetTenantId,
          roleId: residentRole.id,
          status: "active",
        });
      }

      // 4. Create Person and ResidentProfile
      const [newPerson] = await this.dbService.db
        .insert(persons)
        .values({
          tenantId: targetTenantId,
          documentType: dto.documentType || "V",
          documentNumber: dto.documentNumber.trim(),
          fullName: dto.fullName.trim(),
          email,
          phone: dto.phone?.trim() || null,
        })
        .returning();

      await this.dbService.db.insert(residentProfiles).values({
        userId: newUser.id,
        personId: newPerson.id,
        tenantId: targetTenantId,
      });

      // 5. If condominiumId and unitCode are provided, automatically submit link request
      if (dto.condominiumId && dto.unitCode && dto.unitCode.trim()) {
        await this.dbService.db.insert(residentLinkRequests).values({
          tenantId: targetTenantId,
          userId: newUser.id,
          condominiumId: dto.condominiumId,
          unitCode: dto.unitCode.trim().toUpperCase(),
          status: "pending",
        });
      }

      // 6. Tokens & Session
      const roleIds = [residentRole?.id].filter(Boolean) as string[];
      const permissionsList = await this.userRepo.getPermissionsForRoles(roleIds);
      const rolesList = ["resident"];

      const accessToken = await this.tokenService.signAccessToken({
        sub: newUser.id,
        tenantId: targetTenantId,
        subdominio: targetTenant.slug,
        schemaName: targetTenant.schemaName,
        activeCondominiumId: targetCondo?.id || null,
        email: newUser.email,
        isSuperAdmin: false,
        roles: rolesList,
        permissions: permissionsList,
      });

      const { token: rawRefreshToken, hash: refreshHash } =
        this.tokenService.generateOpaqueRefreshToken();
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 7);

      await this.sessionRepo.create({
        userId: newUser.id,
        tenantId: targetTenantId,
        activeCondominiumId: targetCondo?.id || null,
        refreshTokenHash: refreshHash,
        expiresAt,
        ip,
        userAgent,
      });

      await this.userRepo.recordLoginAudit?.({
        email: newUser.email,
        idUsuario: newUser.id,
        idTenant: targetTenantId,
        exitoso: true,
        ipAddress: ip,
        userAgent,
      });

      return {
        tokens: {
          accessToken,
          refreshToken: rawRefreshToken,
          expiresIn: 900,
          tokenType: "Bearer",
        },
        user: {
          id: newUser.id,
          email: newUser.email,
          fullName: newUser.fullName,
          locale: newUser.locale,
          isSuperAdmin: false,
        },
        tenant: {
          id: targetTenant.id,
          name: targetTenant.name,
          slug: targetTenant.slug,
        },
        condominium: targetCondo
          ? {
              id: targetCondo.id,
              name: targetCondo.name,
              code: targetCondo.code,
              type: targetCondo.type,
              timezone: targetCondo.timezone,
              baseCurrency: targetCondo.baseCurrency,
            }
          : null,
        roles: rolesList,
        permissions: permissionsList,
      };
    };

    if (tenantContext) {
      return TenantContextService.run(tenantContext, executeResidentSetup);
    }
    return executeResidentSetup();
  }

  async login(
    dto: LoginRequest,
    ip?: string,
    userAgent?: string
  ): Promise<LoginResponse> {
    const user: any = await this.userRepo.findByEmail(dto.email);
    if (!user) {
      await this.userRepo.recordLoginAudit?.({
        email: dto.email,
        exitoso: false,
        ipAddress: ip,
        userAgent,
      });
      throw new UnauthorizedException("Credenciales inválidas");
    }

    if (user.status !== "active") {
      throw new ForbiddenException("Cuenta de usuario inactiva");
    }

    if (user.bloqueadoHasta && new Date(user.bloqueadoHasta) > new Date()) {
      await this.userRepo.recordLoginAudit?.({
        email: dto.email,
        idUsuario: user.id,
        exitoso: false,
        ipAddress: ip,
        userAgent,
      });
      throw new UnauthorizedException(
        "Cuenta bloqueada temporalmente. Intente de nuevo en 30 minutos."
      );
    }

    const isValidPassword = await this.passwordService.verify(
      user.passwordHash,
      dto.password
    );

    if (!isValidPassword) {
      await this.userRepo.recordFailedAttempt?.(
        user.id,
        user.intentosFallidos || 0
      );
      await this.userRepo.recordLoginAudit?.({
        email: dto.email,
        idUsuario: user.id,
        exitoso: false,
        ipAddress: ip,
        userAgent,
      });
      throw new UnauthorizedException("Credenciales inválidas");
    }

    // Resolve tenant from central auth.usuarios_tenants (or fallback to getUserTenantsAndRoles)
    const globalTenants =
      (await this.userRepo.getGlobalUserTenants?.(user.id)) || [];
    let targetTenantId: string;

    if (globalTenants.length > 0) {
      targetTenantId = globalTenants[0].tenantId;
    } else {
      const userTenants = await this.userRepo.getUserTenantsAndRoles(user.id);
      if (user.isSuperAdmin && userTenants.length === 0) {
        const allTenants = await this.tenantRepo.findAll();
        if (allTenants.length === 0) {
          throw new BadRequestException(
            "No existen tenants registrados en el sistema"
          );
        }
        targetTenantId = allTenants[0].id;
      } else if (userTenants.length > 0) {
        targetTenantId = userTenants[0].tenantId;
      } else {
        await this.userRepo.recordLoginAudit?.({
          email: dto.email,
          idUsuario: user.id,
          exitoso: false,
          ipAddress: ip,
          userAgent,
        });
        throw new ForbiddenException(
          "Usuario no tiene acceso a ninguna administradora"
        );
      }
    }

    const targetTenant: any = await this.tenantRepo.findById(targetTenantId);
    if (!targetTenant) {
      throw new BadRequestException("Tenant no encontrado");
    }

    const tenantContext = await this.authDbService?.resolveTenantById(
      targetTenantId
    );
    if (tenantContext) {
      this.shardConnectionManager?.getOrCreateConnectionForContext(tenantContext);
    }

    const completeLoginInTenantSchema = async (): Promise<LoginResponse> => {
      const userTenants = await this.userRepo.getUserTenantsAndRoles(user.id);

      // Resolve active condominium inside the tenant's schema
      const condoAccess = await this.userRepo.getUserCondominiums(user.id);
      let activeCondoId: string | null = null;

      if (dto.condominiumId) {
        const hasAccess =
          user.isSuperAdmin ||
          condoAccess.some((c) => c.condominiumId === dto.condominiumId);
        if (!hasAccess) {
          throw new ForbiddenException(
            "No tiene acceso al condominio especificado"
          );
        }
        activeCondoId = dto.condominiumId;
      } else if (condoAccess.length > 0) {
        activeCondoId = condoAccess[0].condominiumId;
      } else {
        // Fallback to first condominium in tenant schema for tenant_admin / super_admin
        const allCondos = await this.dbService.db
          .select()
          .from(condominiums)
          .where(
            and(
              eq(condominiums.tenantId, targetTenantId),
              isNull(condominiums.deletedAt)
            )
          );
        if (allCondos.length > 0) {
          activeCondoId = allCondos[0].id;
        }
      }

      let activeCondoData = null;
      if (activeCondoId) {
        const [condo] = await this.dbService.db
          .select()
          .from(condominiums)
          .where(
            and(
              eq(condominiums.id, activeCondoId),
              isNull(condominiums.deletedAt)
            )
          );
        if (condo) {
          activeCondoData = {
            id: condo.id,
            name: condo.name,
            code: condo.code,
            type: condo.type,
            timezone: condo.timezone,
            baseCurrency: condo.baseCurrency,
          };
        }
      }

      // Collect roles and permissions
      const rolesList = Array.from(
        new Set([
          ...userTenants.map((t) => t.roleCode),
          ...condoAccess.map((c) => c.roleCode),
          ...globalTenants
            .filter((g) => g.tenantId === targetTenantId)
            .map((g) => g.roleCode),
        ])
      ).filter(Boolean);

      if (user.isSuperAdmin && !rolesList.includes("super_admin")) {
        rolesList.push("super_admin");
      }

      const roleIds = Array.from(
        new Set([
          ...userTenants.map((t) => t.roleId),
          ...condoAccess.map((c) => c.roleId),
        ])
      ).filter(Boolean);

      let permissionsList = await this.userRepo.getPermissionsForRoles(roleIds);
      if (
        permissionsList.length === 0 &&
        rolesList.length > 0 &&
        this.userRepo.getPermissionsForRoleCodes
      ) {
        permissionsList = await this.userRepo.getPermissionsForRoleCodes(
          rolesList
        );
      }

      await this.userRepo.resetFailedAttempts?.(user.id);
      await this.userRepo.updateLastLogin?.(user.id, targetTenantId);
      await this.userRepo.recordLoginAudit?.({
        email: user.email,
        idUsuario: user.id,
        idTenant: targetTenantId,
        exitoso: true,
        ipAddress: ip,
        userAgent,
      });

      // Sign access token (15m)
      const accessToken = await this.tokenService.signAccessToken({
        sub: user.id,
        tenantId: targetTenantId,
        subdominio: targetTenant.slug,
        schemaName: targetTenant.schemaName,
        activeCondominiumId: activeCondoId,
        email: user.email,
        isSuperAdmin: user.isSuperAdmin,
        roles: rolesList,
        permissions: permissionsList,
      });

      // Generate opaque refresh token (7 days)
      const { token: rawRefreshToken, hash: refreshHash } =
        this.tokenService.generateOpaqueRefreshToken();
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 7);

      await this.sessionRepo.create({
        userId: user.id,
        tenantId: targetTenantId,
        activeCondominiumId: activeCondoId,
        refreshTokenHash: refreshHash,
        expiresAt,
        ip,
        userAgent,
      });

      const response: LoginResponse = {
        tokens: {
          accessToken,
          refreshToken: rawRefreshToken,
          expiresIn: 900,
          tokenType: "Bearer",
        },
        user: {
          id: user.id,
          email: user.email,
          fullName: user.fullName,
          locale: user.locale,
          isSuperAdmin: user.isSuperAdmin,
        },
        tenant: {
          id: targetTenant.id,
          name: targetTenant.name,
          slug: targetTenant.slug,
        },
        condominium: activeCondoData,
        roles: rolesList,
        permissions: permissionsList,
      };

      const audit = this.auditService;
      if (audit) {
        await audit.record({
          tenantId: targetTenant.id,
          condominiumId: activeCondoId,
          userId: user.id,
          action: "auth_login",
          entity: "User",
          entityId: user.id,
          newValues: {
            email: user.email,
            tenantId: targetTenant.id,
            activeCondominiumId: activeCondoId,
            roles: rolesList,
          },
          ipAddress: ip,
        });
      }

      return response;
    };

    if (tenantContext) {
      return TenantContextService.run(tenantContext, completeLoginInTenantSchema);
    }
    return completeLoginInTenantSchema();
  }

  async refresh(
    dto: RefreshTokenRequest,
    ip?: string,
    userAgent?: string
  ): Promise<AuthTokens> {
    const hash = this.tokenService.hashRefreshToken(dto.refreshToken);
    const session = await this.sessionRepo.findValidSessionByRefreshHash(hash);

    if (!session) {
      throw new UnauthorizedException("Sesión inválida o expirada");
    }

    const user = await this.userRepo.findById(session.userId);
    if (!user || user.status !== "active") {
      throw new UnauthorizedException("Usuario inválido o inactivo");
    }

    const tenantContext = await this.authDbService?.resolveTenantById(
      session.tenantId
    );
    if (tenantContext) {
      this.shardConnectionManager?.getOrCreateConnectionForContext(tenantContext);
    }

    const executeRefresh = async (): Promise<AuthTokens> => {
      const userTenants = await this.userRepo.getUserTenantsAndRoles(user.id);
      const rolesList = userTenants.map((t) => t.roleCode);
      if (user.isSuperAdmin && !rolesList.includes("super_admin")) {
        rolesList.push("super_admin");
      }

      const roleIds = userTenants.map((t) => t.roleId).filter(Boolean);
      let permissionsList = await this.userRepo.getPermissionsForRoles(roleIds);
      if (
        permissionsList.length === 0 &&
        rolesList.length > 0 &&
        this.userRepo.getPermissionsForRoleCodes
      ) {
        permissionsList = await this.userRepo.getPermissionsForRoleCodes(
          rolesList
        );
      }

      // Rotate refresh token
      const { token: newRefreshToken, hash: newRefreshHash } =
        this.tokenService.generateOpaqueRefreshToken();
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 7);

      // Delete old session and save new rotated session
      await this.sessionRepo.delete(session.id);
      await this.sessionRepo.create({
        userId: user.id,
        tenantId: session.tenantId,
        activeCondominiumId: session.activeCondominiumId,
        refreshTokenHash: newRefreshHash,
        expiresAt,
        ip,
        userAgent,
      });

      // New access token
      const accessToken = await this.tokenService.signAccessToken({
        sub: user.id,
        tenantId: session.tenantId,
        subdominio: tenantContext?.subdominio,
        schemaName: tenantContext?.schemaName,
        activeCondominiumId: session.activeCondominiumId,
        email: user.email,
        isSuperAdmin: user.isSuperAdmin,
        roles: rolesList,
        permissions: permissionsList,
      });

      return {
        accessToken,
        refreshToken: newRefreshToken,
        expiresIn: 900,
        tokenType: "Bearer",
      };
    };

    if (tenantContext) {
      return TenantContextService.run(tenantContext, executeRefresh);
    }
    return executeRefresh();
  }

  async logout(refreshToken: string) {
    const hash = this.tokenService.hashRefreshToken(refreshToken);
    const session = await this.sessionRepo.findValidSessionByRefreshHash(hash);
    if (session) {
      const tenantContext = await this.authDbService?.resolveTenantById(
        session.tenantId
      );
      const recordAuditAndDelete = async () => {
        const audit = this.auditService;
        if (audit) {
          await audit.record({
            tenantId: session.tenantId,
            userId: session.userId,
            action: "auth_logout",
            entity: "Session",
            entityId: session.id,
            ipAddress: session.ip,
          });
        }
        await this.sessionRepo.delete(session.id);
      };

      if (tenantContext) {
        await TenantContextService.run(tenantContext, recordAuditAndDelete);
      } else {
        await recordAuditAndDelete();
      }
    }
  }

  async switchCondominium(
    userId: string,
    newCondoId: string
  ): Promise<{ accessToken: string; activeCondominiumId: string }> {
    const user = await this.userRepo.findById(userId);
    if (!user) {
      throw new UnauthorizedException("Usuario no encontrado");
    }

    const condoAccess = await this.userRepo.getUserCondominiums(userId);
    const hasAccess =
      user.isSuperAdmin ||
      condoAccess.some((c) => c.condominiumId === newCondoId);

    if (!hasAccess) {
      throw new ForbiddenException(
        "No tiene permisos para acceder a este condominio"
      );
    }

    const userTenants = await this.userRepo.getUserTenantsAndRoles(userId);
    const tenantId =
      TenantContextService.getTenantId() || userTenants[0]?.tenantId || "";
    const tenantCtx = TenantContextService.get();
    const rolesList = userTenants.map((t) => t.roleCode);
    const roleIds = userTenants.map((t) => t.roleId).filter(Boolean);
    let permissionsList = await this.userRepo.getPermissionsForRoles(roleIds);
    if (
      permissionsList.length === 0 &&
      rolesList.length > 0 &&
      this.userRepo.getPermissionsForRoleCodes
    ) {
      permissionsList = await this.userRepo.getPermissionsForRoleCodes(
        rolesList
      );
    }

    const accessToken = await this.tokenService.signAccessToken({
      sub: user.id,
      tenantId,
      subdominio: tenantCtx?.subdominio,
      schemaName: tenantCtx?.schemaName,
      activeCondominiumId: newCondoId,
      email: user.email,
      isSuperAdmin: user.isSuperAdmin,
      roles: rolesList,
      permissions: permissionsList,
    });

    const audit = this.auditService;
    if (audit) {
      await audit.record({
        tenantId,
        condominiumId: newCondoId,
        userId: user.id,
        action: "auth_switch_condominium",
        entity: "Condominium",
        entityId: newCondoId,
        newValues: {
          newCondoId,
        },
      });
    }

    return {
      accessToken,
      activeCondominiumId: newCondoId,
    };
  }

  async forgotPassword(
    dto: ForgotPasswordRequest,
    ip?: string,
    userAgent?: string
  ): Promise<ForgotPasswordResponse> {
    const cleanEmail = dto.email.toLowerCase().trim();
    const user: any = await this.userRepo.findByEmail(cleanEmail);

    if (!user) {
      throw new BadRequestException(
        "No existe una cuenta registrada con este correo electrónico"
      );
    }

    if (user.status !== "active") {
      throw new ForbiddenException("La cuenta de usuario se encuentra inactiva");
    }

    const { code, hash } = this.tokenService.generatePasswordResetCode(8);
    const expiresInSeconds = 15 * 60; // 15 minutes
    const expiresAt = new Date(Date.now() + expiresInSeconds * 1000);

    await this.userRepo.createPasswordResetToken({
      userId: user.id,
      email: cleanEmail,
      codeHash: hash,
      expiresAt,
      ipAddress: ip,
      userAgent,
    });

    await this.emailService?.sendPasswordResetEmail({
      to: cleanEmail,
      fullName: user.fullName || "Usuario",
      code,
      expiresInMinutes: 15,
    });

    return {
      message:
        "Se ha enviado un código de recuperación de 8 caracteres a su correo electrónico.",
      email: cleanEmail,
      expiresAt: expiresAt.toISOString(),
      expiresInSeconds,
    };
  }

  async verifyResetCode(
    dto: VerifyResetCodeRequest
  ): Promise<VerifyResetCodeResponse> {
    const cleanEmail = dto.email.toLowerCase().trim();
    const token = await this.userRepo.findLatestActivePasswordResetToken(
      cleanEmail
    );

    if (!token) {
      throw new BadRequestException(
        "No hay un código de recuperación activo para este correo o ya fue utilizado. Solicite uno nuevo."
      );
    }

    const expiresAtDate = new Date(token.expiresAt);
    const now = new Date();
    if (expiresAtDate <= now) {
      await this.userRepo.markPasswordResetTokenUsed(token.id);
      throw new BadRequestException(
        "El código de recuperación ha expirado (validez máxima de 15 minutos). Por favor, solicite reenviar un nuevo código."
      );
    }

    const inputHash = this.tokenService.hashResetCode(dto.code);
    if (token.codeHash !== inputHash) {
      await this.userRepo.incrementPasswordResetAttempts(
        token.id,
        token.attempts || 0
      );
      throw new BadRequestException(
        "El código de recuperación de 8 caracteres es incorrecto."
      );
    }

    const remainingSeconds = Math.max(
      0,
      Math.floor((expiresAtDate.getTime() - now.getTime()) / 1000)
    );

    return {
      valid: true,
      expiresAt: expiresAtDate.toISOString(),
      remainingSeconds,
    };
  }

  async resetPassword(
    dto: ResetPasswordRequest,
    ip?: string
  ): Promise<ResetPasswordResponse> {
    const cleanEmail = dto.email.toLowerCase().trim();
    const user: any = await this.userRepo.findByEmail(cleanEmail);

    if (!user) {
      throw new BadRequestException(
        "No existe una cuenta registrada con este correo electrónico"
      );
    }

    const token = await this.userRepo.findLatestActivePasswordResetToken(
      cleanEmail
    );

    if (!token) {
      throw new BadRequestException(
        "No hay un código de recuperación activo o ya fue utilizado. Solicite uno nuevo."
      );
    }

    const expiresAtDate = new Date(token.expiresAt);
    if (expiresAtDate <= new Date()) {
      await this.userRepo.markPasswordResetTokenUsed(token.id);
      throw new BadRequestException(
        "El código de recuperación ha expirado (validez máxima de 15 minutos). Por favor, solicite reenviar un nuevo código."
      );
    }

    const inputHash = this.tokenService.hashResetCode(dto.code);
    if (token.codeHash !== inputHash) {
      await this.userRepo.incrementPasswordResetAttempts(
        token.id,
        token.attempts || 0
      );
      throw new BadRequestException(
        "El código de recuperación de 8 caracteres es incorrecto."
      );
    }

    const passwordHash = await this.passwordService.hash(dto.newPassword);
    await this.userRepo.updatePassword(user.id, passwordHash);
    await this.userRepo.markPasswordResetTokenUsed(token.id);
    await this.sessionRepo.deleteAllForUser(user.id);

    if (this.auditService) {
      try {
        const globalTenants =
          (await this.userRepo.getGlobalUserTenants?.(user.id)) || [];
        const tenantId = globalTenants[0]?.tenantId;
        if (tenantId) {
          const tenantContext =
            await this.authDbService?.resolveTenantById(tenantId);
          const recordAudit = async () => {
            await this.auditService?.record({
              tenantId,
              userId: user.id,
              action: "auth_password_reset",
              entity: "User",
              entityId: user.id,
              newValues: { email: cleanEmail },
              ipAddress: ip,
            });
          };
          if (tenantContext) {
            await TenantContextService.run(tenantContext, recordAudit);
          } else {
            await recordAudit();
          }
        }
      } catch {
        // Non-blocking audit logging
      }
    }

    return {
      message:
        "Su contraseña ha sido actualizada exitosamente. Ya puede iniciar sesión.",
    };
  }
}
