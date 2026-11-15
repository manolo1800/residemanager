import { Module, Global } from "@nestjs/common";
import { AuditController } from "./presentation/controllers/audit.controller";
import { AuditService } from "./application/services/audit.service";
import { AuditLogRepository } from "./infrastructure/repositories/audit-log.repository";
import { AuditFacade } from "./audit.facade";

@Global()
@Module({
  controllers: [AuditController],
  providers: [AuditService, AuditLogRepository, AuditFacade],
  exports: [AuditService, AuditLogRepository, AuditFacade],
})
export class AuditModule {}
