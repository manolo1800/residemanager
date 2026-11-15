import { describe, it, expect, vi, beforeEach } from "vitest";
import { ExecutionContext, ForbiddenException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { PermissionsGuard } from "../common/guards/permissions.guard";
import { AuditService } from "../modules/audit/application/services/audit.service";

describe("Multi-Tenancy & Authorization Isolation (F11 - Security)", () => {
  let reflectorMock: Partial<Reflector>;
  let auditServiceMock: Partial<AuditService>;
  let guard: PermissionsGuard;

  beforeEach(() => {
    reflectorMock = {
      getAllAndOverride: vi.fn(),
    };
    auditServiceMock = {
      record: vi.fn().mockResolvedValue(null),
    };
    guard = new PermissionsGuard(
      reflectorMock as Reflector,
      auditServiceMock as AuditService
    );
  });

  const createMockContext = (user: any, url = "/api/v1/payments"): ExecutionContext => {
    const request = {
      user,
      url,
      method: "GET",
      ip: "127.0.0.1",
    };

    return {
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({
        getRequest: () => request,
      }),
    } as unknown as ExecutionContext;
  };

  it("debe permitir el acceso si el endpoint no requiere permisos específicos", () => {
    (reflectorMock.getAllAndOverride as any).mockReturnValue(undefined);

    const ctx = createMockContext({
      userId: "user-1",
      tenantId: "tenant-1",
      permissions: new Set(),
      isSuperAdmin: false,
    });

    expect(guard.canActivate(ctx)).toBe(true);
  });

  it("debe permitir acceso directo si el usuario es super_admin", () => {
    (reflectorMock.getAllAndOverride as any).mockReturnValue(["payments:payment.approve"]);

    const ctx = createMockContext({
      userId: "admin-1",
      tenantId: "tenant-1",
      permissions: new Set(),
      isSuperAdmin: true,
    });

    expect(guard.canActivate(ctx)).toBe(true);
    expect(auditServiceMock.record).not.toHaveBeenCalled();
  });

  it("debe permitir el acceso si el usuario posee los permisos requeridos", () => {
    (reflectorMock.getAllAndOverride as any).mockReturnValue(["payments:payment.approve"]);

    const ctx = createMockContext({
      userId: "user-1",
      tenantId: "tenant-1",
      permissions: new Set(["payments:payment.approve", "billing:fee.list"]),
      isSuperAdmin: false,
    });

    expect(guard.canActivate(ctx)).toBe(true);
  });

  it("debe rechazar con 403 Forbidden y registrar auditoría si faltan permisos", () => {
    (reflectorMock.getAllAndOverride as any).mockReturnValue(["payments:payment.approve"]);

    const ctx = createMockContext({
      userId: "resident-user-1",
      tenantId: "tenant-1",
      activeCondominiumId: "condo-1",
      roles: ["resident"],
      permissions: new Set(["payments:payment.create"]),
      isSuperAdmin: false,
    });

    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);

    // Valida que el intento 403 quedó registrado en auditoría (RF-M12-004)
    expect(auditServiceMock.record).toHaveBeenCalledWith(
      expect.objectContaining({
        tenantId: "tenant-1",
        condominiumId: "condo-1",
        userId: "resident-user-1",
        action: "forbidden_attempt_403",
        entity: "Security",
      })
    );
  });

  it("debe lanzar ForbiddenException si no hay contexto de usuario autenticado", () => {
    (reflectorMock.getAllAndOverride as any).mockReturnValue(["reports:morosity.read"]);

    const ctx = createMockContext(undefined);

    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });
});
