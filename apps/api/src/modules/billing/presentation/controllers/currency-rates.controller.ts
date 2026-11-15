import { Body, Controller, Get, Post, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import { BillingService } from "../../application/services/billing.service";
import { RequirePermission } from "../../../../common/decorators/permissions.decorator";
import {
  convertCurrencyQuerySchema,
  createCurrencyRateSchema,
  liveCurrencyRateQuerySchema,
  syncCurrencyRateSchema,
} from "@sgc/contracts";

@ApiTags("Billing - Currency Rates")
@ApiBearerAuth()
@Controller("v1/currency-rates")
export class CurrencyRatesController {
  constructor(private readonly billingService: BillingService) {}

  @Get()
  @RequirePermission("billing:rate.list")
  @ApiOperation({ summary: "List currency rates for a condominium" })
  async listCurrencyRates(@Query("condominiumId") condominiumId: string) {
    return this.billingService.listCurrencyRates(condominiumId);
  }

  @Get("providers")
  @RequirePermission("billing:rate.list")
  @ApiOperation({ summary: "List supported automatic exchange rate providers and pairs" })
  async listExchangeProviders() {
    return this.billingService.getSupportedExchangePairs();
  }

  @Get("live")
  @RequirePermission("billing:rate.list")
  @ApiOperation({ summary: "Fetch live exchange rate from external provider (e.g. USD/VES)" })
  async getLiveRate(@Query() query: Record<string, any>) {
    const validated = liveCurrencyRateQuerySchema.parse(query);
    return this.billingService.getLiveExchangeRate(validated);
  }

  @Get("convert")
  @RequirePermission("billing:rate.list")
  @ApiOperation({ summary: "Convert an amount between two currencies using live or stored rate" })
  async convertCurrency(@Query() query: Record<string, any>) {
    const validated = convertCurrencyQuerySchema.parse(query);
    return this.billingService.convertCurrencyAmount(validated);
  }

  @Post()
  @RequirePermission("billing:rate.create")
  @ApiOperation({ summary: "Register exchange rate manually" })
  @ApiResponse({ status: 201, description: "Currency rate registered" })
  async createCurrencyRate(@Body() body: unknown) {
    const validated = createCurrencyRateSchema.parse(body);
    return this.billingService.createCurrencyRate(validated);
  }

  @Post("sync")
  @RequirePermission("billing:rate.create")
  @ApiOperation({ summary: "Sync and persist exchange rate from external API provider" })
  @ApiResponse({ status: 201, description: "Currency rate synced and registered" })
  async syncCurrencyRate(@Body() body: unknown) {
    const validated = syncCurrencyRateSchema.parse(body);
    return this.billingService.syncCurrencyRateFromProvider(validated);
  }
}
