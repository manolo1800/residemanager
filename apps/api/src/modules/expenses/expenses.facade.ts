import { Injectable } from "@nestjs/common";
import { ExpenseService } from "./application/services/expense.service";

@Injectable()
export class ExpensesFacade {
  constructor(private readonly expenseService: ExpenseService) {}

  async listCategories(condominiumId: string) {
    return this.expenseService.listCategories(condominiumId);
  }

  async listExpenses(condominiumId: string, filters?: any) {
    return this.expenseService.listExpenses(condominiumId, filters);
  }

  async listBudgets(condominiumId: string, period?: string) {
    return this.expenseService.listBudgets(condominiumId, period);
  }

  async listSupplierInvoices(condominiumId: string, filters?: { supplierId?: string; status?: string }) {
    return this.expenseService.listSupplierInvoices(condominiumId, filters);
  }

  async getCashFlowSummary(condominiumId: string, period?: string) {
    return this.expenseService.getCashFlowSummary(condominiumId, period);
  }
}
