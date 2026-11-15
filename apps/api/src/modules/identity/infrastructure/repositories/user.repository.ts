import { Injectable, Optional } from "@nestjs/common";
import { DatabaseService } from "../../../../common/database/database.service";
import { AuthDbService } from "../../../../common/database/auth-db.service";
import {
  usuariosGlobales,
  usuariosTenants,
  auditLogins,
  authTenants,
  authPasswordResetTokens,
  users,
  userTenantRoles,
  userCondominiumAccess,
  roles,
  permissions,
  rolePermissions,
} from "@sgc/database";
import { eq, and, isNull, inArray, desc } from "drizzle-orm";

@Injectable()
export class UserRepository {
  constructor(
    private readonly dbService: DatabaseService,
    @Optional() private readonly authDbService?: AuthDbService
  ) {}

  async findByEmail(email: string) {
    const clean = email.toLowerCase().trim();
    if (this.authDbService?.db) {
      const results = await this.authDbService.db
        .select()
        .from(usuariosGlobales)
        .where(
          and(
            eq(usuariosGlobales.email, clean),
            isNull(usuariosGlobales.deletedAt)
          )
        );
      return results[0] || null;
    }

    const results = await this.dbService.db
      .select()
      .from(users)
      .where(and(eq(users.email, clean), isNull(users.deletedAt)));
    return results[0] || null;
  }

  async findById(id: string) {
    if (this.authDbService?.db) {
      const results = await this.authDbService.db
        .select()
        .from(usuariosGlobales)
        .where(
          and(eq(usuariosGlobales.id, id), isNull(usuariosGlobales.deletedAt))
        );
      return results[0] || null;
    }

    const results = await this.dbService.db
      .select()
      .from(users)
      .where(and(eq(users.id, id), isNull(users.deletedAt)));
    return results[0] || null;
  }

  async recordFailedAttempt(userId: string, currentAttempts: number) {
    if (!this.authDbService?.db) return;
    const nextAttempts = (currentAttempts || 0) + 1;
    const bloqueadoHasta =
      nextAttempts >= 5 ? new Date(Date.now() + 30 * 60 * 1000) : null;

    await this.authDbService.db
      .update(usuariosGlobales)
      .set({
        intentosFallidos: nextAttempts,
        bloqueadoHasta,
        updatedAt: new Date(),
      })
      .where(eq(usuariosGlobales.id, userId));
  }

  async resetFailedAttempts(userId: string) {
    if (!this.authDbService?.db) return;
    await this.authDbService.db
      .update(usuariosGlobales)
      .set({
        intentosFallidos: 0,
        bloqueadoHasta: null,
        updatedAt: new Date(),
      })
      .where(eq(usuariosGlobales.id, userId));
  }

  async updateLastLogin(userId: string, tenantId: string) {
    if (!this.authDbService?.db) return;
    await this.authDbService.db
      .update(usuariosTenants)
      .set({
        ultimoLogin: new Date(),
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(usuariosTenants.idUsuario, userId),
          eq(usuariosTenants.idTenant, tenantId)
        )
      );
  }

  async recordLoginAudit(params: {
    email: string;
    idUsuario?: string | null;
    idTenant?: string | null;
    exitoso: boolean;
    ipAddress?: string | null;
    userAgent?: string | null;
  }) {
    if (!this.authDbService?.db) return;
    await this.authDbService.db.insert(auditLogins).values({
      email: params.email,
      idUsuario: params.idUsuario || null,
      idTenant: params.idTenant || null,
      exitoso: params.exitoso,
      ipAddress: params.ipAddress || null,
      userAgent: params.userAgent || null,
    });
  }

  async getGlobalUserTenants(userId: string) {
    if (!this.authDbService?.db) return [];
    return this.authDbService.db
      .select({
        tenantId: usuariosTenants.idTenant,
        roleCode: usuariosTenants.rolAcceso,
        idUsuarioLocal: usuariosTenants.idUsuarioLocal,
        subdominio: authTenants.subdominio,
        schemaName: authTenants.schemaName,
        estadoTenant: authTenants.estado,
      })
      .from(usuariosTenants)
      .innerJoin(authTenants, eq(usuariosTenants.idTenant, authTenants.id))
      .where(
        and(
          eq(usuariosTenants.idUsuario, userId),
          eq(usuariosTenants.estaActivo, true),
          isNull(usuariosTenants.deletedAt),
          eq(authTenants.estado, "active"),
          isNull(authTenants.deletedAt)
        )
      );
  }

  async getUserTenantsAndRoles(userId: string) {
    try {
      const tenantRoles = await this.dbService.db
        .select({
          tenantId: userTenantRoles.tenantId,
          roleId: userTenantRoles.roleId,
          roleCode: roles.code,
        })
        .from(userTenantRoles)
        .innerJoin(roles, eq(userTenantRoles.roleId, roles.id))
        .where(
          and(
            eq(userTenantRoles.userId, userId),
            eq(userTenantRoles.status, "active"),
            isNull(userTenantRoles.deletedAt)
          )
        );

      if (tenantRoles.length > 0) {
        return tenantRoles;
      }
    } catch {
      // Fallback to global user_tenants if tenant schema isn't in context yet
    }

    if (this.authDbService?.db) {
      const globalLinks = await this.getGlobalUserTenants(userId);
      return globalLinks.map((g) => ({
        tenantId: g.tenantId,
        roleId: "",
        roleCode: g.roleCode,
      }));
    }

    return [];
  }

  async getUserCondominiums(userId: string) {
    const condoAccess = await this.dbService.db
      .select({
        condominiumId: userCondominiumAccess.condominiumId,
        roleId: userCondominiumAccess.roleId,
        roleCode: roles.code,
      })
      .from(userCondominiumAccess)
      .innerJoin(roles, eq(userCondominiumAccess.roleId, roles.id))
      .where(
        and(
          eq(userCondominiumAccess.userId, userId),
          eq(userCondominiumAccess.status, "active"),
          isNull(userCondominiumAccess.deletedAt)
        )
      );

    return condoAccess;
  }

  async getPermissionsForRoles(roleIds: string[]): Promise<string[]> {
    const validIds = roleIds.filter(Boolean);
    if (validIds.length === 0) return [];

    const perms = await this.dbService.db
      .select({
        module: permissions.module,
        action: permissions.action,
      })
      .from(rolePermissions)
      .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
      .where(inArray(rolePermissions.roleId, validIds));

    return Array.from(new Set(perms.map((p) => `${p.module}:${p.action}`)));
  }

  async getPermissionsForRoleCodes(roleCodes: string[]): Promise<string[]> {
    const validCodes = roleCodes.filter(Boolean);
    if (validCodes.length === 0) return [];

    const matchingRoles = await this.dbService.db
      .select({ id: roles.id })
      .from(roles)
      .where(inArray(roles.code, validCodes));

    return this.getPermissionsForRoles(matchingRoles.map((r) => r.id));
  }

  async createPasswordResetToken(params: {
    userId: string;
    email: string;
    codeHash: string;
    expiresAt: Date;
    ipAddress?: string | null;
    userAgent?: string | null;
  }) {
    const db = this.authDbService?.db || this.dbService.db;
    const cleanEmail = params.email.toLowerCase().trim();

    // Invalidate previous unused tokens for this user
    await db
      .update(authPasswordResetTokens)
      .set({ usedAt: new Date() })
      .where(
        and(
          eq(authPasswordResetTokens.userId, params.userId),
          isNull(authPasswordResetTokens.usedAt)
        )
      );

    const [created] = await db
      .insert(authPasswordResetTokens)
      .values({
        userId: params.userId,
        email: cleanEmail,
        codeHash: params.codeHash,
        expiresAt: params.expiresAt,
        ipAddress: params.ipAddress || null,
        userAgent: params.userAgent || null,
      })
      .returning();

    return created;
  }

  async findLatestActivePasswordResetToken(email: string) {
    const db = this.authDbService?.db || this.dbService.db;
    const cleanEmail = email.toLowerCase().trim();

    const results = await db
      .select()
      .from(authPasswordResetTokens)
      .where(
        and(
          eq(authPasswordResetTokens.email, cleanEmail),
          isNull(authPasswordResetTokens.usedAt)
        )
      )
      .orderBy(desc(authPasswordResetTokens.createdAt))
      .limit(1);

    return results[0] || null;
  }

  async incrementPasswordResetAttempts(tokenId: string, currentAttempts: number) {
    const db = this.authDbService?.db || this.dbService.db;
    const nextAttempts = (currentAttempts || 0) + 1;
    await db
      .update(authPasswordResetTokens)
      .set({
        attempts: nextAttempts,
        ...(nextAttempts >= 5 ? { usedAt: new Date() } : {}),
      })
      .where(eq(authPasswordResetTokens.id, tokenId));
  }

  async markPasswordResetTokenUsed(tokenId: string) {
    const db = this.authDbService?.db || this.dbService.db;
    await db
      .update(authPasswordResetTokens)
      .set({ usedAt: new Date() })
      .where(eq(authPasswordResetTokens.id, tokenId));
  }

  async updatePassword(userId: string, passwordHash: string) {
    if (this.authDbService?.db) {
      await this.authDbService.db
        .update(usuariosGlobales)
        .set({
          passwordHash,
          intentosFallidos: 0,
          bloqueadoHasta: null,
          updatedAt: new Date(),
        })
        .where(eq(usuariosGlobales.id, userId));
    }

    try {
      await this.dbService.db
        .update(users)
        .set({
          passwordHash,
          updatedAt: new Date(),
        })
        .where(eq(users.id, userId));
    } catch {
      // Trigger on auth.usuarios_globales already syncs to auth.users
    }
  }
}
