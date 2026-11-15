import {
  BadGatewayException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { usdVesExternalApiResponseSchema } from "@sgc/contracts";
import {
  CurrencyPair,
  ExchangeRateProvider,
  ExchangeRateQuote,
} from "../exchange-rate.interface";

const DEFAULT_USD_VES_API_URL = "http://86.48.21.164:5000/";
const DEFAULT_TIMEOUT_MS = 8000;

@Injectable()
export class UsdVesExchangeProvider implements ExchangeRateProvider {
  private readonly logger = new Logger(UsdVesExchangeProvider.name);
  readonly providerName = "usd-ves-external-api";
  readonly sourceLabel = "API USD/VES";

  private readonly endpointUrl: string;
  private readonly timeoutMs: number;

  constructor(private readonly configService: ConfigService) {
    this.endpointUrl = (
      this.configService.get<string>("EXCHANGE_RATE_USD_VES_URL") ||
      process.env.EXCHANGE_RATE_USD_VES_URL ||
      DEFAULT_USD_VES_API_URL
    ).trim();

    const rawTimeout = Number(
      this.configService.get<string>("EXCHANGE_RATE_TIMEOUT_MS") ||
        process.env.EXCHANGE_RATE_TIMEOUT_MS ||
        DEFAULT_TIMEOUT_MS
    );
    this.timeoutMs = Number.isFinite(rawTimeout) && rawTimeout > 0 ? rawTimeout : DEFAULT_TIMEOUT_MS;
  }

  supports(fromCurrency: string, toCurrency: string): boolean {
    const from = fromCurrency.trim().toUpperCase();
    const to = toCurrency.trim().toUpperCase();
    return (
      (from === "USD" && (to === "VES" || to === "BS")) ||
      ((from === "VES" || from === "BS") && to === "USD")
    );
  }

  getSupportedPairs(): CurrencyPair[] {
    return [
      { fromCurrency: "USD", toCurrency: "VES" },
      { fromCurrency: "VES", toCurrency: "USD" },
    ];
  }

  async fetchRate(fromCurrency: string, toCurrency: string): Promise<ExchangeRateQuote> {
    const normalizedFrom = this.normalizeCurrencyCode(fromCurrency);
    const normalizedTo = this.normalizeCurrencyCode(toCurrency);

    if (!this.supports(normalizedFrom, normalizedTo)) {
      throw new BadGatewayException({
        code: "EXCHANGE_PAIR_NOT_SUPPORTED",
        message: `El proveedor ${this.providerName} no soporta el par ${normalizedFrom}/${normalizedTo}`,
        details: { fromCurrency: normalizedFrom, toCurrency: normalizedTo },
      });
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeoutMs);

    let rawJson: unknown;
    try {
      const response = await fetch(this.endpointUrl, {
        method: "GET",
        headers: {
          Accept: "application/json",
        },
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new BadGatewayException({
          code: "EXCHANGE_API_HTTP_ERROR",
          message: `El servicio de tasa de cambio respondió con estado HTTP ${response.status}`,
          details: { status: response.status, endpoint: this.endpointUrl },
        });
      }

      rawJson = await response.json();
    } catch (err: any) {
      if (err instanceof BadGatewayException) {
        throw err;
      }

      const isTimeout = err?.name === "AbortError";
      this.logger.warn(
        `Error consultando API de cambio USD/VES (${this.endpointUrl}): ${err?.message || err}`
      );
      throw new ServiceUnavailableException({
        code: isTimeout ? "EXCHANGE_API_TIMEOUT" : "EXCHANGE_API_UNAVAILABLE",
        message: isTimeout
          ? "Tiempo de espera agotado al consultar el servicio de tasa de cambio USD/VES"
          : "No fue posible conectar con el servicio de tasa de cambio USD/VES",
        details: { reason: err?.message || "network_error" },
      });
    } finally {
      clearTimeout(timeoutId);
    }

    const parsed = usdVesExternalApiResponseSchema.safeParse(rawJson);
    if (!parsed.success || !parsed.data.success) {
      this.logger.warn(
        `Respuesta inválida del API USD/VES: ${JSON.stringify(rawJson)}`
      );
      throw new BadGatewayException({
        code: "EXCHANGE_API_INVALID_PAYLOAD",
        message: "El servicio de tasa de cambio retornó un formato inválido o no exitoso",
        details: parsed.success ? { success: parsed.data.success } : { issues: parsed.error.issues },
      });
    }

    const payload = parsed.data;
    const directUsdToVesRate = this.extractNumericRate(payload.valor_float, payload.dolar);

    if (!Number.isFinite(directUsdToVesRate) || directUsdToVesRate <= 0) {
      throw new BadGatewayException({
        code: "EXCHANGE_API_INVALID_RATE_VALUE",
        message: "El valor numérico de la tasa USD/VES recibida es inválido",
        details: { dolar: payload.dolar, valor_float: payload.valor_float },
      });
    }

    const isInverse = normalizedFrom === "VES" && normalizedTo === "USD";
    const finalRate = isInverse ? 1 / directUsdToVesRate : directUsdToVesRate;

    return {
      fromCurrency: normalizedFrom,
      toCurrency: normalizedTo,
      rate: Number(finalRate.toFixed(6)),
      rateFormatted: isInverse ? finalRate.toFixed(6) : directUsdToVesRate.toFixed(2),
      rawDisplay: payload.dolar,
      source: this.sourceLabel,
      provider: this.providerName,
      fetchedAt: new Date().toISOString(),
      isInverse,
      cached: false,
    };
  }

  private normalizeCurrencyCode(currency: string): string {
    const upper = currency.trim().toUpperCase();
    return upper === "BS" ? "VES" : upper;
  }

  private extractNumericRate(valorFloat?: number, dolarStr?: string): number {
    if (typeof valorFloat === "number" && Number.isFinite(valorFloat) && valorFloat > 0) {
      return valorFloat;
    }
    if (typeof dolarStr === "string") {
      // E.g. "889,57" or "1.234,56" -> normalize comma decimal separator
      const cleaned = dolarStr.includes(",")
        ? dolarStr.replace(/\./g, "").replace(",", ".")
        : dolarStr;
      const parsed = Number(cleaned);
      if (Number.isFinite(parsed) && parsed > 0) {
        return parsed;
      }
    }
    return NaN;
  }
}
