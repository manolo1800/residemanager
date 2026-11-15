import { Injectable, Logger } from "@nestjs/common";
import { AuditLogRepository } from "../../infrastructure/repositories/audit-log.repository";
import { AuditLogQuery } from "@sgc/contracts";

export interface RecordAuditParams {
  tenantId: string;
  condominiumId?: string | null;
  userId?: string | null;
  action: string;
  entity: string;
  entityId: string;
  oldValues?: Record<string, any> | null;
  newValues?: Record<string, any> | null;
  ipAddress?: string | null;
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(private readonly auditRepo: AuditLogRepository) {}

  /**
   * Sanitizes and masks sensitive PII information from JSON values (RF-M12-009)
   */
  maskPii(data: any): any {
    if (!data || typeof data !== "object") {
      return data;
    }

    if (Array.isArray(data)) {
      return data.map((item) => this.maskPii(item));
    }

    const masked: Record<string, any> = {};

    for (const [key, value] of Object.entries(data)) {
      const lowerKey = key.toLowerCase();

      // Redact passwords, secrets, tokens
      if (
        lowerKey.includes("password") ||
        lowerKey.includes("token") ||
        lowerKey.includes("secret") ||
        lowerKey.includes("authkey")
      ) {
        masked[key] = "[REDACTED]";
        continue;
      }

      // Mask document numbers / national ID
      if (
        (lowerKey.includes("document") ||
          lowerKey.includes("dni") ||
          lowerKey.includes("rif") ||
          lowerKey.includes("cedula") ||
          lowerKey.includes("passport")) &&
        typeof value === "string" &&
        value.length > 4
      ) {
        masked[key] = `${value.slice(0, 2)}****${value.slice(-3)}`;
        continue;
      }

      // Mask bank account numbers
      if (
        (lowerKey.includes("accountnumber") ||
          lowerKey.includes("bankaccount") ||
          lowerKey.includes("iban")) &&
        typeof value === "string" &&
        value.length > 4
      ) {
        masked[key] = `****${value.slice(-4)}`;
        continue;
      }

      // Mask phone numbers
      if (
        (lowerKey.includes("phone") ||
          lowerKey.includes("celular") ||
          lowerKey.includes("telefono")) &&
        typeof value === "string" &&
        value.length > 4
      ) {
        masked[key] = `***-***-${value.slice(-4)}`;
        continue;
      }

      // Recurse for nested objects
      if (typeof value === "object" && value !== null) {
        masked[key] = this.maskPii(value);
      } else {
        masked[key] = value;
      }
    }

    // Truncate payloads larger than 15KB to protect storage
    const serialized = JSON.stringify(masked);
    if (serialized.length > 15360) {
      return {
        _summary: "Payload exceeded 15KB limit and was truncated",
        _preview: serialized.slice(0, 500) + "...",
      };
    }

    return masked;
  }

  /**
   * Persists an audit entry with masked PII
   */
  async record(params: RecordAuditParams) {
    try {
      const maskedOld = params.oldValues ? this.maskPii(params.oldValues) : null;
      const maskedNew = params.newValues ? this.maskPii(params.newValues) : null;

      return await this.auditRepo.create({
        tenantId: params.tenantId,
        condominiumId: params.condominiumId || null,
        userId: params.userId || null,
        action: params.action,
        entity: params.entity,
        entityId: params.entityId,
        oldValues: maskedOld,
        newValues: maskedNew,
        ipAddress: params.ipAddress || null,
      });
    } catch (err: any) {
      this.logger.error(`Failed to record audit log: ${err.message}`, err.stack);
      // Audit recording should not block business flow unless critical
      return null;
    }
  }

  async findLogs(query: AuditLogQuery, tenantId: string) {
    return this.auditRepo.findAll(tenantId, query);
  }

  async getLogById(id: string, tenantId: string) {
    return this.auditRepo.findById(id, tenantId);
  }

  async getEntityHistory(entity: string, entityId: string, tenantId: string) {
    return this.auditRepo.findByEntity(entity, entityId, tenantId);
  }
}
