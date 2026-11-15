import { Injectable } from "@nestjs/common";
import { BillingService } from "./application/services/billing.service";
import { FeePlanRepository } from "./infrastructure/repositories/fee-plan.repository";
import { UnitChargeRepository } from "./infrastructure/repositories/unit-charge.repository";
import { CurrencyRateRepository } from "./infrastructure/repositories/currency-rate.repository";

@Injectable()
export class BillingFacade {
  constructor(
    private readonly billingService: BillingService,
    private readonly feePlanRepo: FeePlanRepository,
    private readonly unitChargeRepo: UnitChargeRepository,
    private readonly currencyRateRepo: CurrencyRateRepository
  ) {}

  async getUnitStatement(unitId: string) {
    return this.billingService.getUnitStatement(unitId);
  }

  async listUnitCharges(condominiumId: string, unitId?: string) {
    return this.billingService.listUnitCharges(condominiumId, { unitId });
  }

  async getMorosityPanel(condominiumId: string, structureId?: string) {
    return this.billingService.getMorosityPanel(condominiumId, structureId);
  }

  async getLatestCurrencyRate(
    condominiumId: string,
    tenantId: string,
    fromCurrency: string,
    toCurrency: string
  ) {
    return this.currencyRateRepo.findLatest(
      condominiumId,
      tenantId,
      fromCurrency.toUpperCase(),
      toCurrency.toUpperCase()
    );
  }

  async getLiveExchangeRate(
    fromCurrency = "USD",
    toCurrency = "VES",
    condominiumId?: string,
    forceRefresh = false
  ) {
    return this.billingService.getLiveExchangeRate({
      fromCurrency,
      toCurrency,
      condominiumId,
      forceRefresh,
    });
  }

  async convertCurrencyAmount(
    amount: number | string,
    fromCurrency = "USD",
    toCurrency = "VES",
    condominiumId?: string,
    forceRefresh = false
  ) {
    return this.billingService.convertCurrencyAmount({
      amount: Number(amount),
      fromCurrency,
      toCurrency,
      condominiumId,
      forceRefresh,
    });
  }

  async syncCurrencyRateFromProvider(
    condominiumId: string,
    fromCurrency = "USD",
    toCurrency = "VES",
    effectiveDate?: string
  ) {
    return this.billingService.syncCurrencyRateFromProvider({
      condominiumId,
      fromCurrency,
      toCurrency,
      effectiveDate,
    });
  }
}
