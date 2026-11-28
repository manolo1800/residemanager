"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Landmark,
  FileText,
  Upload,
  CheckCircle2,
  AlertTriangle,
  ArrowRightLeft,
  DollarSign,
  Plus,
  Search,
  Check,
  X,
  RefreshCw,
  TrendingDown,
  Layers,
  ChevronRight,
  ShieldCheck,
  CreditCard,
  Building,
  Clock,
  Sparkles,
  Link as LinkIcon,
  FileSpreadsheet,
  Copy,
  Info,
} from "lucide-react";
import { fetchApi } from "../../../lib/api";
import {
  formatDualCurrencyText,
  resolveCondoCurrencyConfig,
} from "../../../lib/currency";
import { DualCurrencyAmount } from "./DualCurrencyAmount";

interface BankReconciliationViewProps {
  condoDetails: any;
  currentUser: any;
  notify: (msg: string) => void;
  exchangeRate?: number;
  currencyMode?: "local" | "foreign";
}

export function BankReconciliationView({
  condoDetails,
  currentUser,
  notify,
  exchangeRate = 1,
  currencyMode = "local",
}: BankReconciliationViewProps) {
  const currencyConfig = useMemo(
    () => resolveCondoCurrencyConfig(condoDetails, exchangeRate),
    [condoDetails, exchangeRate]
  );
  // Navigation tabs
  const [activeTab, setActiveTab] = useState<
    "overview" | "matches" | "movements" | "accounts" | "imports" | "issues" | "commissions"
  >("overview");

  // Loading & Data states
  const [loading, setLoading] = useState<boolean>(true);
  const [overview, setOverview] = useState<any>(null);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [imports, setImports] = useState<any[]>([]);
  const [movements, setMovements] = useState<any[]>([]);
  const [matches, setMatches] = useState<any[]>([]);
  const [issues, setIssues] = useState<any[]>([]);
  const [paymentsList, setPaymentsList] = useState<any[]>([]);

  // Filters
  const [accountFilter, setAccountFilter] = useState<string>("all");
  const [movementSearch, setMovementSearch] = useState<string>("");
  const [movementCategoryFilter, setMovementCategoryFilter] = useState<string>("all");
  const [onlyOrphansFilter, setOnlyOrphansFilter] = useState<boolean>(false);
  const [matchStatusFilter, setMatchStatusFilter] = useState<string>("suggested");
  const [issueResolvedFilter, setIssueResolvedFilter] = useState<string>("unresolved");

  // Modals state
  const [showAccountModal, setShowAccountModal] = useState<boolean>(false);
  const [showImportModal, setShowImportModal] = useState<boolean>(false);
  const [showManualMatchModal, setShowManualMatchModal] = useState<boolean>(false);
  const [showResolveIssueModal, setShowResolveIssueModal] = useState<boolean>(false);
  const [selectedMovementForMatch, setSelectedMovementForMatch] = useState<any>(null);
  const [selectedIssueForResolve, setSelectedIssueForResolve] = useState<any>(null);

  // Forms
  const [accountForm, setAccountForm] = useState({
    bankCode: "0134",
    bankName: "Banesco Banco Universal",
    accountNumber: "",
    accountType: "corriente",
    currency: "VES",
    holderName: condoDetails?.name || "Condominio Residencias",
    holderTaxId: "J-31415926-5",
    parserKey: "banesco",
    balance: "0.00",
  });

  const [importForm, setImportForm] = useState({
    bankAccountId: "",
    filename: "extracto_bancario_banesco.txt",
    rawContent: "",
  });

  const [manualMatchForm, setManualMatchForm] = useState({
    paymentId: "",
    notes: "",
  });

  const [resolveIssueForm, setResolveIssueForm] = useState({
    resolutionNotes: "",
  });

  const condoId = condoDetails?.id;

  // Load all module data
  const loadData = async () => {
    if (!condoId) return;
    setLoading(true);
    try {
      const [
        accsRes,
        importsRes,
        movsRes,
        matchesRes,
        issuesRes,
        overviewRes,
        paymentsRes,
      ] = await Promise.all([
        fetchApi<any[]>(`/bank-accounts?condominiumId=${condoId}`, {}, condoId).catch(() => []),
        fetchApi<any[]>(`/bank-imports?condominiumId=${condoId}`, {}, condoId).catch(() => []),
        fetchApi<any[]>(`/bank-movements?condominiumId=${condoId}`, {}, condoId).catch(() => []),
        fetchApi<any[]>(`/reconciliation-matches?condominiumId=${condoId}`, {}, condoId).catch(() => []),
        fetchApi<any[]>(`/reconciliation-issues?condominiumId=${condoId}`, {}, condoId).catch(() => []),
        fetchApi<any>(`/bank-imports/overview?condominiumId=${condoId}`, {}, condoId).catch(() => null),
        fetchApi<any[]>(`/payments?condominiumId=${condoId}`, {}, condoId).catch(() => []),
      ]);

      setAccounts(accsRes || []);
      setImports(importsRes || []);
      setMovements(movsRes || []);
      setMatches(matchesRes || []);
      setIssues(issuesRes || []);
      setOverview(overviewRes);
      setPaymentsList(paymentsRes || []);

      if (accsRes && accsRes.length > 0 && !importForm.bankAccountId) {
        setImportForm((prev) => ({ ...prev, bankAccountId: accsRes[0].id }));
      }
    } catch (err: any) {
      console.error("Error loading reconciliation data:", err);
      notify("Error cargando datos de conciliación bancaria");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [condoId]);

  // Demo sample statement helper
  const handleLoadDemoStatement = () => {
    const demoBanescoTxt = `01/10/2026;881290;SALDO INICIAL BANESCO;+44500,00;44500,00
02/10/2026;982341;PAGO MOVIL C2P BCO MERCANTIL REF 982341;+105,00;44605,00
05/10/2026;884120;TRANSFERENCIA MISMO BANCO REF 884120;+150,00;44755,00
07/10/2026;772109;PAGO MOVIL P2P REF 772109 CARLOS MENDOZA;+80,00;44835,00
08/10/2026;550012;PAGO MOVIL REF 550012 APTO B-101;+95,00;44930,00
08/10/2026;000001;COMISION MANTENIMIENTO CUENTA / SERVICIO BANESCO;-3,50;44926,50
09/10/2026;000002;COMISION PAGO MOVIL C2P INTERBANCARIO;-1,25;44925,25
10/10/2026;441982;TRANSF INTERBANCARIA PAGO CUOTA OCTUBRE REF 441982;+220,00;45145,25`;

    setImportForm({
      ...importForm,
      filename: "extracto_banesco_octubre_demo.txt",
      rawContent: demoBanescoTxt,
    });
    notify("Extracto de prueba Banesco cargado en el formulario");
  };

  // Submit Account
  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountForm.accountNumber || accountForm.accountNumber.length < 10) {
      notify("El número de cuenta debe tener al menos 10 dígitos");
      return;
    }

    try {
      await fetchApi(
        "/bank-accounts",
        {
          method: "POST",
          body: JSON.stringify({
            ...accountForm,
            condominiumId: condoId,
          }),
        },
        condoId
      );
      notify("Cuenta bancaria creada exitosamente");
      setShowAccountModal(false);
      setAccountForm({
        bankCode: "0134",
        bankName: "Banesco Banco Universal",
        accountNumber: "",
        accountType: "corriente",
        currency: "VES",
        holderName: condoDetails?.name || "Condominio",
        holderTaxId: "J-31415926-5",
        parserKey: "banesco",
        balance: "0.00",
      });
      loadData();
    } catch (err: any) {
      notify(err.message || "Error al registrar cuenta bancaria");
    }
  };

  // Submit Bank Import
  const handleUploadImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importForm.bankAccountId) {
      notify("Seleccione una cuenta bancaria destino");
      return;
    }
    if (!importForm.rawContent.trim()) {
      notify("El contenido del extracto bancario no puede estar vacío");
      return;
    }

    try {
      const res: any = await fetchApi(
        "/bank-imports",
        {
          method: "POST",
          body: JSON.stringify({
            condominiumId: condoId,
            bankAccountId: importForm.bankAccountId,
            filename: importForm.filename,
            rawContent: importForm.rawContent,
          }),
        },
        condoId
      );

      notify(
        `Importación exitosa: ${res.totalMovements} movimientos procesados (${res.suggestedMatches} sugerencias generadas)`
      );
      setShowImportModal(false);
      setImportForm({
        bankAccountId: accounts[0]?.id || "",
        filename: "extracto_bancario.txt",
        rawContent: "",
      });
      loadData();
      setActiveTab("matches");
    } catch (err: any) {
      notify(err.message || "Error procesando extracto bancario");
    }
  };

  // Approve Match
  const handleApproveMatch = async (matchId: string) => {
    try {
      await fetchApi(
        `/reconciliation-matches/${matchId}/approve`,
        {
          method: "PATCH",
          body: JSON.stringify({ notes: "Aprobado desde panel de conciliación" }),
        },
        condoId
      );
      notify("Match aprobado y conciliado exitosamente");
      loadData();
    } catch (err: any) {
      notify(err.message || "Error al aprobar match");
    }
  };

  // Reject Match
  const handleRejectMatch = async (matchId: string) => {
    try {
      await fetchApi(
        `/reconciliation-matches/${matchId}/reject`,
        {
          method: "PATCH",
          body: JSON.stringify({ notes: "Descartado por administrador" }),
        },
        condoId
      );
      notify("Sugerencia rechazada");
      loadData();
    } catch (err: any) {
      notify(err.message || "Error al rechazar match");
    }
  };

  // Manual Match
  const handleManualMatchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMovementForMatch || !manualMatchForm.paymentId) {
      notify("Debe seleccionar un pago para conciliar");
      return;
    }

    try {
      await fetchApi(
        "/reconciliation-matches/manual",
        {
          method: "POST",
          body: JSON.stringify({
            condominiumId: condoId,
            bankMovementId: selectedMovementForMatch.id,
            paymentId: manualMatchForm.paymentId,
            notes: manualMatchForm.notes || "Conciliado manualmente",
          }),
        },
        condoId
      );
      notify("Movimiento conciliado manualmente con el pago");
      setShowManualMatchModal(false);
      setSelectedMovementForMatch(null);
      setManualMatchForm({ paymentId: "", notes: "" });
      loadData();
    } catch (err: any) {
      notify(err.message || "Error al conciliar manualmente");
    }
  };

  // Resolve Issue
  const handleResolveIssueSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIssueForResolve) return;

    try {
      await fetchApi(
        `/reconciliation-issues/${selectedIssueForResolve.id}/resolve`,
        {
          method: "PATCH",
          body: JSON.stringify({
            resolutionNotes: resolveIssueForm.resolutionNotes || "Inconsistencia auditada y resuelta",
          }),
        },
        condoId
      );
      notify("Inconsistencia marcada como resuelta");
      setShowResolveIssueModal(false);
      setSelectedIssueForResolve(null);
      setResolveIssueForm({ resolutionNotes: "" });
      loadData();
    } catch (err: any) {
      notify(err.message || "Error al resolver inconsistencia");
    }
  };

  // Classify Movement
  const handleClassify = async (movementId: string, category: string) => {
    try {
      await fetchApi(
        `/bank-movements/${movementId}/classify`,
        {
          method: "PATCH",
          body: JSON.stringify({ category }),
        },
        condoId
      );
      notify(`Movimiento clasificado como "${category}"`);
      loadData();
    } catch (err: any) {
      notify(err.message || "Error al clasificar movimiento");
    }
  };

  // Filtered movements
  const filteredMovements = useMemo(() => {
    return movements.filter((m) => {
      if (accountFilter !== "all" && m.bankAccountId !== accountFilter) return false;
      if (onlyOrphansFilter && m.isMatched) return false;
      if (movementCategoryFilter !== "all" && m.category !== movementCategoryFilter) return false;
      if (movementSearch) {
        const q = movementSearch.toLowerCase();
        const matchRef = (m.reference || "").toLowerCase().includes(q);
        const matchDesc = (m.description || "").toLowerCase().includes(q);
        const matchAmt = (m.amount || "").toString().includes(q);
        if (!matchRef && !matchDesc && !matchAmt) return false;
      }
      return true;
    });
  }, [movements, accountFilter, onlyOrphansFilter, movementCategoryFilter, movementSearch]);

  // Filtered matches
  const filteredMatches = useMemo(() => {
    return matches.filter((match) => {
      if (matchStatusFilter !== "all" && match.status !== matchStatusFilter) return false;
      return true;
    });
  }, [matches, matchStatusFilter]);

  // Filtered issues
  const filteredIssues = useMemo(() => {
    return issues.filter((issue) => {
      if (issueResolvedFilter === "unresolved" && issue.resolved) return false;
      if (issueResolvedFilter === "resolved" && !issue.resolved) return false;
      return true;
    });
  }, [issues, issueResolvedFilter]);

  // Commissions list (BR-022)
  const commissionsList = useMemo(() => {
    return movements.filter((m) => m.category === "commission");
  }, [movements]);

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Top Header Card - Consistent with StaffPayrollView, BillingView & ResidentsOwnersView */}
      <div className="bg-[#0A0A0A] rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden border border-neutral-800">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-80 h-80 bg-white/5 rounded-full blur-3xl pointer-events-none" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-neutral-800 text-neutral-300 text-xs font-semibold backdrop-blur-md border border-neutral-700">
              <Landmark className="w-3.5 h-3.5" />
              <span>Fase 8: Conciliación Bancaria Automatizada</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Conciliación Bancaria y Extractos TXT
            </h1>
            <p className="text-neutral-300 text-sm max-w-2xl leading-relaxed">
              Cruce automatizado de extractos bancarios con pagos registrados por residentes, motor de scoring de confianza (BR-019),
              auditoría de inconsistencias (BR-020) y registro automático de comisiones operativas (BR-022).
            </p>
          </div>

          <div className="flex items-center flex-wrap gap-3">
            <button
              onClick={() => setShowImportModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-neutral-950 hover:bg-neutral-800 text-white rounded-xl font-medium shadow-lg shadow-sm transition-all text-xs active:scale-95 cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              Importar Extracto TXT
            </button>
            <button
              onClick={() => setShowAccountModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-xl font-medium transition-all text-xs active:scale-95 shadow-sm backdrop-blur-md cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Nueva Cuenta
            </button>
            <button
              onClick={loadData}
              disabled={loading}
              className="p-2.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-xl transition-all cursor-pointer backdrop-blur-md"
              title="Recargar datos"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin text-indigo-400" : ""}`} />
            </button>
          </div>
        </div>
      </div>

      {/* Global Key Metrics Cards - Consistent with PaymentsManagementView & BillingView */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white rounded-3xl p-4 border border-neutral-200/80 shadow-xs hover:border-neutral-300 transition-all text-neutral-800">
          <span className="text-xs font-semibold text-neutral-500 flex items-center gap-1.5">
            <CreditCard className="w-3.5 h-3.5 text-neutral-950" /> Cuentas Activas
          </span>
          <span className="text-2xl font-black text-neutral-900 mt-1 block">
            {accounts.length}
          </span>
          <span className="text-[11px] text-neutral-400 font-medium">Multi-moneda (VES / USD)</span>
        </div>

        <div className="bg-white rounded-3xl p-4 border border-neutral-200/80 shadow-xs hover:border-neutral-300 transition-all text-neutral-800">
          <span className="text-xs font-semibold text-neutral-500 flex items-center gap-1.5">
            <DollarSign className="w-3.5 h-3.5 text-emerald-600" /> Saldo Registrado
          </span>
          <span className="text-2xl font-black text-emerald-600 mt-1 block">
            <DualCurrencyAmount
              amount={overview ? Number(overview.totalBalance) : 0}
              sourceCurrency={currencyConfig.localCurrencyCode}
              config={currencyConfig}
              primary={currencyMode}
              secondaryClassName="text-xs font-mono text-emerald-500/80 font-normal"
            />
          </span>
          <span className="text-[11px] text-neutral-400 font-medium">Cuentas conciliadas</span>
        </div>

        <div className="bg-white rounded-3xl p-4 border border-neutral-200/80 shadow-xs hover:border-neutral-300 transition-all text-neutral-800">
          <span className="text-xs font-semibold text-neutral-500 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" /> Tasa Conciliada
          </span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-black text-blue-600">
              {overview?.reconciliationRate ?? 0}%
            </span>
            <span className="text-xs text-neutral-400 font-medium">
              ({overview?.matchedCount ?? 0}/{overview?.totalMovements ?? 0})
            </span>
          </div>
          <div className="w-full bg-neutral-100 h-1.5 rounded-full overflow-hidden mt-1.5">
            <div
              className="bg-blue-600 h-full rounded-full transition-all duration-500"
              style={{ width: `${overview?.reconciliationRate ?? 0}%` }}
            />
          </div>
        </div>

        <div className="bg-white rounded-3xl p-4 border border-neutral-200/80 shadow-xs hover:border-neutral-300 transition-all text-neutral-800">
          <span className="text-xs font-semibold text-neutral-500 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Sugerencias
          </span>
          <span className="text-2xl font-black text-amber-500 mt-1 block">
            {matches.filter((m) => m.status === "suggested").length}
          </span>
          <span className="text-[11px] text-neutral-400 font-medium">Pendientes de revisión</span>
        </div>

        <div className="bg-white rounded-3xl p-4 border border-neutral-200/80 shadow-xs hover:border-neutral-300 transition-all text-neutral-800">
          <span className="text-xs font-semibold text-neutral-500 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-rose-500" /> Inconsistencias
          </span>
          <span className="text-2xl font-black text-rose-500 mt-1 block">
            {issues.filter((i) => !i.resolved).length}
          </span>
          <span className="text-[11px] text-neutral-400 font-medium">Requieren auditoría</span>
        </div>

        <div className="bg-white rounded-3xl p-4 border border-neutral-200/80 shadow-xs hover:border-neutral-300 transition-all text-neutral-800">
          <span className="text-xs font-semibold text-neutral-500 flex items-center gap-1.5">
            <TrendingDown className="w-3.5 h-3.5 text-purple-600" /> Comisiones
          </span>
          <span className="text-2xl font-black text-purple-600 mt-1 block">
            {commissionsList.length}
          </span>
          <span className="text-[11px] text-neutral-400 font-medium">Gastos operativos auto</span>
        </div>
      </div>

      {/* Navigation Sub-Tabs - Exact pill style matching BillingView, SettingsView & ResidentsOwnersView */}
      <div className="bg-white rounded-2xl p-2 shadow-xs border border-neutral-200/80 flex flex-wrap gap-2 text-xs font-semibold">
        {[
          { id: "overview", label: "Visión General", icon: Landmark },
          {
            id: "matches",
            label: "Sugerencias de Conciliación",
            icon: Sparkles,
            badge: matches.filter((m) => m.status === "suggested").length,
          },
          {
            id: "movements",
            label: "Extractos & Movimientos",
            icon: ArrowRightLeft,
            badge: movements.filter((m) => !m.isMatched).length,
          },
          { id: "accounts", label: "Cuentas Bancarias", icon: CreditCard },
          { id: "imports", label: "Historial de Importaciones", icon: FileText },
          {
            id: "issues",
            label: "Inconsistencias (BR-020)",
            icon: AlertTriangle,
            badge: issues.filter((i) => !i.resolved).length,
            badgeColor: "rose",
          },
          { id: "commissions", label: "Comisiones Bancarias", icon: DollarSign },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition cursor-pointer ${
                isActive
                  ? "bg-neutral-950 text-white shadow-sm"
                  : "text-neutral-600 hover:bg-neutral-100"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {tab.badge !== undefined && tab.badge > 0 && (
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                    tab.badgeColor === "rose"
                      ? "bg-rose-500 text-white"
                      : isActive
                      ? "bg-neutral-1000 text-white"
                      : "bg-neutral-200 text-neutral-700"
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ========================================================= */}
      {/* TAB 1: VISIÓN GENERAL                                    */}
      {/* ========================================================= */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          {/* Quick Action Cards in clean homogeneous white card style */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="bg-white rounded-3xl p-6 shadow-sm border border-neutral-200/80 flex flex-col justify-between hover:border-neutral-300 transition-all">
              <div>
                <div className="flex items-center justify-between text-neutral-950">
                  <span className="text-xs font-bold uppercase tracking-wider">
                    Motor de Matching (BR-019)
                  </span>
                  <Sparkles className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-bold text-neutral-900 mt-2">
                  {matches.filter((m) => m.status === "suggested").length} Sugerencias Listas
                </h3>
                <p className="text-neutral-500 text-xs mt-1">
                  Cruce algorítmico entre pagos registrados por residentes y movimientos bancarios mediante scoring de confianza.
                </p>
              </div>
              <button
                onClick={() => setActiveTab("matches")}
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-neutral-950 hover:text-neutral-950 transition-colors"
              >
                Revisar sugerencias pendientes <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-white rounded-3xl p-6 shadow-sm border border-neutral-200/80 flex flex-col justify-between hover:border-emerald-300 transition-all">
              <div>
                <div className="flex items-center justify-between text-emerald-600">
                  <span className="text-xs font-bold uppercase tracking-wider">
                    Importador de Extractos (RF-M08-002)
                  </span>
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-bold text-neutral-900 mt-2">
                  Subir Archivo TXT
                </h3>
                <p className="text-neutral-500 text-xs mt-1">
                  Parser especializado para extractos bancarios Banesco, Mercantil y BDV con normalización de signos y montos.
                </p>
              </div>
              <button
                onClick={() => setShowImportModal(true)}
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 hover:text-emerald-800 transition-colors"
              >
                Importar nuevo extracto <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-white rounded-3xl p-6 shadow-sm border border-neutral-200/80 flex flex-col justify-between hover:border-rose-300 transition-all">
              <div>
                <div className="flex items-center justify-between text-rose-600">
                  <span className="text-xs font-bold uppercase tracking-wider">
                    Bandeja de Huérfanos (RF-M08-008)
                  </span>
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-bold text-neutral-900 mt-2">
                  {movements.filter((m) => !m.isMatched).length} Movimientos sin Match
                </h3>
                <p className="text-neutral-500 text-xs mt-1">
                  Créditos bancarios recibidos que aún no han sido asociados a un pago registrado por residente.
                </p>
              </div>
              <button
                onClick={() => {
                  setOnlyOrphansFilter(true);
                  setActiveTab("movements");
                }}
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-rose-600 hover:text-rose-800 transition-colors"
              >
                Ver movimientos huérfanos <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Accounts Summary Cards */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-neutral-800 flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-neutral-950" />
                Cuentas Bancarias del Condominio
              </h3>
              <button
                onClick={() => setActiveTab("accounts")}
                className="text-xs font-semibold text-neutral-950 hover:text-neutral-950"
              >
                Ver configuración completa →
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {accounts.map((acc) => (
                <div
                  key={acc.id}
                  className="bg-white rounded-3xl p-5 shadow-sm border border-neutral-200/80 hover:border-neutral-300 transition-all flex flex-col justify-between"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-700 uppercase">
                        {acc.currency} • {acc.accountType}
                      </span>
                      <h4 className="text-base font-bold text-neutral-900 mt-2">{acc.bankName}</h4>
                      <p className="text-xs text-neutral-500 font-mono mt-0.5">
                        {acc.accountNumber}
                      </p>
                    </div>
                    <div className="p-2.5 bg-neutral-100 text-neutral-950 rounded-2xl">
                      <Landmark className="w-5 h-5" />
                    </div>
                  </div>

                  <div className="mt-5 pt-4 border-t border-neutral-100 flex items-center justify-between">
                    <div>
                      <span className="text-[11px] text-neutral-400 block font-medium">Saldo en Cuenta</span>
                      <span className="text-lg font-black text-neutral-900">
                        <DualCurrencyAmount
                          amount={acc.balance || 0}
                          sourceCurrency={acc.currency}
                          config={currencyConfig}
                          primary={currencyMode}
                          secondaryClassName="text-[11px] font-mono text-neutral-400 font-normal"
                        />
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-[11px] text-neutral-400 block font-medium">Parser Activo</span>
                      <span className="text-xs font-bold text-emerald-600">
                        {acc.parserKey.toUpperCase()}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 2: SUGERENCIAS DE MATCHING (BR-019, BR-021)          */}
      {/* ========================================================= */}
      {activeTab === "matches" && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl p-4 border border-neutral-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="text-xs text-neutral-500 font-semibold">Filtrar por estado:</span>
              <div className="inline-flex bg-neutral-100 p-1 rounded-xl border border-neutral-200 text-xs font-semibold">
                {(["suggested", "approved", "rejected", "all"] as const).map((st) => (
                  <button
                    key={st}
                    onClick={() => setMatchStatusFilter(st)}
                    className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                      matchStatusFilter === st
                        ? "bg-neutral-950 text-white shadow-xs"
                        : "text-neutral-600 hover:text-neutral-900"
                    }`}
                  >
                    {st === "suggested" && "Sugeridos"}
                    {st === "approved" && "Aprobados"}
                    {st === "rejected" && "Rechazados"}
                    {st === "all" && "Todos"}
                  </button>
                ))}
              </div>
            </div>

            <div className="text-xs text-neutral-500 font-medium">
              Mostrando <strong className="text-neutral-900">{filteredMatches.length}</strong> coincidencias
            </div>
          </div>

          {filteredMatches.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-3xl border border-neutral-200/80 shadow-sm">
              <Sparkles className="w-12 h-12 text-neutral-400 mx-auto mb-3" />
              <h3 className="text-base font-bold text-neutral-800">No hay sugerencias con este filtro</h3>
              <p className="text-xs text-neutral-500 max-w-sm mx-auto mt-1">
                Puedes importar un extracto bancario en TXT para que el motor de conciliación genere sugerencias automáticas.
              </p>
              <button
                onClick={() => setShowImportModal(true)}
                className="mt-4 px-4 py-2 bg-neutral-950 hover:bg-neutral-800 text-white rounded-xl text-xs font-bold shadow-sm cursor-pointer"
              >
                Importar extracto ahora
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredMatches.map((m) => {
                const score = parseFloat(m.confidenceScore || "0");
                const isHigh = score >= 90;
                const isMed = score >= 75 && score < 90;

                return (
                  <div
                    key={m.id}
                    className="bg-white border border-neutral-200/80 hover:border-neutral-300 rounded-3xl p-6 shadow-sm transition-all"
                  >
                    {/* Header bar of Match */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-neutral-100">
                      <div className="flex items-center gap-3">
                        <span
                          className={`text-xs px-2.5 py-1 rounded-full font-bold flex items-center gap-1.5 ${
                            isHigh
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : isMed
                              ? "bg-amber-50 text-amber-700 border border-amber-200"
                              : "bg-purple-50 text-purple-700 border border-purple-200"
                          }`}
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          Score: {score}% • {isHigh ? "Alta Confianza" : isMed ? "Media Confianza" : "Sugerencia Parcial"}
                        </span>
                        <span className="text-xs text-neutral-500 font-medium">
                          {m.matchType === "auto" ? "Detección Automática" : "Conciliación Manual"}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        {m.status === "suggested" && (
                          <>
                            <button
                              onClick={() => handleApproveMatch(m.id)}
                              className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm active:scale-95 transition-all cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" /> Aprobar Conciliación
                            </button>
                            <button
                              onClick={() => handleRejectMatch(m.id)}
                              className="px-3 py-1.5 bg-neutral-100 hover:bg-rose-50 text-neutral-700 hover:text-rose-700 rounded-xl text-xs font-semibold border border-neutral-200 transition-all cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" /> Rechazar
                            </button>
                          </>
                        )}
                        {m.status === "approved" && (
                          <span className="text-xs px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Conciliado & Aprobado
                          </span>
                        )}
                        {m.status === "rejected" && (
                          <span className="text-xs px-3 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-semibold flex items-center gap-1">
                            <X className="w-3.5 h-3.5" /> Descartado
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Split Comparison Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                      {/* Left: Bank Movement */}
                      <div className="bg-neutral-50 border border-neutral-200/80 rounded-2xl p-4">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-neutral-600 uppercase tracking-wider flex items-center gap-1.5">
                            <Landmark className="w-3.5 h-3.5 text-neutral-950" /> Movimiento Bancario
                          </span>
                          <span className="text-xs font-mono text-emerald-700 font-bold bg-emerald-100/80 px-2 py-0.5 rounded border border-emerald-200">
                            <DualCurrencyAmount
                              amount={m.movementAmount}
                              sourceCurrency={m.currency || currencyConfig.localCurrencyCode}
                              config={currencyConfig}
                              primary={currencyMode}
                              prefix="+"
                              layout="inline"
                              secondaryClassName="text-[10px] font-mono text-emerald-600/80 font-normal"
                            />
                          </span>
                        </div>

                        <div className="mt-3 space-y-1.5 text-xs">
                          <div className="flex justify-between">
                            <span className="text-neutral-500">Banco:</span>
                            <span className="text-neutral-800 font-semibold">{m.bankName || "Banesco"}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-neutral-500">Fecha extracto:</span>
                            <span className="text-neutral-800 font-mono">{m.movementDate}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-neutral-500">Referencia bancaria:</span>
                            <span className="text-neutral-950 font-mono font-bold bg-neutral-100 px-1.5 py-0.5 rounded border border-neutral-300">
                              {m.movementReference || "N/A"}
                            </span>
                          </div>
                          <div className="pt-1 text-neutral-500">
                            <span className="block text-[11px] text-neutral-400">Descripción:</span>
                            <span className="text-neutral-700 text-[11px] line-clamp-2">
                              {m.movementDescription}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Right: SGC Resident Payment */}
                      <div className="bg-neutral-50 border border-neutral-200/80 rounded-2xl p-4">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-neutral-600 uppercase tracking-wider flex items-center gap-1.5">
                            <Building className="w-3.5 h-3.5 text-blue-600" /> Pago Registrado en SGC
                          </span>
                          <span className="text-xs font-mono text-blue-700 font-bold bg-blue-100/80 px-2 py-0.5 rounded border border-blue-200">
                            <DualCurrencyAmount
                              amount={m.paymentAmount || 0}
                              sourceCurrency={m.paymentCurrency || currencyConfig.localCurrencyCode}
                              config={currencyConfig}
                              primary={currencyMode}
                              layout="inline"
                              secondaryClassName="text-[10px] font-mono text-blue-600/80 font-normal"
                            />
                          </span>
                        </div>

                        <div className="mt-3 space-y-1.5 text-xs">
                          <div className="flex justify-between">
                            <span className="text-neutral-500">Unidad / Inmueble:</span>
                            <span className="text-neutral-800 font-bold">{m.unitCode || "Apto B-101"}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-neutral-500">Fecha de pago:</span>
                            <span className="text-neutral-800 font-mono">{m.paymentDate || "N/A"}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-neutral-500">Referencia registrada:</span>
                            <span className="text-neutral-950 font-mono font-bold bg-neutral-100 px-1.5 py-0.5 rounded border border-neutral-300">
                              {m.paymentReference || "N/A"}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-neutral-500">Estado del pago:</span>
                            <span className="text-amber-700 font-semibold capitalize">{m.paymentStatus || "pending"}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Footer Reason / Notes */}
                    {m.notes && (
                      <div className="mt-3 text-xs text-neutral-600 bg-neutral-50 p-3 rounded-xl border border-neutral-200 flex items-center gap-2">
                        <Info className="w-3.5 h-3.5 text-neutral-950 flex-shrink-0" />
                        <span>Criterio de scoring: {m.notes}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 3: EXTRACTOS Y MOVIMIENTOS BANCARIOS                 */}
      {/* ========================================================= */}
      {activeTab === "movements" && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="bg-white p-4 rounded-2xl border border-neutral-200/80 shadow-xs flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center flex-wrap gap-3 flex-1">
              <div className="relative min-w-[240px]">
                <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Buscar por referencia, descripción..."
                  value={movementSearch}
                  onChange={(e) => setMovementSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs text-neutral-800 placeholder-neutral-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950"
                />
              </div>

              <select
                value={accountFilter}
                onChange={(e) => setAccountFilter(e.target.value)}
                className="px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs text-neutral-700 focus:outline-none focus:border-neutral-950"
              >
                <option value="all">Todas las Cuentas</option>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.bankName} ({a.currency})
                  </option>
                ))}
              </select>

              <select
                value={movementCategoryFilter}
                onChange={(e) => setMovementCategoryFilter(e.target.value)}
                className="px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs text-neutral-700 focus:outline-none focus:border-neutral-950"
              >
                <option value="all">Todas las Categorías</option>
                <option value="mobile_payment">Pago Móvil</option>
                <option value="transfer">Transferencia</option>
                <option value="commission">Comisión</option>
                <option value="service_charge">Cargo de Servicio</option>
                <option value="other">Otro</option>
              </select>

              <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-neutral-700 bg-neutral-50 px-3 py-2 rounded-xl border border-neutral-200">
                <input
                  type="checkbox"
                  checked={onlyOrphansFilter}
                  onChange={(e) => setOnlyOrphansFilter(e.target.checked)}
                  className="rounded text-neutral-950 focus:ring-0"
                />
                Solo Huérfanos (Sin Match)
              </label>
            </div>

            <div className="text-xs text-neutral-500 font-medium">
              Total: <strong className="text-neutral-900">{filteredMovements.length}</strong> movimientos
            </div>
          </div>

          {/* Movements Table */}
          <div className="bg-white rounded-3xl border border-neutral-200/80 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-neutral-700">
                <thead className="bg-neutral-50 uppercase tracking-wider text-[11px] text-neutral-500 font-bold border-b border-neutral-200/80">
                  <tr>
                    <th className="py-3 px-4">Fecha</th>
                    <th className="py-3 px-4">Referencia</th>
                    <th className="py-3 px-4">Descripción</th>
                    <th className="py-3 px-4">Categoría</th>
                    <th className="py-3 px-4 text-right">Monto</th>
                    <th className="py-3 px-4 text-center">Estado Conciliado</th>
                    <th className="py-3 px-4 text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {filteredMovements.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center py-8 text-neutral-400">
                        No se encontraron movimientos con los filtros aplicados.
                      </td>
                    </tr>
                  ) : (
                    filteredMovements.map((mov) => (
                      <tr key={mov.id} className="hover:bg-neutral-50/80 transition-colors">
                        <td className="py-3 px-4 font-mono text-neutral-600">{mov.movementDate}</td>
                        <td className="py-3 px-4">
                          <span className="font-mono text-neutral-950 font-bold bg-neutral-100 px-2 py-0.5 rounded border border-neutral-300">
                            {mov.reference || "S/R"}
                          </span>
                        </td>
                        <td className="py-3 px-4 max-w-xs truncate text-neutral-800 font-medium" title={mov.description}>
                          {mov.description}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              mov.category === "mobile_payment"
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : mov.category === "commission"
                                ? "bg-purple-50 text-purple-700 border border-purple-200"
                                : mov.category === "transfer"
                                ? "bg-blue-50 text-blue-700 border border-blue-200"
                                : "bg-neutral-100 text-neutral-700 border border-neutral-200"
                            }`}
                          >
                            {mov.category.replace("_", " ")}
                          </span>
                        </td>
                        <td
                          className={`py-3 px-4 text-right font-mono font-bold ${
                            mov.direction === "credit" ? "text-emerald-600" : "text-rose-600"
                          }`}
                        >
                          <DualCurrencyAmount
                            amount={mov.amount}
                            sourceCurrency={mov.currency || currencyConfig.localCurrencyCode}
                            config={currencyConfig}
                            primary={currencyMode}
                            prefix={mov.direction === "credit" ? "+" : "-"}
                            align="right"
                            secondaryClassName="text-[10px] font-mono text-neutral-400 font-normal"
                          />
                        </td>
                        <td className="py-3 px-4 text-center">
                          {mov.isMatched ? (
                            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full font-bold border border-emerald-200">
                              <CheckCircle2 className="w-3 h-3" /> Conciliado
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full font-bold border border-amber-200">
                              <Clock className="w-3 h-3" /> Pendiente
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-center">
                          {!mov.isMatched && mov.direction === "credit" && (
                            <button
                              onClick={() => {
                                setSelectedMovementForMatch(mov);
                                setShowManualMatchModal(true);
                              }}
                              className="px-2.5 py-1 bg-neutral-950 hover:bg-neutral-800 text-white rounded-lg text-[11px] font-bold shadow-xs transition-colors cursor-pointer"
                            >
                              Vincular a Pago
                            </button>
                          )}
                          {!mov.isMatched && mov.direction === "debit" && mov.category !== "commission" && (
                            <button
                              onClick={() => handleClassify(mov.id, "commission")}
                              className="px-2.5 py-1 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-[11px] font-bold shadow-xs transition-colors cursor-pointer"
                            >
                              Marcar Comisión
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 4: CUENTAS BANCARIAS (RF-M08-001)                    */}
      {/* ========================================================= */}
      {activeTab === "accounts" && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-base font-bold text-neutral-800">Cuentas Bancarias Registradas</h3>
              <p className="text-xs text-neutral-500">
                Cuentas activas del condominio para recepción de fondos y conciliación de extractos.
              </p>
            </div>
            <button
              onClick={() => setShowAccountModal(true)}
              className="px-4 py-2.5 bg-neutral-950 hover:bg-neutral-800 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Agregar Cuenta Bancaria
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {accounts.map((acc) => (
              <div
                key={acc.id}
                className="bg-white rounded-3xl p-6 shadow-sm border border-neutral-200/80 hover:border-neutral-300 transition-all flex flex-col justify-between"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-950 border border-neutral-300">
                      {acc.currency}
                    </span>
                    <h4 className="text-lg font-bold text-neutral-900 mt-2">{acc.bankName}</h4>
                    <span className="text-xs text-neutral-500 capitalize">{acc.accountType}</span>
                  </div>
                  <div className="p-3 bg-neutral-100 rounded-2xl text-neutral-950">
                    <Landmark className="w-6 h-6" />
                  </div>
                </div>

                <div className="mt-4 p-3 bg-neutral-50 rounded-2xl border border-neutral-200/70">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-neutral-500 font-medium">Número de Cuenta:</span>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(acc.accountNumber);
                        notify("Número de cuenta copiado");
                      }}
                      className="text-neutral-950 hover:text-neutral-950 flex items-center gap-1 font-mono font-bold cursor-pointer"
                    >
                      {acc.accountNumber} <Copy className="w-3 h-3" />
                    </button>
                  </div>
                  <div className="flex justify-between items-center text-xs mt-1.5">
                    <span className="text-neutral-500 font-medium">Titular:</span>
                    <span className="text-neutral-800 font-semibold">{acc.holderName}</span>
                  </div>
                  {acc.holderTaxId && (
                    <div className="flex justify-between items-center text-xs mt-1">
                      <span className="text-neutral-500 font-medium">RIF / Cédula:</span>
                      <span className="text-neutral-800 font-semibold">{acc.holderTaxId}</span>
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-4 border-t border-neutral-100 flex items-center justify-between">
                  <div>
                    <span className="text-[11px] text-neutral-400 block font-medium">Saldo Conciliado</span>
                    <span className="text-xl font-black text-neutral-900">
                      <DualCurrencyAmount
                        amount={acc.balance || 0}
                        sourceCurrency={acc.currency}
                        config={currencyConfig}
                        primary={currencyMode}
                        secondaryClassName="text-xs font-mono text-neutral-400 font-normal"
                      />
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[11px] text-neutral-400 block font-medium">Parser TXT</span>
                    <span className="text-xs font-bold text-neutral-950 uppercase">
                      {acc.parserKey}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 5: HISTORIAL DE IMPORTACIONES TXT                     */}
      {/* ========================================================= */}
      {activeTab === "imports" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-base font-bold text-neutral-800">Historial de Importaciones Bancarias</h3>
              <p className="text-xs text-neutral-500">
                Registro de archivos TXT procesados por el motor de extractos.
              </p>
            </div>
            <button
              onClick={() => setShowImportModal(true)}
              className="px-4 py-2.5 bg-neutral-950 hover:bg-neutral-800 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-xs cursor-pointer"
            >
              <Upload className="w-4 h-4" /> Importar Nuevo Archivo
            </button>
          </div>

          <div className="bg-white rounded-3xl border border-neutral-200/80 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-neutral-700">
                <thead className="bg-neutral-50 uppercase tracking-wider text-[11px] text-neutral-500 font-bold border-b border-neutral-200/80">
                  <tr>
                    <th className="py-3 px-4">Fecha Subida</th>
                    <th className="py-3 px-4">Archivo</th>
                    <th className="py-3 px-4">Cuenta Destino</th>
                    <th className="py-3 px-4 text-center">Movimientos</th>
                    <th className="py-3 px-4 text-right">Total Créditos</th>
                    <th className="py-3 px-4 text-right">Total Débitos</th>
                    <th className="py-3 px-4 text-center">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {imports.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center py-8 text-neutral-400">
                        No hay importaciones registradas aún.
                      </td>
                    </tr>
                  ) : (
                    imports.map((imp) => (
                      <tr key={imp.id} className="hover:bg-neutral-50/80 transition-colors">
                        <td className="py-3 px-4 font-mono text-neutral-600">
                          {new Date(imp.createdAt).toLocaleDateString("es-VE")}
                        </td>
                        <td className="py-3 px-4 font-bold text-neutral-900 flex items-center gap-2">
                          <FileText className="w-4 h-4 text-neutral-950" />
                          {imp.filename}
                        </td>
                        <td className="py-3 px-4">{imp.bankName || "Banesco"}</td>
                        <td className="py-3 px-4 text-center font-bold text-neutral-900">
                          {imp.totalMovements}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-emerald-600 font-bold">
                          <DualCurrencyAmount
                            amount={imp.totalCredits}
                            sourceCurrency={imp.currency || currencyConfig.localCurrencyCode}
                            config={currencyConfig}
                            primary={currencyMode}
                            prefix="+"
                            align="right"
                            secondaryClassName="text-[10px] font-mono text-emerald-500/80 font-normal"
                          />
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-rose-600 font-bold">
                          <DualCurrencyAmount
                            amount={imp.totalDebits}
                            sourceCurrency={imp.currency || currencyConfig.localCurrencyCode}
                            config={currencyConfig}
                            primary={currencyMode}
                            prefix="-"
                            align="right"
                            secondaryClassName="text-[10px] font-mono text-rose-400 font-normal"
                          />
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                              imp.status === "completed"
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : "bg-rose-50 text-rose-700 border border-rose-200"
                            }`}
                          >
                            {imp.status.toUpperCase()}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 6: INCONSISTENCIAS Y AUDITORÍA (BR-020)               */}
      {/* ========================================================= */}
      {activeTab === "issues" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center bg-white p-4 rounded-2xl border border-neutral-200/80 shadow-xs">
            <div>
              <h3 className="text-base font-bold text-neutral-900 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-500" />
                Reporte de Inconsistencias (BR-020)
              </h3>
              <p className="text-xs text-neutral-500">
                Auditoría transversal: movimientos huérfanos, pagos sin extracto, duplicados y diferencias de monto.
              </p>
            </div>
            <div className="inline-flex bg-neutral-100 p-1 rounded-xl border border-neutral-200 text-xs font-semibold">
              <button
                onClick={() => setIssueResolvedFilter("unresolved")}
                className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                  issueResolvedFilter === "unresolved"
                    ? "bg-rose-600 text-white shadow-xs"
                    : "text-neutral-600 hover:text-neutral-900"
                }`}
              >
                Abiertas ({issues.filter((i) => !i.resolved).length})
              </button>
              <button
                onClick={() => setIssueResolvedFilter("resolved")}
                className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                  issueResolvedFilter === "resolved"
                    ? "bg-emerald-600 text-white shadow-xs"
                    : "text-neutral-600 hover:text-neutral-900"
                }`}
              >
                Resueltas ({issues.filter((i) => i.resolved).length})
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {filteredIssues.length === 0 ? (
              <div className="text-center py-12 bg-white rounded-3xl border border-neutral-200/80 shadow-sm">
                <ShieldCheck className="w-12 h-12 text-emerald-500 mx-auto mb-2" />
                <h4 className="text-base font-bold text-neutral-800">¡No hay inconsistencias en este estado!</h4>
                <p className="text-xs text-neutral-500 mt-1">
                  Todos los movimientos y pagos coinciden con las políticas contables.
                </p>
              </div>
            ) : (
              filteredIssues.map((issue) => (
                <div
                  key={issue.id}
                  className={`p-5 rounded-2xl border flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all shadow-xs ${
                    issue.resolved
                      ? "bg-white border-neutral-200 text-neutral-500"
                      : "bg-white border-rose-200 text-neutral-800"
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs px-2 py-0.5 rounded-full font-bold uppercase bg-rose-50 text-rose-700 border border-rose-200">
                        {issue.issueType.replace("_", " ")}
                      </span>
                      <span className="text-xs text-neutral-500 font-mono">
                        Ref: {issue.movementReference || issue.paymentReference || "S/R"}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-neutral-800 mt-1">
                      {issue.details?.reason || "Inconsistencia detectada en conciliación"}
                    </p>
                    {issue.resolutionNotes && (
                      <p className="text-[11px] text-emerald-700 bg-emerald-50 p-2 rounded-xl border border-emerald-200 mt-1">
                        Resolución: {issue.resolutionNotes} (por {issue.resolverName || "Admin"})
                      </p>
                    )}
                  </div>

                  <div>
                    {!issue.resolved ? (
                      <button
                        onClick={() => {
                          setSelectedIssueForResolve(issue);
                          setShowResolveIssueModal(true);
                        }}
                        className="px-3.5 py-1.5 bg-neutral-100 hover:bg-emerald-600 hover:text-white text-neutral-700 rounded-xl text-xs font-bold border border-neutral-200 transition-all flex items-center gap-1.5 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" /> Marcar como Resuelta
                      </button>
                    ) : (
                      <span className="text-xs text-emerald-600 font-bold flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4" /> Resuelta
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 7: COMISIONES BANCARIAS -> GASTO (BR-022)             */}
      {/* ========================================================= */}
      {activeTab === "commissions" && (
        <div className="space-y-4">
          <div className="bg-white p-5 rounded-3xl border border-neutral-200/80 shadow-xs">
            <h3 className="text-base font-bold text-neutral-900 flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-purple-600" />
              Gestión de Comisiones Bancarias (BR-022)
            </h3>
            <p className="text-xs text-neutral-500 mt-1">
              Las comisiones bancarias detectadas en los extractos TXT se registran automáticamente como gastos operativos del condominio bajo la categoría "Comisiones Bancarias".
            </p>
          </div>

          <div className="bg-white rounded-3xl border border-neutral-200/80 overflow-hidden shadow-xs">
            <table className="w-full text-left text-xs text-neutral-700">
              <thead className="bg-neutral-50 uppercase tracking-wider text-[11px] text-neutral-500 font-bold border-b border-neutral-200/80">
                <tr>
                  <th className="py-3 px-4">Fecha</th>
                  <th className="py-3 px-4">Referencia</th>
                  <th className="py-3 px-4">Descripción del Débito</th>
                  <th className="py-3 px-4 text-right">Monto Comisión</th>
                  <th className="py-3 px-4 text-center">Gasto Operativo SGC</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {commissionsList.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-8 text-neutral-400">
                      No hay comisiones registradas en los extractos actuales.
                    </td>
                  </tr>
                ) : (
                  commissionsList.map((comm) => (
                    <tr key={comm.id} className="hover:bg-neutral-50/80 transition-colors">
                      <td className="py-3 px-4 font-mono text-neutral-600">{comm.movementDate}</td>
                      <td className="py-3 px-4 font-mono text-neutral-950 font-bold">{comm.reference || "000001"}</td>
                      <td className="py-3 px-4 text-neutral-800 font-medium">{comm.description}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-purple-700">
                        <DualCurrencyAmount
                          amount={comm.amount}
                          sourceCurrency={comm.currency || currencyConfig.localCurrencyCode}
                          config={currencyConfig}
                          primary={currencyMode}
                          align="right"
                          secondaryClassName="text-[10px] font-mono text-purple-400 font-normal"
                        />
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full font-bold border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3" /> Registrado en Gastos
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 1: NUEVA CUENTA BANCARIA                            */}
      {/* ========================================================= */}
      {showAccountModal && (
        <div className="fixed inset-0 bg-neutral-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 w-full max-w-lg shadow-2xl border border-neutral-200 relative animate-in fade-in zoom-in-95">
            <div className="flex justify-between items-center pb-3 border-b border-neutral-100">
              <h3 className="text-lg font-bold text-neutral-900 flex items-center gap-2">
                <Landmark className="w-5 h-5 text-neutral-950" />
                Registrar Cuenta Bancaria
              </h3>
              <button
                onClick={() => setShowAccountModal(false)}
                className="text-neutral-400 hover:text-neutral-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateAccount} className="space-y-4 mt-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-600 font-bold mb-1">Banco</label>
                  <select
                    value={accountForm.bankCode}
                    onChange={(e) => {
                      const code = e.target.value;
                      let name = "Banesco Banco Universal";
                      if (code === "0105") name = "Banco Mercantil";
                      if (code === "0102") name = "Banco de Venezuela";
                      setAccountForm({
                        ...accountForm,
                        bankCode: code,
                        bankName: name,
                        parserKey: code === "0105" ? "mercantil" : "banesco",
                      });
                    }}
                    className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950"
                  >
                    <option value="0134">Banesco Banco Universal (0134)</option>
                    <option value="0105">Banco Mercantil (0105)</option>
                    <option value="0102">Banco de Venezuela (0102)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-neutral-600 font-bold mb-1">Moneda</label>
                  <select
                    value={accountForm.currency}
                    onChange={(e) => setAccountForm({ ...accountForm, currency: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950"
                  >
                    <option value="VES">Bolívares (VES)</option>
                    <option value="USD">Dólares Custodia (USD)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-neutral-600 font-bold mb-1">
                  Número de Cuenta (20 dígitos)
                </label>
                <input
                  type="text"
                  placeholder="01340000000000000000"
                  value={accountForm.accountNumber}
                  onChange={(e) => setAccountForm({ ...accountForm, accountNumber: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-800 font-mono focus:bg-white focus:outline-none focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-600 font-bold mb-1">Titular</label>
                  <input
                    type="text"
                    value={accountForm.holderName}
                    onChange={(e) => setAccountForm({ ...accountForm, holderName: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950"
                    required
                  />
                </div>
                <div>
                  <label className="block text-neutral-600 font-bold mb-1">RIF / Cédula</label>
                  <input
                    type="text"
                    value={accountForm.holderTaxId}
                    onChange={(e) => setAccountForm({ ...accountForm, holderTaxId: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950"
                  />
                </div>
              </div>

              <div>
                <label className="block text-neutral-600 font-bold mb-1">Saldo Inicial</label>
                <input
                  type="number"
                  step="0.01"
                  value={accountForm.balance}
                  onChange={(e) => setAccountForm({ ...accountForm, balance: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-800 font-mono focus:bg-white focus:outline-none focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => setShowAccountModal(false)}
                  className="px-4 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-xl font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-neutral-950 hover:bg-neutral-800 text-white rounded-xl font-bold shadow-md shadow-sm cursor-pointer"
                >
                  Guardar Cuenta
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 2: IMPORTAR EXTRACTO TXT                            */}
      {/* ========================================================= */}
      {showImportModal && (
        <div className="fixed inset-0 bg-neutral-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 w-full max-w-2xl shadow-2xl border border-neutral-200 relative max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95">
            <div className="flex justify-between items-center pb-3 border-b border-neutral-100">
              <h3 className="text-lg font-bold text-neutral-900 flex items-center gap-2">
                <Upload className="w-5 h-5 text-neutral-950" />
                Importar Extracto Bancario TXT
              </h3>
              <button
                onClick={() => setShowImportModal(false)}
                className="text-neutral-400 hover:text-neutral-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUploadImport} className="space-y-4 mt-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-600 font-bold mb-1">
                    Cuenta Bancaria Destino
                  </label>
                  <select
                    value={importForm.bankAccountId}
                    onChange={(e) =>
                      setImportForm({ ...importForm, bankAccountId: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950"
                    required
                  >
                    {accounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.bankName} - {a.accountNumber.slice(-4)} ({a.currency})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-neutral-600 font-bold mb-1">
                    Nombre del Archivo
                  </label>
                  <input
                    type="text"
                    value={importForm.filename}
                    onChange={(e) => setImportForm({ ...importForm, filename: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950"
                    required
                  />
                </div>
              </div>

              {/* Demo button */}
              <div className="p-4 bg-neutral-100 border border-neutral-300 rounded-2xl flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-neutral-950 block">
                    ¿Quieres probar el importador rápidamente?
                  </span>
                  <span className="text-[11px] text-neutral-950">
                    Carga un extracto Banesco de prueba con pagos móviles, transferencias y comisiones.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleLoadDemoStatement}
                  className="px-3.5 py-1.5 bg-neutral-950 hover:bg-neutral-800 text-white rounded-xl text-xs font-bold shadow-xs transition-all flex-shrink-0 cursor-pointer"
                >
                  Cargar Demo
                </button>
              </div>

              <div>
                <label className="block text-neutral-600 font-bold mb-1">
                  Contenido del Extracto TXT (o pega las líneas del banco)
                </label>
                <textarea
                  rows={8}
                  placeholder={`Fecha;Referencia;Descripcion;Monto;Saldo
02/10/2026;982341;PAGO MOVIL C2P BCO MERCANTIL;+105,00;44605,00`}
                  value={importForm.rawContent}
                  onChange={(e) => setImportForm({ ...importForm, rawContent: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-2xl text-neutral-800 font-mono text-[11px] focus:bg-white focus:outline-none focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950"
                  required
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => setShowImportModal(false)}
                  className="px-4 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-xl font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-neutral-950 hover:bg-neutral-800 text-white rounded-xl font-bold shadow-md shadow-sm cursor-pointer"
                >
                  Procesar y Conciliar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 3: VINCULAR MANUALMENTE A UN PAGO                   */}
      {/* ========================================================= */}
      {showManualMatchModal && selectedMovementForMatch && (
        <div className="fixed inset-0 bg-neutral-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 w-full max-w-lg shadow-2xl border border-neutral-200 relative animate-in fade-in zoom-in-95">
            <div className="flex justify-between items-center pb-3 border-b border-neutral-100">
              <h3 className="text-lg font-bold text-neutral-900 flex items-center gap-2">
                <LinkIcon className="w-5 h-5 text-neutral-950" />
                Vincular Manualmente con Pago
              </h3>
              <button
                onClick={() => setShowManualMatchModal(false)}
                className="text-neutral-400 hover:text-neutral-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-3 p-4 bg-neutral-50 rounded-2xl border border-neutral-200 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-neutral-500">Movimiento:</span>
                <span className="text-emerald-700 font-bold font-mono">
                  <DualCurrencyAmount
                    amount={selectedMovementForMatch.amount}
                    sourceCurrency={selectedMovementForMatch.currency || currencyConfig.localCurrencyCode}
                    config={currencyConfig}
                    primary={currencyMode}
                    prefix="+"
                    layout="inline"
                    secondaryClassName="text-[10px] font-mono text-emerald-600/80 font-normal"
                  />
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Referencia:</span>
                <span className="text-neutral-950 font-mono font-bold">
                  {selectedMovementForMatch.reference || "S/R"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Fecha:</span>
                <span className="text-neutral-800 font-semibold">{selectedMovementForMatch.movementDate}</span>
              </div>
            </div>

            <form onSubmit={handleManualMatchSubmit} className="space-y-4 mt-4 text-xs">
              <div>
                <label className="block text-neutral-600 font-bold mb-1">
                  Seleccionar Pago del Condominio
                </label>
                <select
                  value={manualMatchForm.paymentId}
                  onChange={(e) =>
                    setManualMatchForm({ ...manualMatchForm, paymentId: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950"
                  required
                >
                  <option value="">-- Seleccionar Pago --</option>
                  {paymentsList.map((p) => (
                    <option key={p.id} value={p.id}>
                      Ref: {p.referenceNumber || "S/R"} •{" "}
                      {formatDualCurrencyText(p.amount, p.currency, currencyConfig, {
                        primary: currencyMode,
                      })}{" "}
                      • {p.paymentDate} • ({p.status})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-neutral-600 font-bold mb-1">
                  Notas de Justificación
                </label>
                <input
                  type="text"
                  placeholder="Ej: Aprobado tras verificar comprobante en WhatsApp"
                  value={manualMatchForm.notes}
                  onChange={(e) =>
                    setManualMatchForm({ ...manualMatchForm, notes: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => setShowManualMatchModal(false)}
                  className="px-4 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-xl font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-neutral-950 hover:bg-neutral-800 text-white rounded-xl font-bold shadow-md shadow-sm cursor-pointer"
                >
                  Confirmar Conciliación
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 4: RESOLVER INCONSISTENCIA                          */}
      {/* ========================================================= */}
      {showResolveIssueModal && selectedIssueForResolve && (
        <div className="fixed inset-0 bg-neutral-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 w-full max-w-md shadow-2xl border border-neutral-200 relative animate-in fade-in zoom-in-95">
            <div className="flex justify-between items-center pb-3 border-b border-neutral-100">
              <h3 className="text-lg font-bold text-neutral-900 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                Resolver Inconsistencia
              </h3>
              <button
                onClick={() => setShowResolveIssueModal(false)}
                className="text-neutral-400 hover:text-neutral-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleResolveIssueSubmit} className="space-y-4 mt-4 text-xs">
              <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-200 text-neutral-700">
                <span className="font-bold text-rose-600 uppercase text-[10px] block">
                  {selectedIssueForResolve.issueType}
                </span>
                <p className="mt-1 text-neutral-700 font-semibold">
                  {selectedIssueForResolve.details?.reason || "Inconsistencia bancaria"}
                </p>
              </div>

              <div>
                <label className="block text-neutral-600 font-bold mb-1">
                  Notas de Auditoría / Resolución
                </label>
                <textarea
                  rows={3}
                  placeholder="Explique cómo fue resuelta o validada..."
                  value={resolveIssueForm.resolutionNotes}
                  onChange={(e) =>
                    setResolveIssueForm({ ...resolveIssueForm, resolutionNotes: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => setShowResolveIssueModal(false)}
                  className="px-4 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-xl font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold shadow-md shadow-emerald-600/30 cursor-pointer"
                >
                  Marcar como Resuelta
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
