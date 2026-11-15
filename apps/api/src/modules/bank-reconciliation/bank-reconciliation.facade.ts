import { Injectable } from "@nestjs/common";
import { BankReconciliationService } from "./application/services/bank-reconciliation.service";

@Injectable()
export class BankReconciliationFacade {
  constructor(private readonly service: BankReconciliationService) {}

  async listAccounts(condominiumId: string) {
    return this.service.listAccounts(condominiumId);
  }

  async listMovements(condominiumId: string) {
    return this.service.listMovements(condominiumId);
  }

  async getOverview(condominiumId: string) {
    return this.service.getReconciliationOverview(condominiumId);
  }

  async listMatches(condominiumId: string) {
    return this.service.listMatches(condominiumId);
  }

  async listIssues(condominiumId: string) {
    return this.service.listIssues(condominiumId);
  }
}
