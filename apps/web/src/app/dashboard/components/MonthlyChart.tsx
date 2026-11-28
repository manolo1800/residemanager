"use client";

import React, { useState } from "react";
import { Download } from "lucide-react";

interface MonthlyData {
  month: string;
  val: number; // percentage fill for bar track
  available: number;
  spent: number;
}

const MONTHS_DATA: MonthlyData[] = [
  { month: "Jan", val: 0, available: 0, spent: 0 },
  { month: "Feb", val: 0, available: 0, spent: 0 },
  { month: "Mar", val: 0, available: 0, spent: 0 },
  { month: "Apr", val: 0, available: 0, spent: 0 },
  { month: "May", val: 0, available: 0, spent: 0 },
  { month: "Jun", val: 0, available: 0, spent: 0 },
  { month: "Jul", val: 0, available: 0, spent: 0 },
  { month: "Aug", val: 0, available: 0, spent: 0 },
  { month: "Sep", val: 0, available: 0, spent: 0 },
  { month: "Oct", val: 0, available: 0, spent: 0 },
  { month: "Nov", val: 0, available: 0, spent: 0 },
  { month: "Dec", val: 0, available: 0, spent: 0 },
];

interface MonthlyChartProps {
  currencySymbol?: string;
  availableAmount?: number;
  spentAmount?: number;
  secondaryCurrencySymbol?: string;
  secondaryAvailableAmount?: number;
  secondarySpentAmount?: number;
  showSecondary?: boolean;
}

export function MonthlyChart({
  currencySymbol = "$",
  availableAmount = 0,
  spentAmount = 0,
  secondaryCurrencySymbol,
  secondaryAvailableAmount = 0,
  showSecondary = false,
}: MonthlyChartProps) {
  const currentMonthIdx = new Date().getMonth();
  const [activeIndex, setActiveIndex] = useState<number>(currentMonthIdx);
  const [period, setPeriod] = useState<"Yearly" | "Monthly">("Yearly");

  const totalMonthFlow = availableAmount + spentAmount;
  const activeValPct =
    totalMonthFlow > 0 ? Math.min(100, Math.round((spentAmount / totalMonthFlow) * 100)) : 0;

  const chartData = MONTHS_DATA.map((item, idx) =>
    idx === currentMonthIdx
      ? {
          ...item,
          available: availableAmount,
          spent: spentAmount,
          val: activeValPct,
        }
      : item
  );

  const currentAvailable = chartData[activeIndex]?.available ?? 0;

  return (
    <article className="bg-white rounded-[20px] p-5 border border-[#E8E4D9] shadow-[0px_2px_3px_-1px_rgba(0,0,0,0.06),0px_1px_0px_0px_rgba(25,28,33,0.02),0px_0px_0px_1px_rgba(25,28,33,0.04)] flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center justify-between">
          <h3 className="text-[15px] font-semibold text-neutral-950 m-0">
            Resumen mensual
          </h3>
          <div className="flex items-center gap-2">
            <button
              onClick={() =>
                setPeriod((p) => (p === "Yearly" ? "Monthly" : "Yearly"))
              }
              className="bg-neutral-100 hover:bg-neutral-200/80 border border-neutral-200 rounded-lg px-3 py-1.5 text-[11px] font-medium text-neutral-900 transition cursor-pointer flex items-center gap-1 select-none"
            >
              {period} ⌄
            </button>
            <button
              onClick={() => {
                const csvData =
                  "Mes,Disponible,Gastado,Porcentaje\n" +
                  chartData.map(
                    (d) => `${d.month},${d.available},${d.spent},${d.val}%`
                  ).join("\n");
                const blob = new Blob([csvData], { type: "text/csv" });
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = `resumen-mensual-${period.toLowerCase()}.csv`;
                a.click();
                window.URL.revokeObjectURL(url);
              }}
              title="Descargar reporte mensual"
              aria-label="Descargar"
              className="w-[30px] h-[30px] rounded-lg bg-neutral-100 hover:bg-neutral-200/80 border border-neutral-200 flex items-center justify-center text-neutral-900 transition cursor-pointer select-none"
            >
              <Download className="w-[14px] h-[14px]" />
            </button>
          </div>
        </div>

        <div className="mt-4">
          <div className="text-[26px] font-semibold tracking-tight text-neutral-950 leading-tight tabular-nums">
            {currencySymbol}
            {currentAvailable.toLocaleString(undefined, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}{" "}
            <small className="text-[11px] text-neutral-500 font-normal ml-1">
              disponible
            </small>
          </div>
          {showSecondary && secondaryCurrencySymbol && activeIndex === currentMonthIdx && (
            <div className="text-[11px] font-mono text-neutral-400 mt-0.5 tabular-nums">
              {secondaryCurrencySymbol}
              {secondaryAvailableAmount.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </div>
          )}
        </div>
      </div>

      {/* Modern Capsule Track Bars */}
      <div className="flex gap-2 sm:gap-2.5 h-[150px] mt-6 items-stretch">
        {chartData.map((item, index) => {
          const isSelected = index === activeIndex;
          return (
            <button
              key={item.month}
              type="button"
              onClick={() => setActiveIndex(index)}
              className="flex-1 flex flex-col items-center gap-2 min-w-0 border-0 bg-transparent p-0 cursor-pointer group focus:outline-none"
              title={`${item.month}: ${currencySymbol}${item.available.toLocaleString()} disponible (${item.val}% gastado)`}
              aria-label={item.month}
            >
              <div
                className={`flex-1 w-full max-w-[26px] bg-neutral-100 border border-neutral-200/60 rounded-[9px] flex items-end overflow-hidden transition-all duration-200 ${
                  isSelected ? "opacity-100 ring-2 ring-neutral-950/20" : "opacity-65 group-hover:opacity-90"
                }`}
              >
                <i
                  className={`block w-full rounded-[9px] transition-all duration-500 ${
                    isSelected ? "bg-neutral-950" : "bg-neutral-300"
                  }`}
                  style={{ height: `${item.val}%` }}
                />
              </div>
              <span
                className={`text-[9px] transition-colors leading-none ${
                  isSelected
                    ? "text-neutral-950 font-bold"
                    : "text-neutral-500 font-medium group-hover:text-neutral-900"
                }`}
              >
                {item.month}
              </span>
            </button>
          );
        })}
      </div>
    </article>
  );
}

