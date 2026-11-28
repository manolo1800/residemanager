"use client";

import React, { useState } from "react";
import { CreditCard, CheckCircle2, AlertCircle, X } from "lucide-react";
import {
  CondoCurrencyConfig,
  formatDualCurrencyText,
} from "../../../lib/currency";
import { DualCurrencyAmount } from "./DualCurrencyAmount";

interface QuickPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  units: any[];
  currencySymbol?: string;
  currencyConfig?: CondoCurrencyConfig;
  currencyMode?: "local" | "foreign";
  onPaymentSuccess?: (msg: string) => void;
}

export function QuickPaymentModal({
  isOpen,
  onClose,
  units,
  currencySymbol = "$",
  currencyConfig,
  currencyMode = "local",
  onPaymentSuccess,
}: QuickPaymentModalProps) {
  const [unitId, setUnitId] = useState("");
  const [concept, setConcept] = useState("Cuota de Mantenimiento Ordinaria");
  const [amount, setAmount] = useState("0.00");
  const [paymentMethod, setPaymentMethod] = useState("transfer");
  const [reference, setReference] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        onClose();
        if (onPaymentSuccess) {
          const activeSourceCurr =
            currencyConfig?.hasForeignCurrency && currencyMode === "foreign"
              ? currencyConfig.foreignCurrencyCode
              : currencyConfig?.localCurrencyCode;
          const formatted = currencyConfig
            ? formatDualCurrencyText(amount, activeSourceCurr, currencyConfig, {
                primary: currencyMode,
              })
            : `${currencySymbol}${amount}`;
          onPaymentSuccess(`Pago de ${formatted} registrado con éxito.`);
        }
      }, 1200);
    }, 600);
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in">
      <div className="bg-white rounded-2xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-neutral-300 space-y-5 text-neutral-900">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-neutral-950 text-white flex items-center justify-center shadow-xs">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-mono uppercase tracking-widest text-neutral-500 block">
                ROOTFORM // CAJA
              </span>
              <h3 className="text-lg font-medium tracking-tight text-neutral-950">Registrar Pago</h3>
              <p className="text-xs text-neutral-500">Cobro de cuota o abono de propietario</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-neutral-400 hover:text-neutral-950 p-1 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {success ? (
          <div className="p-6 text-center space-y-2 bg-emerald-50 rounded-xl border border-emerald-200">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto animate-bounce" />
            <h4 className="font-semibold text-emerald-900 text-sm">¡Pago Registrado!</h4>
            <p className="text-xs text-emerald-700">El recibo de pago ha sido emitido con éxito.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-medium uppercase tracking-wider text-[11px] text-neutral-700 mb-1">
                Unidad Residencial / Propietario
              </label>
              <select
                required
                value={unitId}
                onChange={(e) => setUnitId(e.target.value)}
                className="w-full px-3 py-2.5 bg-white border border-neutral-300 focus:border-neutral-950 focus:outline-none focus:ring-1 focus:ring-neutral-950 rounded-xl text-neutral-900 font-medium"
              >
                <option value="">Selecciona una unidad...</option>
                {units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.code} {u.structureName ? `(${u.structureName})` : ""}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-medium uppercase tracking-wider text-[11px] text-neutral-700 mb-1">
                Concepto
              </label>
              <input
                type="text"
                required
                value={concept}
                onChange={(e) => setConcept(e.target.value)}
                className="w-full px-3 py-2.5 bg-white border border-neutral-300 focus:border-neutral-950 focus:outline-none focus:ring-1 focus:ring-neutral-950 rounded-xl text-neutral-900"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-medium uppercase tracking-wider text-[11px] text-neutral-700 mb-1">
                  Monto ({currencySymbol})
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full px-3 py-2.5 bg-white border border-neutral-300 focus:border-neutral-950 focus:outline-none focus:ring-1 focus:ring-neutral-950 rounded-xl text-neutral-900 font-semibold"
                />
                {currencyConfig?.hasForeignCurrency && Number(amount) > 0 && (
                  <div className="mt-1 text-[11px] font-mono text-neutral-500">
                    <DualCurrencyAmount
                      amount={amount}
                      sourceCurrency={
                        currencyMode === "foreign"
                          ? currencyConfig.foreignCurrencyCode
                          : currencyConfig.localCurrencyCode
                      }
                      config={currencyConfig}
                      primary={currencyMode}
                      layout="inline"
                      primaryClassName="text-neutral-700 font-semibold"
                      secondaryClassName="text-neutral-400"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block font-medium uppercase tracking-wider text-[11px] text-neutral-700 mb-1">
                  Método de Pago
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-3 py-2.5 bg-white border border-neutral-300 focus:border-neutral-950 focus:outline-none focus:ring-1 focus:ring-neutral-950 rounded-xl text-neutral-900 font-medium"
                >
                  <option value="transfer">Transferencia</option>
                  <option value="pago_movil">Pago Móvil / Zelle</option>
                  <option value="cash">Efectivo / Divisas</option>
                  <option value="card">Punto / Tarjeta</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block font-medium uppercase tracking-wider text-[11px] text-neutral-700 mb-1">
                N° de Referencia Bancaria (Opcional)
              </label>
              <input
                type="text"
                placeholder="ej: REF-984729"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                className="w-full px-3 py-2.5 bg-white border border-neutral-300 focus:border-neutral-950 focus:outline-none focus:ring-1 focus:ring-neutral-950 rounded-xl text-neutral-900 font-mono"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 border border-neutral-300 text-neutral-700 hover:bg-neutral-100 rounded-xl font-medium text-xs transition-colors"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2.5 bg-neutral-950 hover:bg-neutral-800 text-white font-semibold text-xs uppercase tracking-wider rounded-xl transition-colors shadow-sm disabled:opacity-50"
              >
                {loading ? "Registrando..." : "Confirmar Pago"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
