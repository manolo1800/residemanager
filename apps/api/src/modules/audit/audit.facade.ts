import { Injectable } from "@nestjs/common";
import { AuditService, RecordAuditParams } from "./application/services/audit.service";

@Injectable()
export class AuditFacade {
  constructor(private readonly auditService: AuditService) {}

  async record(params: RecordAuditParams) {
    return this.auditService.record(params);
  }
}
