export interface CurrencyPair {
  fromCurrency: string;
  toCurrency: string;
}

export interface ExchangeRateQuote {
  fromCurrency: string;
  toCurrency: string;
  rate: number;
  rateFormatted: string;
  rawDisplay?: string;
  source: string;
  provider: string;
  fetchedAt: string;
  isInverse?: boolean;
  cached?: boolean;
}

export interface CurrencyConversionResult {
  amount: string;
  fromCurrency: string;
  toCurrency: string;
  convertedAmount: string;
  exchangeRate: string;
  source: string;
  provider: string;
  fetchedAt: string;
}

export interface ExchangeRateOptions {
  forceRefresh?: boolean;
}

export interface ConvertCurrencyOptions extends ExchangeRateOptions {
  decimals?: number;
}

/**
 * Strategy contract for external or internal currency exchange rate providers.
 * Implement this interface and register it in ExchangeRateService to support
 * additional currency pairs or external APIs.
 */
export interface ExchangeRateProvider {
  readonly providerName: string;
  readonly sourceLabel: string;
  supports(fromCurrency: string, toCurrency: string): boolean;
  getSupportedPairs(): CurrencyPair[];
  fetchRate(fromCurrency: string, toCurrency: string): Promise<ExchangeRateQuote>;
}
