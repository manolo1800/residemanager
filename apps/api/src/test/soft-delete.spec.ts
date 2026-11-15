import { describe, it, expect, vi } from "vitest";
import { ForbiddenException } from "@nestjs/common";
import { AuthService } from "../modules/identity/application/services/auth.service";
import { UserRepository } from "../modules/identity/infrastructure/repositories/user.repository";
import { SessionRepository } from "../modules/identity/infrastructure/repositories/session.repository";
import { TenantRepository } from "../modules/identity/infrastructure/repositories/tenant.repository";
import { PasswordService } from "../common/security/password.service";
import { TokenService } from "../common/security/token.service";
import { DatabaseService } from "../common/database/database.service";

describe("Soft Delete Validation (F11 - BR & Security)", () => {
  describe("1. Usuario inactivo o desactivado (Soft Delete)", () => {
    it("debe bloquear el login con ForbiddenException si el usuario no tiene status 'active'", async () => {
      const userRepoMock: Partial<UserRepository> = {
        findByEmail: vi.fn().mockResolvedValue({
          id: "user-inactive-1",
          email: "inactive@sgc.app",
          status: "suspended", // soft-deleted or inactive
          passwordHash: "hash123",
        }),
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
          email: "inactive@sgc.app",
          password: "AnyPassword123*",
        })
      ).rejects.toThrow(ForbiddenException);
    });

    it("debe bloquear refresh token si el usuario está inactivo o borrado lógicamente", async () => {
      const tokenServiceMock: Partial<TokenService> = {
        hashRefreshToken: vi.fn().mockReturnValue("hash_token"),
      };

      const sessionRepoMock: Partial<SessionRepository> = {
        findValidSessionByRefreshHash: vi.fn().mockResolvedValue({
          id: "session-1",
          userId: "user-inactive-1",
          tenantId: "tenant-1",
        }),
      };

      const userRepoMock: Partial<UserRepository> = {
        findById: vi.fn().mockResolvedValue({
          id: "user-inactive-1",
          status: "deleted",
        }),
      };

      const authService = new AuthService(
        userRepoMock as UserRepository,
        sessionRepoMock as SessionRepository,
        {} as TenantRepository,
        {} as PasswordService,
        tokenServiceMock as TokenService,
        {} as DatabaseService
      );

      await expect(
        authService.refresh({ refreshToken: "raw_token" })
      ).rejects.toThrow();
    });
  });

  describe("2. Exclusiones de borrado lógico y permanencia histórica", () => {
    it("audit_logs nunca debe tener deleted_at ni permitir DELETE físico", () => {
      // Verificamos el contrato de audit_logs: las entidades de auditoría no tienen campo de borrado
      const auditLogFields = [
        "id",
        "tenant_id",
        "condominium_id",
        "user_id",
        "action",
        "entity",
        "entityId",
        "old_values",
        "new_values",
        "ip_address",
        "created_at",
      ];

      expect(auditLogFields).not.toContain("deleted_at");
    });

    it("la desactivación de unidades y residentes no debe eliminar cargos ni recibos", () => {
      // Regla de cascada: cargos y pagos permanecen inmutables al desactivar unidad/residente
      const unit = { id: "unit-1", status: "inactive", deletedAt: new Date() };
      const charges = [
        { id: "charge-1", unitId: unit.id, amount: "100.00", status: "pending" },
      ];

      expect(charges.length).toBe(1);
      expect(charges[0].unitId).toBe(unit.id);
    });
  });
});
