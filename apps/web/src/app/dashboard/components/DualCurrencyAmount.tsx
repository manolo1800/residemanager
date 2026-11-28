"use client";

import React from "react";
import {
  CondoCurrencyConfig,
  convertCurrencyAmount,
  formatSignedCurrency,
  getCurrencySymbol,
  normalizeCurrencyCode,
} from "../../../lib/currency";

export interface DualCurrencyAmountProps {
  amount: number | string | null | undefined;
  sourceCurrency?: string | null;
  config: CondoCurrencyConfig;
  primary?: "local" | "foreign";
  layout?: "stack" | "inline";
  prefix?: string;
  className?: string;
  primaryClassName?: string;
  secondaryClassName?: string;
  align?: "left" | "right" | "center";
  showCode?: boolean;
}

export function DualCurrencyAmount({
  amount,
  sourceCurrency,
  config,
  primary = "local",
  layout = "stack",
  prefix,
  className = "",
  primaryClassName = "",
  secondaryClassName = "text-[11px] font-mono text-neutral-400 font-normal",
  align = "left",
  showCode = false,
}: DualCurrencyAmountProps) {
  const converted = convertCurrencyAmount(amount, sourceCurrency, config);

  if (
    !config.hasForeignCurrency ||
    !config.foreignCurrencySymbol ||
    converted.foreign === null
  ) {
    const singleSymbol = sourceCurrency
      ? getCurrencySymbol(sourceCurrency)
      : config.localCurrencySymbol;
    const singleCode =
      normalizeCurrencyCode(sourceCurrency) || config.localCurrencyCode;
    return (
      <span className={`tabular-nums ${primaryClassName} ${className}`.trim()}>
        {formatSignedCurrency(converted.local, singleSymbol, {
          prefix,
          code: singleCode,
          showCode,
        })}
      </span>
    );
  }

  const isForeignPrimary = primary === "foreign";
  const primaryText = isForeignPrimary
    ? formatSignedCurrency(converted.foreign, config.foreignCurrencySymbol, {
        prefix,
        code: config.foreignCurrencyCode,
        showCode,
      })
    : formatSignedCurrency(converted.local, config.localCurrencySymbol, {
        prefix,
        code: config.localCurrencyCode,
        showCode,
      });

  const secondaryText = isForeignPrimary
    ? formatSignedCurrency(converted.local, config.localCurrencySymbol, {
        prefix,
        code: config.localCurrencyCode,
        showCode,
      })
    : formatSignedCurrency(converted.foreign, config.foreignCurrencySymbol, {
        prefix,
        code: config.foreignCurrencyCode,
        showCode,
      });

  if (layout === "inline") {
    return (
      <span className={`inline-flex items-baseline gap-1.5 flex-wrap tabular-nums ${className}`.trim()}>
        <span className={primaryClassName}>{primaryText}</span>
        <span className={`tabular-nums ${secondaryClassName}`}>({secondaryText})</span>
      </span>
    );
  }

  const alignClass =
    align === "right"
      ? "items-end text-right"
      : align === "center"
        ? "items-center text-center"
        : "items-start text-left";

  return (
    <span className={`inline-flex flex-col leading-tight tabular-nums ${alignClass} ${className}`.trim()}>
      <span className={primaryClassName}>{primaryText}</span>
      <span className={`mt-0.5 tabular-nums ${secondaryClassName}`}>{secondaryText}</span>
    </span>
  );
}
