import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import {
  ConvertCurrencyOptions,
  CurrencyConversionResult,
  CurrencyPair,
  ExchangeRateOptions,
  ExchangeRateProvider,
  ExchangeRateQuote,
} from "./exchange-rate.interface";
import { UsdVesExchangeProvider } from "./providers/usd-ves.exchange-provider";

export const EXCHANGE_RATE_PROVIDERS = "EXCHANGE_RATE_PROVIDERS";
const DEFAULT_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

interface CachedQuoteEntry {
  quote: ExchangeRateQuote;
  expiresAt: number;
}

@Injectable()
export class ExchangeRateService {
  private readonly logger = new Logger(ExchangeRateService.name);
  private readonly providers: ExchangeRateProvider[] = [];
  private readonly cache = new Map<string, CachedQuoteEntry>();
  private readonly cacheTtlMs: number;

  constructor(
    private readonly usdVesProvider: UsdVesExchangeProvider,
    @Optional() private readonly configService?: ConfigService,
    @Optional()
    @Inject(EXCHANGE_RATE_PROVIDERS)
    additionalProviders?: ExchangeRateProvider[]
  ) {
    const rawTtl = Number(
      this.configService?.get<string>("EXCHANGE_RATE_CACHE_TTL_MS") ||
        process.env.EXCHANGE_RATE_CACHE_TTL_MS ||
        DEFAULT_CACHE_TTL_MS
    );
    this.cacheTtlMs =
      Number.isFinite(rawTtl) && rawTtl >= 0 ? rawTtl : DEFAULT_CACHE_TTL_MS;

    this.registerProvider(this.usdVesProvider);
    if (Array.isArray(additionalProviders)) {
      for (const provider of additionalProviders) {
        this.registerProvider(provider);
      }
    }
  }

  /**
   * Registers a new currency exchange rate provider at runtime or module init.
   * Newer providers registered for the same pair take precedence if registered first,
   * or replace an existing provider with the same providerName.
   */
  registerProvider(provider: ExchangeRateProvider): void {
    const existingIdx = this.providers.findIndex(
      (p) => p.providerName === provider.providerName
    );
    if (existingIdx >= 0) {
      this.providers[existingIdx] = provider;
    } else {
      this.providers.push(provider);
    }
  }

  /**
   * Lists all registered providers and their supported currency pairs.
   */
  getSupportedPairs(): Array<CurrencyPair & { provider: string; source: string }> {
    const pairs: Array<CurrencyPair & { provider: string; source: string }> = [];
    for (const provider of this.providers) {
      for (const pair of provider.getSupportedPairs()) {
        pairs.push({
          fromCurrency: pair.fromCurrency,
          toCurrency: pair.toCurrency,
          provider: provider.providerName,
          source: provider.sourceLabel,
        });
      }
    }
    return pairs;
  }

  /**
   * Finds the registered provider capable of resolving a given currency pair.
   */
  findProvider(
    fromCurrency: string,
    toCurrency: string
  ): ExchangeRateProvider | undefined {
    return this.providers.find((p) => p.supports(fromCurrency, toCurrency));
  }

  /**
   * Obtains the exchange rate quote for (fromCurrency -> toCurrency).
   * Uses in-memory TTL cache unless `forceRefresh: true` is passed.
   */
  async getQuote(
    fromCurrency: string,
    toCurrency: string,
    options?: ExchangeRateOptions
  ): Promise<ExchangeRateQuote> {
    const from = this.normalizeCurrency(fromCurrency);
    const to = this.normalizeCurrency(toCurrency);

    if (from === to) {
      return {
        fromCurrency: from,
        toCurrency: to,
        rate: 1,
        rateFormatted: "1.000000",
        rawDisplay: "1,00",
        source: "Misma Moneda",
        provider: "identity",
        fetchedAt: new Date().toISOString(),
        isInverse: false,
        cached: false,
      };
    }

    const cacheKey = `${from}:${to}`;
    const now = Date.now();
    const cachedEntry = this.cache.get(cacheKey);

    if (!options?.forceRefresh && cachedEntry && cachedEntry.expiresAt > now) {
      return {
        ...cachedEntry.quote,
        cached: true,
      };
    }

    const provider = this.findProvider(from, to);
    if (!provider) {
      throw new NotFoundException({
        code: "EXCHANGE_PROVIDER_NOT_FOUND",
        message: `No existe un proveedor de tipo de cambio configurado para el par ${from} -> ${to}`,
        details: {
          fromCurrency: from,
          toCurrency: to,
          supportedPairs: this.getSupportedPairs(),
        },
      });
    }

    try {
      const freshQuote = await provider.fetchRate(from, to);
      this.cache.set(cacheKey, {
        quote: freshQuote,
        expiresAt: now + this.cacheTtlMs,
      });
      return freshQuote;
    } catch (error) {
      if (!options?.forceRefresh && cachedEntry) {
        this.logger.warn(
          `Fallo al refrescar tasa ${from}->${to}; usando última cotización en caché (${cachedEntry.quote.fetchedAt})`
        );
        return {
          ...cachedEntry.quote,
          cached: true,
        };
      }
      throw error;
    }
  }

  /**
   * Converts an amount from `fromCurrency` to `toCurrency` using the active provider.
   */
  async convert(
    amount: number | string,
    fromCurrency: string,
    toCurrency: string,
    options?: ConvertCurrencyOptions
  ): Promise<CurrencyConversionResult> {
    const numericAmount = typeof amount === "number" ? amount : Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount < 0) {
      throw new BadRequestException({
        code: "EXCHANGE_INVALID_AMOUNT",
        message: "El monto a convertir debe ser un número válido mayor o igual a 0",
        details: { amount },
      });
    }

    const decimals = options?.decimals ?? 2;
    const quote = await this.getQuote(fromCurrency, toCurrency, {
      forceRefresh: options?.forceRefresh,
    });

    const converted = numericAmount * quote.rate;

    return {
      amount: numericAmount.toFixed(decimals),
      fromCurrency: quote.fromCurrency,
      toCurrency: quote.toCurrency,
      convertedAmount: converted.toFixed(decimals),
      exchangeRate: quote.rateFormatted,
      source: quote.source,
      provider: quote.provider,
      fetchedAt: quote.fetchedAt,
    };
  }

  /**
   * Clears the in-memory quote cache.
   */
  clearCache(): void {
    this.cache.clear();
  }

  private normalizeCurrency(currency: string): string {
    const code = (currency || "").trim().toUpperCase();
    if (!code) {
      throw new BadRequestException({
        code: "EXCHANGE_CURRENCY_REQUIRED",
        message: "El código de moneda es requerido",
      });
    }
    return code === "BS" ? "VES" : code;
  }
}
