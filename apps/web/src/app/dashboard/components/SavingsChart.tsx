"use client";

import React from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  Tooltip,
} from "recharts";

interface SavingsChartProps {
  currencySymbol?: string;
  savedAmount?: number;
  goalAmount?: number;
  onManageGoals?: () => void;
}

const SAVINGS_TREND = [
  { step: "Ene", amount: 0 },
  { step: "Mar", amount: 0 },
  { step: "May", amount: 0 },
  { step: "Jul", amount: 0 },
  { step: "Sep", amount: 0 },
  { step: "Oct", amount: 0 },
];

export function SavingsChart({
  currencySymbol = "$",
  savedAmount = 0,
  goalAmount = 0,
  onManageGoals,
}: SavingsChartProps) {
  const goalFormatted =
    goalAmount >= 1000 ? `${goalAmount / 1000}k` : goalAmount.toLocaleString();
  const trendData = SAVINGS_TREND.map((item, idx) =>
    idx === SAVINGS_TREND.length - 1 ? { ...item, amount: savedAmount } : item
  );

  return (
    <article className="bg-white rounded-[20px] p-5 shadow-xs border border-neutral-200/80 flex flex-col justify-between h-full">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-[15px] font-semibold text-neutral-950">
          Progreso Fondo de Emergencia / Metas
        </h3>
        <button
          onClick={onManageGoals}
          className="text-xs text-neutral-500 hover:text-neutral-950 transition font-medium cursor-pointer"
        >
          Gestionar Metas
        </button>
      </div>

      <div className="mb-2">
        <div className="text-2xl font-semibold tracking-tight text-neutral-950">
          {currencySymbol}
          {savedAmount.toLocaleString()}{" "}
          <span className="text-sm text-neutral-400 font-normal">
            / {currencySymbol}
            {goalFormatted}
          </span>
        </div>
        <p className="text-xs text-neutral-500 mt-0.5">
          Fondo de reserva y contingencia acumulado
        </p>
      </div>

      <div className="w-full h-20 mt-2">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={trendData}
            margin={{ top: 5, right: 5, left: 5, bottom: 0 }}
          >
            <defs>
              <linearGradient id="savingsGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#111111" stopOpacity={0.12} />
                <stop offset="95%" stopColor="#111111" stopOpacity={0.0} />
              </linearGradient>
            </defs>
            <Tooltip
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const val = payload[0].value;
                  return (
                    <div className="bg-neutral-950 text-white text-[11px] px-2.5 py-1 rounded-md shadow-lg font-medium">
                      {currencySymbol}
                      {val?.toLocaleString()}
                    </div>
                  );
                }
                return null;
              }}
            />
            <Area
              type="monotone"
              dataKey="amount"
              stroke="#111111"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#savingsGrad)"
              dot={{ r: 3, fill: "#111111", strokeWidth: 0 }}
              activeDot={{ r: 4, fill: "#ffffff", stroke: "#111111", strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </article>
  );
}
