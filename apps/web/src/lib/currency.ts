export interface CondoCurrencyConfig {
  localCurrencyCode: string;
  localCurrencySymbol: string;
  foreignCurrencyCode: string | null;
  foreignCurrencySymbol: string | null;
  hasForeignCurrency: boolean;
  /** Exchange rate expressed as: 1 foreignCurrency = exchangeRate * localCurrency */
  exchangeRate: number;
}

export function normalizeCurrencyCode(code?: string | null): string {
  const clean = (code || "").trim().toUpperCase();
  if (clean === "BS" || clean === "BS.") return "VES";
  return clean;
}

export function getCurrencySymbol(code?: string | null): string {
  const c = normalizeCurrencyCode(code);
  if (c === "VES") return "Bs.";
  if (c === "EUR") return "€";
  if (c === "USD") return "$";
  if (c === "COP") return "COL$";
  if (c === "ARS") return "AR$";
  if (c === "MXN") return "MX$";
  if (c === "CLP") return "CLP$";
  if (c === "PEN") return "S/";
  if (c === "BRL") return "R$";
  if (c === "DOP") return "RD$";
  if (c === "CRC") return "₡";
  if (c === "GTQ") return "Q";
  if (c === "HNL") return "L";
  if (c === "NIO") return "C$";
  if (c === "PYG") return "₲";
  if (c === "UYU") return "$U";
  if (c === "BOB") return "Bs";
  return c ? `${c} ` : "$";
}

export function parseMoney(val: number | string | null | undefined): number {
  if (typeof val === "number") return Number.isFinite(val) ? val : 0;
  if (val == null || val === "") return 0;
  const parsed = parseFloat(String(val));
  return Number.isFinite(parsed) ? parsed : 0;
}

export function formatMoneyNumber(val: number | string | null | undefined): string {
  const num = parseMoney(val);
  return num.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function formatSignedCurrency(
  amount: number,
  symbol: string,
  opts?: { prefix?: string; code?: string | null; showCode?: boolean }
): string {
  const isNegative = amount < 0;
  const absFormatted = formatMoneyNumber(Math.abs(amount));
  const sign = isNegative ? "-" : opts?.prefix || "";
  const space = symbol.endsWith(" ") || symbol.endsWith(".") ? (symbol.endsWith(" ") ? "" : " ") : "";
  const suffix = opts?.showCode && opts?.code ? ` ${opts.code}` : "";
  return `${sign}${symbol}${space}${absFormatted}${suffix}`;
}

export function resolveCondoCurrencyConfig(
  condoDetails: any,
  exchangeRate?: number | null
): CondoCurrencyConfig {
  const localCurrencyCode =
    normalizeCurrencyCode(condoDetails?.baseCurrency || "VES") || "VES";
  const localCurrencySymbol = getCurrencySymbol(localCurrencyCode);

  const rawForeign = normalizeCurrencyCode(condoDetails?.foreignCurrency);
  const hasForeignCurrency = Boolean(
    condoDetails?.foreignCurrencyEnabled &&
      rawForeign &&
      rawForeign !== localCurrencyCode
  );

  const foreignCurrencyCode = hasForeignCurrency ? rawForeign : null;
  const foreignCurrencySymbol = foreignCurrencyCode
    ? getCurrencySymbol(foreignCurrencyCode)
    : null;

  const rateNum = Number(exchangeRate);
  const resolvedRate = Number.isFinite(rateNum) && rateNum > 0 ? rateNum : 1;

  return {
    localCurrencyCode,
    localCurrencySymbol,
    foreignCurrencyCode,
    foreignCurrencySymbol,
    hasForeignCurrency,
    exchangeRate: resolvedRate,
  };
}

export function convertCurrencyAmount(
  amount: number | string | null | undefined,
  sourceCurrency: string | null | undefined,
  config: CondoCurrencyConfig
): {
  local: number;
  foreign: number | null;
  sourceCode: string;
} {
  const num = parseMoney(amount);
  const src =
    normalizeCurrencyCode(sourceCurrency || config.localCurrencyCode) ||
    config.localCurrencyCode;

  if (!config.hasForeignCurrency || !config.foreignCurrencyCode) {
    return {
      local: num,
      foreign: null,
      sourceCode: src,
    };
  }

  const rate = config.exchangeRate > 0 ? config.exchangeRate : 1;

  if (src === config.localCurrencyCode) {
    return {
      local: num,
      foreign: rate > 0 ? num / rate : num,
      sourceCode: src,
    };
  }

  if (src === config.foreignCurrencyCode) {
    return {
      local: num * rate,
      foreign: num,
      sourceCode: src,
    };
  }

  // Fallback for another foreign currency code
  return {
    local: num * rate,
    foreign: num,
    sourceCode: src,
  };
}

export function formatDualCurrencyText(
  amount: number | string | null | undefined,
  sourceCurrency: string | null | undefined,
  config: CondoCurrencyConfig,
  opts?: {
    primary?: "local" | "foreign";
    prefix?: string;
    showCode?: boolean;
  }
): string {
  const converted = convertCurrencyAmount(amount, sourceCurrency, config);
  if (
    !config.hasForeignCurrency ||
    !config.foreignCurrencySymbol ||
    converted.foreign === null
  ) {
    const sym = sourceCurrency
      ? getCurrencySymbol(sourceCurrency)
      : config.localCurrencySymbol;
    const code = normalizeCurrencyCode(sourceCurrency) || config.localCurrencyCode;
    return formatSignedCurrency(converted.local, sym, {
      prefix: opts?.prefix,
      code,
      showCode: opts?.showCode,
    });
  }

  const isForeignPrimary = opts?.primary === "foreign";
  const primaryText = isForeignPrimary
    ? formatSignedCurrency(converted.foreign, config.foreignCurrencySymbol, {
        prefix: opts?.prefix,
        code: config.foreignCurrencyCode,
        showCode: opts?.showCode,
      })
    : formatSignedCurrency(converted.local, config.localCurrencySymbol, {
        prefix: opts?.prefix,
        code: config.localCurrencyCode,
        showCode: opts?.showCode,
      });

  const secondaryText = isForeignPrimary
    ? formatSignedCurrency(converted.local, config.localCurrencySymbol, {
        prefix: opts?.prefix,
        code: config.localCurrencyCode,
        showCode: opts?.showCode,
      })
    : formatSignedCurrency(converted.foreign, config.foreignCurrencySymbol, {
        prefix: opts?.prefix,
        code: config.foreignCurrencyCode,
        showCode: opts?.showCode,
      });

  return `${primaryText} (${secondaryText})`;
}
