import { Module } from "@nestjs/common";
import { ReportsController } from "./presentation/controllers/reports.controller";
import { ReportsService } from "./application/services/reports.service";
import { ExportGeneratorService } from "./application/services/export-generator.service";
import { ExportJobRepository } from "./infrastructure/repositories/export-job.repository";
import { ReportsFacade } from "./reports.facade";
import { BillingModule } from "../billing/billing.module";
import { PaymentsModule } from "../payments/payments.module";
import { ExpensesModule } from "../expenses/expenses.module";
import { BankReconciliationModule } from "../bank-reconciliation/bank-reconciliation.module";
import { CondominiumsModule } from "../condominiums/condominiums.module";

@Module({
  imports: [
    BillingModule,
    PaymentsModule,
    ExpensesModule,
    BankReconciliationModule,
    CondominiumsModule,
  ],
  controllers: [ReportsController],
  providers: [
    ReportsService,
    ExportGeneratorService,
    ExportJobRepository,
    ReportsFacade,
  ],
  exports: [ReportsFacade],
})
export class ReportsModule {}
