"use client";

import React, { useState, useEffect } from "react";
import {
  Receipt,
  Plus,
  RefreshCw,
  Search,
  AlertCircle,
  CheckCircle2,
  Clock,
  Building2,
  DollarSign,
  TrendingDown,
  Layers,
  X,
  FileText,
  User,
  Phone,
  Mail,
  Percent,
  Pencil,
  Trash2,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { fetchApi } from "../../../lib/api";
import { resolveCondoCurrencyConfig } from "../../../lib/currency";
import { DualCurrencyAmount } from "./DualCurrencyAmount";
import { CURRENCY_REPERTOIRE } from "./SettingsView";

interface BillingViewProps {
  condoDetails: any;
  structures: any[];
  units: any[];
  currentUser: any;
  notify: (msg: string, isError?: boolean) => void;
  exchangeRate?: number;
  currencyMode?: "local" | "foreign";
}

export function BillingView({
  condoDetails,
  structures,
  units,
  currentUser,
  notify,
  exchangeRate = 1,
  currencyMode = "local",
}: BillingViewProps) {
  const [activeTab, setActiveTab] = useState<"plans" | "charges" | "morosity">("plans");
  const [plansDivision, setPlansDivision] = useState<"active" | "completed" | "cancelled">("active");

  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Data states
  const [feePlans, setFeePlans] = useState<any[]>([]);
  const [unitCharges, setUnitCharges] = useState<any[]>([]);
  const [morosityData, setMorosityData] = useState<any>(null);

  // Filters
  const currentMonthStr = new Date().toISOString().slice(0, 7); // 'YYYY-MM'
  const [selectedPeriod, setSelectedPeriod] = useState(currentMonthStr);
  const [chargesStatusFilter, setChargesStatusFilter] = useState("all");
  const [chargesSearch, setChargesSearch] = useState("");
  const [morosityStructureFilter, setMorosityStructureFilter] = useState("all");

  // Modals
  const [showNewPlanModal, setShowNewPlanModal] = useState(false);
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [selectedChargeIds, setSelectedChargeIds] = useState<string[]>([]);
  const [chargesToDelete, setChargesToDelete] = useState<{ ids: string[]; label: string } | null>(null);
  const [statementUnit, setStatementUnit] = useState<any | null>(null);
  const [unitStatementData, setUnitStatementData] = useState<any | null>(null);
  const [statementLoading, setStatementLoading] = useState(false);

  // Forms
  const [newPlanForm, setNewPlanForm] = useState({
    name: "",
    type: "ordinary",
    mode: "fixed",
    amount: "",
    currency: condoDetails?.baseCurrency || "USD",
    appliesTo: "all",
    structureId: "",
    unitId: "",
    taxApplies: true,
    startDate: new Date().toISOString().slice(0, 10),
    endDate: "",
    requiresMeeting: false,
    minuteId: "",
  });

  const [generateForm, setGenerateForm] = useState({
    period: currentMonthStr,
    dueDate: `${currentMonthStr}-15`,
  });

  const condoId = condoDetails?.id;
  const currencyConfig = React.useMemo(
    () => resolveCondoCurrencyConfig(condoDetails, exchangeRate),
    [condoDetails, exchangeRate]
  );
  const baseCurrency = currencyConfig.localCurrencyCode;
  const foreignCurrency = currencyConfig.foreignCurrencyCode;

  const availableCurrencies = React.useMemo(() => {
    const codes = [baseCurrency];
    if (foreignCurrency) {
      codes.push(foreignCurrency);
    }
    return codes.map((code, idx) => {
      const found = CURRENCY_REPERTOIRE.find((c) => c.code === code);
      const role = idx === 0 ? "Moneda Local" : "Moneda Extranjera";
      return {
        code,
        label: found
          ? `${found.flag} ${found.country} - ${found.currency} (${found.code}) · ${role}`
          : `🏳️ ${code} · ${role}`,
      };
    });
  }, [baseCurrency, foreignCurrency]);

  useEffect(() => {
    setNewPlanForm((prev) => {
      const validCodes = [baseCurrency, ...(foreignCurrency ? [foreignCurrency] : [])];
      if (!validCodes.includes(prev.currency)) {
        return { ...prev, currency: baseCurrency };
      }
      return prev;
    });
  }, [baseCurrency, foreignCurrency]);

  // Loaders
  const loadFeePlans = async () => {
    if (!condoId) return;
    try {
      const res = await fetchApi<any[]>(`/fee-plans?condominiumId=${condoId}`);
      setFeePlans(res || []);
    } catch (err: any) {
      notify(err.message || "Error al cargar planes de cuota", true);
    }
  };

  const loadUnitCharges = async () => {
    if (!condoId) return;
    try {
      const query = new URLSearchParams({ condominiumId: condoId });
      if (selectedPeriod) query.append("period", selectedPeriod);
      if (chargesStatusFilter !== "all") query.append("status", chargesStatusFilter);
      const res = await fetchApi<any[]>(`/unit-charges?${query.toString()}`);
      setUnitCharges(res || []);
      setSelectedChargeIds([]);
    } catch (err: any) {
      notify(err.message || "Error al cargar cargos del período", true);
    }
  };

  const loadMorosity = async () => {
    if (!condoId) return;
    try {
      const query = new URLSearchParams({ condominiumId: condoId });
      if (morosityStructureFilter !== "all") query.append("structureId", morosityStructureFilter);
      const res = await fetchApi<any>(`/billing/morosity?${query.toString()}`);
      setMorosityData(res);
    } catch (err: any) {
      notify(err.message || "Error al cargar panel de morosidad", true);
    }
  };

  useEffect(() => {
    if (condoId) {
      setLoading(true);
      Promise.all([loadFeePlans(), loadUnitCharges(), loadMorosity()]).finally(() => {
        setLoading(false);
      });
    }
  }, [condoId]);

  useEffect(() => {
    if (activeTab === "charges") {
      loadUnitCharges();
    } else if (activeTab === "morosity") {
      loadMorosity();
    }
  }, [selectedPeriod, chargesStatusFilter, morosityStructureFilter, activeTab]);

  const getDefaultPlanForm = () => ({
    name: "",
    type: "ordinary",
    mode: "fixed",
    amount: "",
    currency: condoDetails?.baseCurrency || "USD",
    appliesTo: "all",
    structureId: "",
    unitId: "",
    taxApplies: true,
    startDate: new Date().toISOString().slice(0, 10),
    endDate: "",
    requiresMeeting: false,
    minuteId: "",
  });

  const openCreatePlanModal = () => {
    setEditingPlanId(null);
    setNewPlanForm(getDefaultPlanForm());
    setShowNewPlanModal(true);
  };

  const openEditPlanModal = (plan: any) => {
    setEditingPlanId(plan.id);
    setNewPlanForm({
      name: plan.name || "",
      type: plan.type || "ordinary",
      mode: plan.mode || "fixed",
      amount: plan.amount != null ? String(plan.amount) : "",
      currency: plan.currency || condoDetails?.baseCurrency || "USD",
      appliesTo: plan.appliesTo || "all",
      structureId: plan.structureId || "",
      unitId: plan.unitId || "",
      taxApplies: plan.taxApplies !== false,
      startDate: plan.startDate || new Date().toISOString().slice(0, 10),
      endDate: plan.endDate || "",
      requiresMeeting: Boolean(plan.requiresMeeting),
      minuteId: plan.minuteId || "",
    });
    setShowNewPlanModal(true);
  };

  // Handle Create or Update Plan
  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlanForm.name.trim() || !newPlanForm.amount) {
      notify("Nombre y monto son obligatorios", true);
      return;
    }
    setActionLoading(true);
    try {
      const payload: any = {
        name: newPlanForm.name.trim(),
        type: newPlanForm.type,
        mode: newPlanForm.mode,
        amount: parseFloat(newPlanForm.amount),
        currency: newPlanForm.currency || condoDetails?.baseCurrency || "USD",
        appliesTo: newPlanForm.appliesTo,
        structureId: newPlanForm.appliesTo === "structure" ? newPlanForm.structureId : null,
        unitId: newPlanForm.appliesTo === "unit" ? newPlanForm.unitId : null,
        taxApplies: newPlanForm.taxApplies,
        startDate: newPlanForm.startDate,
        endDate: newPlanForm.endDate || null,
        requiresMeeting: newPlanForm.requiresMeeting,
        minuteId: newPlanForm.minuteId || null,
      };
      if (newPlanForm.appliesTo === "structure" && !newPlanForm.structureId) {
        throw new Error("Debe seleccionar una estructura");
      }
      if (newPlanForm.appliesTo === "unit" && !newPlanForm.unitId) {
        throw new Error("Debe seleccionar una unidad");
      }

      if (editingPlanId) {
        await fetchApi(`/fee-plans/${editingPlanId}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        notify("Plan de cuota actualizado exitosamente");
      } else {
        await fetchApi("/fee-plans", {
          method: "POST",
          body: JSON.stringify({
            ...payload,
            condominiumId: condoId,
          }),
        });
        notify("Plan de cuota creado exitosamente");
      }

      setShowNewPlanModal(false);
      setEditingPlanId(null);
      setNewPlanForm(getDefaultPlanForm());
      loadFeePlans();
    } catch (err: any) {
      notify(
        err.message ||
          (editingPlanId ? "Error al actualizar plan de cuota" : "Error al crear plan de cuota"),
        true
      );
    } finally {
      setActionLoading(false);
    }
  };

  // Handle Cancel Plan
  const handleCancelPlan = async (id: string, name: string) => {
    if (!confirm(`¿Está seguro de cancelar el plan de cuota "${name}"?`)) return;
    setActionLoading(true);
    try {
      await fetchApi(`/fee-plans/${id}`, { method: "DELETE" });
      notify("Plan de cuota cancelado");
      loadFeePlans();
    } catch (err: any) {
      notify(err.message || "Error al cancelar plan", true);
    } finally {
      setActionLoading(false);
    }
  };

  // Handle Generate Monthly Charges
  const handleGenerateCharges = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      const res = await fetchApi<any>("/unit-charges/generate", {
        method: "POST",
        body: JSON.stringify({
          condominiumId: condoId,
          period: generateForm.period,
          dueDate: generateForm.dueDate,
        }),
      });
      notify(
        `Cargos generados: ${res.generatedCount} nuevos (${res.skippedCount} omitidos por ya existir)`
      );
      setShowGenerateModal(false);
      setSelectedPeriod(generateForm.period);
      loadUnitCharges();
      loadMorosity();
    } catch (err: any) {
      notify(err.message || "Error al generar cargos", true);
    } finally {
      setActionLoading(false);
    }
  };

  // Handle Apply Mora
  const handleApplyMora = async () => {
    setActionLoading(true);
    try {
      await fetchApi(`/unit-charges/apply-mora?condominiumId=${condoId}`, {
        method: "POST",
      });
      notify("Auditoría de mora aplicada y actualizada");
      loadUnitCharges();
      loadMorosity();
    } catch (err: any) {
      notify(err.message || "Error al recalcular mora", true);
    } finally {
      setActionLoading(false);
    }
  };

  // Handle Soft Delete Charges
  const handleConfirmDeleteCharges = async () => {
    if (!chargesToDelete || chargesToDelete.ids.length === 0) return;
    setActionLoading(true);
    try {
      if (chargesToDelete.ids.length === 1) {
        await fetchApi(`/unit-charges/${chargesToDelete.ids[0]}`, {
          method: "DELETE",
        });
        notify("Cargo eliminado exitosamente");
      } else {
        const res = await fetchApi<any>("/unit-charges/bulk-delete", {
          method: "POST",
          body: JSON.stringify({ ids: chargesToDelete.ids }),
        });
        notify(`${res?.deletedCount ?? chargesToDelete.ids.length} cargos eliminados exitosamente`);
      }
      setChargesToDelete(null);
      setSelectedChargeIds([]);
      loadUnitCharges();
      loadMorosity();
    } catch (err: any) {
      notify(err.message || "Error al eliminar cargos", true);
    } finally {
      setActionLoading(false);
    }
  };

  const toggleSelectCharge = (id: string) => {
    setSelectedChargeIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // View Statement Modal
  const openUnitStatement = async (unitId: string, unitCode: string) => {
    setStatementUnit({ id: unitId, code: unitCode });
    setStatementLoading(true);
    try {
      const res = await fetchApi<any>(`/units/${unitId}/statement`);
      setUnitStatementData(res);
    } catch (err: any) {
      notify(err.message || "Error al cargar estado de cuenta", true);
    } finally {
      setStatementLoading(false);
    }
  };

  // Filtered unit charges
  const filteredCharges = unitCharges.filter((item) => {
    if (!chargesSearch) return true;
    const q = chargesSearch.toLowerCase();
    return (
      item.unitCode?.toLowerCase().includes(q) ||
      item.structureName?.toLowerCase().includes(q) ||
      item.feePlanName?.toLowerCase().includes(q)
    );
  });

  // Classify fee plans into 3 divisions: Activas, Culminadas (por rango de fechas), Canceladas
  const todayStr = new Date().toISOString().slice(0, 10);
  const { activeFeePlans, completedFeePlans, cancelledFeePlans } = React.useMemo(() => {
    const active: any[] = [];
    const completed: any[] = [];
    const cancelled: any[] = [];

    for (const item of feePlans) {
      const plan = item.feePlan;
      if (plan.status === "cancelled") {
        cancelled.push(item);
      } else if (plan.endDate && plan.endDate < todayStr) {
        completed.push(item);
      } else {
        active.push(item);
      }
    }

    return {
      activeFeePlans: active,
      completedFeePlans: completed,
      cancelledFeePlans: cancelled,
    };
  }, [feePlans, todayStr]);

  const displayedFeePlans =
    plansDivision === "active"
      ? activeFeePlans
      : plansDivision === "completed"
        ? completedFeePlans
        : cancelledFeePlans;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header Banner - Exact styling matching ResidentsOwnersView */}
      <div className="bg-[#0A0A0A] rounded-3xl p-6 md:p-8 text-white shadow-xl relative overflow-hidden border border-neutral-800">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-radial from-white/5 to-transparent pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
              Cobranza, Cuotas y Facturación
            </h1>
            <p className="text-neutral-300 text-sm max-w-2xl leading-relaxed">
              Configura planes de cuotas ordinarias y extraordinarias, emite recibos mensuales para las unidades
              y aplica mora automática sobre saldos vencidos.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => {
                loadFeePlans();
                loadUnitCharges();
                loadMorosity();
              }}
              disabled={loading}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-medium text-xs md:text-sm flex items-center gap-2 transition backdrop-blur-md border border-white/20 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
              <span>Actualizar</span>
            </button>

            {activeTab === "plans" && (
              <button
                onClick={openCreatePlanModal}
                className="px-4 py-2.5 rounded-xl bg-neutral-950 hover:bg-neutral-800 text-white font-medium text-xs md:text-sm flex items-center gap-2 transition shadow-lg shadow-sm cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Nueva Cuota</span>
              </button>
            )}

            {activeTab === "charges" && (
              <>
                <button
                  onClick={handleApplyMora}
                  disabled={actionLoading}
                  className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-amber-300 font-medium text-xs md:text-sm flex items-center gap-2 transition backdrop-blur-md border border-amber-400/30 cursor-pointer"
                  title="Auditar cargos vencidos y aplicar mora según reglas del condominio"
                >
                  <Percent className="w-4 h-4" />
                  <span>Recalcular Mora</span>
                </button>
                <button
                  onClick={() => setShowGenerateModal(true)}
                  className="px-4 py-2.5 rounded-xl bg-neutral-950 hover:bg-neutral-800 text-white font-medium text-xs md:text-sm flex items-center gap-2 transition shadow-lg shadow-sm cursor-pointer"
                >
                  <Receipt className="w-4 h-4" />
                  <span>Emitir Cargos</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Navigation Sub-Tabs - Exact pill style matching SettingsView & ResidentsOwnersView */}
      <div className="bg-white rounded-2xl p-2 shadow-xs border border-neutral-200/80 flex flex-wrap gap-2 text-xs font-semibold">
        <button
          onClick={() => setActiveTab("plans")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition cursor-pointer ${activeTab === "plans"
              ? "bg-neutral-950 text-white shadow-sm"
              : "text-neutral-600 hover:bg-neutral-100"
            }`}
        >
          <Layers className="w-4 h-4" />
          <span>Planes de Cuota ({feePlans.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("charges")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition cursor-pointer ${activeTab === "charges"
              ? "bg-neutral-950 text-white shadow-sm"
              : "text-neutral-600 hover:bg-neutral-100"
            }`}
        >
          <Receipt className="w-4 h-4" />
          <span>Emisión y Cargos Mensuales</span>
        </button>

        <button
          onClick={() => setActiveTab("morosity")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition cursor-pointer relative ${activeTab === "morosity"
              ? "bg-neutral-950 text-white shadow-sm"
              : "text-neutral-600 hover:bg-neutral-100"
            }`}
        >
          <TrendingDown className="w-4 h-4" />
          <span>Panel de Morosidad</span>
          {morosityData?.totalDebtorUnits > 0 && (
            <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-rose-500 text-white ml-1">
              {morosityData.totalDebtorUnits}
            </span>
          )}
        </button>
      </div>

      {/* TAB 1: FEE PLANS */}
      {activeTab === "plans" && (
        <div className="space-y-4">
          {/* Info callout matching SettingsView */}
          <div className="bg-neutral-50 border border-neutral-200/80 p-4 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-neutral-600">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-semibold text-neutral-800">
                Modo de cuota ordinaria:
              </span>
              <span className="capitalize font-mono px-2 py-0.5 rounded bg-neutral-200 text-neutral-800 font-bold">
                {condoDetails?.ordinaryFeeMode || "Fija"}
              </span>
              <span className="text-neutral-300">|</span>
              <span className="font-semibold text-neutral-800">Impuestos:</span>
              <span className="text-neutral-700">
                {condoDetails?.taxExempt
                  ? "Exento de impuestos"
                  : `${condoDetails?.taxRate || 0}% (${condoDetails?.taxIncludedInFee ? "Incluido en cuota" : "Agregado"})`}
              </span>
            </div>
            <div className="text-neutral-500 font-medium">
              Mora: {condoDetails?.moraType === "percentage" ? `${condoDetails?.moraValue || 0}%` : `${condoDetails?.moraValue || 0} fijo`}
            </div>
          </div>

          {/* 3 Divisions Selector: Activas, Culminadas (rango de fechas), Canceladas */}
          <div className="bg-white rounded-2xl p-2 shadow-xs border border-neutral-200/80 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5 text-xs font-semibold">
              <button
                onClick={() => setPlansDivision("active")}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl transition cursor-pointer ${
                  plansDivision === "active"
                    ? "bg-emerald-600 text-white shadow-xs"
                    : "text-neutral-600 hover:bg-neutral-100"
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Activas</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    plansDivision === "active"
                      ? "bg-white/20 text-white"
                      : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  }`}
                >
                  {activeFeePlans.length}
                </span>
              </button>

              <button
                onClick={() => setPlansDivision("completed")}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl transition cursor-pointer ${
                  plansDivision === "completed"
                    ? "bg-amber-600 text-white shadow-xs"
                    : "text-neutral-600 hover:bg-neutral-100"
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Culminadas</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    plansDivision === "completed"
                      ? "bg-white/20 text-white"
                      : "bg-amber-50 text-amber-700 border border-amber-200"
                  }`}
                >
                  {completedFeePlans.length}
                </span>
              </button>

              <button
                onClick={() => setPlansDivision("cancelled")}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl transition cursor-pointer ${
                  plansDivision === "cancelled"
                    ? "bg-neutral-800 text-white shadow-xs"
                    : "text-neutral-600 hover:bg-neutral-100"
                }`}
              >
                <X className="w-3.5 h-3.5" />
                <span>Canceladas</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    plansDivision === "cancelled"
                      ? "bg-white/20 text-white"
                      : "bg-neutral-100 text-neutral-600 border border-neutral-200"
                  }`}
                >
                  {cancelledFeePlans.length}
                </span>
              </button>
            </div>

            <span className="text-[11px] text-neutral-400 px-2 hidden sm:inline">
              {plansDivision === "active" && "Cuotas vigentes para emisión mensual"}
              {plansDivision === "completed" && "Cuotas cuyo rango de fechas ya culminó"}
              {plansDivision === "cancelled" && "Cuotas anuladas manualmente"}
            </span>
          </div>

          {displayedFeePlans.length === 0 ? (
            <div className="bg-white rounded-3xl p-10 text-center border border-neutral-200/80 space-y-4 max-w-xl mx-auto shadow-xs">
              <div className="w-16 h-16 rounded-2xl bg-neutral-100 text-neutral-950 flex items-center justify-center mx-auto border border-neutral-200">
                <Receipt className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-neutral-800">
                  {plansDivision === "active"
                    ? "No hay planes de cuota activos"
                    : plansDivision === "completed"
                      ? "No hay planes de cuota culminados"
                      : "No hay planes de cuota cancelados"}
                </h3>
                <p className="text-xs text-neutral-500 leading-relaxed">
                  {plansDivision === "active"
                    ? "Crea una cuota ordinaria de mantenimiento o cuotas extraordinarias para comenzar a emitir cargos mensuales a las unidades residenciales."
                    : plansDivision === "completed"
                      ? "Aquí se mostrarán automáticamente los planes de cuota con fecha fin cuyo período de vigencia haya culminado."
                      : "Aquí se listan los planes de cuota que han sido cancelados o dados de baja."}
                </p>
              </div>
              {plansDivision === "active" && (
                <button
                  onClick={openCreatePlanModal}
                  className="px-4 py-2.5 rounded-xl bg-neutral-950 hover:bg-[#334155] text-white font-semibold text-xs transition cursor-pointer"
                >
                  + Crear Nueva Cuota
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {displayedFeePlans.map((item) => {
                const plan = item.feePlan;
                const isCancelled = plan.status === "cancelled";
                const isCompleted = !isCancelled && Boolean(plan.endDate) && plan.endDate < todayStr;
                return (
                  <div
                    key={plan.id}
                    className={`bg-white rounded-3xl p-6 border shadow-xs space-y-4 transition ${
                      isCancelled
                        ? "border-neutral-200 opacity-60 bg-neutral-50/50"
                        : isCompleted
                          ? "border-amber-200/80 bg-amber-50/10 hover:border-amber-300"
                          : "border-neutral-200/80 hover:border-neutral-300"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wider mb-1.5 border ${
                            plan.type === "ordinary"
                              ? "bg-neutral-100 text-neutral-700 border-neutral-200"
                              : "bg-neutral-100 text-neutral-950 border-neutral-300"
                          }`}
                        >
                          {plan.type === "ordinary" ? "Ordinaria" : "Extraordinaria"}
                        </span>
                        <h3 className="font-bold text-neutral-900 text-base">{plan.name}</h3>
                      </div>
                      <span
                        className={`text-[11px] px-2.5 py-0.5 rounded-full font-semibold border ${
                          isCancelled
                            ? "bg-neutral-100 text-neutral-500 border-neutral-200"
                            : isCompleted
                              ? "bg-amber-50 text-amber-700 border-amber-200"
                              : "bg-emerald-50 text-emerald-700 border-emerald-200"
                        }`}
                      >
                        {isCancelled ? "Cancelada" : isCompleted ? "Culminada" : "Activa"}
                      </span>
                    </div>

                    <div className="flex items-baseline gap-2 py-1">
                      <DualCurrencyAmount
                        amount={plan.amount}
                        sourceCurrency={plan.currency}
                        config={currencyConfig}
                        primary={currencyMode}
                        primaryClassName="text-3xl font-black text-neutral-900 font-mono tracking-tight"
                        secondaryClassName="text-xs font-mono text-neutral-500 font-semibold"
                      />
                      <span className="text-xs text-neutral-500 font-medium">/ mes</span>
                    </div>

                    <div className="space-y-2 text-xs text-neutral-600 border-t border-neutral-100 pt-3.5">
                      <div className="flex justify-between">
                        <span className="text-neutral-500">Alcance:</span>
                        <span className="font-semibold text-neutral-800">
                          {plan.appliesTo === "all"
                            ? "Todas las unidades"
                            : plan.appliesTo === "structure"
                              ? `Estructura: ${item.structureName || "Específica"}`
                              : `Unidad: ${item.unitCode || "Específica"}`}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-neutral-500">Impuestos:</span>
                        <span className="font-semibold text-neutral-800">
                          {plan.taxApplies ? "Aplica IVA" : "Exento"}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-neutral-500">Vigencia desde:</span>
                        <span className="font-semibold text-neutral-800 font-mono">{plan.startDate}</span>
                      </div>
                      {plan.endDate && (
                        <div className="flex justify-between">
                          <span className="text-neutral-500">Vigencia hasta:</span>
                          <span className="font-semibold text-neutral-800 font-mono">{plan.endDate}</span>
                        </div>
                      )}
                      {plan.requiresMeeting && (
                        <div className="flex justify-between text-neutral-950 font-medium">
                          <span>Aprobada en asamblea:</span>
                          <span className="font-bold">Sí (Con Acta)</span>
                        </div>
                      )}
                    </div>

                    {!isCancelled && (
                      <div className="pt-2 border-t border-neutral-100 flex items-center justify-between gap-2">
                        <button
                          onClick={() => openEditPlanModal(plan)}
                          className="inline-flex items-center gap-1.5 text-xs text-neutral-700 hover:text-neutral-950 font-semibold cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Editar Cuota</span>
                        </button>
                        <button
                          onClick={() => handleCancelPlan(plan.id, plan.name)}
                          className="text-xs text-rose-600 hover:text-rose-700 font-semibold cursor-pointer"
                        >
                          Cancelar Cuota
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: CHARGES & MONTHLY EMISSION */}
      {activeTab === "charges" && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="bg-white rounded-2xl p-4 shadow-xs border border-neutral-200/80 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
              <div>
                <label className="block text-[11px] font-bold text-neutral-500 uppercase tracking-wider mb-1">
                  Período:
                </label>
                <input
                  type="month"
                  value={selectedPeriod}
                  onChange={(e) => setSelectedPeriod(e.target.value)}
                  className="px-3.5 py-2 rounded-xl border border-neutral-200 bg-neutral-50 text-neutral-900 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-neutral-500 uppercase tracking-wider mb-1">
                  Estado:
                </label>
                <select
                  value={chargesStatusFilter}
                  onChange={(e) => setChargesStatusFilter(e.target.value)}
                  className="px-3.5 py-2 rounded-xl border border-neutral-200 bg-neutral-50 text-neutral-900 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950"
                >
                  <option value="all">Todos los estados</option>
                  <option value="pending">Pendientes</option>
                  <option value="overdue">Vencidos (Con Mora)</option>
                  <option value="paid">Pagados</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto justify-end">
              {filteredCharges.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    if (selectedChargeIds.length > 0) {
                      setChargesToDelete({
                        ids: selectedChargeIds,
                        label: `${selectedChargeIds.length} cargo(s) seleccionado(s)`,
                      });
                    } else {
                      const allIds = filteredCharges.map((item) => item.charge.id);
                      setChargesToDelete({
                        ids: allIds,
                        label: `los ${allIds.length} cargos listados del período ${selectedPeriod}`,
                      });
                    }
                  }}
                  className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>
                    {selectedChargeIds.length > 0
                      ? `Eliminar Seleccionados (${selectedChargeIds.length})`
                      : `Eliminar Cargos (${filteredCharges.length})`}
                  </span>
                </button>
              )}

              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                <input
                  type="text"
                  placeholder="Buscar por unidad o torre..."
                  value={chargesSearch}
                  onChange={(e) => setChargesSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950 transition"
                />
              </div>
            </div>
          </div>

          {/* Charges Table */}
          {filteredCharges.length === 0 ? (
            <div className="bg-white rounded-3xl p-10 text-center border border-neutral-200/80 space-y-4 max-w-xl mx-auto shadow-xs">
              <div className="w-16 h-16 rounded-2xl bg-neutral-100 text-neutral-950 flex items-center justify-center mx-auto border border-neutral-200">
                <Receipt className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-neutral-800">
                  No hay cargos emitidos para {selectedPeriod}
                </h3>
                <p className="text-xs text-neutral-500 leading-relaxed">
                  Haz clic en "Emitir Cargos" para generar los recibos y cuotas mensuales para todas las unidades activas.
                </p>
              </div>
              <button
                onClick={() => setShowGenerateModal(true)}
                className="px-4 py-2.5 rounded-xl bg-neutral-950 hover:bg-[#334155] text-white font-semibold text-xs transition cursor-pointer"
              >
                ⚡ Emitir Cargos Ahora
              </button>
            </div>
          ) : (
            <div className="bg-white rounded-2xl shadow-xs border border-neutral-200/80 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm text-neutral-600">
                  <thead className="bg-neutral-50/80 text-neutral-500 font-semibold border-b border-neutral-200 text-xs">
                    <tr>
                      <th className="pl-5 pr-2 py-3.5 w-10">
                        <input
                          type="checkbox"
                          checked={
                            filteredCharges.length > 0 &&
                            filteredCharges.every((item) => selectedChargeIds.includes(item.charge.id))
                          }
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedChargeIds(filteredCharges.map((item) => item.charge.id));
                            } else {
                              setSelectedChargeIds([]);
                            }
                          }}
                          className="rounded border-neutral-300 text-neutral-950 focus:ring-neutral-950 w-4 h-4 cursor-pointer"
                          title="Seleccionar todos los cargos visibles"
                        />
                      </th>
                      <th className="px-4 py-3.5">Unidad / Estructura</th>
                      <th className="px-5 py-3.5">Concepto</th>
                      <th className="px-5 py-3.5 font-mono">Base</th>
                      <th className="px-5 py-3.5 font-mono">IVA</th>
                      <th className="px-5 py-3.5 font-mono">Mora</th>
                      <th className="px-5 py-3.5 font-mono font-bold text-neutral-900">Total</th>
                      <th className="px-5 py-3.5">Vencimiento</th>
                      <th className="px-5 py-3.5 text-center">Estado</th>
                      <th className="px-5 py-3.5 text-right">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {filteredCharges.map((item) => {
                      const c = item.charge;
                      const isOverdue = c.status === "overdue";
                      const isPaid = c.status === "paid";
                      const isSelected = selectedChargeIds.includes(c.id);
                      return (
                        <tr
                          key={c.id}
                          className={`hover:bg-neutral-50/60 transition ${
                            isSelected ? "bg-rose-50/30" : ""
                          }`}
                        >
                          <td className="pl-5 pr-2 py-4">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleSelectCharge(c.id)}
                              className="rounded border-neutral-300 text-neutral-950 focus:ring-neutral-950 w-4 h-4 cursor-pointer"
                            />
                          </td>
                          <td className="px-4 py-4 font-semibold text-neutral-900">
                            <div className="flex items-center gap-2">
                              <Building2 className="w-4 h-4 text-neutral-400" />
                              <span>{item.unitCode}</span>
                              <span className="text-xs text-neutral-400 font-normal">({item.structureName})</span>
                            </div>
                          </td>
                          <td className="px-5 py-4 text-neutral-700 font-medium">
                            {item.feePlanName}
                          </td>
                          <td className="px-5 py-4 text-neutral-600 font-mono">
                            <DualCurrencyAmount
                              amount={c.amountBase}
                              sourceCurrency={c.currency}
                              config={currencyConfig}
                              primary={currencyMode}
                              secondaryClassName="text-[10px] font-mono text-neutral-400"
                            />
                          </td>
                          <td className="px-5 py-4 text-neutral-600 font-mono">
                            <DualCurrencyAmount
                              amount={c.taxAmount}
                              sourceCurrency={c.currency}
                              config={currencyConfig}
                              primary={currencyMode}
                              secondaryClassName="text-[10px] font-mono text-neutral-400"
                            />
                          </td>
                          <td className="px-5 py-4 font-mono font-semibold text-amber-600">
                            {Number(c.moraAmount) > 0 ? (
                              <DualCurrencyAmount
                                amount={c.moraAmount}
                                sourceCurrency={c.currency}
                                config={currencyConfig}
                                primary={currencyMode}
                                prefix="+"
                                secondaryClassName="text-[10px] font-mono text-amber-500/80 font-normal"
                              />
                            ) : (
                              "-"
                            )}
                          </td>
                          <td className="px-5 py-4 font-mono font-extrabold text-neutral-900">
                            <DualCurrencyAmount
                              amount={c.totalAmount}
                              sourceCurrency={c.currency}
                              config={currencyConfig}
                              primary={currencyMode}
                              secondaryClassName="text-[10px] font-mono text-neutral-400 font-normal"
                            />
                          </td>
                          <td className="px-5 py-4 text-xs text-neutral-500 font-mono">{c.dueDate}</td>
                          <td className="px-5 py-4 text-center">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${isPaid
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  : isOverdue
                                    ? "bg-rose-50 text-rose-700 border-rose-200"
                                    : "bg-amber-50 text-amber-700 border-amber-200"
                                }`}
                            >
                              {isPaid ? (
                                <CheckCircle2 className="w-3 h-3" />
                              ) : isOverdue ? (
                                <AlertCircle className="w-3 h-3" />
                              ) : (
                                <Clock className="w-3 h-3" />
                              )}
                              {isPaid ? "Pagado" : isOverdue ? "Vencido" : "Pendiente"}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-right">
                            <div className="inline-flex items-center justify-end gap-3">
                              <button
                                onClick={() => openUnitStatement(c.unitId, item.unitCode)}
                                className="text-xs font-semibold text-neutral-950 hover:text-neutral-700 transition cursor-pointer"
                              >
                                Estado de Cuenta
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setChargesToDelete({
                                    ids: [c.id],
                                    label: `el cargo "${item.feePlanName}" de la Unidad ${item.unitCode} (${c.period})`,
                                  })
                                }
                                className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-700 transition cursor-pointer"
                                title="Eliminar cargo"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Eliminar</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: MOROSITY PANEL */}
      {activeTab === "morosity" && (
        <div className="space-y-4">
          {/* KPI Summary Cards - Homogeneous with dashboard */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl p-5 border border-neutral-200/80 shadow-xs flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider">
                  Unidades Deudoras
                </span>
                <div className="text-2xl font-black text-neutral-900 mt-1">
                  {morosityData?.totalDebtorUnits || 0}
                </div>
              </div>
              <div className="w-11 h-11 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center border border-rose-100">
                <ShieldAlert className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-neutral-200/80 shadow-xs flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider">
                  Deuda Total Vencida
                </span>
                <div className="text-2xl font-black text-rose-600 mt-1 font-mono">
                  {condoDetails?.baseCurrency || "USD"} {morosityData?.totalArrears || "0.00"}
                </div>
              </div>
              <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-100">
                <DollarSign className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-neutral-200/80 shadow-xs flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider">
                  Mora Acumulada
                </span>
                <div className="text-2xl font-black text-amber-600 mt-1 font-mono">
                  {condoDetails?.baseCurrency || "USD"} {morosityData?.totalMora || "0.00"}
                </div>
              </div>
              <div className="w-11 h-11 rounded-xl bg-neutral-100 text-neutral-700 flex items-center justify-center border border-neutral-200">
                <Percent className="w-5 h-5" />
              </div>
            </div>
          </div>

          {/* Structure Filter & Refresh Bar */}
          <div className="bg-white rounded-2xl p-4 shadow-xs border border-neutral-200/80 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-neutral-700">
                Filtrar por Estructura:
              </span>
              <select
                value={morosityStructureFilter}
                onChange={(e) => setMorosityStructureFilter(e.target.value)}
                className="px-3.5 py-2 rounded-xl border border-neutral-200 bg-neutral-50 text-neutral-900 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950"
              >
                <option value="all">Todas las torres y bloques</option>
                {structures.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.kind})
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={handleApplyMora}
              disabled={actionLoading}
              className="px-4 py-2 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-semibold flex items-center gap-2 transition cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Recalcular Mora Ahora</span>
            </button>
          </div>

          {/* Debtors Grid */}
          {!morosityData?.debtors || morosityData.debtors.length === 0 ? (
            <div className="bg-white rounded-3xl p-10 text-center border border-neutral-200/80 space-y-4 max-w-xl mx-auto shadow-xs">
              <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto border border-emerald-100">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-neutral-800">¡Al día! Sin morosidad registrada</h3>
                <p className="text-xs text-neutral-500 leading-relaxed">
                  Todas las unidades se encuentran solventes con respecto a sus cuotas y fechas de vencimiento.
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {morosityData.debtors.map((d: any) => (
                <div
                  key={d.unitId}
                  className="bg-white rounded-3xl border border-rose-100 p-6 shadow-xs space-y-4 hover:border-rose-200 transition"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <Building2 className="w-4 h-4 text-neutral-400" />
                        <h4 className="text-base font-bold text-neutral-900">
                          Unidad {d.unitCode}
                        </h4>
                      </div>
                      <span className="text-xs text-neutral-500 font-medium">{d.structureName}</span>
                    </div>

                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                      {d.overdueChargesCount} cuota(s)
                    </span>
                  </div>

                  <div className="bg-rose-50/70 p-3.5 rounded-2xl border border-rose-100">
                    <div className="flex justify-between items-baseline">
                      <span className="text-xs text-neutral-600 font-medium">Total Adeudado:</span>
                      <DualCurrencyAmount
                        amount={d.totalDebt}
                        sourceCurrency={d.currency}
                        config={currencyConfig}
                        primary={currencyMode}
                        align="right"
                        primaryClassName="text-xl font-black text-rose-600 font-mono"
                        secondaryClassName="text-[11px] font-mono text-rose-500/80 font-semibold"
                      />
                    </div>
                    {Number(d.totalMora) > 0 && (
                      <div className="flex justify-between items-baseline text-xs text-amber-700 mt-1">
                        <span>Mora por atraso:</span>
                        <DualCurrencyAmount
                          amount={d.totalMora}
                          sourceCurrency={d.currency}
                          config={currencyConfig}
                          primary={currencyMode}
                          prefix="+"
                          layout="inline"
                          primaryClassName="font-bold font-mono"
                          secondaryClassName="text-[10px] font-mono text-amber-600/80"
                        />
                      </div>
                    )}
                  </div>

                  {/* Owner contact */}
                  <div className="text-xs space-y-1 text-neutral-600 border-t border-neutral-100 pt-3">
                    <div className="flex items-center gap-1.5 font-semibold text-neutral-800">
                      <User className="w-3.5 h-3.5 text-neutral-400" />
                      <span>{d.owner?.fullName || "Sin titular asignado"}</span>
                    </div>
                    {d.owner?.phone && (
                      <div className="flex items-center gap-1.5 text-neutral-500">
                        <Phone className="w-3.5 h-3.5 text-neutral-400" />
                        <span>{d.owner.phone}</span>
                      </div>
                    )}
                    {d.owner?.email && (
                      <div className="flex items-center gap-1.5 text-neutral-500">
                        <Mail className="w-3.5 h-3.5 text-neutral-400" />
                        <span>{d.owner.email}</span>
                      </div>
                    )}
                  </div>

                  <button
                    onClick={() => openUnitStatement(d.unitId, d.unitCode)}
                    className="w-full py-2 bg-neutral-100 hover:bg-neutral-200 text-[#1e293b] text-xs font-semibold rounded-xl transition cursor-pointer"
                  >
                    Ver Estado de Cuenta
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MODAL 1: Create / Edit Fee Plan */}
      {showNewPlanModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-900/40 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-neutral-200 shadow-2xl max-w-lg w-full p-6 sm:p-8 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-neutral-100 text-neutral-950 flex items-center justify-center">
                  <Receipt className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-neutral-900">
                    {editingPlanId ? "Editar Plan de Cuota" : "Nuevo Plan de Cuota"}
                  </h3>
                  <p className="text-xs text-neutral-400">
                    {editingPlanId
                      ? "Modifica los parámetros del plan de cuota seleccionado"
                      : "Define los parámetros de cobro ordinario o extraordinario"}
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowNewPlanModal(false);
                  setEditingPlanId(null);
                }}
                className="p-1 rounded-lg text-neutral-400 hover:text-neutral-600 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreatePlan} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-neutral-700 mb-1">
                  Nombre de la Cuota *
                </label>
                <input
                  type="text"
                  required
                  placeholder="ej: Mantenimiento Ordinario, Fondo de Reserva..."
                  value={newPlanForm.name}
                  onChange={(e) => setNewPlanForm({ ...newPlanForm, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 bg-neutral-50 text-neutral-900 text-xs focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950 focus:bg-white transition"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-neutral-700 mb-1">
                    Tipo de Cuota *
                  </label>
                  <select
                    value={newPlanForm.type}
                    onChange={(e) => setNewPlanForm({ ...newPlanForm, type: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 bg-neutral-50 text-neutral-900 text-xs font-semibold focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950 focus:bg-white transition"
                  >
                    <option value="ordinary">Ordinaria</option>
                    <option value="extraordinary">Extraordinaria</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-neutral-700 mb-1">
                    Modalidad *
                  </label>
                  <select
                    value={newPlanForm.mode}
                    onChange={(e) => setNewPlanForm({ ...newPlanForm, mode: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 bg-neutral-50 text-neutral-900 text-xs font-semibold focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950 focus:bg-white transition"
                  >
                    <option value="fixed">Fija (Mismo monto)</option>
                    <option value="variable">Variable</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-neutral-700 mb-1">
                    Monto Base *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="0.00"
                    value={newPlanForm.amount}
                    onChange={(e) => setNewPlanForm({ ...newPlanForm, amount: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 bg-neutral-50 text-neutral-900 text-xs font-mono font-bold focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950 focus:bg-white transition"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-neutral-700 mb-1">
                    Moneda *
                  </label>
                  <select
                    required
                    value={newPlanForm.currency}
                    onChange={(e) => setNewPlanForm({ ...newPlanForm, currency: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 bg-neutral-50 text-neutral-900 text-xs font-semibold focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950 focus:bg-white transition"
                  >
                    {availableCurrencies.map((item) => (
                      <option key={item.code} value={item.code}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-neutral-700 mb-1">
                  Alcance de la Cuota *
                </label>
                <select
                  value={newPlanForm.appliesTo}
                  onChange={(e) => setNewPlanForm({ ...newPlanForm, appliesTo: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 bg-neutral-50 text-neutral-900 text-xs font-semibold focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950 focus:bg-white transition"
                >
                  <option value="all">Todas las unidades del condominio</option>
                  <option value="structure">Estructura específica (Torre / Bloque)</option>
                  <option value="unit">Unidad específica</option>
                </select>
              </div>

              {newPlanForm.appliesTo === "structure" && (
                <div>
                  <label className="block font-semibold text-neutral-700 mb-1">
                    Seleccionar Estructura *
                  </label>
                  <select
                    value={newPlanForm.structureId}
                    onChange={(e) => setNewPlanForm({ ...newPlanForm, structureId: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 bg-neutral-50 text-neutral-900 text-xs focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950 focus:bg-white transition"
                  >
                    <option value="">Seleccione una torre o bloque...</option>
                    {structures.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.kind})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {newPlanForm.appliesTo === "unit" && (
                <div>
                  <label className="block font-semibold text-neutral-700 mb-1">
                    Seleccionar Unidad *
                  </label>
                  <select
                    value={newPlanForm.unitId}
                    onChange={(e) => setNewPlanForm({ ...newPlanForm, unitId: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 bg-neutral-50 text-neutral-900 text-xs focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950 focus:bg-white transition"
                  >
                    <option value="">Seleccione una unidad...</option>
                    {units.map((u) => (
                      <option key={u.id} value={u.id}>
                        Unidad {u.code} ({u.structureName || "General"})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-neutral-700 mb-1">
                    Fecha de Inicio *
                  </label>
                  <input
                    type="date"
                    required
                    value={newPlanForm.startDate}
                    onChange={(e) => setNewPlanForm({ ...newPlanForm, startDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 bg-neutral-50 text-neutral-900 text-xs focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950 focus:bg-white transition"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-neutral-700 mb-1">
                    Fecha Fin (Opcional)
                  </label>
                  <input
                    type="date"
                    value={newPlanForm.endDate}
                    onChange={(e) => setNewPlanForm({ ...newPlanForm, endDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 bg-neutral-50 text-neutral-900 text-xs focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950 focus:bg-white transition"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="taxAppliesCheck"
                  checked={newPlanForm.taxApplies}
                  onChange={(e) => setNewPlanForm({ ...newPlanForm, taxApplies: e.target.checked })}
                  className="rounded border-neutral-300 text-neutral-950 focus:ring-neutral-950 w-4 h-4 cursor-pointer"
                />
                <label htmlFor="taxAppliesCheck" className="text-xs font-medium text-neutral-700 cursor-pointer">
                  Aplica impuestos según configuración del condominio
                </label>
              </div>

              {newPlanForm.type === "extraordinary" && (
                <div className="p-3.5 bg-neutral-100/60 rounded-2xl border border-neutral-200 space-y-2">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="requiresMeetingCheck"
                      checked={newPlanForm.requiresMeeting}
                      onChange={(e) => setNewPlanForm({ ...newPlanForm, requiresMeeting: e.target.checked })}
                      className="rounded border-neutral-300 text-neutral-950 focus:ring-neutral-950 w-4 h-4 cursor-pointer"
                    />
                    <label htmlFor="requiresMeetingCheck" className="text-xs font-bold text-neutral-950 cursor-pointer">
                      Aprobada formalmente mediante Acta o Asamblea
                    </label>
                  </div>
                  <p className="text-[11px] text-neutral-950 leading-relaxed">
                    Por políticas del condominio (BR-003), las cuotas extraordinarias requieren acta emitida o aprobación en asamblea.
                  </p>
                </div>
              )}

              <div className="pt-3 border-t border-neutral-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowNewPlanModal(false);
                    setEditingPlanId(null);
                  }}
                  className="px-4 py-2.5 rounded-xl text-neutral-600 hover:bg-neutral-100 font-medium text-xs transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-5 py-2.5 rounded-xl bg-neutral-950 hover:bg-[#334155] text-white font-semibold text-xs shadow-xs transition cursor-pointer"
                >
                  {actionLoading
                    ? "Guardando..."
                    : editingPlanId
                      ? "Guardar Cambios"
                      : "Crear Cuota"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Generate Charges */}
      {showGenerateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-900/40 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-neutral-200 shadow-2xl max-w-md w-full p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-neutral-100 text-neutral-950 flex items-center justify-center">
                  <Receipt className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-neutral-900">Emitir Cargos del Mes</h3>
                  <p className="text-xs text-neutral-400">Genera las cuotas mensuales para todas las unidades</p>
                </div>
              </div>
              <button
                onClick={() => setShowGenerateModal(false)}
                className="p-1 rounded-lg text-neutral-400 hover:text-neutral-600 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-neutral-500 leading-relaxed">
              Esta acción generará los recibos y cuotas del período seleccionado para todas las unidades del condominio. Es idempotente (no duplica si ya fue emitido).
            </p>

            <form onSubmit={handleGenerateCharges} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-neutral-700 mb-1">
                  Período a Facturar (YYYY-MM) *
                </label>
                <input
                  type="month"
                  required
                  value={generateForm.period}
                  onChange={(e) =>
                    setGenerateForm({
                      ...generateForm,
                      period: e.target.value,
                      dueDate: `${e.target.value}-15`,
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 bg-neutral-50 text-neutral-900 text-xs font-semibold focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950 focus:bg-white transition"
                />
              </div>

              <div>
                <label className="block font-semibold text-neutral-700 mb-1">
                  Fecha de Vencimiento *
                </label>
                <input
                  type="date"
                  required
                  value={generateForm.dueDate}
                  onChange={(e) => setGenerateForm({ ...generateForm, dueDate: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 bg-neutral-50 text-neutral-900 text-xs focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950 focus:bg-white transition"
                />
              </div>

              <div className="pt-3 border-t border-neutral-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowGenerateModal(false)}
                  className="px-4 py-2.5 rounded-xl text-neutral-600 hover:bg-neutral-100 font-medium text-xs transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-5 py-2.5 rounded-xl bg-neutral-950 hover:bg-[#334155] text-white font-semibold text-xs shadow-xs transition cursor-pointer"
                >
                  {actionLoading ? "Emitiendo..." : "⚡ Emitir Cargos Ahora"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: Unit Statement of Account */}
      {statementUnit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-900/40 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-neutral-200 shadow-2xl max-w-2xl w-full p-6 sm:p-8 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-neutral-100 text-neutral-950 flex items-center justify-center">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-neutral-900">
                    Estado de Cuenta — Unidad {statementUnit.code}
                  </h3>
                  <p className="text-xs text-neutral-400">Histórico consolidado de cuotas, mora y saldos</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setStatementUnit(null);
                  setUnitStatementData(null);
                }}
                className="p-1 rounded-lg text-neutral-400 hover:text-neutral-600 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {statementLoading ? (
              <div className="py-12 text-center text-neutral-500 flex items-center justify-center gap-2 text-xs">
                <RefreshCw className="w-4 h-4 animate-spin text-neutral-950" />
                <span>Cargando estado de cuenta...</span>
              </div>
            ) : unitStatementData ? (
              <div className="space-y-4">
                {/* Summary KPIs */}
                <div className="grid grid-cols-3 gap-3 bg-neutral-50 p-4 rounded-2xl border border-neutral-200/80">
                  <div>
                    <span className="text-[10px] font-bold text-neutral-500 uppercase tracking-wider">
                      Saldo Adeudado
                    </span>
                    <div className="text-xl font-black text-rose-600 font-mono mt-0.5">
                      {condoDetails?.baseCurrency || "USD"} {unitStatementData.summary.totalDebt}
                    </div>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-neutral-500 uppercase tracking-wider">
                      Mora por Atraso
                    </span>
                    <div className="text-xl font-black text-amber-600 font-mono mt-0.5">
                      {condoDetails?.baseCurrency || "USD"} {unitStatementData.summary.totalMora}
                    </div>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-neutral-500 uppercase tracking-wider">
                      Total Pagado
                    </span>
                    <div className="text-xl font-black text-emerald-600 font-mono mt-0.5">
                      {condoDetails?.baseCurrency || "USD"} {unitStatementData.summary.totalPaid}
                    </div>
                  </div>
                </div>

                {/* Owner info */}
                {unitStatementData.owner && (
                  <div className="text-xs bg-neutral-50 border border-neutral-200/80 p-3.5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-neutral-700">
                    <div>
                      <span className="font-bold text-neutral-900">
                        Propietario Titular:
                      </span>{" "}
                      {unitStatementData.owner.fullName} ({unitStatementData.owner.documentType}-
                      {unitStatementData.owner.documentNumber})
                    </div>
                    <div className="text-neutral-500">{unitStatementData.owner.phone || unitStatementData.owner.email}</div>
                  </div>
                )}

                {/* Charges List */}
                <div className="border border-neutral-200/80 rounded-2xl overflow-hidden shadow-xs">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-neutral-50/80 text-neutral-500 font-semibold border-b border-neutral-200 text-xs">
                      <tr>
                        <th className="py-3 px-3.5">Período</th>
                        <th className="py-3 px-3.5">Concepto</th>
                        <th className="py-3 px-3.5 font-mono">Base</th>
                        <th className="py-3 px-3.5 font-mono">IVA</th>
                        <th className="py-3 px-3.5 font-mono">Mora</th>
                        <th className="py-3 px-3.5 font-mono font-bold text-neutral-900">Total</th>
                        <th className="py-3 px-3.5 text-center">Estado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100">
                      {unitStatementData.charges.map((item: any) => {
                        const c = item.charge;
                        return (
                          <tr key={c.id} className="hover:bg-neutral-50/60 transition">
                            <td className="py-2.5 px-3.5 font-mono font-bold text-neutral-800">{c.period}</td>
                            <td className="py-2.5 px-3.5 text-neutral-700 font-medium">{item.feePlanName}</td>
                            <td className="py-2.5 px-3.5 font-mono text-neutral-600">
                              <DualCurrencyAmount
                                amount={c.amountBase}
                                sourceCurrency={c.currency}
                                config={currencyConfig}
                                primary={currencyMode}
                                secondaryClassName="text-[10px] font-mono text-neutral-400"
                              />
                            </td>
                            <td className="py-2.5 px-3.5 font-mono text-neutral-600">
                              <DualCurrencyAmount
                                amount={c.taxAmount}
                                sourceCurrency={c.currency}
                                config={currencyConfig}
                                primary={currencyMode}
                                secondaryClassName="text-[10px] font-mono text-neutral-400"
                              />
                            </td>
                            <td className="py-2.5 px-3.5 font-mono text-amber-600 font-bold">
                              {Number(c.moraAmount) > 0 ? (
                                <DualCurrencyAmount
                                  amount={c.moraAmount}
                                  sourceCurrency={c.currency}
                                  config={currencyConfig}
                                  primary={currencyMode}
                                  prefix="+"
                                  secondaryClassName="text-[10px] font-mono text-amber-500/80 font-normal"
                                />
                              ) : (
                                "-"
                              )}
                            </td>
                            <td className="py-2.5 px-3.5 font-mono font-extrabold text-neutral-900">
                              <DualCurrencyAmount
                                amount={c.totalAmount}
                                sourceCurrency={c.currency}
                                config={currencyConfig}
                                primary={currencyMode}
                                secondaryClassName="text-[10px] font-mono text-neutral-400 font-normal"
                              />
                            </td>
                            <td className="py-2.5 px-3.5 text-center">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${c.status === "paid"
                                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                    : c.status === "overdue"
                                      ? "bg-rose-50 text-rose-700 border-rose-200"
                                      : "bg-amber-50 text-amber-700 border-amber-200"
                                  }`}
                              >
                                {c.status}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
      {/* MODAL 4: Confirm Delete Charges */}
      {chargesToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-900/40 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-neutral-200 shadow-2xl max-w-md w-full p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center border border-rose-200">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-neutral-900">
                    ¿Está seguro de borrar los cargos?
                  </h3>
                  <p className="text-xs text-neutral-400">
                    Confirmación de eliminación de cargos mensuales
                  </p>
                </div>
              </div>
              <button
                onClick={() => setChargesToDelete(null)}
                disabled={actionLoading}
                className="p-1 rounded-lg text-neutral-400 hover:text-neutral-600 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-neutral-600 leading-relaxed">
              <p>
                Está a punto de eliminar{" "}
                <strong className="text-neutral-900 font-semibold">{chargesToDelete.label}</strong>.
              </p>
              <div className="p-3.5 rounded-2xl bg-rose-50/70 border border-rose-100 text-rose-800 text-[11px] space-y-1">
                <p className="font-semibold">Importante:</p>
                <p>
                  Los cargos eliminados dejarán de mostrarse en la tabla de emisión mensual y no serán contemplados en estados de cuenta, morosidad ni reportes.
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-neutral-100 flex justify-end gap-2">
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => setChargesToDelete(null)}
                className="px-4 py-2.5 rounded-xl text-neutral-600 hover:bg-neutral-100 font-medium text-xs transition cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={handleConfirmDeleteCharges}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs shadow-xs transition cursor-pointer flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{actionLoading ? "Borrando..." : "Sí, borrar cargos"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
