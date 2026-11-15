import { describe, it, expect, vi, beforeEach } from "vitest";
import { AuditService } from "./audit.service";
import { AuditLogRepository } from "../../infrastructure/repositories/audit-log.repository";

describe("AuditService (M12 - F11)", () => {
  let service: AuditService;
  let repoMock: Partial<AuditLogRepository>;

  beforeEach(() => {
    repoMock = {
      create: vi.fn().mockImplementation(async (data) => ({
        id: "log-123",
        createdAt: new Date(),
        ...data,
      })),
      findAll: vi.fn().mockResolvedValue({
        data: [],
        meta: { total: 0, page: 1, limit: 20, totalPages: 1 },
      }),
      findById: vi.fn().mockResolvedValue(null),
      findByEntity: vi.fn().mockResolvedValue([]),
    };

    service = new AuditService(repoMock as AuditLogRepository);
  });

  describe("1. PII Masking (RF-M12-009)", () => {
    it("debe redactar contraseñas, secretos y tokens", () => {
      const payload = {
        username: "admin",
        password: "SuperSecret123*",
        apiToken: "eyJhbGciOi...",
        clientSecret: "sec_9999",
      };

      const result = service.maskPii(payload);
      expect(result.username).toBe("admin");
      expect(result.password).toBe("[REDACTED]");
      expect(result.apiToken).toBe("[REDACTED]");
      expect(result.clientSecret).toBe("[REDACTED]");
    });

    it("debe enmascarar documentos de identidad / rif / cedula", () => {
      const payload = {
        documentNumber: "V-12345678",
        rif: "J-987654321",
        passport: "PASSPORT99",
      };

      const result = service.maskPii(payload);
      expect(result.documentNumber).toContain("****");
      expect(result.rif).toContain("****");
      expect(result.passport).toContain("****");
    });

    it("debe enmascarar números de cuenta bancaria e IBAN", () => {
      const payload = {
        accountNumber: "01020123456789012345",
        bankAccount: "ES9121000418450200051332",
      };

      const result = service.maskPii(payload);
      expect(result.accountNumber).toBe("****2345");
      expect(result.bankAccount).toBe("****1332");
    });

    it("debe enmascarar números telefónicos", () => {
      const payload = {
        phoneNumber: "+584141234567",
        telefono: "02129876543",
      };

      const result = service.maskPii(payload);
      expect(result.phoneNumber).toBe("***-***-4567");
      expect(result.telefono).toBe("***-***-6543");
    });

    it("debe aplicar enmascaramiento recursivo en objetos anidados", () => {
      const nested = {
        user: {
          name: "Carlos Perez",
          credentials: {
            password: "MyPassword",
            token: "tok_123",
          },
          details: {
            accountNumber: "1234567890",
          },
        },
      };

      const result = service.maskPii(nested);
      expect(result.user.name).toBe("Carlos Perez");
      expect(result.user.credentials.password).toBe("[REDACTED]");
      expect(result.user.credentials.token).toBe("[REDACTED]");
      expect(result.user.details.accountNumber).toBe("****7890");
    });

    it("debe truncar payloads que excedan 15KB", () => {
      const largeData: Record<string, string> = {};
      for (let i = 0; i < 500; i++) {
        largeData[`key_${i}`] = "x".repeat(100);
      }

      const result = service.maskPii(largeData);
      expect(result._summary).toContain("exceeded 15KB limit");
      expect(result._preview).toBeDefined();
    });
  });

  describe("2. Registro Append-Only e Inmutabilidad (RF-M12-001, 008)", () => {
    it("debe persistir registro de auditoría con valores enmascarados", async () => {
      const entry = await service.record({
        tenantId: "tenant-uuid-1",
        condominiumId: "condo-uuid-1",
        userId: "user-uuid-1",
        action: "create_payment",
        entity: "Payment",
        entityId: "pay-100",
        oldValues: null,
        newValues: {
          amount: 150,
          accountNumber: "0102000012345678",
          password: "must-be-redacted",
        },
        ipAddress: "192.168.1.1",
      });

      expect(repoMock.create).toHaveBeenCalledTimes(1);
      const callArg = (repoMock.create as any).mock.calls[0][0];
      expect(callArg.tenantId).toBe("tenant-uuid-1");
      expect(callArg.newValues.password).toBe("[REDACTED]");
      expect(callArg.newValues.accountNumber).toBe("****5678");
      expect(entry?.id).toBe("log-123");
    });
  });

  describe("3. Aislamiento Multi-Tenant (RF-M12-005, 006)", () => {
    it("debe filtrar consultas estrictamente por tenantId", async () => {
      await service.findLogs(
        { page: 1, limit: 10, entity: "Payment" },
        "tenant-strict-uuid"
      );

      expect(repoMock.findAll).toHaveBeenCalledWith("tenant-strict-uuid", {
        page: 1,
        limit: 10,
        entity: "Payment",
      });
    });

    it("debe delegar consulta por ID e historial por entidad con tenantId", async () => {
      await service.getLogById("log-999", "tenant-strict-uuid");
      expect(repoMock.findById).toHaveBeenCalledWith("log-999", "tenant-strict-uuid");

      await service.getEntityHistory("Payment", "pay-50", "tenant-strict-uuid");
      expect(repoMock.findByEntity).toHaveBeenCalledWith(
        "Payment",
        "pay-50",
        "tenant-strict-uuid"
      );
    });
  });
});
