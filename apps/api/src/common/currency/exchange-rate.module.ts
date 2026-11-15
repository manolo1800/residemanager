import { Global, Module } from "@nestjs/common";
import { ExchangeRateService } from "./exchange-rate.service";
import { UsdVesExchangeProvider } from "./providers/usd-ves.exchange-provider";

@Global()
@Module({
  providers: [UsdVesExchangeProvider, ExchangeRateService],
  exports: [ExchangeRateService, UsdVesExchangeProvider],
})
export class ExchangeRateModule {}
