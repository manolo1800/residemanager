"use client";

import React from "react";
import { Calendar, CheckCircle2, Clock } from "lucide-react";

interface BillItem {
  id: string;
  title: string;
  dueDate: string;
  status: "Planned" | "Pending" | "Urgent";
  amount: number;
  secondaryAmount?: number;
}

interface UpcomingBillsProps {
  currencySymbol?: string;
  secondaryCurrencySymbol?: string;
  showSecondary?: boolean;
  bills?: BillItem[];
  onViewCalendar?: () => void;
  onPayBill?: (bill: BillItem) => void;
}

const DEFAULT_BILLS: BillItem[] = [];

export function UpcomingBills({
  currencySymbol = "$",
  secondaryCurrencySymbol,
  showSecondary = false,
  bills = DEFAULT_BILLS,
  onViewCalendar,
  onPayBill,
}: UpcomingBillsProps) {
  return (
    <article className="bg-white rounded-[20px] p-5 border border-[#E8E4D9] shadow-[0px_2px_3px_-1px_rgba(0,0,0,0.06),0px_1px_0px_0px_rgba(25,28,33,0.02),0px_0px_0px_1px_rgba(25,28,33,0.04)] flex flex-col justify-between h-full">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-[15px] font-semibold text-neutral-950">
          Próximas Obligaciones / Facturas por Vencer
        </h3>
        <button
          onClick={onViewCalendar}
          className="text-xs text-neutral-500 hover:text-neutral-950 transition font-medium cursor-pointer"
        >
          Ver Calendario
        </button>
      </div>

      {bills.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center py-6 px-4 text-center bg-neutral-50/80 rounded-xl border border-dashed border-neutral-200">
          <div className="w-10 h-10 rounded-xl bg-white shadow-2xs border border-neutral-200 flex items-center justify-center text-neutral-500 mb-2">
            <Calendar className="w-4 h-4" />
          </div>
          <p className="text-xs font-semibold text-neutral-700">
            Sin obligaciones pendientes
          </p>
          <p className="text-[11px] text-neutral-400 mt-0.5 tabular-nums">
            Total por vencer: {currencySymbol}0.00
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {bills.slice(0, 3).map((bill) => (
            <div
              key={bill.id}
              className="flex items-center justify-between p-3.5 bg-neutral-50/80 hover:bg-neutral-100/70 transition rounded-xl border border-neutral-200/60"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-white shadow-2xs border border-neutral-200 flex items-center justify-center text-neutral-800 shrink-0">
                  <Calendar className="w-4 h-4 text-neutral-800" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-xs sm:text-sm font-semibold text-neutral-900 line-clamp-1">
                      {bill.title}
                    </h4>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${
                        bill.status === "Planned"
                          ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                          : "bg-amber-50 text-amber-800 border-amber-200"
                      }`}
                    >
                      {bill.status === "Planned" ? "Planificado" : "Pendiente"}
                    </span>
                  </div>
                  <p className="text-[11px] text-neutral-500 mt-0.5 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-neutral-400" />
                    {bill.dueDate}
                  </p>
                </div>
              </div>

              <div className="text-right pl-3 shrink-0 tabular-nums">
                <div className="text-sm sm:text-base font-semibold tracking-tight text-neutral-950">
                  {currencySymbol}
                  {bill.amount.toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </div>
                {showSecondary && secondaryCurrencySymbol && bill.secondaryAmount !== undefined && (
                  <div className="text-[11px] font-mono text-neutral-400">
                    {secondaryCurrencySymbol}
                    {bill.secondaryAmount.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </article>
  );
}
