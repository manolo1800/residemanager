"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  FileSpreadsheet,
  FileText,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Target,
  Building2,
  Calendar,
  Filter,
  Download,
  Printer,
  RefreshCw,
  Search,
  CheckCircle2,
  Clock,
  DollarSign,
  PieChart,
  BarChart3,
  ChevronRight,
  ExternalLink,
  Layers,
  ShieldAlert,
  ArrowUpRight,
  ArrowDownRight,
  Sparkles,
  Info,
} from "lucide-react";
import { fetchApi } from "../../../lib/api";
import { resolveCondoCurrencyConfig } from "../../../lib/currency";
import { DualCurrencyAmount } from "./DualCurrencyAmount";

interface ReportsViewProps {
  condoDetails: any;
  currentUser: any;
  notify: (msg: string) => void;
  exchangeRate?: number;
  currencyMode?: "local" | "foreign";
}

export function ReportsView({
  condoDetails,
  currentUser,
  notify,
  exchangeRate = 1,
  currencyMode = "local",
}: ReportsViewProps) {
  // Navigation tabs for the 7 reports + Async Export Jobs
  const [activeTab, setActiveTab] = useState<
    | "unit-statement"
    | "morosity"
    | "income-expenses"
    | "budget"
    | "reconciliation"
    | "supplier-payables"
    | "pending-data"
    | "export-jobs"
  >("morosity");

  // Loading & Data states
  const [loading, setLoading] = useState<boolean>(false);
  const [exporting, setExporting] = useState<boolean>(false);

  // Aux lists
  const [unitsList, setUnitsList] = useState<any[]>([]);
  const [structuresList, setStructuresList] = useState<any[]>([]);
  const [selectedUnitId, setSelectedUnitId] = useState<string>("");

  // Report-specific data
  const [unitStatementData, setUnitStatementData] = useState<any>(null);
  const [morosityData, setMorosityData] = useState<any>(null);
  const [incomeExpensesData, setIncomeExpensesData] = useState<any>(null);
  const [budgetData, setBudgetData] = useState<any>(null);
  const [reconciliationData, setReconciliationData] = useState<any>(null);
  const [supplierPayablesData, setSupplierPayablesData] = useState<any>(null);
  const [pendingDataPaymentsData, setPendingDataPaymentsData] = useState<any>(null);
  const [exportJobsList, setExportJobsList] = useState<any[]>([]);

  // Filters
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [selectedStructureId, setSelectedStructureId] = useState<string>("");
  const [minDaysOverdue, setMinDaysOverdue] = useState<number>(0);
  const [dateFrom, setDateFrom] = useState<string>("");
  const [dateTo, setDateTo] = useState<string>("");
  const [payableStatusFilter, setPayableStatusFilter] = useState<string>("all");

  const condoId = condoDetails?.id;
  const currencyConfig = React.useMemo(
    () => resolveCondoCurrencyConfig(condoDetails, exchangeRate),
    [condoDetails, exchangeRate]
  );
  const currencySymbol = currencyConfig.localCurrencySymbol;

  // 1. Initial metadata loading
  useEffect(() => {
    if (!condoId) return;
    loadAuxData();
  }, [condoId]);

  // 2. Load report data whenever active tab or primary filters change
  useEffect(() => {
    if (!condoId) return;
    loadActiveReport();
  }, [
    activeTab,
    condoId,
    selectedUnitId,
    selectedStructureId,
    minDaysOverdue,
    dateFrom,
    dateTo,
    payableStatusFilter,
  ]);

  const loadAuxData = async () => {
    try {
      const [unitsRes, structuresRes] = await Promise.all([
        fetchApi<any>(`/condominiums/${condoId}/units?limit=1000`, {}, condoId).catch(() => []),
        fetchApi<any>(`/condominiums/${condoId}/structures`, {}, condoId).catch(() => []),
      ]);
      const extractedUnits = Array.isArray(unitsRes)
        ? unitsRes
        : Array.isArray(unitsRes?.items)
        ? unitsRes.items
        : [];
      const extractedStructures = Array.isArray(structuresRes)
        ? structuresRes
        : Array.isArray(structuresRes?.items)
        ? structuresRes.items
        : [];
      setUnitsList(extractedUnits);
      setStructuresList(extractedStructures);
      if (extractedUnits.length > 0 && !selectedUnitId) {
        setSelectedUnitId(extractedUnits[0].id);
      }
    } catch (err: any) {
      console.error("Error cargando unidades/estructuras:", err);
      setUnitsList([]);
      setStructuresList([]);
    }
  };

  const loadActiveReport = async () => {
    setLoading(true);
    try {
      switch (activeTab) {
        case "unit-statement": {
          if (!selectedUnitId) break;
          const query = new URLSearchParams({
            condominiumId: condoId,
            unitId: selectedUnitId,
            ...(dateFrom ? { from: dateFrom } : {}),
            ...(dateTo ? { to: dateTo } : {}),
          }).toString();
          const res = await fetchApi<any>(`/reports/unit-statement?${query}`, {}, condoId);
          setUnitStatementData(res);
          break;
        }

        case "morosity": {
          const query = new URLSearchParams({
            condominiumId: condoId,
            ...(selectedStructureId ? { structureId: selectedStructureId } : {}),
            ...(minDaysOverdue > 0 ? { minDaysOverdue: String(minDaysOverdue) } : {}),
          }).toString();
          const res = await fetchApi<any>(`/reports/morosity?${query}`, {}, condoId);
          setMorosityData(res);
          break;
        }

        case "income-expenses": {
          const query = new URLSearchParams({
            condominiumId: condoId,
            ...(dateFrom ? { from: dateFrom } : {}),
            ...(dateTo ? { to: dateTo } : {}),
          }).toString();
          const res = await fetchApi<any>(`/reports/income-expenses?${query}`, {}, condoId);
          setIncomeExpensesData(res);
          break;
        }

        case "budget": {
          const currentYear = new Date().getFullYear();
          const query = new URLSearchParams({
            condominiumId: condoId,
            year: String(currentYear),
          }).toString();
          const res = await fetchApi<any>(`/reports/budget?${query}`, {}, condoId);
          setBudgetData(res);
          break;
        }

        case "reconciliation": {
          const query = new URLSearchParams({
            condominiumId: condoId,
          }).toString();
          const res = await fetchApi<any>(`/reports/reconciliation?${query}`, {}, condoId);
          setReconciliationData(res);
          break;
        }

        case "supplier-payables": {
          const query = new URLSearchParams({
            condominiumId: condoId,
            ...(payableStatusFilter !== "all" ? { status: payableStatusFilter } : {}),
          }).toString();
          const res = await fetchApi<any>(`/reports/supplier-payables?${query}`, {}, condoId);
          setSupplierPayablesData(res);
          break;
        }

        case "pending-data": {
          const query = new URLSearchParams({
            condominiumId: condoId,
          }).toString();
          const res = await fetchApi<any>(`/reports/pending-data-payments?${query}`, {}, condoId);
          setPendingDataPaymentsData(res);
          break;
        }

        case "export-jobs": {
          const query = new URLSearchParams({
            condominiumId: condoId,
          }).toString();
          const res = await fetchApi<any>(`/reports/exports?${query}`, {}, condoId);
          setExportJobsList(Array.isArray(res) ? res : res?.items || []);
          break;
        }
      }
    } catch (err: any) {
      console.error("Error al cargar reporte:", err);
      notify(err.message || "Error al cargar datos del reporte");
    } finally {
      setLoading(false);
    }
  };

  // Export handlers
  const handleExport = async (format: "excel" | "csv", isAsync = false) => {
    setExporting(true);
    try {
      let reportType = "morosity";
      switch (activeTab) {
        case "morosity":
          reportType = "morosity";
          break;
        case "unit-statement":
          reportType = "unit_statement";
          break;
        case "income-expenses":
          reportType = "income_expenses";
          break;
        case "budget":
          reportType = "budget";
          break;
        case "reconciliation":
          reportType = "reconciliation";
          break;
        case "supplier-payables":
          reportType = "supplier_payables";
          break;
        case "pending-data":
          reportType = "pending_data_payments";
          break;
        default:
          reportType = "morosity";
      }

      const filters: any = {};
      if (activeTab === "unit-statement") {
        if (!selectedUnitId) {
          notify("Seleccione una unidad residencial primero");
          setExporting(false);
          return;
        }
        filters.unitId = selectedUnitId;
        if (dateFrom) filters.from = dateFrom;
        if (dateTo) filters.to = dateTo;
      }
      if (activeTab === "morosity") {
        if (selectedStructureId) filters.structureId = selectedStructureId;
        if (minDaysOverdue > 0) filters.minDaysOverdue = minDaysOverdue;
      }
      if (activeTab === "income-expenses") {
        if (dateFrom) filters.from = dateFrom;
        if (dateTo) filters.to = dateTo;
      }

      const res = await fetchApi<any>(
        "/reports/export",
        {
          method: "POST",
          body: JSON.stringify({
            condominiumId: condoId,
            reportType,
            format,
            filters,
            async: isAsync,
          }),
        },
        condoId
      );

      if (isAsync) {
        notify("Trabajo de exportación asíncrono iniciado. Puedes verificarlo en la pestaña 'Historial Asíncrono'.");
        setActiveTab("export-jobs");
        return;
      }

      // Download file in browser
      if (format === "excel" && res.base64) {
        const link = document.createElement("a");
        link.href = `data:${res.mimeType};base64,${res.base64}`;
        link.download = res.filename || `reporte_${reportType}.xlsx`;
        link.click();
        notify("Reporte Excel descargado con éxito.");
      } else if (format === "csv" && res.data) {
        const blob = new Blob([res.data], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = res.filename || `reporte_${reportType}.csv`;
        link.click();
        notify("Reporte CSV descargado con éxito.");
      }
    } catch (err: any) {
      notify(err.message || "Error al generar la exportación");
    } finally {
      setExporting(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const TAB_ITEMS = [
    { id: "morosity", label: "Morosidad", icon: AlertTriangle },
    { id: "unit-statement", label: "Estado de Cuenta", icon: FileText },
    { id: "income-expenses", label: "Ingresos vs Egresos", icon: BarChart3 },
    { id: "budget", label: "Presupuesto vs Real", icon: Target },
    { id: "reconciliation", label: "Conciliación Bancaria", icon: Building2 },
    { id: "supplier-payables", label: "Cuentas por Pagar", icon: DollarSign },
    { id: "pending-data", label: "Pagos Pend. Datos", icon: Clock },
    {
      id: "export-jobs",
      label: "Historial Asíncrono",
      icon: Layers,
      count: exportJobsList?.length || 0,
    },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Styles for High Fidelity Print Output */}
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #report-print-container,
          #report-print-container * {
            visibility: visible;
          }
          #report-print-container {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            background: white !important;
            color: black !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      {/* ================= HEADER HERO BANNER (Identical to Expenses, Community, Reconciliation) ================= */}
      <div className="bg-[#0A0A0A] rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden border border-neutral-800 no-print">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-80 h-80 bg-white/5 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 -ml-10 -mb-10 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-neutral-800 text-neutral-300 text-xs font-semibold backdrop-blur-md border border-neutral-700">
              <PieChart className="w-3.5 h-3.5" />
              <span>Fase 10: Reportes Financieros, Operativos y Notificaciones</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Reportes Financieros y Operativos
            </h1>
            <p className="text-neutral-300 text-sm max-w-2xl leading-relaxed">
              Generación consolidada de estados de cuenta, cartera de morosidad, flujo de ingresos/egresos,
              ejecución presupuestaria y cuentas por pagar con exportación nativa a Excel y PDF.
            </p>
          </div>

          {/* Global actions matching other views */}
          <div className="flex items-center flex-wrap gap-2.5">
            <button
              onClick={() => handleExport("excel", false)}
              disabled={exporting || loading || activeTab === "export-jobs"}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-medium shadow-lg shadow-emerald-600/30 transition-all text-xs active:scale-95 cursor-pointer disabled:opacity-50"
              title="Descargar libro de trabajo Excel con formato y estilos"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>{exporting ? "Generando..." : "Exportar Excel"}</span>
            </button>

            <button
              onClick={() => handleExport("csv", false)}
              disabled={exporting || loading || activeTab === "export-jobs"}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-xl font-medium transition-all text-xs cursor-pointer disabled:opacity-50 backdrop-blur-md"
              title="Descargar datos en formato CSV estructurado"
            >
              <Download className="w-4 h-4" />
              <span>CSV</span>
            </button>

            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-neutral-950 hover:bg-neutral-800 text-white rounded-xl font-medium shadow-lg shadow-sm transition-all text-xs active:scale-95 cursor-pointer"
              title="Imprimir reporte formal o guardar como PDF"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimir / PDF</span>
            </button>

            <button
              onClick={loadActiveReport}
              disabled={loading}
              className="p-2.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-xl transition-all cursor-pointer backdrop-blur-md"
              title="Recargar datos"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin text-indigo-300" : ""}`} />
            </button>
          </div>
        </div>
      </div>

      {/* ================= TABS NAVIGATION (Identical to Community & Expenses) ================= */}
      <div className="flex items-center gap-2 border-b border-neutral-200 pb-2 overflow-x-auto text-xs font-medium no-print">
        {TAB_ITEMS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition cursor-pointer whitespace-nowrap ${
                isActive
                  ? "bg-neutral-950 text-white shadow-sm font-semibold"
                  : "text-neutral-600 hover:bg-neutral-100 font-medium"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {tab.count !== undefined && tab.count > 0 && (
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                    isActive ? "bg-white/20 text-white" : "bg-neutral-200 text-neutral-700"
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Main printable content area */}
      <div id="report-print-container" className="space-y-6">
        {/* Printable Header (Visible only when printing) */}
        <div className="hidden print:block p-6 border-b border-neutral-300">
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-xl font-bold uppercase">{condoDetails?.name || "CONDOMINIO"}</h1>
              <p className="text-xs text-neutral-600">{condoDetails?.address || "Dirección del Condominio"}</p>
              <p className="text-xs text-neutral-600 font-mono mt-0.5">Código: {condoDetails?.code || "N/A"}</p>
            </div>
            <div className="text-right">
              <span className="text-xs font-semibold px-2 py-1 bg-neutral-100 rounded border">REPORTE OFICIAL SGC</span>
              <p className="text-[10px] text-neutral-500 mt-1">Generado: {new Date().toLocaleString("es-ES")}</p>
            </div>
          </div>
        </div>

        {/* =========================================================================
            1. TAB: MOROSIDAD (RF-M11-002, RF-M11-003)
           ========================================================================= */}
        {activeTab === "morosity" && (
          <div className="space-y-6">
            {/* Filter Bar */}
            <div className="bg-white rounded-2xl p-4 border border-neutral-200/80 shadow-xs flex flex-wrap gap-3 items-center justify-between text-neutral-700 no-print">
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-neutral-950" />
                <span className="text-xs font-semibold text-neutral-700">Filtros:</span>
              </div>

              <select
                value={selectedStructureId}
                onChange={(e) => setSelectedStructureId(e.target.value)}
                className="bg-neutral-50 border border-neutral-200 rounded-xl px-3 py-2 text-xs text-neutral-800 font-medium focus:outline-none focus:ring-2 focus:ring-neutral-950/20"
              >
                <option value="">Todas las Estructuras / Bloques</option>
                {(structuresList || []).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-1.5 bg-neutral-50 border border-neutral-200 rounded-xl px-3 py-2 text-xs">
                <span className="text-neutral-500">Mora mín:</span>
                <input
                  type="number"
                  min="0"
                  value={minDaysOverdue}
                  onChange={(e) => setMinDaysOverdue(Number(e.target.value))}
                  className="w-14 bg-transparent text-neutral-800 font-mono text-xs focus:outline-none"
                  placeholder="0 días"
                />
                <span className="text-neutral-400 text-[10px]">días</span>
              </div>

              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Filtrar por unidad, propietario o teléfono..."
                  className="w-full bg-neutral-50 border border-neutral-200 rounded-xl pl-9 pr-3 py-2 text-xs text-neutral-800 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-950/20"
                />
              </div>

              <button
                onClick={() => handleExport("excel", true)}
                className="px-3.5 py-2 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-semibold border border-neutral-200 transition cursor-pointer flex items-center gap-1.5"
                title="Generar en segundo plano si hay cientos de unidades"
              >
                <Clock className="w-3.5 h-3.5 text-neutral-500" />
                <span>Exportar Asíncrono</span>
              </button>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white rounded-3xl p-5 border border-neutral-200/80 shadow-xs hover:border-neutral-300 transition-all text-neutral-800">
                <div className="flex justify-between items-start">
                  <span className="text-xs font-semibold text-neutral-500">Unidades en Mora</span>
                  <div className="p-2 bg-rose-50 rounded-xl border border-rose-200">
                    <ShieldAlert className="w-4 h-4 text-rose-600" />
                  </div>
                </div>
                <div className="text-2xl sm:text-3xl font-black mt-2 text-rose-600">
                  {morosityData?.summary?.totalDebtorUnits ?? 0}
                </div>
                <span className="text-[11px] text-neutral-400 font-medium">con saldo pendiente vencido</span>
              </div>

              <div className="bg-white rounded-3xl p-5 border border-neutral-200/80 shadow-xs hover:border-neutral-300 transition-all text-neutral-800">
                <div className="flex justify-between items-start">
                  <span className="text-xs font-semibold text-neutral-500">Cartera Vencida Total</span>
                  <div className="p-2 bg-amber-50 rounded-xl border border-amber-200">
                    <DollarSign className="w-4 h-4 text-amber-600" />
                  </div>
                </div>
                <div className="text-2xl sm:text-3xl font-black mt-2 text-neutral-900 font-mono">
                  <DualCurrencyAmount
                    amount={morosityData?.summary?.totalDebt ?? 0}
                    sourceCurrency={currencyConfig.localCurrencyCode}
                    config={currencyConfig}
                    primary={currencyMode}
                    secondaryClassName="text-xs font-mono text-neutral-500 font-semibold"
                  />
                </div>
                <span className="text-[11px] text-neutral-400 font-medium">capital pendiente de cobro</span>
              </div>

              <div className="bg-white rounded-3xl p-5 border border-neutral-200/80 shadow-xs hover:border-neutral-300 transition-all text-neutral-800">
                <div className="flex justify-between items-start">
                  <span className="text-xs font-semibold text-neutral-500">Intereses de Mora</span>
                  <div className="p-2 bg-neutral-100 rounded-xl border border-neutral-300">
                    <TrendingUp className="w-4 h-4 text-neutral-950" />
                  </div>
                </div>
                <div className="text-2xl sm:text-3xl font-black mt-2 text-neutral-950 font-mono">
                  <DualCurrencyAmount
                    amount={morosityData?.summary?.totalMora ?? 0}
                    sourceCurrency={currencyConfig.localCurrencyCode}
                    config={currencyConfig}
                    primary={currencyMode}
                    secondaryClassName="text-xs font-mono text-neutral-500 font-semibold"
                  />
                </div>
                <span className="text-[11px] text-neutral-400 font-medium">recargos acumulados calculados</span>
              </div>
            </div>

            {/* Structure Breakdown */}
            {morosityData?.structureBreakdown && morosityData.structureBreakdown.length > 0 && (
              <div className="bg-white rounded-3xl p-5 border border-neutral-200/80 shadow-xs text-neutral-800 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                  Distribución de Deuda por Edificio / Bloque
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {morosityData.structureBreakdown.map((str: any, idx: number) => (
                    <div key={idx} className="bg-neutral-50 p-3 rounded-2xl border border-neutral-200/60">
                      <div className="text-xs font-bold text-neutral-800 truncate">{str.structureName}</div>
                      <div className="text-sm font-extrabold text-amber-600 mt-1 font-mono">
                        <DualCurrencyAmount
                          amount={str.totalDebt}
                          sourceCurrency={currencyConfig.localCurrencyCode}
                          config={currencyConfig}
                          primary={currencyMode}
                          secondaryClassName="text-[10px] font-mono text-amber-500/80 font-normal"
                        />
                      </div>
                      <div className="text-[10px] text-neutral-400">{str.unitsCount} unidades</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Debtors Table */}
            <div className="bg-white rounded-3xl border border-neutral-200/80 shadow-xs overflow-hidden">
              <div className="p-4 border-b border-neutral-100 flex justify-between items-center bg-white">
                <h3 className="text-sm font-bold flex items-center gap-2 text-neutral-900">
                  <AlertTriangle className="w-4 h-4 text-amber-500" />
                  <span>Listado Detallado de Unidades Deudoras</span>
                </h3>
                <span className="text-xs text-neutral-500">
                  {morosityData?.debtors?.length ?? 0} registros encontrados
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-neutral-50 text-neutral-500 uppercase font-semibold text-[10px] tracking-wider border-b border-neutral-200/80">
                    <tr>
                      <th className="p-3.5">Unidad</th>
                      <th className="p-3.5">Estructura</th>
                      <th className="p-3.5">Propietario</th>
                      <th className="p-3.5">Contacto</th>
                      <th className="p-3.5 text-center">Cuotas Vencidas</th>
                      <th className="p-3.5 text-center">Días Mora</th>
                      <th className="p-3.5 text-right">Interés Mora</th>
                      <th className="p-3.5 text-right font-bold text-neutral-900">Deuda Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100 text-neutral-700">
                    {morosityData?.debtors?.length === 0 && (
                      <tr>
                        <td colSpan={8} className="p-8 text-center text-neutral-400 font-sans">
                          No se encontraron unidades en mora con los filtros seleccionados.
                        </td>
                      </tr>
                    )}
                    {morosityData?.debtors
                      ?.filter((d: any) => {
                        if (!searchTerm) return true;
                        const term = searchTerm.toLowerCase();
                        return (
                          d.unitCode?.toLowerCase().includes(term) ||
                          d.owner?.fullName?.toLowerCase().includes(term) ||
                          d.owner?.phone?.toLowerCase().includes(term)
                        );
                      })
                      .map((d: any, index: number) => (
                        <tr key={index} className="hover:bg-neutral-50/80 transition-colors">
                          <td className="p-3.5 font-bold text-neutral-950 font-mono">{d.unitCode}</td>
                          <td className="p-3.5 text-neutral-600">{d.structureName || "Principal"}</td>
                          <td className="p-3.5 font-medium text-neutral-900">{d.owner?.fullName || "Sin Propietario"}</td>
                          <td className="p-3.5 text-neutral-500 font-mono text-[11px]">{d.owner?.phone || "—"}</td>
                          <td className="p-3.5 text-center font-mono">
                            <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 text-[10px] font-bold border border-rose-200">
                              {d.overdueChargesCount}
                            </span>
                          </td>
                          <td className="p-3.5 text-center font-mono text-rose-600 font-bold">{d.daysOverdue} d</td>
                          <td className="p-3.5 text-right font-mono text-neutral-600">
                            <DualCurrencyAmount
                              amount={d.totalMora}
                              sourceCurrency={d.currency || currencyConfig.localCurrencyCode}
                              config={currencyConfig}
                              primary={currencyMode}
                              align="right"
                              secondaryClassName="text-[10px] font-mono text-neutral-400 font-normal"
                            />
                          </td>
                          <td className="p-3.5 text-right font-mono font-black text-rose-600 text-sm">
                            <DualCurrencyAmount
                              amount={d.totalDebt}
                              sourceCurrency={d.currency || currencyConfig.localCurrencyCode}
                              config={currencyConfig}
                              primary={currencyMode}
                              align="right"
                              secondaryClassName="text-[10px] font-mono text-rose-400 font-normal"
                            />
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            2. TAB: ESTADO DE CUENTA POR UNIDAD (RF-M11-001)
           ========================================================================= */}
        {activeTab === "unit-statement" && (
          <div className="space-y-6">
            {/* Unit Selector Bar */}
            <div className="bg-white rounded-2xl p-4 border border-neutral-200/80 shadow-xs flex flex-wrap gap-3 items-center text-neutral-700 no-print">
              <span className="text-xs font-semibold flex items-center gap-1.5 text-neutral-700">
                <Building2 className="w-4 h-4 text-neutral-950" />
                <span>Seleccionar Unidad:</span>
              </span>

              <select
                value={selectedUnitId}
                onChange={(e) => setSelectedUnitId(e.target.value)}
                className="bg-neutral-50 border border-neutral-200 rounded-xl px-3 py-2 text-xs text-neutral-800 font-bold focus:outline-none focus:ring-2 focus:ring-neutral-950/20"
              >
                {(unitsList || []).map((u) => (
                  <option key={u.id} value={u.id}>
                    Unidad {u.code} — {u.type === "house" ? "Casa" : "Apartamento"}
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-2">
                <span className="text-xs text-neutral-500">Desde:</span>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="bg-neutral-50 border border-neutral-200 rounded-xl px-2.5 py-1.5 text-xs text-neutral-800 focus:outline-none"
                />
                <span className="text-xs text-neutral-500">Hasta:</span>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="bg-neutral-50 border border-neutral-200 rounded-xl px-2.5 py-1.5 text-xs text-neutral-800 focus:outline-none"
                />
              </div>
            </div>

            {/* Statement Header Card */}
            {unitStatementData && (
              <div className="bg-white p-6 rounded-3xl border border-neutral-200/80 text-neutral-800 shadow-xs space-y-6">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-6 border-b border-neutral-100">
                  <div>
                    <span className="text-xs font-bold text-neutral-950 uppercase tracking-wider">
                      Estado de Cuenta Individual
                    </span>
                    <h2 className="text-2xl font-black text-neutral-900 mt-1">
                      Unidad Residencial {unitStatementData.unit?.unitNumber}
                    </h2>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      Alícuota: {unitStatementData.unit?.aliquot || "1.00"}% • Propietario:{" "}
                      <span className="font-semibold text-neutral-800">
                        {unitStatementData.owner?.fullName || "No asignado"}
                      </span>
                    </p>
                  </div>

                  <div className="flex gap-4 bg-neutral-50 p-4 rounded-2xl border border-neutral-200 text-right">
                    <div>
                      <span className="text-[10px] text-neutral-500 uppercase font-bold">Saldo Pendiente</span>
                      <div className="text-2xl font-black text-rose-600 font-mono">
                        <DualCurrencyAmount
                          amount={unitStatementData.summary?.totalDebt || 0}
                          sourceCurrency={currencyConfig.localCurrencyCode}
                          config={currencyConfig}
                          primary={currencyMode}
                          align="right"
                          secondaryClassName="text-xs font-mono text-rose-400 font-normal"
                        />
                      </div>
                    </div>
                    <div className="border-l border-neutral-200 pl-4">
                      <span className="text-[10px] text-neutral-500 uppercase font-bold">Total Pagado</span>
                      <div className="text-2xl font-black text-emerald-600 font-mono">
                        <DualCurrencyAmount
                          amount={unitStatementData.summary?.totalPaid || 0}
                          sourceCurrency={currencyConfig.localCurrencyCode}
                          config={currencyConfig}
                          primary={currencyMode}
                          align="right"
                          secondaryClassName="text-xs font-mono text-emerald-500/80 font-normal"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Charges List */}
                <div className="overflow-x-auto rounded-2xl border border-neutral-200/80">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-neutral-50 text-neutral-500 uppercase font-semibold text-[10px] tracking-wider border-b border-neutral-200/80">
                      <tr>
                        <th className="p-3">Período</th>
                        <th className="p-3">Concepto</th>
                        <th className="p-3">Vencimiento</th>
                        <th className="p-3 text-right">Monto Base</th>
                        <th className="p-3 text-right">Mora</th>
                        <th className="p-3 text-right">Total Cargo</th>
                        <th className="p-3 text-right">Pagado</th>
                        <th className="p-3 text-right font-bold text-neutral-900">Saldo</th>
                        <th className="p-3 text-center">Estado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100 font-mono text-neutral-700">
                      {unitStatementData.charges?.map((c: any) => (
                        <tr key={c.id} className="hover:bg-neutral-50/80 transition-colors">
                          <td className="p-3 font-bold text-neutral-950">{c.period}</td>
                          <td className="p-3 font-sans text-neutral-900 font-medium">{c.concept}</td>
                          <td className="p-3 text-neutral-500">{c.dueDate}</td>
                          <td className="p-3 text-right">
                            <DualCurrencyAmount amount={c.amountBase} sourceCurrency={c.currency || currencyConfig.localCurrencyCode} config={currencyConfig} primary={currencyMode} align="right" secondaryClassName="text-[10px] font-mono text-neutral-400 font-normal" />
                          </td>
                          <td className="p-3 text-right text-amber-600 font-semibold">
                            <DualCurrencyAmount amount={c.moraAmount} sourceCurrency={c.currency || currencyConfig.localCurrencyCode} config={currencyConfig} primary={currencyMode} align="right" secondaryClassName="text-[10px] font-mono text-amber-500/80 font-normal" />
                          </td>
                          <td className="p-3 text-right text-neutral-800">
                            <DualCurrencyAmount amount={c.totalAmount} sourceCurrency={c.currency || currencyConfig.localCurrencyCode} config={currencyConfig} primary={currencyMode} align="right" secondaryClassName="text-[10px] font-mono text-neutral-400 font-normal" />
                          </td>
                          <td className="p-3 text-right text-emerald-600 font-semibold">
                            <DualCurrencyAmount amount={c.paidAmount} sourceCurrency={c.currency || currencyConfig.localCurrencyCode} config={currencyConfig} primary={currencyMode} align="right" secondaryClassName="text-[10px] font-mono text-emerald-500/80 font-normal" />
                          </td>
                          <td className="p-3 text-right font-black text-rose-600">
                            <DualCurrencyAmount amount={c.balance} sourceCurrency={c.currency || currencyConfig.localCurrencyCode} config={currencyConfig} primary={currencyMode} align="right" secondaryClassName="text-[10px] font-mono text-rose-400 font-normal" />
                          </td>
                          <td className="p-3 text-center">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase font-sans border ${
                                c.status === "paid"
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
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* =========================================================================
            3. TAB: INGRESOS VS EGRESOS (RF-M11-004)
           ========================================================================= */}
        {activeTab === "income-expenses" && (
          <div className="space-y-6">
            {/* Filter Bar */}
            <div className="bg-white rounded-2xl p-4 border border-neutral-200/80 shadow-xs flex flex-wrap gap-3 items-center text-neutral-700 no-print">
              <span className="text-xs font-semibold flex items-center gap-1.5 text-neutral-700">
                <Calendar className="w-4 h-4 text-neutral-950" />
                <span>Rango de Fecha:</span>
              </span>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="bg-neutral-50 border border-neutral-200 rounded-xl px-2.5 py-1.5 text-xs text-neutral-800 focus:outline-none"
              />
              <span className="text-xs text-neutral-500">hasta</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="bg-neutral-50 border border-neutral-200 rounded-xl px-2.5 py-1.5 text-xs text-neutral-800 focus:outline-none"
              />
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white rounded-3xl p-5 border border-neutral-200/80 shadow-xs hover:border-neutral-300 transition-all text-neutral-800">
                <div className="flex justify-between items-start">
                  <span className="text-xs font-semibold text-neutral-500">Ingresos Totales (Cobranzas)</span>
                  <div className="p-2 bg-emerald-50 rounded-xl border border-emerald-200">
                    <ArrowUpRight className="w-4 h-4 text-emerald-600" />
                  </div>
                </div>
                <div className="text-2xl sm:text-3xl font-black mt-2 text-emerald-600 font-mono">
                  <DualCurrencyAmount
                    amount={incomeExpensesData?.summary?.totalIncome || 0}
                    sourceCurrency={currencyConfig.localCurrencyCode}
                    config={currencyConfig}
                    primary={currencyMode}
                    secondaryClassName="text-xs font-mono text-emerald-500/80 font-normal"
                  />
                </div>
                <span className="text-[11px] text-neutral-400 font-medium">
                  {incomeExpensesData?.incomesCount || 0} pagos procesados
                </span>
              </div>

              <div className="bg-white rounded-3xl p-5 border border-neutral-200/80 shadow-xs hover:border-neutral-300 transition-all text-neutral-800">
                <div className="flex justify-between items-start">
                  <span className="text-xs font-semibold text-neutral-500">Egresos Totales (Gastos)</span>
                  <div className="p-2 bg-rose-50 rounded-xl border border-rose-200">
                    <ArrowDownRight className="w-4 h-4 text-rose-600" />
                  </div>
                </div>
                <div className="text-2xl sm:text-3xl font-black mt-2 text-rose-600 font-mono">
                  <DualCurrencyAmount
                    amount={incomeExpensesData?.summary?.totalExpenses || 0}
                    sourceCurrency={currencyConfig.localCurrencyCode}
                    config={currencyConfig}
                    primary={currencyMode}
                    secondaryClassName="text-xs font-mono text-rose-400 font-normal"
                  />
                </div>
                <span className="text-[11px] text-neutral-400 font-medium">
                  {incomeExpensesData?.expensesCount || 0} gastos operativos y proveedores
                </span>
              </div>

              <div className="bg-white rounded-3xl p-5 border border-neutral-200/80 shadow-xs hover:border-neutral-300 transition-all text-neutral-800">
                <div className="flex justify-between items-start">
                  <span className="text-xs font-semibold text-neutral-500">Flujo Neto de Caja</span>
                  <div className="p-2 bg-neutral-100 rounded-xl border border-neutral-300">
                    <BarChart3 className="w-4 h-4 text-neutral-950" />
                  </div>
                </div>
                <div
                  className={`text-2xl sm:text-3xl font-black mt-2 font-mono ${
                    Number(incomeExpensesData?.summary?.netBalance || 0) >= 0
                      ? "text-emerald-600"
                      : "text-rose-600"
                  }`}
                >
                  <DualCurrencyAmount
                    amount={incomeExpensesData?.summary?.netBalance || 0}
                    sourceCurrency={currencyConfig.localCurrencyCode}
                    config={currencyConfig}
                    primary={currencyMode}
                    secondaryClassName="text-xs font-mono text-neutral-500 font-normal"
                  />
                </div>
                <span className="text-[11px] text-neutral-400 font-medium">
                  {Number(incomeExpensesData?.summary?.netBalance || 0) >= 0 ? "Superávit operativo" : "Déficit del período"}
                </span>
              </div>
            </div>

            {/* Monthly Trend Table */}
            <div className="bg-white rounded-3xl border border-neutral-200/80 shadow-xs overflow-hidden">
              <div className="p-4 border-b border-neutral-100 flex items-center gap-2 bg-white text-neutral-900">
                <Calendar className="w-4 h-4 text-neutral-950" />
                <h3 className="text-sm font-bold text-neutral-900">Comparativo Mensual de Flujo</h3>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="bg-neutral-50 text-neutral-500 uppercase font-semibold text-[10px] tracking-wider border-b border-neutral-200/80 font-sans">
                    <tr>
                      <th className="p-3.5">Mes / Período</th>
                      <th className="p-3.5 text-right text-emerald-700">Ingresos (+)</th>
                      <th className="p-3.5 text-right text-rose-700">Egresos (-)</th>
                      <th className="p-3.5 text-right font-bold text-neutral-900">Balance Neto</th>
                      <th className="p-3.5 text-center font-sans">Resultado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100 text-neutral-700">
                    {incomeExpensesData?.timeline?.map((m: any, idx: number) => {
                      const balNum = Number(m.balance);
                      return (
                        <tr key={idx} className="hover:bg-neutral-50/80 transition-colors">
                          <td className="p-3.5 font-bold text-neutral-900 font-sans">{m.month}</td>
                          <td className="p-3.5 text-right text-emerald-600 font-semibold">
                            <DualCurrencyAmount amount={m.income} sourceCurrency={currencyConfig.localCurrencyCode} config={currencyConfig} primary={currencyMode} align="right" secondaryClassName="text-[10px] font-mono text-emerald-500/80 font-normal" />
                          </td>
                          <td className="p-3.5 text-right text-rose-600 font-semibold">
                            <DualCurrencyAmount amount={m.expenses} sourceCurrency={currencyConfig.localCurrencyCode} config={currencyConfig} primary={currencyMode} align="right" secondaryClassName="text-[10px] font-mono text-rose-400 font-normal" />
                          </td>
                          <td className={`p-3.5 text-right font-black ${balNum >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                            <DualCurrencyAmount amount={m.balance} sourceCurrency={currencyConfig.localCurrencyCode} config={currencyConfig} primary={currencyMode} align="right" secondaryClassName="text-[10px] font-mono text-neutral-400 font-normal" />
                          </td>
                          <td className="p-3.5 text-center font-sans">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                                balNum >= 0
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  : "bg-rose-50 text-rose-700 border-rose-200"
                              }`}
                            >
                              {balNum >= 0 ? "Superávit" : "Déficit"}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            4. TAB: PRESUPUESTO EJECUTADO VS REAL (RF-M11-005)
           ========================================================================= */}
        {activeTab === "budget" && (
          <div className="space-y-6">
            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white rounded-3xl p-5 border border-neutral-200/80 shadow-xs hover:border-neutral-300 transition-all text-neutral-800">
                <span className="text-xs font-semibold text-neutral-500">Presupuesto Asignado</span>
                <div className="text-2xl sm:text-3xl font-black mt-2 text-neutral-900 font-mono">
                  <DualCurrencyAmount amount={budgetData?.summary?.totalBudgeted || 0} sourceCurrency={currencyConfig.localCurrencyCode} config={currencyConfig} primary={currencyMode} secondaryClassName="text-xs font-mono text-neutral-500 font-normal" />
                </div>
                <span className="text-[11px] text-neutral-400 font-medium">total planificado en categorías</span>
              </div>

              <div className="bg-white rounded-3xl p-5 border border-neutral-200/80 shadow-xs hover:border-neutral-300 transition-all text-neutral-800">
                <span className="text-xs font-semibold text-neutral-500">Ejecutado Real</span>
                <div className="text-2xl sm:text-3xl font-black mt-2 text-neutral-950 font-mono">
                  <DualCurrencyAmount amount={budgetData?.summary?.totalExecuted || 0} sourceCurrency={currencyConfig.localCurrencyCode} config={currencyConfig} primary={currencyMode} secondaryClassName="text-xs font-mono text-neutral-500 font-normal" />
                </div>
                <span className="text-[11px] text-neutral-400 font-medium">
                  Tasa de ejecución: {budgetData?.summary?.overallExecutionRate || "0%"}
                </span>
              </div>

              <div className="bg-white rounded-3xl p-5 border border-neutral-200/80 shadow-xs hover:border-neutral-300 transition-all text-neutral-800">
                <span className="text-xs font-semibold text-neutral-500">Variación Presupuestaria</span>
                <div
                  className={`text-2xl sm:text-3xl font-black mt-2 font-mono ${
                    Number(budgetData?.summary?.totalVariance || 0) >= 0 ? "text-emerald-600" : "text-rose-600"
                  }`}
                >
                  <DualCurrencyAmount amount={budgetData?.summary?.totalVariance || 0} sourceCurrency={currencyConfig.localCurrencyCode} config={currencyConfig} primary={currencyMode} secondaryClassName="text-xs font-mono text-neutral-500 font-normal" />
                </div>
                <span className="text-[11px] text-neutral-400 font-medium">
                  {Number(budgetData?.summary?.totalVariance || 0) >= 0 ? "Ahorro / remanente" : "Excedido de presupuesto"}
                </span>
              </div>
            </div>

            {/* Categories Table */}
            <div className="bg-white rounded-3xl border border-neutral-200/80 shadow-xs overflow-hidden">
              <div className="p-4 border-b border-neutral-100 flex items-center gap-2 bg-white text-neutral-900 font-bold">
                <Target className="w-4 h-4 text-neutral-950" />
                <h3 className="text-sm font-bold text-neutral-900">Desglose por Categoría de Gasto</h3>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="bg-neutral-50 text-neutral-500 uppercase font-semibold text-[10px] tracking-wider border-b border-neutral-200/80 font-sans">
                    <tr>
                      <th className="p-3.5">Categoría</th>
                      <th className="p-3.5">Período</th>
                      <th className="p-3.5 text-right">Planificado</th>
                      <th className="p-3.5 text-right text-neutral-950">Ejecutado</th>
                      <th className="p-3.5 text-right">Variación</th>
                      <th className="p-3.5 text-center font-sans">% Ejecución</th>
                      <th className="p-3.5 text-center font-sans">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100 text-neutral-700">
                    {budgetData?.categories?.map((cat: any) => (
                      <tr key={cat.id} className="hover:bg-neutral-50/80 transition-colors">
                        <td className="p-3.5 font-bold text-neutral-900 font-sans">{cat.categoryName}</td>
                        <td className="p-3.5 text-neutral-500">{cat.period}</td>
                        <td className="p-3.5 text-right">
                          <DualCurrencyAmount amount={cat.budgetedAmount} sourceCurrency={cat.currency || currencyConfig.localCurrencyCode} config={currencyConfig} primary={currencyMode} align="right" secondaryClassName="text-[10px] font-mono text-neutral-400 font-normal" />
                        </td>
                        <td className="p-3.5 text-right text-neutral-950 font-semibold">
                          <DualCurrencyAmount amount={cat.executedAmount} sourceCurrency={cat.currency || currencyConfig.localCurrencyCode} config={currencyConfig} primary={currencyMode} align="right" secondaryClassName="text-[10px] font-mono text-neutral-400 font-normal" />
                        </td>
                        <td className={`p-3.5 text-right font-semibold ${cat.isOverBudget ? "text-rose-600" : "text-emerald-600"}`}>
                          <DualCurrencyAmount amount={cat.variance} sourceCurrency={cat.currency || currencyConfig.localCurrencyCode} config={currencyConfig} primary={currencyMode} align="right" secondaryClassName="text-[10px] font-mono text-neutral-400 font-normal" />
                        </td>
                        <td className="p-3.5 text-center font-sans font-bold text-neutral-800">{cat.executionRate}</td>
                        <td className="p-3.5 text-center font-sans">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                              cat.isOverBudget
                                ? "bg-rose-50 text-rose-700 border-rose-200"
                                : "bg-emerald-50 text-emerald-700 border-emerald-200"
                            }`}
                          >
                            {cat.isOverBudget ? "Sobregiro" : "En Rango"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            5. TAB: CONCILIACIÓN BANCARIA (RF-M11-006)
           ========================================================================= */}
        {activeTab === "reconciliation" && (
          <div className="space-y-6">
            <div className="bg-white rounded-3xl border border-neutral-200/80 shadow-xs overflow-hidden">
              <div className="p-4 border-b border-neutral-100 flex justify-between items-center bg-white text-neutral-900">
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-neutral-950" />
                  <span>Discrepancias e Incidencias de Conciliación Bancaria</span>
                </h3>
                <span className="text-xs text-neutral-500">
                  {reconciliationData?.discrepancies?.length || 0} discrepancias abiertas
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-neutral-50 text-neutral-500 uppercase font-semibold text-[10px] tracking-wider border-b border-neutral-200/80">
                    <tr>
                      <th className="p-3.5">ID Discrepancia</th>
                      <th className="p-3.5">Tipo</th>
                      <th className="p-3.5">Descripción</th>
                      <th className="p-3.5 text-right font-mono">Diferencia</th>
                      <th className="p-3.5 text-center">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100 font-mono text-neutral-700">
                    {reconciliationData?.discrepancies?.length === 0 && (
                      <tr>
                        <td colSpan={5} className="p-8 text-center text-neutral-400 font-sans">
                          No hay discrepancias bancarias abiertas en este condominio.
                        </td>
                      </tr>
                    )}
                    {reconciliationData?.discrepancies?.map((iss: any) => (
                      <tr key={iss.id} className="hover:bg-neutral-50/80 transition-colors">
                        <td className="p-3.5 text-neutral-400 text-[11px]">{iss.id.slice(0, 8)}...</td>
                        <td className="p-3.5 font-bold text-neutral-950 font-sans">{iss.issueType}</td>
                        <td className="p-3.5 font-sans text-neutral-700">{iss.description}</td>
                        <td className="p-3.5 text-right font-black text-rose-600">
                          <DualCurrencyAmount amount={iss.differenceAmount || 0} sourceCurrency={iss.currency || currencyConfig.localCurrencyCode} config={currencyConfig} primary={currencyMode} align="right" secondaryClassName="text-[10px] font-mono text-rose-400 font-normal" />
                        </td>
                        <td className="p-3.5 text-center font-sans">
                          <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 text-[10px] font-bold uppercase border border-rose-200">
                            {iss.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            6. TAB: CUENTAS POR PAGAR A PROVEEDORES (RF-M11-007)
           ========================================================================= */}
        {activeTab === "supplier-payables" && (
          <div className="space-y-6">
            {/* Aging and Payables Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div className="bg-white rounded-3xl p-5 border border-neutral-200/80 shadow-xs hover:border-neutral-300 transition-all text-neutral-800">
                <span className="text-xs font-semibold text-neutral-500">Deuda Total Proveedores</span>
                <div className="text-2xl font-black mt-1 text-rose-600 font-mono">
                  <DualCurrencyAmount amount={supplierPayablesData?.summary?.totalPending || 0} sourceCurrency={currencyConfig.localCurrencyCode} config={currencyConfig} primary={currencyMode} secondaryClassName="text-xs font-mono text-rose-400 font-normal" />
                </div>
                <span className="text-[10px] text-neutral-400 font-medium">
                  {supplierPayablesData?.summary?.overdueCount || 0} facturas vencidas
                </span>
              </div>

              <div className="bg-white rounded-3xl p-5 border border-neutral-200/80 shadow-xs hover:border-neutral-300 transition-all text-neutral-800">
                <span className="text-xs font-semibold text-neutral-500">Antigüedad 0 - 30 días</span>
                <div className="text-2xl font-black mt-1 text-emerald-600 font-mono">
                  <DualCurrencyAmount amount={supplierPayablesData?.summary?.aging?.current || 0} sourceCurrency={currencyConfig.localCurrencyCode} config={currencyConfig} primary={currencyMode} secondaryClassName="text-xs font-mono text-emerald-500/80 font-normal" />
                </div>
                <span className="text-[10px] text-neutral-400 font-medium">deuda corriente</span>
              </div>

              <div className="bg-white rounded-3xl p-5 border border-neutral-200/80 shadow-xs hover:border-neutral-300 transition-all text-neutral-800">
                <span className="text-xs font-semibold text-neutral-500">Antigüedad 31 - 60 días</span>
                <div className="text-2xl font-black mt-1 text-amber-600 font-mono">
                  <DualCurrencyAmount amount={supplierPayablesData?.summary?.aging?.thirtyToSixty || 0} sourceCurrency={currencyConfig.localCurrencyCode} config={currencyConfig} primary={currencyMode} secondaryClassName="text-xs font-mono text-amber-500/80 font-normal" />
                </div>
                <span className="text-[10px] text-neutral-400 font-medium">requiere atención</span>
              </div>

              <div className="bg-white rounded-3xl p-5 border border-neutral-200/80 shadow-xs hover:border-neutral-300 transition-all text-neutral-800">
                <span className="text-xs font-semibold text-neutral-500">Antigüedad &gt; 60 días</span>
                <div className="text-2xl font-black mt-1 text-rose-600 font-mono">
                  <DualCurrencyAmount amount={supplierPayablesData?.summary?.aging?.overSixty || 0} sourceCurrency={currencyConfig.localCurrencyCode} config={currencyConfig} primary={currencyMode} secondaryClassName="text-xs font-mono text-rose-400 font-normal" />
                </div>
                <span className="text-[10px] text-neutral-400 font-medium">crítica / mora</span>
              </div>
            </div>

            {/* Invoices Table */}
            <div className="bg-white rounded-3xl border border-neutral-200/80 shadow-xs overflow-hidden">
              <div className="p-4 border-b border-neutral-100 flex justify-between items-center bg-white text-neutral-900">
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-neutral-950" />
                  <span>Facturas de Proveedores y Cuentas por Pagar</span>
                </h3>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-neutral-50 text-neutral-500 uppercase font-semibold text-[10px] tracking-wider border-b border-neutral-200/80">
                    <tr>
                      <th className="p-3.5">Proveedor</th>
                      <th className="p-3.5">N° Factura</th>
                      <th className="p-3.5">Emisión</th>
                      <th className="p-3.5">Vencimiento</th>
                      <th className="p-3.5 text-right font-mono">Monto Total</th>
                      <th className="p-3.5 text-right font-mono">Monto Pagado</th>
                      <th className="p-3.5 text-right font-mono text-rose-600 font-bold">Saldo Pendiente</th>
                      <th className="p-3.5 text-center">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100 text-neutral-700">
                    {supplierPayablesData?.invoices?.map((inv: any) => (
                      <tr key={inv.id} className="hover:bg-neutral-50/80 transition-colors">
                        <td className="p-3.5 font-bold text-neutral-900">{inv.supplierName}</td>
                        <td className="p-3.5 font-mono text-neutral-950 font-semibold">{inv.invoiceNumber}</td>
                        <td className="p-3.5 text-neutral-500">{inv.issueDate}</td>
                        <td className="p-3.5 text-neutral-500">{inv.dueDate}</td>
                        <td className="p-3.5 text-right font-mono">
                          <DualCurrencyAmount amount={inv.amount} sourceCurrency={inv.currency || currencyConfig.localCurrencyCode} config={currencyConfig} primary={currencyMode} align="right" secondaryClassName="text-[10px] font-mono text-neutral-400 font-normal" />
                        </td>
                        <td className="p-3.5 text-right font-mono text-emerald-600">
                          <DualCurrencyAmount amount={inv.paidAmount} sourceCurrency={inv.currency || currencyConfig.localCurrencyCode} config={currencyConfig} primary={currencyMode} align="right" secondaryClassName="text-[10px] font-mono text-emerald-500/80 font-normal" />
                        </td>
                        <td className="p-3.5 text-right font-mono font-black text-rose-600">
                          <DualCurrencyAmount amount={inv.balance} sourceCurrency={inv.currency || currencyConfig.localCurrencyCode} config={currencyConfig} primary={currencyMode} align="right" secondaryClassName="text-[10px] font-mono text-rose-400 font-normal" />
                        </td>
                        <td className="p-3.5 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                              inv.isOverdue
                                ? "bg-rose-50 text-rose-700 border-rose-200"
                                : inv.status === "paid"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-amber-50 text-amber-700 border-amber-200"
                            }`}
                          >
                            {inv.isOverdue ? "Vencida" : inv.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            7. TAB: PAGOS PENDIENTES DE DATOS (RF-M11-008)
           ========================================================================= */}
        {activeTab === "pending-data" && (
          <div className="space-y-6">
            <div className="bg-white rounded-3xl border border-neutral-200/80 shadow-xs overflow-hidden">
              <div className="p-4 border-b border-neutral-100 flex justify-between items-center bg-white text-neutral-900">
                <div>
                  <h3 className="text-sm font-bold flex items-center gap-2">
                    <Clock className="w-4 h-4 text-amber-600" />
                    <span>Pagos con Datos Bancarios o Comprobantes Pendientes</span>
                  </h3>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Pagos aprobados preliminarmente que requieren que el residente complete referencia bancaria o teléfono pagador.
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-xs text-neutral-500">Total pendiente:</span>
                  <div className="text-lg font-black text-amber-600 font-mono">
                    <DualCurrencyAmount amount={pendingDataPaymentsData?.summary?.totalAmount || 0} sourceCurrency={currencyConfig.localCurrencyCode} config={currencyConfig} primary={currencyMode} align="right" secondaryClassName="text-xs font-mono text-amber-500/80 font-normal" />
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-neutral-50 text-neutral-500 uppercase font-semibold text-[10px] tracking-wider border-b border-neutral-200/80">
                    <tr>
                      <th className="p-3.5">ID Pago</th>
                      <th className="p-3.5">Unidad</th>
                      <th className="p-3.5 text-right font-mono">Monto</th>
                      <th className="p-3.5">Fecha Reportada</th>
                      <th className="p-3.5">Método</th>
                      <th className="p-3.5">Campos Faltantes</th>
                      <th className="p-3.5 text-center">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100 text-neutral-700">
                    {pendingDataPaymentsData?.payments?.length === 0 && (
                      <tr>
                        <td colSpan={7} className="p-8 text-center text-neutral-400 font-sans">
                          No hay pagos con datos pendientes en este momento.
                        </td>
                      </tr>
                    )}
                    {pendingDataPaymentsData?.payments?.map((p: any) => (
                      <tr key={p.id} className="hover:bg-neutral-50/80 transition-colors">
                        <td className="p-3.5 font-mono text-neutral-400 text-[11px]">{p.id.slice(0, 8)}...</td>
                        <td className="p-3.5 font-bold text-neutral-950 font-mono">{p.unitNumber || "N/A"}</td>
                        <td className="p-3.5 text-right font-mono font-black text-emerald-600">
                          <DualCurrencyAmount amount={p.amount} sourceCurrency={p.currency || currencyConfig.localCurrencyCode} config={currencyConfig} primary={currencyMode} align="right" secondaryClassName="text-[10px] font-mono text-emerald-500/80 font-normal" />
                        </td>
                        <td className="p-3.5 text-neutral-500">{p.paymentDate || "—"}</td>
                        <td className="p-3.5 uppercase text-neutral-700 font-semibold">{p.methodType}</td>
                        <td className="p-3.5">
                          <div className="flex flex-wrap gap-1">
                            {Array.isArray(p.missingFields) ? (
                              p.missingFields.map((f: string, i: number) => (
                                <span
                                  key={i}
                                  className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 text-[10px] font-mono border border-rose-200"
                                >
                                  {f}
                                </span>
                              ))
                            ) : (
                              <span className="text-neutral-500 text-[11px]">{String(p.missingFields)}</span>
                            )}
                          </div>
                        </td>
                        <td className="p-3.5 text-center">
                          <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[10px] font-bold uppercase border border-amber-200">
                            {p.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            8. TAB: HISTORIAL DE TRABAJOS DE EXPORTACIÓN (RF-M11-011, RF-M11-012)
           ========================================================================= */}
        {activeTab === "export-jobs" && (
          <div className="space-y-6">
            <div className="bg-white rounded-3xl border border-neutral-200/80 shadow-xs overflow-hidden">
              <div className="p-4 border-b border-neutral-100 flex justify-between items-center bg-white text-neutral-900">
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <Layers className="w-4 h-4 text-neutral-950" />
                  <span>Trabajos de Exportación Asíncronos (Grandes Volúmenes)</span>
                </h3>
                <button
                  onClick={loadActiveReport}
                  className="px-3.5 py-1.5 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-semibold border border-neutral-200 transition cursor-pointer"
                >
                  Actualizar Lista
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-neutral-50 text-neutral-500 uppercase font-semibold text-[10px] tracking-wider border-b border-neutral-200/80">
                    <tr>
                      <th className="p-3.5">ID Trabajo</th>
                      <th className="p-3.5">Tipo de Reporte</th>
                      <th className="p-3.5">Formato</th>
                      <th className="p-3.5">Fecha Creación</th>
                      <th className="p-3.5 text-center">Estado</th>
                      <th className="p-3.5 text-center">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100 font-mono text-neutral-700">
                    {(!exportJobsList || exportJobsList.length === 0) && (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-neutral-400 font-sans">
                          No hay exportaciones registradas recientemente.
                        </td>
                      </tr>
                    )}
                    {(exportJobsList || []).map((job) => (
                      <tr key={job.id} className="hover:bg-neutral-50/80 transition-colors">
                        <td className="p-3.5 text-neutral-400 text-[11px]">{job.id.slice(0, 8)}...</td>
                        <td className="p-3.5 font-bold text-neutral-950 font-sans uppercase">
                          {job.reportType?.replace(/_/g, " ")}
                        </td>
                        <td className="p-3.5 uppercase font-semibold text-neutral-700">{job.format}</td>
                        <td className="p-3.5 text-neutral-500 text-[11px]">
                          {new Date(job.createdAt).toLocaleString("es-ES")}
                        </td>
                        <td className="p-3.5 text-center font-sans">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                              job.status === "ready"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : job.status === "processing"
                                ? "bg-blue-50 text-blue-700 border-blue-200 animate-pulse"
                                : job.status === "failed"
                                ? "bg-rose-50 text-rose-700 border-rose-200"
                                : "bg-amber-50 text-amber-700 border-amber-200"
                            }`}
                          >
                            {job.status}
                          </span>
                        </td>
                        <td className="p-3.5 text-center font-sans">
                          {job.status === "ready" && job.downloadUrl ? (
                            <a
                              href={job.downloadUrl}
                              download={`${job.reportType}.${job.format === "excel" ? "xlsx" : job.format}`}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-xs transition cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Descargar</span>
                            </a>
                          ) : (
                            <span className="text-neutral-400 text-xs">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
