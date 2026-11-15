import { Injectable } from "@nestjs/common";
import { ReportsService } from "./application/services/reports.service";

@Injectable()
export class ReportsFacade {
  constructor(private readonly reportsService: ReportsService) {}

  async getUnitStatement(condominiumId: string, unitId: string, tenantId: string) {
    return this.reportsService.getUnitStatement(condominiumId, unitId, tenantId);
  }

  async getMorosity(condominiumId: string, tenantId: string) {
    return this.reportsService.getMorosity(condominiumId, tenantId);
  }

  async getIncomeVsExpenses(condominiumId: string, tenantId: string) {
    return this.reportsService.getIncomeVsExpenses(condominiumId, tenantId);
  }

  async getBudgetVsReal(condominiumId: string, tenantId: string) {
    return this.reportsService.getBudgetVsReal(condominiumId, tenantId);
  }
}
