"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Building2,
  Bell,
  CheckCircle2,
  AlertCircle,
  Plus,
  RefreshCw,
  LogOut,
  Calendar,
  Wallet,
  Receipt,
  FileSpreadsheet,
  Check,
  CreditCard,
  Building,
  TrendingDown,
  TrendingUp,
  Layers,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  PieChart,
  LayoutDashboard,
  Users,
  Settings,
  Menu,
  X,
  Home,
  ShieldCheck,
  Sparkles,
  User,
} from "lucide-react";
import { fetchApi, getCurrentUser, logout } from "../../lib/api";
import {
  normalizeCurrencyCode,
  resolveCondoCurrencyConfig,
} from "../../lib/currency";
import { generateCondominiumCode } from "@sgc/contracts";
import { MonthlyChart } from "./components/MonthlyChart";
import { SavingsChart } from "./components/SavingsChart";
import { UpcomingBills } from "./components/UpcomingBills";
import { SettingsView } from "./components/SettingsView";
import { QuickPaymentModal } from "./components/QuickPaymentModal";
import { QuickPayrollModal } from "./components/QuickPayrollModal";
import { ResidentsOwnersView } from "./components/ResidentsOwnersView";
import { ResidentPortalView } from "./components/ResidentPortalView";
import { BillingView } from "./components/BillingView";
import { PaymentsManagementView } from "./components/PaymentsManagementView";
import { ExpensesSuppliersView } from "./components/ExpensesSuppliersView";
import { StaffPayrollView } from "./components/StaffPayrollView";
import { ReportsView } from "./components/ReportsView";

export default function DashboardPage() {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [condos, setCondos] = useState<any[]>([]);
  const [selectedCondoId, setSelectedCondoId] = useState<string>("");
  const [activeNavTab, setActiveNavTab] = useState<
    "dashboard" | "owners" | "billing" | "payroll" | "accounts" | "expenses" | "reports" | "settings" | "resident-portal"
  >("dashboard");
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isCondoSelectorOpen, setIsCondoSelectorOpen] = useState(false);

  const isResidentOnly = Boolean(
    currentUser?.roles?.includes("resident") &&
    !currentUser?.isSuperAdmin &&
    !currentUser?.roles?.includes("tenant_admin") &&
    !currentUser?.roles?.includes("condo_admin")
  );

  // Helper para generar iniciales estilo Gmail (primera letra del nombre + primera letra del apellido)
  const getUserInitials = (name?: string, email?: string) => {
    if (name && name.trim()) {
      const parts = name.trim().split(/\s+/).filter(Boolean);
      if (parts.length >= 2) {
        return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
      }
      if (parts.length === 1 && parts[0].length >= 2) {
        return parts[0].slice(0, 2).toUpperCase();
      }
      return (parts[0]?.[0] || "U").toUpperCase();
    }
    if (email && email.trim()) {
      return email.slice(0, 2).toUpperCase();
    }
    return "AD";
  };
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Data states
  const [structures, setStructures] = useState<any[]>([]);
  const [units, setUnits] = useState<any[]>([]);
  const [commonAreas, setCommonAreas] = useState<any[]>([]);
  const [parkingSpots, setParkingSpots] = useState<any[]>([]);
  const [condoDetails, setCondoDetails] = useState<any>(null);
  const [dashboardCurrencyMode, setDashboardCurrencyMode] = useState<"local" | "foreign" | "both">("local");
  const [exchangeRate, setExchangeRate] = useState<number>(1);
  const [exchangeRateMeta, setExchangeRateMeta] = useState<{
    source: string;
    fetchedAt?: string;
    syncing?: boolean;
  }>({
    source: "Tasa activa",
  });
  const [isEditingExchangeRate, setIsEditingExchangeRate] = useState(false);
  const [manualRateInput, setManualRateInput] = useState("");
  const [rawDashboardData, setRawDashboardData] = useState<{
    budgetsRes: any;
    cashflowRes: any;
    expensesList: any[];
    paymentsList: any[];
    chargesList: any[];
    invoicesList: any[];
    currentPeriod: string;
  }>({
    budgetsRes: null,
    cashflowRes: null,
    expensesList: [],
    paymentsList: [],
    chargesList: [],
    invoicesList: [],
    currentPeriod: new Date().toISOString().slice(0, 7),
  });
  const [dashboardSummary, setDashboardSummary] = useState({
    totalBudgeted: 0,
    totalSpent: 0,
    totalRemaining: 0,
    budgetPercentage: 0,
    totalIncome: 0,
    totalExpenses: 0,
    netBalance: 0,
    totalBilled: 0,
    totalPending: 0,
    totalRecovered: 0,
    upcomingBills: [] as any[],
  });

  // Modals
  const [showNewCondoModal, setShowNewCondoModal] = useState(false);
  const [showNewStructModal, setShowNewStructModal] = useState(false);
  const [showNewUnitModal, setShowNewUnitModal] = useState(false);
  const [showCsvModal, setShowCsvModal] = useState(false);
  const [showNewAreaModal, setShowNewAreaModal] = useState(false);
  const [showNewParkingModal, setShowNewParkingModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showPayrollModal, setShowPayrollModal] = useState(false);

  // Editing state trackers
  const [editingStruct, setEditingStruct] = useState<any | null>(null);
  const [editingUnit, setEditingUnit] = useState<any | null>(null);
  const [editingArea, setEditingArea] = useState<any | null>(null);
  const [editingParking, setEditingParking] = useState<any | null>(null);

  // Forms
  const [newCondoForm, setNewCondoForm] = useState({
    code: "",
    name: "",
    type: "buildings",
    address: "",
    baseCurrency: "USD",
  });

  const [newStructForm, setNewStructForm] = useState<{
    name: string;
    kind: string;
    floors: number | string;
    housingCount: number | string;
    numberingType: string;
    hasPrivateParking: boolean;
    parkingSpotsPerOwner: number | string;
  }>({
    name: "",
    kind: "building",
    floors: 1,
    housingCount: 1,
    numberingType: "floor_apt_number",
    hasPrivateParking: false,
    parkingSpotsPerOwner: 1,
  });

  const [newUnitForm, setNewUnitForm] = useState<{
    code: string;
    structureId: string;
    floor: number | string;
    type: string;
    areaM2: string;
    aliquotPct: string;
    status: string;
  }>({
    code: "",
    structureId: "",
    floor: 1,
    type: "apartment",
    areaM2: "",
    aliquotPct: "",
    status: "active",
  });

  const [csvContent, setCsvContent] = useState(
    "codigo,estructura,piso,tipo,area,alicuota\n4-A,Torre A,4,apartment,125.00,2.750\n4-B,Torre A,4,apartment,125.00,2.750\n3-A,Torre B,3,apartment,110.00,2.400"
  );
  const [csvResult, setCsvResult] = useState<any>(null);

  const [newAreaForm, setNewAreaForm] = useState<{
    name: string;
    type: string;
    capacity: number | string;
  }>({
    name: "",
    type: "pool",
    capacity: 30,
  });

  const [newParkingForm, setNewParkingForm] = useState({
    code: "",
    type: "resident",
    assignedUnitId: "",
  });

  const [settingsForm, setSettingsForm] = useState<{
    baseCurrency: string;
    foreignCurrency: string;
    foreignCurrencyEnabled: boolean;
    taxExempt: boolean;
    taxRate: number | string;
    moraType: string;
    moraValue: number | string;
    partialPaymentsEnabled: boolean;
  }>({
    baseCurrency: "USD",
    foreignCurrency: "",
    foreignCurrencyEnabled: false,
    taxExempt: false,
    taxRate: 16,
    moraType: "percentage",
    moraValue: 5,
    partialPaymentsEnabled: true,
  });

  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const notify = (msg: string, isError = false) => {
    if (isError) {
      setActionError(msg);
      setTimeout(() => setActionError(null), 4000);
    } else {
      setActionSuccess(msg);
      setTimeout(() => setActionSuccess(null), 4000);
    }
  };

  // Load user
  useEffect(() => {
    async function loadUser() {
      const stored = getCurrentUser();
      if (stored) {
        setCurrentUser(stored);
        if (
          stored.roles?.includes("resident") &&
          !stored.isSuperAdmin &&
          !stored.roles?.includes("tenant_admin") &&
          !stored.roles?.includes("condo_admin")
        ) {
          setActiveNavTab("resident-portal");
        }
      }
      try {
        const me = await fetchApi<any>("/auth/me");
        if (me) {
          setCurrentUser(me);
          if (
            me.roles?.includes("resident") &&
            !me.isSuperAdmin &&
            !me.roles?.includes("tenant_admin") &&
            !me.roles?.includes("condo_admin")
          ) {
            setActiveNavTab("resident-portal");
          }
        }
      } catch {
        // demo fallback
      }
    }
    loadUser();
  }, []);

  // 1. Load Condominiums
  useEffect(() => {
    async function loadCondos() {
      try {
        const list = await fetchApi<any[]>("/condominiums");
        setCondos(list);
        if (list.length > 0 && !selectedCondoId) {
          setSelectedCondoId(list[0].id);
        }
      } catch (err: any) {
        console.error("Failed to load condominiums", err);
      }
    }
    loadCondos();
  }, [refreshTrigger]);

  // 2. Load Active Condominium Data
  useEffect(() => {
    if (!selectedCondoId) {
      setCondoDetails(null);
      setStructures([]);
      setUnits([]);
      setCommonAreas([]);
      setParkingSpots([]);
      setDashboardSummary({
        totalBudgeted: 0,
        totalSpent: 0,
        totalRemaining: 0,
        budgetPercentage: 0,
        totalIncome: 0,
        totalExpenses: 0,
        netBalance: 0,
        totalBilled: 0,
        totalPending: 0,
        totalRecovered: 0,
        upcomingBills: [],
      });
      return;
    }

    async function loadData() {
      try {
        const currentPeriod = new Date().toISOString().slice(0, 7);
        const [
          condo,
          structList,
          unitRes,
          areaList,
          parkingList,
          budgetsRes,
          cashflowRes,
          expensesRes,
          paymentsRes,
          chargesRes,
          invoicesRes,
          storedRatesRes,
        ] = await Promise.all([
          fetchApi<any>(`/condominiums/${selectedCondoId}`),
          fetchApi<any[]>(`/condominiums/${selectedCondoId}/structures`),
          fetchApi<any>(`/condominiums/${selectedCondoId}/units?limit=100`),
          fetchApi<any[]>(`/condominiums/${selectedCondoId}/common-areas`),
          fetchApi<any[]>(`/condominiums/${selectedCondoId}/parking-spots`),
          fetchApi<any>(
            `/budgets/summary?condominiumId=${selectedCondoId}&period=${currentPeriod}`
          ).catch(() => null),
          fetchApi<any>(
            `/cashflow/summary?condominiumId=${selectedCondoId}&period=${currentPeriod}`
          ).catch(() => null),
          fetchApi<any[]>(
            `/expenses?condominiumId=${selectedCondoId}`
          ).catch(() => []),
          fetchApi<any[]>(
            `/payments?condominiumId=${selectedCondoId}`
          ).catch(() => []),
          fetchApi<any[]>(
            `/unit-charges?condominiumId=${selectedCondoId}`
          ).catch(() => []),
          fetchApi<any[]>(
            `/supplier-invoices?condominiumId=${selectedCondoId}`
          ).catch(() => []),
          fetchApi<any[]>(
            `/currency-rates?condominiumId=${selectedCondoId}`
          ).catch(() => []),
        ]);

        setCondoDetails(condo);
        setStructures(structList);
        setUnits(unitRes.items || []);
        setCommonAreas(areaList);
        setParkingSpots(parkingList);

        const normCurr = (c?: string | null) => normalizeCurrencyCode(c);
        const localCurr = normCurr(condo?.baseCurrency || "VES") || "VES";
        const rawForeign = normCurr(condo?.foreignCurrency);
        const hasForeign = Boolean(
          condo?.foreignCurrencyEnabled && rawForeign && rawForeign !== localCurr
        );
        const foreignCurr = hasForeign ? rawForeign : null;

        // Resolve exchange rate: 1 foreignCurr = X localCurr
        let resolvedRate = 1;
        let resolvedSource = "Tasa configurada";
        let resolvedFetchedAt: string | undefined = undefined;

        if (hasForeign && foreignCurr) {
          const storedRates = Array.isArray(storedRatesRes) ? storedRatesRes : [];
          const directStored = storedRates.find(
            (r) =>
              normCurr(r.fromCurrency) === foreignCurr &&
              normCurr(r.toCurrency) === localCurr &&
              parseFloat(r.rate || "0") > 0
          );
          const inverseStored = storedRates.find(
            (r) =>
              normCurr(r.fromCurrency) === localCurr &&
              normCurr(r.toCurrency) === foreignCurr &&
              parseFloat(r.rate || "0") > 0
          );

          if (directStored) {
            resolvedRate = parseFloat(directStored.rate);
            resolvedSource = directStored.source || "Tasa registrada";
            resolvedFetchedAt = directStored.effectiveDate || directStored.createdAt;
          } else if (inverseStored) {
            resolvedRate = 1 / parseFloat(inverseStored.rate);
            resolvedSource = inverseStored.source || "Tasa registrada (inversa)";
            resolvedFetchedAt = inverseStored.effectiveDate || inverseStored.createdAt;
          }

          // Also check live exchange rate endpoint
          try {
            const liveQuote = await fetchApi<any>(
              `/currency-rates/live?fromCurrency=${foreignCurr}&toCurrency=${localCurr}&condominiumId=${selectedCondoId}`
            );
            if (liveQuote && Number(liveQuote.rate) > 0) {
              resolvedRate = Number(liveQuote.rate);
              resolvedSource = liveQuote.source || "Tasa en vivo";
              resolvedFetchedAt = liveQuote.fetchedAt;
            }
          } catch {
            // keep stored fallback if live fails
          }
        }

        setExchangeRate(resolvedRate > 0 ? resolvedRate : 1);
        setManualRateInput(resolvedRate > 0 ? String(Number(resolvedRate.toFixed(4))) : "1");
        setExchangeRateMeta({
          source: resolvedSource,
          fetchedAt: resolvedFetchedAt,
          syncing: false,
        });

        setRawDashboardData({
          budgetsRes,
          cashflowRes,
          expensesList: Array.isArray(expensesRes) ? expensesRes : [],
          paymentsList: Array.isArray(paymentsRes) ? paymentsRes : [],
          chargesList: Array.isArray(chargesRes) ? chargesRes : [],
          invoicesList: Array.isArray(invoicesRes) ? invoicesRes : [],
          currentPeriod,
        });

        setSettingsForm({
          baseCurrency: condo.baseCurrency || "USD",
          foreignCurrency: condo.foreignCurrency || "",
          foreignCurrencyEnabled: condo.foreignCurrencyEnabled || false,
          taxExempt: condo.taxExempt || false,
          taxRate: condo.taxRate ? parseFloat(condo.taxRate) : 0,
          moraType: condo.moraType || "percentage",
          moraValue: condo.moraValue ? parseFloat(condo.moraValue) : 5,
          partialPaymentsEnabled: condo.partialPaymentsEnabled || false,
        });
      } catch (err: any) {
        notify(err.message, true);
      }
    }
    loadData();
  }, [selectedCondoId, refreshTrigger]);

  // Handlers
  const handleCreateCondo = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const codeToSend =
        newCondoForm.code.trim() || generateCondominiumCode(newCondoForm.name);
      const created = await fetchApi<any>("/condominiums", {
        method: "POST",
        body: JSON.stringify({
          ...newCondoForm,
          code: codeToSend,
        }),
      });
      notify(`Condominio '${created.name}' creado con éxito`);
      setShowNewCondoModal(false);
      setNewCondoForm({
        code: "",
        name: "",
        type: "buildings",
        address: "",
        baseCurrency: "USD",
      });
      setSelectedCondoId(created.id);
      setRefreshTrigger((prev) => prev + 1);
    } catch (err: any) {
      notify(err.message, true);
    }
  };

  // 1. Structure Handlers
  const handleOpenNewStructModal = () => {
    setEditingStruct(null);
    setNewStructForm({
      name: "",
      kind: "building",
      floors: 1,
      housingCount: 1,
      numberingType: "floor_apt_number",
      hasPrivateParking: false,
      parkingSpotsPerOwner: 1,
    });
    setShowNewStructModal(true);
  };

  const handleEditStruct = (s: any) => {
    setEditingStruct(s);
    const kind = s.kind || "building";
    setNewStructForm({
      name: s.name || "",
      kind,
      floors: s.floors ?? 1,
      housingCount: s.housingCount ?? 1,
      numberingType: s.numberingType || (kind === "building" ? "floor_apt_number" : "house_consecutive"),
      hasPrivateParking: Boolean(s.hasPrivateParking),
      parkingSpotsPerOwner: s.parkingSpotsPerOwner && s.parkingSpotsPerOwner > 0 ? s.parkingSpotsPerOwner : 1,
    });
    setShowNewStructModal(true);
  };

  const handleDeleteStruct = async (id: string, name: string) => {
    if (!confirm(`¿Estás seguro de que deseas eliminar la estructura '${name}'?`)) return;
    try {
      await fetchApi(`/condominiums/${selectedCondoId}/structures/${id}`, {
        method: "DELETE",
      });
      notify(`Estructura '${name}' eliminada`);
      setRefreshTrigger((prev) => prev + 1);
    } catch (err: any) {
      notify(err.message, true);
    }
  };

  const handleSaveStructure = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const isBuilding = newStructForm.kind === "building";
      const hasPrivateParking = isBuilding && Boolean(newStructForm.hasPrivateParking);
      const parkingSpotsPerOwner = hasPrivateParking
        ? Math.max(1, Number(newStructForm.parkingSpotsPerOwner) || 1)
        : 0;

      const payload = {
        name: newStructForm.name,
        kind: newStructForm.kind,
        floors: isBuilding ? (Number(newStructForm.floors) || 1) : null,
        housingCount: Math.max(1, Number(newStructForm.housingCount) || 1),
        numberingType: newStructForm.numberingType,
        hasPrivateParking,
        parkingSpotsPerOwner,
      };

      if (editingStruct) {
        const updated = await fetchApi<any>(
          `/condominiums/${selectedCondoId}/structures/${editingStruct.id}`,
          {
            method: "PATCH",
            body: JSON.stringify(payload),
          }
        );
        const generatedParking = updated?.parkingSpotsCreated ?? 0;
        const parkingMsg =
          generatedParking > 0
            ? ` y se autogeneraron ${generatedParking} puestos de estacionamiento vinculados`
            : "";
        notify(`Estructura '${newStructForm.name}' actualizada con éxito${parkingMsg}`);
      } else {
        const created = await fetchApi<any>(`/condominiums/${selectedCondoId}/structures`, {
          method: "POST",
          body: JSON.stringify(payload),
        });
        const generatedCount =
          created?.unitsCount ??
          (payload.kind === "building"
            ? (payload.floors || 1) * payload.housingCount
            : payload.housingCount);
        const generatedParking = created?.parkingSpotsCreated ?? 0;
        const parkingMsg =
          generatedParking > 0
            ? ` y ${generatedParking} puestos de estacionamiento vinculados`
            : "";
        notify(
          `Estructura física creada con éxito junto con ${generatedCount} unidades residenciales autogeneradas${parkingMsg}`
        );
      }

      setShowNewStructModal(false);
      setEditingStruct(null);
      setRefreshTrigger((prev) => prev + 1);
    } catch (err: any) {
      notify(err.message, true);
    }
  };

  // 2. Unit Handlers
  const handleOpenNewUnitModal = () => {
    setEditingUnit(null);
    setNewUnitForm({
      code: "",
      structureId: "",
      floor: 1,
      type: "apartment",
      areaM2: "",
      aliquotPct: "",
      status: "active",
    });
    setShowNewUnitModal(true);
  };

  const handleEditUnit = (u: any) => {
    setEditingUnit(u);
    setNewUnitForm({
      code: u.code || "",
      structureId: u.structureId || "",
      floor: u.floor ?? 1,
      type: u.type || "apartment",
      areaM2: u.areaM2 ? String(u.areaM2) : "",
      aliquotPct: u.aliquotPct ? String(u.aliquotPct) : "",
      status: u.status || "active",
    });
    setShowNewUnitModal(true);
  };

  const handleDeleteUnit = async (id: string, code: string) => {
    if (!confirm(`¿Estás seguro de que deseas eliminar la unidad '${code}'?`)) return;
    try {
      await fetchApi(`/condominiums/${selectedCondoId}/units/${id}`, {
        method: "DELETE",
      });
      notify(`Unidad '${code}' eliminada`);
      setRefreshTrigger((prev) => prev + 1);
    } catch (err: any) {
      notify(err.message, true);
    }
  };

  const handleSaveUnit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        code: newUnitForm.code,
        structureId: newUnitForm.structureId || null,
        floor: newUnitForm.floor ? Number(newUnitForm.floor) : null,
        type: newUnitForm.type,
        areaM2: newUnitForm.areaM2 ? Number(newUnitForm.areaM2) : null,
        aliquotPct: newUnitForm.aliquotPct
          ? Number(newUnitForm.aliquotPct)
          : null,
        status: newUnitForm.status || "active",
      };

      if (editingUnit) {
        await fetchApi(`/condominiums/${selectedCondoId}/units/${editingUnit.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        notify(`Unidad '${newUnitForm.code}' actualizada con éxito`);
      } else {
        await fetchApi(`/condominiums/${selectedCondoId}/units`, {
          method: "POST",
          body: JSON.stringify(payload),
        });
        notify(`Unidad '${newUnitForm.code}' creada con éxito`);
      }

      setShowNewUnitModal(false);
      setEditingUnit(null);
      setRefreshTrigger((prev) => prev + 1);
    } catch (err: any) {
      notify(err.message, true);
    }
  };

  const handleImportCsv = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const result = await fetchApi<any>(
        `/condominiums/${selectedCondoId}/units/import`,
        {
          method: "POST",
          body: JSON.stringify({ csv: csvContent }),
        }
      );
      setCsvResult(result);
      notify(`Importación completada: ${result.totalCreated} unidades creadas`);
      setRefreshTrigger((prev) => prev + 1);
    } catch (err: any) {
      notify(err.message, true);
    }
  };

  // 3. Common Area Handlers
  const handleOpenNewAreaModal = () => {
    setEditingArea(null);
    setNewAreaForm({
      name: "",
      type: "pool",
      capacity: 30,
    });
    setShowNewAreaModal(true);
  };

  const handleEditArea = (a: any) => {
    setEditingArea(a);
    setNewAreaForm({
      name: a.name || "",
      type: a.type || "pool",
      capacity: a.capacity ?? 30,
    });
    setShowNewAreaModal(true);
  };

  const handleDeleteArea = async (id: string, name: string) => {
    if (!confirm(`¿Estás seguro de que deseas eliminar el área '${name}'?`)) return;
    try {
      await fetchApi(`/condominiums/${selectedCondoId}/common-areas/${id}`, {
        method: "DELETE",
      });
      notify(`Área común '${name}' eliminada`);
      setRefreshTrigger((prev) => prev + 1);
    } catch (err: any) {
      notify(err.message, true);
    }
  };

  const handleSaveCommonArea = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        name: newAreaForm.name,
        type: newAreaForm.type,
        capacity: Number(newAreaForm.capacity) || null,
      };

      if (editingArea) {
        await fetchApi(`/condominiums/${selectedCondoId}/common-areas/${editingArea.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        notify(`Área común '${newAreaForm.name}' actualizada con éxito`);
      } else {
        await fetchApi(`/condominiums/${selectedCondoId}/common-areas`, {
          method: "POST",
          body: JSON.stringify(payload),
        });
        notify("Área común registrada con éxito");
      }

      setShowNewAreaModal(false);
      setEditingArea(null);
      setRefreshTrigger((prev) => prev + 1);
    } catch (err: any) {
      notify(err.message, true);
    }
  };

  // 4. Parking Spot Handlers
  const handleOpenNewParkingModal = () => {
    setEditingParking(null);
    setNewParkingForm({
      code: "",
      type: "resident",
      assignedUnitId: "",
    });
    setShowNewParkingModal(true);
  };

  const handleEditParking = (p: any) => {
    setEditingParking(p);
    setNewParkingForm({
      code: p.code || "",
      type: p.type || "resident",
      assignedUnitId: p.assignedUnitId || "",
    });
    setShowNewParkingModal(true);
  };

  const handleDeleteParking = async (id: string, code: string) => {
    if (!confirm(`¿Estás seguro de que deseas eliminar el puesto '${code}'?`)) return;
    try {
      await fetchApi(`/condominiums/${selectedCondoId}/parking-spots/${id}`, {
        method: "DELETE",
      });
      notify(`Puesto '${code}' eliminado`);
      setRefreshTrigger((prev) => prev + 1);
    } catch (err: any) {
      notify(err.message, true);
    }
  };

  const handleSaveParking = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        code: newParkingForm.code,
        type: newParkingForm.type,
        assignedUnitId: newParkingForm.assignedUnitId || null,
      };

      if (editingParking) {
        await fetchApi(`/condominiums/${selectedCondoId}/parking-spots/${editingParking.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        notify(`Puesto '${newParkingForm.code}' actualizado con éxito`);
      } else {
        await fetchApi(`/condominiums/${selectedCondoId}/parking-spots`, {
          method: "POST",
          body: JSON.stringify(payload),
        });
        notify(`Estacionamiento '${newParkingForm.code}' creado con éxito`);
      }

      setShowNewParkingModal(false);
      setEditingParking(null);
      setRefreshTrigger((prev) => prev + 1);
    } catch (err: any) {
      notify(err.message, true);
    }
  };

  // 5. Condo General Details Handler
  const handleSaveCondoGeneral = async (condoData: {
    name: string;
    code: string;
    type: string;
    address: string;
  }) => {
    try {
      await fetchApi(`/condominiums/${selectedCondoId}`, {
        method: "PATCH",
        body: JSON.stringify(condoData),
      });
      notify("Datos del condominio actualizados con éxito");
      setRefreshTrigger((prev) => prev + 1);
    } catch (err: any) {
      notify(err.message, true);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await fetchApi(`/condominiums/${selectedCondoId}/settings`, {
        method: "PATCH",
        body: JSON.stringify({
          ...settingsForm,
          foreignCurrency: settingsForm.foreignCurrency || null,
          taxRate:
            settingsForm.taxRate === "" ? null : Number(settingsForm.taxRate),
          moraValue:
            settingsForm.moraValue === "" ? 0 : Number(settingsForm.moraValue),
        }),
      });
      notify("Configuración operativa actualizada");
      setRefreshTrigger((prev) => prev + 1);
    } catch (err: any) {
      notify(err.message, true);
    }
  };

  const currencyConfig = React.useMemo(
    () => resolveCondoCurrencyConfig(condoDetails, exchangeRate),
    [condoDetails, exchangeRate]
  );

  const hasForeignCurrency = currencyConfig.hasForeignCurrency;
  const localCurrencyCode = currencyConfig.localCurrencyCode;
  const foreignCurrencyCode = currencyConfig.foreignCurrencyCode || localCurrencyCode;
  const localCurrencySymbol = currencyConfig.localCurrencySymbol;
  const foreignCurrencySymbol = currencyConfig.foreignCurrencySymbol || localCurrencySymbol;

  const formatMoney = (val: number) =>
    (Number.isFinite(val) ? val : 0).toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  // Compute both Local Currency and Foreign Currency metrics for the Main Dashboard
  // In Local Currency: every amount charged/collected/budgeted/spent in Foreign Currency is multiplied by the Local Currency rate (exchangeRate).
  const computedDashboard = React.useMemo(() => {
    const rate = exchangeRate > 0 ? exchangeRate : 1;
    const {
      budgetsRes,
      expensesList,
      paymentsList,
      chargesList,
      invoicesList,
      currentPeriod,
    } = rawDashboardData;

    const toLocal = (amount: number, itemCurrency?: string | null) => {
      const c = normalizeCurrencyCode(itemCurrency || localCurrencyCode);
      if (!c || c === localCurrencyCode) return amount;
      return amount * rate;
    };

    const toForeign = (amount: number, itemCurrency?: string | null) => {
      const c = normalizeCurrencyCode(itemCurrency || localCurrencyCode);
      if (c === foreignCurrencyCode) return amount;
      return rate > 0 ? amount / rate : amount;
    };

    // 1. Payments (Ingresos / Lo cobrado)
    const approvedPayments = (paymentsList || []).filter(
      (p) => p.status === "approved" || p.status === "approved_pending_data"
    );
    const periodPayments = approvedPayments.filter(
      (p) => (p.paymentDate || p.createdAt || "").slice(0, 7) === currentPeriod
    );
    const effectivePayments =
      periodPayments.length > 0 ? periodPayments : approvedPayments;

    let collectedInLocalRaw = 0;
    let collectedInForeignRaw = 0;
    let localIncome = 0;
    let foreignIncome = 0;

    for (const p of effectivePayments) {
      const amt = parseFloat(p.amount || "0") || 0;
      const pCurr = normalizeCurrencyCode(p.currency || localCurrencyCode);
      if (pCurr === localCurrencyCode) {
        collectedInLocalRaw += amt;
      } else {
        collectedInForeignRaw += amt;
      }
      localIncome += toLocal(amt, pCurr);
      foreignIncome += toForeign(amt, pCurr);
    }

    const collectedInForeignConvertedToLocal = collectedInForeignRaw * rate;

    // 2. Unit Charges (Facturado, Recuperado y Por Cobrar)
    const unpackedCharges = (chargesList || [])
      .map((item) => item?.charge || item)
      .filter((ch) => ch && ch.status !== "cancelled");

    const periodCharges = unpackedCharges.filter(
      (ch) => ch.period === currentPeriod
    );
    const effectiveCharges =
      periodCharges.length > 0 ? periodCharges : unpackedCharges;

    let localBilled = 0;
    let localRecovered = 0;
    let foreignBilled = 0;
    let foreignRecovered = 0;
    let billedInForeignRaw = 0;
    let recoveredInForeignRaw = 0;

    for (const ch of effectiveCharges) {
      const tAmt = parseFloat(ch.totalAmount || ch.amount || "0") || 0;
      const pAmt = parseFloat(ch.paidAmount || "0") || 0;
      const cCurr = normalizeCurrencyCode(ch.currency || localCurrencyCode);
      if (cCurr !== localCurrencyCode) {
        billedInForeignRaw += tAmt;
        recoveredInForeignRaw += pAmt;
      }
      localBilled += toLocal(tAmt, cCurr);
      localRecovered += toLocal(pAmt, cCurr);
      foreignBilled += toForeign(tAmt, cCurr);
      foreignRecovered += toForeign(pAmt, cCurr);
    }

    if (localRecovered === 0 && localIncome > 0) {
      localRecovered = localBilled > 0 ? Math.min(localBilled, localIncome) : localIncome;
      foreignRecovered = foreignBilled > 0 ? Math.min(foreignBilled, foreignIncome) : foreignIncome;
    }

    const localPending = Math.max(0, localBilled - localRecovered);
    const foreignPending = Math.max(0, foreignBilled - foreignRecovered);

    // 3. Budgets & Operational Expenses
    const budgetItems = Array.isArray(budgetsRes?.items) ? budgetsRes.items : [];
    const budgetedCategoryIds = new Set(
      budgetItems.map((b: any) => b.categoryId).filter(Boolean)
    );

    let localBudgeted = 0;
    let foreignBudgeted = 0;

    if (budgetItems.length > 0) {
      for (const b of budgetItems) {
        const bAmt = parseFloat(b.budgetAmount ?? b.amount ?? "0") || 0;
        const bCurr = normalizeCurrencyCode(b.currency || localCurrencyCode);
        localBudgeted += toLocal(bAmt, bCurr);
        foreignBudgeted += toForeign(bAmt, bCurr);
      }
    } else if (Number(budgetsRes?.totalBudgeted ?? 0) > 0) {
      const fallbackBudget = Number(budgetsRes.totalBudgeted);
      localBudgeted = toLocal(fallbackBudget, localCurrencyCode);
      foreignBudgeted = toForeign(fallbackBudget, localCurrencyCode);
    }

    const paidPeriodExpenses = (expensesList || []).filter(
      (e) =>
        e.status === "paid" &&
        (e.expenseDate || e.createdAt || "").slice(0, 7) === currentPeriod
    );

    let localExpenses = 0;
    let foreignExpenses = 0;
    let localBudgetSpent = 0;
    let foreignBudgetSpent = 0;

    for (const e of paidPeriodExpenses) {
      const eAmt = parseFloat(e.amount || "0") || 0;
      const eCurr = normalizeCurrencyCode(e.currency || localCurrencyCode);
      const eLocal = toLocal(eAmt, eCurr);
      const eForeign = toForeign(eAmt, eCurr);
      localExpenses += eLocal;
      foreignExpenses += eForeign;
      if (budgetedCategoryIds.size === 0 || budgetedCategoryIds.has(e.categoryId)) {
        localBudgetSpent += eLocal;
        foreignBudgetSpent += eForeign;
      }
    }

    const localRemaining = Math.max(0, localBudgeted - localBudgetSpent);
    const foreignRemaining = Math.max(0, foreignBudgeted - foreignBudgetSpent);
    const budgetPercentage =
      localBudgeted > 0
        ? Math.round((localBudgetSpent / localBudgeted) * 1000) / 10
        : 0;

    const localNetBalance = localIncome - localExpenses;
    const foreignNetBalance = foreignIncome - foreignExpenses;

    // 4. Upcoming Supplier Invoices
    const unpaidInvoices = (invoicesList || []).filter(
      (inv) => inv.status !== "paid"
    );

    const localUpcomingBills = unpaidInvoices.map((inv) => {
      const rawPending = Math.max(
        0,
        (parseFloat(inv.amount || "0") || 0) -
          (parseFloat(inv.paidAmount || "0") || 0)
      );
      const invCurr = normalizeCurrencyCode(inv.currency || localCurrencyCode);
      return {
        id: inv.id,
        title:
          inv.notes ||
          `Factura #${inv.invoiceNumber}${inv.supplierName ? ` (${inv.supplierName})` : ""}`,
        dueDate: inv.dueDate ? `Vence ${inv.dueDate}` : "Pendiente",
        status:
          inv.status === "overdue" ? ("Urgent" as const) : ("Pending" as const),
        amount: toLocal(rawPending, invCurr),
        secondaryAmount: toForeign(rawPending, invCurr),
      };
    });

    const foreignUpcomingBills = unpaidInvoices.map((inv) => {
      const rawPending = Math.max(
        0,
        (parseFloat(inv.amount || "0") || 0) -
          (parseFloat(inv.paidAmount || "0") || 0)
      );
      const invCurr = normalizeCurrencyCode(inv.currency || localCurrencyCode);
      return {
        id: inv.id,
        title:
          inv.notes ||
          `Factura #${inv.invoiceNumber}${inv.supplierName ? ` (${inv.supplierName})` : ""}`,
        dueDate: inv.dueDate ? `Vence ${inv.dueDate}` : "Pendiente",
        status:
          inv.status === "overdue" ? ("Urgent" as const) : ("Pending" as const),
        amount: toForeign(rawPending, invCurr),
        secondaryAmount: toLocal(rawPending, invCurr),
      };
    });

    return {
      rate,
      collectedInLocalRaw,
      collectedInForeignRaw,
      collectedInForeignConvertedToLocal,
      billedInForeignRaw,
      recoveredInForeignRaw,
      local: {
        totalBudgeted: localBudgeted,
        totalSpent: localBudgetSpent,
        totalRemaining: localRemaining,
        budgetPercentage,
        totalIncome: localIncome,
        totalExpenses: localExpenses,
        netBalance: localNetBalance,
        totalBilled: localBilled,
        totalPending: localPending,
        totalRecovered: localRecovered,
        upcomingBills: localUpcomingBills,
      },
      foreign: {
        totalBudgeted: foreignBudgeted,
        totalSpent: foreignBudgetSpent,
        totalRemaining: foreignRemaining,
        budgetPercentage,
        totalIncome: foreignIncome,
        totalExpenses: foreignExpenses,
        netBalance: foreignNetBalance,
        totalBilled: foreignBilled,
        totalPending: foreignPending,
        totalRecovered: foreignRecovered,
        upcomingBills: foreignUpcomingBills,
      },
    };
  }, [rawDashboardData, exchangeRate, localCurrencyCode, foreignCurrencyCode]);

  const isForeignView = hasForeignCurrency && dashboardCurrencyMode === "foreign";
  const showBothCurrencies = hasForeignCurrency && dashboardCurrencyMode === "both";
  const activeDashboardMetrics = isForeignView
    ? computedDashboard.foreign
    : computedDashboard.local;
  const secondaryDashboardMetrics = isForeignView
    ? computedDashboard.local
    : computedDashboard.foreign;

  const currencySymbol = isForeignView
    ? foreignCurrencySymbol
    : localCurrencySymbol;
  const secondaryCurrencySymbol = isForeignView
    ? localCurrencySymbol
    : foreignCurrencySymbol;
  const activeCurrencyCode = isForeignView
    ? foreignCurrencyCode
    : localCurrencyCode;
  const secondaryCurrencyCode = isForeignView
    ? localCurrencyCode
    : foreignCurrencyCode;

  const handleSyncExchangeRate = async () => {
    if (!selectedCondoId || localCurrencyCode === foreignCurrencyCode) return;
    try {
      setExchangeRateMeta((prev) => ({ ...prev, syncing: true }));
      let nextRate = exchangeRate;
      let nextSource = exchangeRateMeta.source;
      let nextFetchedAt = new Date().toISOString();

      try {
        const synced = await fetchApi<any>("/currency-rates/sync", {
          method: "POST",
          body: JSON.stringify({
            condominiumId: selectedCondoId,
            fromCurrency: foreignCurrencyCode,
            toCurrency: localCurrencyCode,
          }),
        });
        const rateNum = Number(synced?.quote?.rate ?? synced?.rate ?? 0);
        if (rateNum > 0) {
          nextRate = rateNum;
          nextSource = synced?.quote?.source || synced?.source || "API sincronizada";
          nextFetchedAt = synced?.quote?.fetchedAt || new Date().toISOString();
        }
      } catch {
        const live = await fetchApi<any>(
          `/currency-rates/live?fromCurrency=${foreignCurrencyCode}&toCurrency=${localCurrencyCode}&condominiumId=${selectedCondoId}&forceRefresh=true`
        );
        const rateNum = Number(live?.rate ?? 0);
        if (rateNum > 0) {
          nextRate = rateNum;
          nextSource = live?.source || "Tasa actualizada";
          nextFetchedAt = live?.fetchedAt || new Date().toISOString();
        }
      }

      setExchangeRate(nextRate);
      setManualRateInput(String(Number(nextRate.toFixed(4))));
      setExchangeRateMeta({
        source: nextSource,
        fetchedAt: nextFetchedAt,
        syncing: false,
      });
      notify(
        `Tasa actualizada: 1 ${foreignCurrencyCode} = ${localCurrencySymbol}${formatMoney(nextRate)}`
      );
    } catch (err: any) {
      setExchangeRateMeta((prev) => ({ ...prev, syncing: false }));
      notify(err.message || "No se pudo sincronizar la tasa de cambio", true);
    }
  };

  const handleSaveManualExchangeRate = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(manualRateInput.replace(",", "."));
    if (!Number.isFinite(parsed) || parsed <= 0) {
      notify("Ingrese un valor de tasa de cambio válido mayor a 0", true);
      return;
    }
    try {
      setExchangeRate(parsed);
      setIsEditingExchangeRate(false);
      setExchangeRateMeta({
        source: "Manual",
        fetchedAt: new Date().toISOString(),
        syncing: false,
      });
      if (selectedCondoId && localCurrencyCode !== foreignCurrencyCode) {
        await fetchApi("/currency-rates", {
          method: "POST",
          body: JSON.stringify({
            condominiumId: selectedCondoId,
            fromCurrency: foreignCurrencyCode,
            toCurrency: localCurrencyCode,
            rate: parsed,
            source: "Manual (Dashboard)",
            effectiveDate: new Date().toISOString().split("T")[0],
          }),
        }).catch(() => null);
      }
      notify(
        `Valor de moneda local actualizado: 1 ${foreignCurrencyCode} = ${localCurrencySymbol}${formatMoney(parsed)}`
      );
    } catch (err: any) {
      notify(err.message || "Error al guardar la tasa", true);
    }
  };

  return (
    <div className="bg-[#FAF9F6] h-screen w-screen text-[#121215] font-sans relative overflow-hidden flex">
      {/* Notifications */}
      {actionSuccess && (
        <div className="fixed top-5 right-5 z-50 bg-[#121215] text-white border border-[#C9A227]/40 px-5 py-3 rounded-xl shadow-beautiful-lg flex items-center gap-2 animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 className="w-5 h-5 shrink-0 text-[#3FC07A]" />
          <span className="text-sm font-medium">{actionSuccess}</span>
        </div>
      )}
      {actionError && (
        <div className="fixed top-5 right-5 z-50 bg-red-600 text-white px-5 py-3 rounded-xl shadow-beautiful-lg flex items-center gap-2 animate-in fade-in slide-in-from-top-4">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span className="text-sm font-medium">{actionError}</span>
        </div>
      )}

      {/* Backdrop para mobile drawer del sidebar */}
      {isMobileSidebarOpen && (
        <div
          className="fixed inset-0 bg-[#121215]/65 backdrop-blur-sm z-40 lg:hidden animate-in fade-in"
          onClick={() => setIsMobileSidebarOpen(false)}
        />
      )}

      {/* ================= SIDEBAR LATERAL (OBSIDIAN & GOLD) ================= */}
      <aside
        className={`fixed lg:sticky top-0 left-0 h-screen z-50 flex flex-col transition-[width,transform] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] bg-[#121215] text-zinc-300 border-r border-white/10 shadow-2xl ${isMobileSidebarOpen
          ? "translate-x-0 w-[264px]"
          : "-translate-x-full lg:translate-x-0"
          } ${isSidebarCollapsed ? "lg:w-[76px]" : "lg:w-[264px]"} shrink-0 select-none overflow-hidden p-4`}
      >
        {/* Header del Sidebar: Logo y Control de Colapso */}
        <div className={`flex items-center min-h-[44px] relative ${isSidebarCollapsed ? "flex-col gap-2.5" : "gap-2.5"}`}>
          <Link
            href="/"
            className="flex items-center gap-2.5 overflow-hidden text-white font-bold tracking-tight hover:opacity-95 transition group"
            title="ResidManager — Inicio"
          >
            <div className="w-11 h-11 rounded-[14px] bg-white text-neutral-950 flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition-transform">
              <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current">
                <path d="M12 2L2 7l10 5 10-5-10-5zm0 9l2.5-1.25L12 8.5l-2.5 1.25L12 11zm0 2.5l-5-2.5-5 2.5L12 22l10-8.5-5-2.5-5 2.5z" />
              </svg>
            </div>
            {!isSidebarCollapsed && (
              <div className="truncate">
                <b className="block text-white text-base font-bold leading-tight tracking-tight">
                  ResidManager
                </b>
                <small className="block text-neutral-400 text-[10px] tracking-widest font-mono uppercase">
                  ROOTFORM // SGC
                </small>
              </div>
            )}
          </Link>

          {/* Botón cerrar en Mobile */}
          <button
            onClick={() => setIsMobileSidebarOpen(false)}
            className="lg:hidden ml-auto w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition cursor-pointer"
            title="Cerrar menú"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Botón colapsar/expandir en Desktop */}
          <button
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            className={`hidden lg:grid w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 place-items-center text-white transition cursor-pointer shrink-0 ${isSidebarCollapsed ? "m-0" : "ml-auto"
              }`}
            title={isSidebarCollapsed ? "Expandir menú" : "Contraer menú"}
            aria-label={isSidebarCollapsed ? "Expandir menú" : "Contraer menú"}
            aria-expanded={!isSidebarCollapsed}
          >
            <ChevronLeft
              className={`w-4 h-4 transition-transform duration-300 ${isSidebarCollapsed ? "rotate-180" : ""
                }`}
            />
          </button>
        </div>

        {/* Tarjeta y Selector de Condominio Activo */}
        <div className={`relative ${isSidebarCollapsed ? "mt-3 p-1.5 bg-transparent border-0" : "my-4 p-3 rounded-2xl bg-neutral-900/90 border border-neutral-800"}`}>
          {!isSidebarCollapsed ? (
            <>
              <div className="flex justify-between items-center text-[9px] font-mono tracking-widest uppercase text-neutral-400 mb-2">
                <span>CONDOMINIO ACTIVO</span>
                <em className="not-italic text-emerald-400 font-semibold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block animate-pulse" />
                  En línea
                </em>
              </div>
              <button
                onClick={() => setIsCondoSelectorOpen(!isCondoSelectorOpen)}
                className="w-full flex items-center gap-2.5 text-left group cursor-pointer"
                title="Cambiar condominio activo"
              >
                <div className="w-8 h-8 rounded-[10px] bg-neutral-800 border border-neutral-700 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <Building2 className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <b className="block text-white text-[13px] font-medium truncate group-hover:text-neutral-200 transition">
                    {condoDetails?.name || "Selecciona condominio"}
                  </b>
                  <small className="block text-neutral-400 text-[10px] truncate">
                    {condoDetails?.type === "houses" ? "Urbanización" : "Edificios"} &bull; {condoDetails?.code || "SGC"}
                  </small>
                </div>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-neutral-400 group-hover:text-white transition shrink-0 ${isCondoSelectorOpen ? "rotate-180" : ""
                    }`}
                />
              </button>
            </>
          ) : (
            <div className="flex justify-center">
              <button
                onClick={() => setIsCondoSelectorOpen(!isCondoSelectorOpen)}
                className="w-9 h-9 rounded-xl bg-neutral-800 border border-neutral-700 text-white flex items-center justify-center shadow-xs transition hover:scale-105 cursor-pointer"
                title={`Condominio: ${condoDetails?.name || "Cambiar"}`}
              >
                <Building2 className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Menú Desplegable de Condominios */}
          {isCondoSelectorOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setIsCondoSelectorOpen(false)}
              />
              <div className="absolute left-0 top-full mt-2 w-72 bg-white rounded-2xl shadow-2xl border border-neutral-200 p-3 z-50 animate-in fade-in zoom-in-95 space-y-2 text-neutral-900">
                <div className="flex items-center justify-between pb-2 border-b border-neutral-200">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-neutral-500">
                    Cambiar Condominio
                  </span>
                  <button
                    onClick={() => {
                      setIsCondoSelectorOpen(false);
                      setShowNewCondoModal(true);
                    }}
                    className="text-[11px] font-medium text-neutral-950 hover:text-neutral-700 flex items-center gap-1 transition cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Nuevo
                  </button>
                </div>

                <div className="space-y-1 max-h-48 overflow-y-auto pr-1 custom-scrollbar">
                  {condos.map((c) => {
                    const isSelected = c.id === selectedCondoId;
                    return (
                      <button
                        key={c.id}
                        onClick={() => {
                          setSelectedCondoId(c.id);
                          setIsCondoSelectorOpen(false);
                        }}
                        className={`w-full flex items-center justify-between p-2 rounded-xl text-xs font-semibold transition text-left cursor-pointer ${isSelected
                          ? "bg-neutral-100 text-neutral-950 border border-neutral-300 shadow-2xs"
                          : "hover:bg-neutral-50 text-neutral-700 border border-transparent"
                          }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${isSelected
                              ? "bg-neutral-950 text-white"
                              : "bg-neutral-100 text-neutral-600 border border-neutral-200"
                              }`}
                          >
                            <Building2 className="w-3.5 h-3.5" />
                          </div>
                          <div className="truncate">
                            <p className="truncate leading-tight font-bold">{c.name}</p>
                            <p className="text-[10px] font-normal text-neutral-500 leading-none mt-0.5">
                              {c.type === "houses" ? "Urbanización" : "Edificios"} &bull; {c.code}
                            </p>
                          </div>
                        </div>
                        {isSelected && (
                          <Check className="w-4 h-4 text-neutral-950 shrink-0 ml-1.5" />
                        )}
                      </button>
                    );
                  })}

                  {condos.length === 0 && (
                    <p className="text-xs text-neutral-400 text-center py-2">
                      No hay condominios registrados
                    </p>
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Menú de Navegación Vertical con Scroll */}
        <nav className="flex-1 overflow-y-auto space-y-1 my-1 custom-scrollbar pr-0.5">
          {isResidentOnly ? (
            <div className="space-y-1">
              <div
                className={`text-[10px] font-mono tracking-widest uppercase text-neutral-500 font-semibold px-2.5 my-3 truncate ${isSidebarCollapsed ? "h-px bg-white/10 my-3 overflow-hidden text-[0px]" : "block"
                  }`}
              >
                PORTAL RESIDENTE
              </div>
              <button
                onClick={() => {
                  setActiveNavTab("resident-portal");
                  setIsMobileSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 my-0.5 rounded-xl font-semibold text-[13px] transition relative cursor-pointer ${activeNavTab === "resident-portal"
                  ? "bg-white text-neutral-950 font-bold shadow-md after:content-[''] after:absolute after:-right-4 after:top-1/2 after:-translate-y-1/2 after:w-[5px] after:h-6 after:rounded-l-[5px] after:bg-white"
                  : "text-neutral-400 hover:text-white hover:bg-white/5"
                  } ${isSidebarCollapsed ? "justify-center px-0" : ""}`}
                title="Mi Portal de Residente"
              >
                <Home className="w-[18px] h-[18px] shrink-0 text-emerald-400" />
                {!isSidebarCollapsed && (
                  <span className="flex-1 text-left truncate">Mi Portal de Residente</span>
                )}
              </button>
            </div>
          ) : (
            <>
              {/* SECCIÓN 1: GESTIÓN PRINCIPAL */}
              <div
                className={`text-[10px] font-mono tracking-widest uppercase text-neutral-500 font-semibold px-2.5 my-3 truncate ${isSidebarCollapsed ? "h-px bg-white/10 my-3 overflow-hidden text-[0px]" : "block"
                  }`}
              >
                GESTIÓN PRINCIPAL
              </div>

              {/* Dashboard */}
              <button
                onClick={() => {
                  setActiveNavTab("dashboard");
                  setIsMobileSidebarOpen(false);
                }}
                data-tip="Dashboard"
                className={`w-full flex items-center gap-3 px-3 py-2.5 my-0.5 rounded-xl font-semibold text-[13px] transition relative cursor-pointer ${activeNavTab === "dashboard"
                  ? "bg-white text-neutral-950 font-bold shadow-md after:content-[''] after:absolute after:-right-4 after:top-1/2 after:-translate-y-1/2 after:w-[5px] after:h-6 after:rounded-l-[5px] after:bg-white"
                  : "text-neutral-400 hover:text-white hover:bg-white/5"
                  } ${isSidebarCollapsed ? "justify-center px-0" : ""}`}
                title={isSidebarCollapsed ? "Dashboard" : undefined}
              >
                <LayoutDashboard className="w-[18px] h-[18px] shrink-0" />
                {!isSidebarCollapsed ? (
                  <span className="flex-1 text-left truncate">Dashboard</span>
                ) : (
                  activeNavTab === "dashboard" && (
                    <i className="w-2 h-2 rounded-full bg-white border-2 border-neutral-950 absolute top-2 right-2" />
                  )
                )}
              </button>

              {/* Residentes y Dueños */}
              <button
                onClick={() => {
                  setActiveNavTab("owners");
                  setIsMobileSidebarOpen(false);
                }}
                data-tip="Residentes y Dueños"
                className={`w-full flex items-center gap-3 px-3 py-2.5 my-0.5 rounded-xl font-semibold text-[13px] transition relative cursor-pointer ${activeNavTab === "owners"
                  ? "bg-white text-neutral-950 font-bold shadow-md after:content-[''] after:absolute after:-right-4 after:top-1/2 after:-translate-y-1/2 after:w-[5px] after:h-6 after:rounded-l-[5px] after:bg-white"
                  : "text-neutral-400 hover:text-white hover:bg-white/5"
                  } ${isSidebarCollapsed ? "justify-center px-0" : ""}`}
                title={isSidebarCollapsed ? "Residentes y Dueños" : undefined}
              >
                <Users className="w-[18px] h-[18px] shrink-0" />
                {!isSidebarCollapsed ? (
                  <>
                    <span className="flex-1 text-left truncate">Residentes y Dueños</span>
                    <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-neutral-800 text-neutral-300 border border-neutral-700">
                      {units.length}
                    </span>
                  </>
                ) : (
                  activeNavTab === "owners" && (
                    <i className="w-2 h-2 rounded-full bg-white border-2 border-neutral-950 absolute top-2 right-2" />
                  )
                )}
              </button>

              {/* Cobranza y Cuotas */}
              <button
                onClick={() => {
                  setActiveNavTab("billing");
                  setIsMobileSidebarOpen(false);
                }}
                data-tip="Cobranza y Cuotas"
                className={`w-full flex items-center gap-3 px-3 py-2.5 my-0.5 rounded-xl font-semibold text-[13px] transition relative cursor-pointer ${activeNavTab === "billing"
                  ? "bg-white text-neutral-950 font-bold shadow-md after:content-[''] after:absolute after:-right-4 after:top-1/2 after:-translate-y-1/2 after:w-[5px] after:h-6 after:rounded-l-[5px] after:bg-white"
                  : "text-neutral-400 hover:text-white hover:bg-white/5"
                  } ${isSidebarCollapsed ? "justify-center px-0" : ""}`}
                title={isSidebarCollapsed ? "Cobranza y Cuotas" : undefined}
              >
                <Receipt className="w-[18px] h-[18px] shrink-0" />
                {!isSidebarCollapsed ? (
                  <span className="flex-1 text-left truncate">Cobranza y Cuotas</span>
                ) : (
                  activeNavTab === "billing" && (
                    <i className="w-2 h-2 rounded-full bg-white border-2 border-neutral-950 absolute top-2 right-2" />
                  )
                )}
              </button>

              {/* Vista Residente */}
              <button
                onClick={() => {
                  setActiveNavTab("resident-portal");
                  setIsMobileSidebarOpen(false);
                }}
                data-tip="Vista Residente"
                className={`w-full flex items-center gap-3 px-3 py-2.5 my-0.5 rounded-xl font-semibold text-[13px] transition relative cursor-pointer ${activeNavTab === "resident-portal"
                  ? "bg-white text-neutral-950 font-bold shadow-md after:content-[''] after:absolute after:-right-4 after:top-1/2 after:-translate-y-1/2 after:w-[5px] after:h-6 after:rounded-l-[5px] after:bg-white"
                  : "text-neutral-400 hover:text-white hover:bg-white/5"
                  } ${isSidebarCollapsed ? "justify-center px-0" : ""}`}
                title={isSidebarCollapsed ? "Vista Residente" : undefined}
              >
                <Home className="w-[18px] h-[18px] shrink-0" />
                {!isSidebarCollapsed ? (
                  <span className="flex-1 text-left truncate">Vista Residente</span>
                ) : (
                  activeNavTab === "resident-portal" && (
                    <i className="w-2 h-2 rounded-full bg-white border-2 border-neutral-950 absolute top-2 right-2" />
                  )
                )}
              </button>

              {/* SECCIÓN 2: OPERACIONES & FINANZAS */}
              <div
                className={`text-[10px] font-mono tracking-widest uppercase text-neutral-500 font-semibold px-2.5 my-3 truncate ${isSidebarCollapsed ? "h-px bg-white/10 my-3 overflow-hidden text-[0px]" : "block"
                  }`}
              >
                OPERACIONES Y FINANZAS
              </div>

              {/* Cuentas y Pagos */}
              <button
                onClick={() => {
                  setActiveNavTab("accounts");
                  setIsMobileSidebarOpen(false);
                }}
                data-tip="Cuentas y Pagos"
                className={`w-full flex items-center gap-3 px-3 py-2.5 my-0.5 rounded-xl font-semibold text-[13px] transition relative cursor-pointer ${activeNavTab === "accounts"
                  ? "bg-white text-neutral-950 font-bold shadow-md after:content-[''] after:absolute after:-right-4 after:top-1/2 after:-translate-y-1/2 after:w-[5px] after:h-6 after:rounded-l-[5px] after:bg-white"
                  : "text-neutral-400 hover:text-white hover:bg-white/5"
                  } ${isSidebarCollapsed ? "justify-center px-0" : ""}`}
                title={isSidebarCollapsed ? "Cuentas y Pagos" : undefined}
              >
                <CreditCard className="w-[18px] h-[18px] shrink-0" />
                {!isSidebarCollapsed ? (
                  <span className="flex-1 text-left truncate">Cuentas y Pagos</span>
                ) : (
                  activeNavTab === "accounts" && (
                    <i className="w-2 h-2 rounded-full bg-white border-2 border-neutral-950 absolute top-2 right-2" />
                  )
                )}
              </button>

              {/* Gastos y Egresos */}
              <button
                onClick={() => {
                  setActiveNavTab("expenses");
                  setIsMobileSidebarOpen(false);
                }}
                data-tip="Gastos y Egresos"
                className={`w-full flex items-center gap-3 px-3 py-2.5 my-0.5 rounded-xl font-semibold text-[13px] transition relative cursor-pointer ${activeNavTab === "expenses"
                  ? "bg-white text-neutral-950 font-bold shadow-md after:content-[''] after:absolute after:-right-4 after:top-1/2 after:-translate-y-1/2 after:w-[5px] after:h-6 after:rounded-l-[5px] after:bg-white"
                  : "text-neutral-400 hover:text-white hover:bg-white/5"
                  } ${isSidebarCollapsed ? "justify-center px-0" : ""}`}
                title={isSidebarCollapsed ? "Gastos y Egresos" : undefined}
              >
                <TrendingDown className="w-[18px] h-[18px] shrink-0" />
                {!isSidebarCollapsed ? (
                  <span className="flex-1 text-left truncate">Gastos y Egresos</span>
                ) : (
                  activeNavTab === "expenses" && (
                    <i className="w-2 h-2 rounded-full bg-white border-2 border-neutral-950 absolute top-2 right-2" />
                  )
                )}
              </button>

              {/* Personal y Nómina */}
              <button
                onClick={() => {
                  setActiveNavTab("payroll");
                  setIsMobileSidebarOpen(false);
                }}
                data-tip="Personal y Nómina"
                className={`w-full flex items-center gap-3 px-3 py-2.5 my-0.5 rounded-xl font-semibold text-[13px] transition relative cursor-pointer ${activeNavTab === "payroll"
                  ? "bg-white text-neutral-950 font-bold shadow-md after:content-[''] after:absolute after:-right-4 after:top-1/2 after:-translate-y-1/2 after:w-[5px] after:h-6 after:rounded-l-[5px] after:bg-white"
                  : "text-neutral-400 hover:text-white hover:bg-white/5"
                  } ${isSidebarCollapsed ? "justify-center px-0" : ""}`}
                title={isSidebarCollapsed ? "Personal y Nómina" : undefined}
              >
                <User className="w-[18px] h-[18px] shrink-0" />
                {!isSidebarCollapsed ? (
                  <span className="flex-1 text-left truncate">Personal y Nómina</span>
                ) : (
                  activeNavTab === "payroll" && (
                    <i className="w-2 h-2 rounded-full bg-white border-2 border-neutral-950 absolute top-2 right-2" />
                  )
                )}
              </button>

              {/* Reportes y Métricas */}
              <button
                onClick={() => {
                  setActiveNavTab("reports");
                  setIsMobileSidebarOpen(false);
                }}
                data-tip="Reportes y Métricas"
                className={`w-full flex items-center gap-3 px-3 py-2.5 my-0.5 rounded-xl font-semibold text-[13px] transition relative cursor-pointer ${activeNavTab === "reports"
                  ? "bg-white text-neutral-950 font-bold shadow-md after:content-[''] after:absolute after:-right-4 after:top-1/2 after:-translate-y-1/2 after:w-[5px] after:h-6 after:rounded-l-[5px] after:bg-white"
                  : "text-neutral-400 hover:text-white hover:bg-white/5"
                  } ${isSidebarCollapsed ? "justify-center px-0" : ""}`}
                title={isSidebarCollapsed ? "Reportes y Métricas" : undefined}
              >
                <PieChart className="w-[18px] h-[18px] shrink-0" />
                {!isSidebarCollapsed ? (
                  <span className="flex-1 text-left truncate">Reportes y Métricas</span>
                ) : (
                  activeNavTab === "reports" && (
                    <i className="w-2 h-2 rounded-full bg-white border-2 border-neutral-950 absolute top-2 right-2" />
                  )
                )}
              </button>

              {/* SECCIÓN 3: SISTEMA */}
              <div
                className={`text-[10px] font-mono tracking-widest uppercase text-neutral-500 font-semibold px-2.5 my-3 truncate ${isSidebarCollapsed ? "h-px bg-white/10 my-3 overflow-hidden text-[0px]" : "block"
                  }`}
              >
                SISTEMA
              </div>

              {/* Configuraciones */}
              <button
                onClick={() => {
                  setActiveNavTab("settings");
                  setIsMobileSidebarOpen(false);
                }}
                data-tip="Configuraciones"
                className={`w-full flex items-center gap-3 px-3 py-2.5 my-0.5 rounded-xl font-semibold text-[13px] transition relative cursor-pointer ${activeNavTab === "settings"
                  ? "bg-white text-neutral-950 font-bold shadow-md after:content-[''] after:absolute after:-right-4 after:top-1/2 after:-translate-y-1/2 after:w-[5px] after:h-6 after:rounded-l-[5px] after:bg-white"
                  : "text-neutral-400 hover:text-white hover:bg-white/5"
                  } ${isSidebarCollapsed ? "justify-center px-0" : ""}`}
                title={isSidebarCollapsed ? "Configuraciones" : undefined}
              >
                <Settings className="w-[18px] h-[18px] shrink-0" />
                {!isSidebarCollapsed ? (
                  <span className="flex-1 text-left truncate">Configuraciones</span>
                ) : (
                  activeNavTab === "settings" && (
                    <i className="w-2 h-2 rounded-full bg-white border-2 border-neutral-950 absolute top-2 right-2" />
                  )
                )}
              </button>
            </>
          )}
        </nav>

        {/* Footer del Sidebar: Perfil de Usuario y Logout */}
        <div className="mt-auto pt-3 border-t border-neutral-800 flex items-center gap-2.5 px-1 shrink-0">
          {currentUser?.avatarUrl ? (
            <img
              src={currentUser.avatarUrl}
              alt={currentUser.fullName || "Usuario"}
              className="w-[34px] h-[34px] rounded-full object-cover shrink-0 border border-neutral-700"
            />
          ) : (
            <div className="w-[34px] h-[34px] rounded-full bg-neutral-800 border border-neutral-700 text-white font-bold text-xs flex items-center justify-center shrink-0">
              {getUserInitials(currentUser?.fullName, currentUser?.email)}
            </div>
          )}

          {!isSidebarCollapsed && (
            <div className="min-w-0 flex-1">
              <b className="block text-white text-xs font-semibold truncate">
                {currentUser?.fullName || "Super Administrador SGC"}
              </b>
              <small className="block text-neutral-400 text-[10px] truncate">
                {currentUser?.email || "admin@sgc.app"}
              </small>
            </div>
          )}

          <button
            onClick={() => logout()}
            className={`text-neutral-400 hover:text-white p-1 rounded-lg transition cursor-pointer ${isSidebarCollapsed ? "hidden" : "ml-auto"
              }`}
            title="Cerrar sesión"
            aria-label="Cerrar sesión"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* ================= CONTENEDOR PRINCIPAL DERECHA ================= */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden relative z-10 bg-[#FAF9F6]">
        {/* TOPBAR / BARRA SUPERIOR FIJA DESPEJADA */}
        <header className="shrink-0 z-30 bg-[#FAF9F6]/90 backdrop-blur-md border-b border-[#E8E4D9] px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3 sticky top-0">
          {/* Botón hamburguesa móvil + Título de sección activa */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setIsMobileSidebarOpen(true)}
              className="lg:hidden w-9 h-9 rounded-xl bg-white border border-[#E8E4D9] hover:border-[#C9A227]/60 flex items-center justify-center text-[#121215] transition shadow-beautiful-sm cursor-pointer shrink-0"
              title="Abrir menú lateral"
            >
              <Menu className="w-4 h-4" />
            </button>

            <div className="min-w-0">
              <h1 className="text-base sm:text-[17px] font-semibold text-[#121215] leading-tight truncate">
                {activeNavTab === "dashboard" && "Dashboard General"}
                {activeNavTab === "owners" && "Residentes y Propietarios"}
                {activeNavTab === "billing" && "Cobranza y Facturación"}
                {activeNavTab === "accounts" && "Gestión de Pagos y Comprobantes"}
                {activeNavTab === "expenses" && "Gastos, Proveedores y Presupuestos"}
                {activeNavTab === "payroll" && "Personal, Nómina y Asistencia"}
                {activeNavTab === "reports" && "Reportes y Métricas Financieras"}
                {activeNavTab === "resident-portal" && (isResidentOnly ? "Mi Portal de Residente" : "Vista Portal de Residente")}
                {activeNavTab === "settings" && "Configuraciones del Condominio"}
              </h1>
              <p className="text-[11px] text-[#52525B] mt-0.5 hidden sm:block truncate">
                {activeNavTab === "dashboard" && "Presupuesto, recaudación y salud financiera"}
                {activeNavTab === "owners" && "Directorio de unidades, propietarios y estados de cuenta"}
                {activeNavTab === "billing" && "Gestión de alícuotas, emisión de cuotas y conciliación"}
                {activeNavTab === "accounts" && "Conciliación offline, pagos asistidos, aprobación y recibos oficiales"}
                {activeNavTab === "expenses" && "Control de egresos operativos, cuentas por pagar y ejecución presupuestaria"}
                {activeNavTab === "payroll" && "Contratos laborales, asistencia diaria, períodos de nómina y adelantos"}
                {activeNavTab === "reports" && "Estados de cuenta, morosidad, flujo de caja, balance y conciliación"}
                {activeNavTab === "resident-portal" && "Consultas de saldos, recibos de condominio y pagos"}
                {activeNavTab === "settings" && "Estructuras físicas, unidades, espacios comunes y parámetros"}
              </p>
            </div>
          </div>

          {/* Acciones rápidas (1-click) + Selector, Recargar, Notificaciones, Perfil */}
          <div className="flex items-center gap-2 shrink-0">
            {!isResidentOnly && (
              <div className="hidden sm:flex items-center gap-2 mr-1">
                <button
                  onClick={() => setShowPaymentModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold bg-[#121215] text-white hover:bg-[#1A1A1F] border border-[#C9A227]/30 transition cursor-pointer shadow-beautiful-sm"
                  title="Registrar pago rápido"
                >
                  <Plus className="w-3.5 h-3.5 text-[#C9A227]" />
                  <span>Pago</span>
                </button>
                <button
                  onClick={() => setShowPayrollModal(true)}
                  className="hidden md:inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold bg-white text-[#121215] hover:bg-[#F3E7C3]/30 border border-[#E8E4D9] transition cursor-pointer shadow-beautiful-sm"
                  title="Agregar nómina rápida"
                >
                  <Plus className="w-3.5 h-3.5 text-[#C9A227]" />
                  <span>Nómina</span>
                </button>
              </div>
            )}

            {/* Pill de condominio activo en TopBar */}
            {condoDetails?.name && (
              <button
                onClick={() => setIsCondoSelectorOpen(true)}
                className="hidden xl:flex items-center gap-2 bg-white hover:bg-[#FBF6E6] border border-[#E8E4D9] rounded-xl px-3 py-2 text-xs font-medium text-[#121215] transition cursor-pointer shadow-beautiful-sm"
              >
                <Building2 className="w-3.5 h-3.5 text-[#C9A227]" />
                <span className="max-w-[140px] truncate">{condoDetails.name}</span>
                <ChevronDown className="w-3.5 h-3.5 text-[#52525B]" />
              </button>
            )}

            <button
              onClick={() => setRefreshTrigger((p) => p + 1)}
              title="Recargar datos"
              className="w-9 h-9 rounded-xl bg-white hover:bg-[#FBF6E6] border border-[#E8E4D9] flex items-center justify-center text-[#121215] transition cursor-pointer shadow-beautiful-sm"
            >
              <RefreshCw className="w-4 h-4" />
            </button>

            <button
              title="Notificaciones"
              className="w-9 h-9 rounded-xl bg-white hover:bg-[#FBF6E6] border border-[#E8E4D9] flex items-center justify-center text-[#121215] transition cursor-pointer relative shadow-beautiful-sm"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-2 right-2 w-[7px] h-[7px] rounded-full bg-[#C9A227]" />
            </button>

            {/* Dropdown de Perfil de Usuario */}
            <div className="relative">
              <button
                onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
                className="flex items-center gap-2.5 p-1 rounded-full hover:bg-neutral-100 transition focus:outline-none cursor-pointer"
                title={`${currentUser?.fullName || "Administrador"} — Mi Cuenta`}
              >
                {currentUser?.avatarUrl ? (
                  <img
                    src={currentUser.avatarUrl}
                    alt={currentUser.fullName || "Usuario"}
                    className="w-[34px] h-[34px] rounded-full object-cover shrink-0 border border-neutral-300"
                  />
                ) : (
                  <div className="w-[34px] h-[34px] rounded-full bg-neutral-950 text-white font-bold text-xs flex items-center justify-center shrink-0 select-none shadow-xs">
                    {getUserInitials(currentUser?.fullName, currentUser?.email)}
                  </div>
                )}
                <div className="hidden lg:block text-left pr-1">
                  <p className="text-xs font-semibold text-neutral-950 leading-tight truncate max-w-[120px]">
                    {currentUser?.fullName?.split(" ")[0] || "Super Admin"}
                  </p>
                  <p className="text-[10px] text-neutral-500 leading-none mt-0.5 truncate max-w-[120px]">
                    {isResidentOnly ? "Portal Residente" : "SGC Condominios"}
                  </p>
                </div>
              </button>

              {/* Menú Desplegable de Perfil */}
              {isProfileMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setIsProfileMenuOpen(false)}
                  />

                  <div className="absolute right-0 top-12 w-64 sm:w-72 bg-white rounded-2xl shadow-2xl border border-neutral-200 p-4 z-50 animate-in fade-in zoom-in-95 space-y-4 text-neutral-900">
                    <div className="flex items-center gap-3">
                      {currentUser?.avatarUrl ? (
                        <img
                          src={currentUser.avatarUrl}
                          alt="Avatar"
                          className="w-12 h-12 rounded-full object-cover border border-neutral-200 shrink-0"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-neutral-950 text-white font-bold text-sm flex items-center justify-center shrink-0 tracking-wider">
                          {getUserInitials(currentUser?.fullName, currentUser?.email)}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-sm text-neutral-950 truncate">
                          {currentUser?.fullName || "Administrador"}
                        </p>
                        <p
                          className="text-xs text-neutral-500 truncate"
                          title={currentUser?.email}
                        >
                          {currentUser?.email || "admin@sgc.app"}
                        </p>
                        <span
                          className={`inline-block mt-1 text-[10px] font-semibold px-2 py-0.5 rounded-md border ${isResidentOnly
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-neutral-100 text-neutral-800 border-neutral-200"
                            }`}
                        >
                          {isResidentOnly ? "Residente / Propietario" : "Administrador Principal"}
                        </span>
                      </div>
                    </div>

                    {/* Cerrar Sesión */}
                    <div className="pt-2 border-t border-neutral-200">
                      <button
                        onClick={() => logout()}
                        className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-neutral-100 hover:bg-neutral-200 text-neutral-900 rounded-xl text-xs font-semibold transition border border-neutral-200 cursor-pointer"
                      >
                        <LogOut className="w-4 h-4 text-neutral-600" />
                        <span>Cerrar Sesión</span>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* ÁREA DE CONTENIDO CON SCROLL */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden min-w-0 custom-scrollbar">
          <main className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1 flex flex-col">

            {/* WELCOME ONBOARDING STATE FOR ADMINS WITHOUT CONDOMINIUMS YET */}
            {!isResidentOnly && condos.length === 0 && (
              <div className="bg-gradient-to-r from-neutral-900 via-neutral-950 to-neutral-900 text-white rounded-2xl p-6 sm:p-8 border border-neutral-800 shadow-xl mb-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 animate-in fade-in">
                <div className="space-y-2 max-w-xl">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-400 font-semibold block">
                    BIENVENIDO // PANEL DE ADMINISTRACIÓN MULTI-CONDOMINIO
                  </span>
                  <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                    ¡Bienvenido, {currentUser?.fullName || "Administrador"}!
                  </h3>
                  <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
                    Tu cuenta administradora está activa. Como administrador puedes gestionar múltiples condominios desde este único panel. Registra tu primer condominio para comenzar a gestionar torres, casas, residentes, cobranzas y pagos.
                  </p>
                </div>
                <button
                  onClick={() => setShowNewCondoModal(true)}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-neutral-950 hover:bg-neutral-100 font-semibold text-xs uppercase tracking-wider transition cursor-pointer shadow-lg shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  Crear Mi Primer Condominio
                </button>
              </div>
            )}

            {/* ================= VISTA: DASHBOARD GENERAL (OBSIDIAN & GOLD) ================= */}
            {activeNavTab === "dashboard" && !isResidentOnly && (
              <div className="space-y-5 relative z-10 animate-in fade-in">
                {/* EXECUTIVE COMMAND STRIP: Compacto, cero relleno, acciones y conmutador de moneda en 1 clic */}
                <section className="bg-[#121215] text-white rounded-2xl p-4 sm:p-5 border border-[#C9A227]/25 shadow-[0px_0px_0px_1px_rgba(0,0,0,0.06),0px_1px_1px_-0.5px_rgba(0,0,0,0.06),0px_3px_3px_-1.5px_rgba(0,0,0,0.06),_0px_6px_6px_-3px_rgba(0,0,0,0.06),0px_12px_12px_-6px_rgba(0,0,0,0.06),0px_24px_24px_-12px_rgba(0,0,0,0.06)] relative overflow-hidden flex flex-col lg:flex-row justify-between items-stretch lg:items-center gap-4">
                  <div className="flex flex-col justify-between gap-3.5 min-w-0 flex-1">
                    {/* Fila Superior: Contexto del Condominio + Selector de Moneda + Tasa Activa */}
                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-widest bg-[#C9A227]/15 text-[#F0D47A] border border-[#C9A227]/30">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#C9A227]" />
                          {condoDetails?.name || "Condominio"}
                        </span>
                        <span className="text-[11px] font-mono text-zinc-400">
                          Periodo {new Date().toISOString().slice(0, 7)}
                        </span>
                      </div>

                      {/* Conmutador Segmentado Moneda Local / Extranjera + Tasa Compacta */}
                      {hasForeignCurrency && (
                        <div className="flex flex-wrap items-center gap-2">
                          <div
                            className="inline-flex items-center rounded-xl bg-[#1A1A1F] p-0.5 border border-white/10"
                            role="group"
                            aria-label="Seleccionar moneda de visualización"
                          >
                            <button
                              type="button"
                              onClick={() => setDashboardCurrencyMode("local")}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer flex items-center gap-1.5 ${
                                !isForeignView
                                  ? "bg-[#C9A227] text-[#121215] shadow-2xs"
                                  : "text-zinc-400 hover:text-white"
                              }`}
                              title={`Ver montos en Moneda Local (${localCurrencyCode})`}
                            >
                              <span>{localCurrencySymbol}</span>
                              <span className="font-mono">{localCurrencyCode}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setDashboardCurrencyMode("foreign")}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer flex items-center gap-1.5 ${
                                isForeignView
                                  ? "bg-[#C9A227] text-[#121215] shadow-2xs"
                                  : "text-zinc-400 hover:text-white"
                              }`}
                              title={`Ver montos en Moneda Extranjera (${foreignCurrencyCode})`}
                            >
                              <span>{foreignCurrencySymbol}</span>
                              <span className="font-mono">{foreignCurrencyCode}</span>
                            </button>
                          </div>

                          {!isEditingExchangeRate ? (
                            <div className="inline-flex items-center gap-1.5 rounded-xl bg-[#1A1A1F] border border-white/10 px-2.5 py-1 text-[11px] text-zinc-300">
                              <button
                                type="button"
                                onClick={() => {
                                  setManualRateInput(String(Number(exchangeRate.toFixed(2))));
                                  setIsEditingExchangeRate(true);
                                }}
                                className="font-mono tabular-nums hover:text-[#F0D47A] transition cursor-pointer"
                                title="Clic para ajustar la tasa de cambio"
                              >
                                1 {foreignCurrencyCode} = {localCurrencySymbol}
                                {formatMoney(exchangeRate)}
                              </button>
                              <button
                                type="button"
                                onClick={handleSyncExchangeRate}
                                disabled={exchangeRateMeta.syncing}
                                className="text-zinc-400 hover:text-white p-0.5 rounded transition cursor-pointer disabled:opacity-50"
                                title="Sincronizar tasa en vivo"
                                aria-label="Sincronizar tasa"
                              >
                                <RefreshCw
                                  className={`w-3 h-3 ${exchangeRateMeta.syncing ? "animate-spin text-[#F0D47A]" : ""}`}
                                />
                              </button>
                            </div>
                          ) : (
                            <form
                              onSubmit={handleSaveManualExchangeRate}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1A1A1F] border border-[#C9A227]/40 px-2 py-0.5 text-[11px]"
                            >
                              <span className="font-mono text-zinc-400">
                                {localCurrencySymbol}
                              </span>
                              <input
                                type="number"
                                step="0.01"
                                min="0.0001"
                                value={manualRateInput}
                                onChange={(e) => setManualRateInput(e.target.value)}
                                className="w-20 px-1.5 py-0.5 bg-black/40 border border-white/15 rounded text-white font-mono tabular-nums focus:outline-none focus:border-[#C9A227]"
                                autoFocus
                              />
                              <button
                                type="submit"
                                className="px-2 py-0.5 rounded bg-[#C9A227] text-[#121215] font-semibold hover:bg-[#D4AF37] cursor-pointer"
                              >
                                OK
                              </button>
                              <button
                                type="button"
                                onClick={() => setIsEditingExchangeRate(false)}
                                className="text-zinc-400 hover:text-white px-1 cursor-pointer"
                              >
                                ✕
                              </button>
                            </form>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Acciones rápidas en 1 clic */}
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => setShowPaymentModal(true)}
                        className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold bg-[#C9A227] text-[#121215] hover:bg-[#D4AF37] transition cursor-pointer shadow-sm"
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        Registrar Pago
                      </button>
                      <button
                        onClick={() => setShowPayrollModal(true)}
                        className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold bg-[#1A1A1F] text-white border border-white/15 hover:border-[#C9A227]/50 transition cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5 text-[#C9A227]" />
                        Agregar Nómina
                      </button>
                      <button
                        onClick={() => setActiveNavTab("billing")}
                        className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium bg-white/5 text-zinc-200 border border-white/10 hover:bg-white/10 transition cursor-pointer"
                      >
                        <Receipt className="w-3.5 h-3.5 text-[#C9A227]" />
                        Cobranza
                      </button>
                      <button
                        onClick={() => setActiveNavTab("reports")}
                        className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium bg-white/5 text-zinc-200 border border-white/10 hover:bg-white/10 transition cursor-pointer"
                      >
                        <PieChart className="w-3.5 h-3.5 text-[#C9A227]" />
                        Reportes
                      </button>
                    </div>
                  </div>

                  {/* Presupuesto Mensual Compacto */}
                  <div className="w-full lg:w-[340px] shrink-0 p-3.5 sm:p-4 rounded-xl bg-[#1A1A1F] border border-white/10 text-white space-y-2">
                    <div className="flex justify-between items-center text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                      <span>Presupuesto mensual</span>
                      <span className="text-[#F0D47A] font-bold">
                        {activeDashboardMetrics.budgetPercentage}%
                      </span>
                    </div>
                    <div>
                      <div className="text-2xl font-semibold leading-none tabular-nums text-white">
                        {currencySymbol}
                        {formatMoney(activeDashboardMetrics.totalSpent)}{" "}
                        <small className="text-xs font-normal text-zinc-400">
                          / {currencySymbol}
                          {formatMoney(activeDashboardMetrics.totalBudgeted)}
                        </small>
                      </div>
                      {hasForeignCurrency && (
                        <div className="text-[11px] font-mono text-zinc-400 tabular-nums mt-1">
                          {secondaryCurrencySymbol}
                          {formatMoney(secondaryDashboardMetrics.totalSpent)} /{" "}
                          {secondaryCurrencySymbol}
                          {formatMoney(secondaryDashboardMetrics.totalBudgeted)}
                        </div>
                      )}
                    </div>
                    <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#C9A227] to-[#F0D47A] transition-all duration-500"
                        style={{
                          width: `${Math.min(100, activeDashboardMetrics.budgetPercentage)}%`,
                        }}
                      />
                    </div>
                    <div className="flex justify-between items-center text-[11px] text-zinc-300">
                      <span className="flex items-center gap-1.5">
                        <Check className="w-3.5 h-3.5 stroke-[3] text-[#3FC07A]" />
                        {activeDashboardMetrics.totalBudgeted > 0
                          ? "En meta este mes"
                          : "Sin presupuesto asignado"}
                      </span>
                      <span className="text-zinc-400 tabular-nums">
                        Disp: {currencySymbol}
                        {formatMoney(
                          Math.max(
                            0,
                            activeDashboardMetrics.totalBudgeted -
                              activeDashboardMetrics.totalSpent
                          )
                        )}
                      </span>
                    </div>
                  </div>
                </section>

                {/* --- GRID DE CONTENIDO: 4 STATS A LA IZQUIERDA + RESUMEN MENSUAL A LA DERECHA --- */}
                <div className="space-y-6">
                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
                    {/* 4 Stat Cards en Grid 2x2 */}
                    <div className="xl:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
                      {/* Stat 1: Ingresos & Liquidez */}
                      <article className="bg-white rounded-[20px] p-5 border border-[#E8E4D9] shadow-[0px_2px_3px_-1px_rgba(0,0,0,0.06),0px_1px_0px_0px_rgba(25,28,33,0.02),0px_0px_0px_1px_rgba(25,28,33,0.04)] flex flex-col justify-between hover:border-neutral-300 transition">
                        <div className="flex justify-between items-start">
                          <div>
                            <small className="block text-[10px] text-neutral-500 font-mono font-semibold uppercase tracking-wider">
                              INGRESOS
                            </small>
                            <b className="text-xs font-semibold text-neutral-900">&amp; Liquidez</b>
                          </div>
                          <div className="w-[38px] h-[38px] rounded-xl bg-neutral-100 text-neutral-900 border border-neutral-200 flex items-center justify-center shrink-0">
                            <CreditCard className="w-[18px] h-[18px]" />
                          </div>
                        </div>
                        <div className="my-3 tabular-nums">
                          <div className="text-2xl font-semibold tracking-tight text-neutral-950">
                            {currencySymbol}
                            {formatMoney(activeDashboardMetrics.totalIncome)}{" "}
                            <small className="text-xs text-neutral-400 font-normal">
                              / {currencySymbol}
                              {formatMoney(activeDashboardMetrics.totalBilled)}
                            </small>
                          </div>
                          {hasForeignCurrency && (
                            <div className="text-[11px] font-mono text-neutral-400 mt-0.5">
                              {secondaryCurrencySymbol}
                              {formatMoney(secondaryDashboardMetrics.totalIncome)} /{" "}
                              {secondaryCurrencySymbol}
                              {formatMoney(secondaryDashboardMetrics.totalBilled)}
                            </div>
                          )}
                        </div>
                        <div className="border-t border-neutral-100 pt-3 text-[11px] font-medium text-neutral-600 flex items-center gap-1.5">
                          <TrendingUp className="w-3.5 h-3.5 shrink-0 text-emerald-600" />
                          <span>
                            {activeDashboardMetrics.totalBilled > 0
                              ? Math.round(
                                  (activeDashboardMetrics.totalIncome /
                                    activeDashboardMetrics.totalBilled) *
                                    100
                                )
                              : 0}
                            % recaudado este mes
                          </span>
                        </div>
                      </article>

                      {/* Stat 2: Gastos Operativos */}
                      <article className="bg-white rounded-[20px] p-5 border border-[#E8E4D9] shadow-[0px_2px_3px_-1px_rgba(0,0,0,0.06),0px_1px_0px_0px_rgba(25,28,33,0.02),0px_0px_0px_1px_rgba(25,28,33,0.04)] flex flex-col justify-between hover:border-neutral-300 transition">
                        <div className="flex justify-between items-start">
                          <div>
                            <small className="block text-[10px] text-neutral-500 font-mono font-semibold uppercase tracking-wider">
                              GASTOS
                            </small>
                            <b className="text-xs font-semibold text-neutral-900">Operativos</b>
                          </div>
                          <div className="w-[38px] h-[38px] rounded-xl bg-neutral-100 text-neutral-900 border border-neutral-200 flex items-center justify-center shrink-0">
                            <Receipt className="w-[18px] h-[18px]" />
                          </div>
                        </div>
                        <div className="my-3 tabular-nums">
                          <div className="text-2xl font-semibold tracking-tight text-neutral-950">
                            {currencySymbol}
                            {formatMoney(activeDashboardMetrics.totalExpenses)}{" "}
                            <small className="text-xs text-neutral-400 font-normal">
                              / {currencySymbol}
                              {formatMoney(activeDashboardMetrics.totalBudgeted)}
                            </small>
                          </div>
                          {hasForeignCurrency && (
                            <div className="text-[11px] font-mono text-neutral-400 mt-0.5">
                              {secondaryCurrencySymbol}
                              {formatMoney(secondaryDashboardMetrics.totalExpenses)} /{" "}
                              {secondaryCurrencySymbol}
                              {formatMoney(secondaryDashboardMetrics.totalBudgeted)}
                            </div>
                          )}
                        </div>
                        <div className="border-t border-neutral-100 pt-3 text-[11px] font-medium text-emerald-700 flex items-center gap-1.5 tabular-nums">
                          <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            {currencySymbol}
                            {formatMoney(
                              Math.max(
                                0,
                                activeDashboardMetrics.totalBudgeted -
                                  activeDashboardMetrics.totalExpenses
                              )
                            )}{" "}
                            disponible este mes
                          </span>
                        </div>
                      </article>

                      {/* Stat 3: Total Por Cobrar */}
                      <article className="bg-white rounded-[20px] p-5 border border-[#E8E4D9] shadow-[0px_2px_3px_-1px_rgba(0,0,0,0.06),0px_1px_0px_0px_rgba(25,28,33,0.02),0px_0px_0px_1px_rgba(25,28,33,0.04)] flex flex-col justify-between hover:border-neutral-300 transition">
                        <div className="flex justify-between items-start">
                          <div>
                            <small className="block text-[10px] text-neutral-500 font-mono font-semibold uppercase tracking-wider">
                              TOTAL
                            </small>
                            <b className="text-xs font-semibold text-neutral-900">Por Cobrar</b>
                          </div>
                          <div className="w-[38px] h-[38px] rounded-xl bg-neutral-100 text-neutral-900 border border-neutral-200 flex items-center justify-center shrink-0">
                            <FileSpreadsheet className="w-[18px] h-[18px]" />
                          </div>
                        </div>
                        <div className="my-3 tabular-nums">
                          <div className="text-2xl font-semibold tracking-tight text-neutral-950">
                            {currencySymbol}
                            {formatMoney(activeDashboardMetrics.totalPending)}{" "}
                            <small className="text-xs text-neutral-400 font-normal">
                              / {currencySymbol}
                              {formatMoney(activeDashboardMetrics.totalBilled)}
                            </small>
                          </div>
                          {hasForeignCurrency && (
                            <div className="text-[11px] font-mono text-neutral-400 mt-0.5">
                              {secondaryCurrencySymbol}
                              {formatMoney(secondaryDashboardMetrics.totalPending)} /{" "}
                              {secondaryCurrencySymbol}
                              {formatMoney(secondaryDashboardMetrics.totalBilled)}
                            </div>
                          )}
                        </div>
                        <div className="border-t border-neutral-100 pt-3 text-[11px] font-medium text-emerald-700 flex items-center gap-1.5 tabular-nums">
                          <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            {currencySymbol}
                            {formatMoney(activeDashboardMetrics.totalRecovered)}{" "}
                            recuperado este mes
                          </span>
                        </div>
                      </article>

                      {/* Stat 4: Fondo de Mantenimiento */}
                      <article className="bg-white rounded-[20px] p-5 border border-[#E8E4D9] shadow-[0px_2px_3px_-1px_rgba(0,0,0,0.06),0px_1px_0px_0px_rgba(25,28,33,0.02),0px_0px_0px_1px_rgba(25,28,33,0.04)] flex flex-col justify-between hover:border-neutral-300 transition">
                        <div className="flex justify-between items-start">
                          <div>
                            <small className="block text-[10px] text-neutral-500 font-mono font-semibold uppercase tracking-wider">
                              FONDO DE
                            </small>
                            <b className="text-xs font-semibold text-neutral-900">Mantenimiento</b>
                          </div>
                          <div className="w-[38px] h-[38px] rounded-xl bg-neutral-100 text-neutral-900 border border-neutral-200 flex items-center justify-center shrink-0">
                            <Building2 className="w-[18px] h-[18px]" />
                          </div>
                        </div>
                        <div className="my-3 tabular-nums">
                          <div className="text-2xl font-semibold tracking-tight text-neutral-950">
                            {currencySymbol}
                            {formatMoney(Math.max(0, activeDashboardMetrics.netBalance))}{" "}
                            <small className="text-xs text-neutral-400 font-normal">
                              / {currencySymbol}
                              {formatMoney(activeDashboardMetrics.totalRemaining)}
                            </small>
                          </div>
                          {hasForeignCurrency && (
                            <div className="text-[11px] font-mono text-neutral-400 mt-0.5">
                              {secondaryCurrencySymbol}
                              {formatMoney(
                                Math.max(0, secondaryDashboardMetrics.netBalance)
                              )}{" "}
                              / {secondaryCurrencySymbol}
                              {formatMoney(secondaryDashboardMetrics.totalRemaining)}
                            </div>
                          )}
                        </div>
                        <div className="border-t border-neutral-100 pt-3 text-[11px] font-medium text-neutral-600 flex items-center gap-1.5">
                          <TrendingDown className="w-3.5 h-3.5 shrink-0 text-amber-600" />
                          <span>
                            {activeDashboardMetrics.budgetPercentage}% utilizado &bull; vigilar egresos
                          </span>
                        </div>
                      </article>
                    </div>

                    {/* Columna Derecha: Resumen Mensual (Chart Card de residmanager.html) */}
                    <div className="xl:col-span-5 h-full">
                      <MonthlyChart
                        currencySymbol={currencySymbol}
                        availableAmount={Math.max(0, activeDashboardMetrics.netBalance)}
                        spentAmount={activeDashboardMetrics.totalExpenses}
                        secondaryCurrencySymbol={secondaryCurrencySymbol}
                        secondaryAvailableAmount={Math.max(
                          0,
                          secondaryDashboardMetrics.netBalance
                        )}
                        secondarySpentAmount={secondaryDashboardMetrics.totalExpenses}
                        showSecondary={hasForeignCurrency}
                      />
                    </div>
                  </div>

                  {/* Bloque Inferior: Fondo de Reserva + Obligaciones por Vencer */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
                    <div className="h-full">
                      <SavingsChart
                        currencySymbol={currencySymbol}
                        savedAmount={Math.max(0, activeDashboardMetrics.netBalance)}
                        goalAmount={activeDashboardMetrics.totalBudgeted}
                        secondaryCurrencySymbol={secondaryCurrencySymbol}
                        secondarySavedAmount={Math.max(
                          0,
                          secondaryDashboardMetrics.netBalance
                        )}
                        secondaryGoalAmount={secondaryDashboardMetrics.totalBudgeted}
                        showSecondary={hasForeignCurrency}
                        onManageGoals={() => setActiveNavTab("settings")}
                      />
                    </div>

                    <div className="h-full">
                      <UpcomingBills
                        currencySymbol={currencySymbol}
                        secondaryCurrencySymbol={secondaryCurrencySymbol}
                        showSecondary={hasForeignCurrency}
                        bills={activeDashboardMetrics.upcomingBills}
                        onViewCalendar={() => {
                          notify("Calendario de vencimientos cargado.");
                        }}
                        onPayBill={() => {
                          setShowPaymentModal(true);
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ================= VISTA: RESIDENTES Y PROPIETARIOS (FASE 3) ================= */}
            {activeNavTab === "owners" && (
              <div className="relative z-10 animate-in fade-in space-y-6">
                <ResidentsOwnersView
                  condoDetails={condoDetails}
                  units={units}
                  currentUser={currentUser}
                  notify={notify}
                />
              </div>
            )}

            {/* ================= VISTA: COBRANZA Y MOTOR FINANCIERO (FASE 4) ================= */}
            {activeNavTab === "billing" && (
              <div className="relative z-10 animate-in fade-in space-y-6">
                <BillingView
                  condoDetails={condoDetails}
                  structures={structures}
                  units={units}
                  currentUser={currentUser}
                  notify={notify}
                  exchangeRate={exchangeRate}
                  currencyMode={isForeignView ? "foreign" : "local"}
                />
              </div>
            )}

            {/* ================= VISTA: PORTAL DE RESIDENTE Y PROPIETARIO (AUTONOMO) ================= */}
            {(activeNavTab === "resident-portal" || (isResidentOnly && activeNavTab === "dashboard")) && (
              <div className="relative z-10 animate-in fade-in space-y-6">
                <ResidentPortalView
                  currentUser={currentUser}
                  notify={notify}
                  condoDetails={condoDetails}
                  exchangeRate={exchangeRate}
                  currencyMode={isForeignView ? "foreign" : "local"}
                />
              </div>
            )}

            {/* ================= VISTA: GESTIÓN DE PAGOS Y RECIBOS (FASE 5) ================= */}
            {activeNavTab === "accounts" && (
              <div className="relative z-10 animate-in fade-in space-y-6">
                <PaymentsManagementView
                  condoDetails={condoDetails}
                  units={units}
                  currentUser={currentUser}
                  notify={notify}
                  exchangeRate={exchangeRate}
                  currencyMode={isForeignView ? "foreign" : "local"}
                />
              </div>
            )}

            {/* ================= VISTA: GASTOS, PROVEEDORES Y PRESUPUESTOS (FASE 6) ================= */}
            {activeNavTab === "expenses" && (
              <div className="relative z-10 animate-in fade-in space-y-6">
                <ExpensesSuppliersView
                  condoDetails={condoDetails}
                  currentUser={currentUser}
                  notify={notify}
                  exchangeRate={exchangeRate}
                  currencyMode={isForeignView ? "foreign" : "local"}
                />
              </div>
            )}

            {/* ================= VISTA: PERSONAL, NÓMINA Y ASISTENCIA (FASE 7) ================= */}
            {activeNavTab === "payroll" && (
              <div className="relative z-10 animate-in fade-in space-y-6">
                <StaffPayrollView
                  condoDetails={condoDetails}
                  currentUser={currentUser}
                  notify={notify}
                  exchangeRate={exchangeRate}
                  currencyMode={isForeignView ? "foreign" : "local"}
                />
              </div>
            )}

            {/* ================= VISTA: REPORTES Y MÉTRICAS (FASE 11) ================= */}
            {activeNavTab === "reports" && (
              <div className="relative z-10 animate-in fade-in space-y-6">
                <ReportsView
                  condoDetails={condoDetails}
                  currentUser={currentUser}
                  notify={notify}
                  exchangeRate={exchangeRate}
                  currencyMode={isForeignView ? "foreign" : "local"}
                />
              </div>
            )}

            {/* ================= VISTA: CONFIGURACIONES (ESTRUCTURAS, ESPACIOS, COBROS Y PAGOS) ================= */}
            {activeNavTab === "settings" && (
              <div className="relative z-10 animate-in fade-in space-y-6">
                <div className="flex items-center justify-between text-[#0f172a] pb-2">
                  <div>
                    <h2 className="text-2xl font-extrabold tracking-tight">
                      Configuraciones del Condominio
                    </h2>
                    <p className="text-xs text-[#8791a7] mt-0.5">
                      Administra las estructuras físicas, unidades residenciales,
                      áreas comunes, estacionamientos y las reglas financieras de
                      cobros y pagos.
                    </p>
                  </div>

                  <button
                    onClick={() => setActiveNavTab("dashboard")}
                    className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 text-[#0f172a] border border-[#eef0f5] shadow-xs text-xs font-semibold transition cursor-pointer"
                  >
                    Volver al Dashboard
                  </button>
                </div>

                <SettingsView
                  condoDetails={condoDetails}
                  structures={structures}
                  units={units}
                  commonAreas={commonAreas}
                  parkingSpots={parkingSpots}
                  settingsForm={settingsForm}
                  setSettingsForm={setSettingsForm}
                  handleSaveSettings={handleSaveSettings}
                  handleSaveCondoGeneral={handleSaveCondoGeneral}
                  onOpenNewStructModal={handleOpenNewStructModal}
                  onEditStruct={handleEditStruct}
                  onDeleteStruct={handleDeleteStruct}
                  onOpenNewUnitModal={handleOpenNewUnitModal}
                  onEditUnit={handleEditUnit}
                  onDeleteUnit={handleDeleteUnit}
                  onOpenCsvModal={() => setShowCsvModal(true)}
                  onOpenNewAreaModal={handleOpenNewAreaModal}
                  onEditArea={handleEditArea}
                  onDeleteArea={handleDeleteArea}
                  onOpenNewParkingModal={handleOpenNewParkingModal}
                  onEditParking={handleEditParking}
                  onDeleteParking={handleDeleteParking}
                />
              </div>
            )}
          </main>
        </div>
      </div>

      {/* ================= MODALES AUXILIARES ================= */}

      {/* 1. Modal: Registrar Pago Rápido */}
      <QuickPaymentModal
        isOpen={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
        units={units}
        currencySymbol={currencySymbol}
        currencyConfig={currencyConfig}
        currencyMode={isForeignView ? "foreign" : "local"}
        onPaymentSuccess={(msg) => notify(msg)}
      />

      {/* 2. Modal: Registrar Nómina Rápida */}
      <QuickPayrollModal
        isOpen={showPayrollModal}
        onClose={() => setShowPayrollModal(false)}
        currencySymbol={currencySymbol}
        currencyConfig={currencyConfig}
        currencyMode={isForeignView ? "foreign" : "local"}
        condoId={selectedCondoId}
        onPayrollSuccess={(msg) => notify(msg)}
      />

      {/* 3. Modal: Crear Nuevo Condominio */}
      {showNewCondoModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-neutral-300 space-y-4 text-neutral-900">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-widest text-neutral-500 block">
                ROOTFORM // CONDOMINIO
              </span>
              <h3 className="text-lg font-medium tracking-tight text-neutral-950 mt-0.5">
                Crear Nuevo Condominio
              </h3>
              <p className="text-xs text-neutral-500">
                Registra un nuevo complejo bajo tu administradora
              </p>
            </div>

            <form onSubmit={handleCreateCondo} className="space-y-4 text-xs">
              <div>
                <label className="block font-medium uppercase tracking-wider text-[11px] text-neutral-700 mb-1">
                  Nombre del Condominio *
                </label>
                <input
                  type="text"
                  required
                  placeholder="ej: Guaicaipuro"
                  value={newCondoForm.name}
                  onChange={(e) => {
                    const name = e.target.value;
                    setNewCondoForm({
                      ...newCondoForm,
                      name,
                      code: generateCondominiumCode(name),
                    });
                  }}
                  className="w-full px-3 py-2.5 bg-white border border-neutral-300 focus:border-neutral-950 focus:outline-none focus:ring-1 focus:ring-neutral-950 rounded-xl text-neutral-900"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-medium uppercase tracking-wider text-[11px] text-neutral-700">
                    Código Único (Generado automáticamente)
                  </label>
                  <span className="text-[9px] font-mono font-bold tracking-wider uppercase text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded">
                    AUTO
                  </span>
                </div>
                <input
                  type="text"
                  readOnly
                  placeholder="ej: RES-GUAICAIPURO20261022"
                  value={
                    newCondoForm.code ||
                    (newCondoForm.name
                      ? generateCondominiumCode(newCondoForm.name)
                      : "")
                  }
                  className="w-full px-3 py-2.5 bg-neutral-100 border border-neutral-300 rounded-xl font-mono font-bold text-neutral-800 cursor-default select-all"
                />
                <p className="text-[10px] text-neutral-500 mt-1 font-mono">
                  Nomenclatura: RES- + Nombre + Incremental
                </p>
              </div>

              <div>
                <label className="block font-medium uppercase tracking-wider text-[11px] text-neutral-700 mb-1">
                  Tipo de Complejo
                </label>
                <select
                  value={newCondoForm.type}
                  onChange={(e) =>
                    setNewCondoForm({ ...newCondoForm, type: e.target.value })
                  }
                  className="w-full px-3 py-2.5 bg-white border border-neutral-300 focus:border-neutral-950 focus:outline-none focus:ring-1 focus:ring-neutral-950 rounded-xl text-neutral-900"
                >
                  <option value="buildings">
                    Edificios / Torres (Pisos y Apartamentos)
                  </option>
                  <option value="houses">
                    Casas / Urbanización (Bloques y Casas)
                  </option>
                </select>
              </div>
              <div>
                <label className="block font-medium uppercase tracking-wider text-[11px] text-neutral-700 mb-1">
                  Dirección
                </label>
                <input
                  type="text"
                  placeholder="ej: Av. Principal con Calle 4"
                  value={newCondoForm.address}
                  onChange={(e) =>
                    setNewCondoForm({
                      ...newCondoForm,
                      address: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2.5 bg-white border border-neutral-300 focus:border-neutral-950 focus:outline-none focus:ring-1 focus:ring-neutral-950 rounded-xl text-neutral-900"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowNewCondoModal(false)}
                  className="px-4 py-2.5 border border-neutral-300 text-neutral-700 hover:bg-neutral-100 rounded-xl font-medium text-xs transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-neutral-950 hover:bg-neutral-800 text-white font-semibold text-xs uppercase tracking-wider rounded-xl transition-colors shadow-sm cursor-pointer"
                >
                  Crear Condominio
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

      {/* 4. Modal: Estructura Física (Crear / Editar) */}
      {showNewStructModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-neutral-300 space-y-4 text-neutral-900">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-widest text-neutral-500 block">
                ROOTFORM // ESTRUCTURA
              </span>
              <h3 className="text-lg font-medium tracking-tight text-neutral-950 mt-0.5">
                {editingStruct ? "Editar Estructura Física" : "Crear Estructura Física"}
              </h3>
            </div>
            <form onSubmit={handleSaveStructure} className="space-y-4 text-xs">
              <div>
                <label className="block font-medium uppercase tracking-wider text-[11px] text-neutral-700 mb-1">Nombre</label>
                <input
                  type="text"
                  required
                  placeholder="ej: Torre C, Manzana B, Etapa 2"
                  value={newStructForm.name}
                  onChange={(e) =>
                    setNewStructForm({ ...newStructForm, name: e.target.value })
                  }
                  className="w-full px-3 py-2.5 bg-white border border-neutral-300 focus:border-neutral-950 focus:outline-none focus:ring-1 focus:ring-neutral-950 rounded-xl font-bold text-neutral-900"
                />
              </div>
              <div>
                <label className="block font-medium uppercase tracking-wider text-[11px] text-neutral-700 mb-1">
                  Tipo de Estructura
                </label>
                <select
                  value={newStructForm.kind}
                  onChange={(e) => {
                    const nextKind = e.target.value;
                    setNewStructForm({
                      ...newStructForm,
                      kind: nextKind,
                      numberingType:
                        nextKind === "building"
                          ? "floor_apt_number"
                          : "house_consecutive",
                    });
                  }}
                  className="w-full px-3 py-2.5 bg-white border border-neutral-300 focus:border-neutral-950 focus:outline-none focus:ring-1 focus:ring-neutral-950 rounded-xl text-neutral-900"
                >
                  <option value="building">Edificio / Torre</option>
                  <option value="block">Bloque / Manzana</option>
                  <option value="stage">Etapa / Sector</option>
                </select>
              </div>
              {newStructForm.kind === "building" ? (
                <div>
                  <label className="block font-medium uppercase tracking-wider text-[11px] text-neutral-700 mb-1">
                    Tipo de Numeración / Nomenclatura
                  </label>
                  <select
                    value={newStructForm.numberingType}
                    onChange={(e) =>
                      setNewStructForm({
                        ...newStructForm,
                        numberingType: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2.5 bg-white border border-neutral-300 focus:border-neutral-950 focus:outline-none focus:ring-1 focus:ring-neutral-950 rounded-xl text-neutral-900"
                  >
                    <option value="floor_apt_number">
                      a) N° de Piso + N° de Apartamento (ej: Piso 18, Apto 3 → 183)
                    </option>
                    <option value="consecutive_tower">
                      b) N° Vivienda Consecutivo + Nombre de Torre (ej: Apto 3, Torre A → 3A)
                    </option>
                    <option value="floor_letter">
                      c) N° de Piso + Letra de Apartamento (ej: Piso 18, Apto 3 → 18-C)
                    </option>
                    <option value="floor_zero_apt">
                      d) N° de Piso + 0 + N° de Apartamento (ej: Piso 18, Apto 3 → 1803)
                    </option>
                  </select>
                  <p className="text-[10px] text-neutral-500 mt-1">
                    {newStructForm.numberingType === "floor_apt_number" &&
                      "Fórmula: [N° Piso][N° Apto en el piso]. Ej: 4 aptos por piso, piso 18, apto 3 → 183."}
                    {newStructForm.numberingType === "consecutive_tower" &&
                      "Fórmula: [N° Consecutivo en la torre][Identificador de Torre]. Ej: Torre A, apto 3 → 3A."}
                    {newStructForm.numberingType === "floor_letter" &&
                      "Fórmula convencional: [N° Piso]-[Letra]. Ej: Piso 1 → 1-A, 1-B, 1-C."}
                    {newStructForm.numberingType === "floor_zero_apt" &&
                      "Fórmula centena: [N° Piso][01..99]. Ej: Piso 1, apto 3 → 103; Piso 18, apto 3 → 1803."}
                  </p>
                </div>
              ) : (
                <div>
                  <label className="block font-medium uppercase tracking-wider text-[11px] text-neutral-700 mb-1">
                    Opción de Enumeración (Sector / Manzana / Bloque)
                  </label>
                  <select
                    value={newStructForm.numberingType}
                    onChange={(e) =>
                      setNewStructForm({
                        ...newStructForm,
                        numberingType: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2.5 bg-white border border-neutral-300 focus:border-neutral-950 focus:outline-none focus:ring-1 focus:ring-neutral-950 rounded-xl text-neutral-900"
                  >
                    <option value="house_consecutive">
                      a) Número de vivienda consecutivo (ej: 1, 2, 3...)
                    </option>
                    <option value="sector_consecutive">
                      b) Nombre de sector o manzana + Número consecutivo (ej: {newStructForm.name.trim() || "Manzana B"}-1)
                    </option>
                    <option value="owner_assigned">
                      c) Nombre asignado por propietario (Queda "Por nombrar" para edición manual)
                    </option>
                  </select>
                  <p className="text-[10px] text-neutral-500 mt-1">
                    {newStructForm.numberingType === "house_consecutive" &&
                      "Las viviendas se numerarán consecutivamente: 1, 2, 3..."}
                    {newStructForm.numberingType === "sector_consecutive" &&
                      `Las viviendas se numerarán con el nombre del sector/manzana y consecutivo: ${newStructForm.name.trim() || "Manzana B"}-1, ${newStructForm.name.trim() || "Manzana B"}-2...`}
                    {newStructForm.numberingType === "owner_assigned" &&
                      "Las viviendas se crearán sin código (null) y aparecerán como 'Por nombrar' para editarlas manualmente una por una."}
                  </p>
                </div>
              )}
              <div className={newStructForm.kind === "building" ? "grid grid-cols-2 gap-3" : "space-y-3"}>
                {newStructForm.kind === "building" && (
                  <div>
                    <label className="block font-medium uppercase tracking-wider text-[11px] text-neutral-700 mb-1">
                      Cantidad de Pisos
                    </label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={
                        newStructForm.floors === "" ||
                          isNaN(Number(newStructForm.floors))
                          ? ""
                          : newStructForm.floors
                      }
                      onChange={(e) =>
                        setNewStructForm({
                          ...newStructForm,
                          floors:
                            e.target.value === "" ? "" : Number(e.target.value),
                        })
                      }
                      className="w-full px-3 py-2.5 bg-white border border-neutral-300 focus:border-neutral-950 focus:outline-none focus:ring-1 focus:ring-neutral-950 rounded-xl text-neutral-900"
                    />
                  </div>
                )}
                <div>
                  <label className="block font-medium uppercase tracking-wider text-[11px] text-neutral-700 mb-1">
                    {newStructForm.kind === "building"
                      ? "Cantidad de Viviendas (por piso)"
                      : "Cantidad de Viviendas (por sector / manzana)"}
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={
                      newStructForm.housingCount === "" ||
                        isNaN(Number(newStructForm.housingCount))
                        ? ""
                        : newStructForm.housingCount
                    }
                    onChange={(e) =>
                      setNewStructForm({
                        ...newStructForm,
                        housingCount:
                          e.target.value === "" ? "" : Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2.5 bg-white border border-neutral-300 focus:border-neutral-950 focus:outline-none focus:ring-1 focus:ring-neutral-950 rounded-xl text-neutral-900"
                  />
                  <p className="text-[10px] text-neutral-500 mt-1">
                    {newStructForm.kind === "building"
                      ? "Número de viviendas (apartamentos) por cada piso del edificio."
                      : "Número de viviendas (casas) en este sector, bloque o manzana."}
                  </p>
                </div>
              </div>
              {newStructForm.kind === "building" && (
                <div className="bg-neutral-50 border border-neutral-200 rounded-xl p-3.5 space-y-3">
                  <label className="flex items-center gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={Boolean(newStructForm.hasPrivateParking)}
                      onChange={(e) =>
                        setNewStructForm({
                          ...newStructForm,
                          hasPrivateParking: e.target.checked,
                          parkingSpotsPerOwner: e.target.checked
                            ? Math.max(1, Number(newStructForm.parkingSpotsPerOwner) || 1)
                            : 1,
                        })
                      }
                      className="h-4 w-4 rounded border-neutral-300 text-neutral-950 focus:ring-neutral-950"
                    />
                    <span className="font-semibold text-xs text-neutral-900">
                      Estacionamiento privado
                    </span>
                  </label>

                  {newStructForm.hasPrivateParking && (
                    <div>
                      <label className="block font-medium uppercase tracking-wider text-[11px] text-neutral-700 mb-1">
                        Cantidad de estacionamientos por propietario
                      </label>
                      <input
                        type="number"
                        min="1"
                        required
                        value={
                          newStructForm.parkingSpotsPerOwner === "" ||
                            isNaN(Number(newStructForm.parkingSpotsPerOwner))
                            ? ""
                            : newStructForm.parkingSpotsPerOwner
                        }
                        onChange={(e) =>
                          setNewStructForm({
                            ...newStructForm,
                            parkingSpotsPerOwner:
                              e.target.value === "" ? "" : Number(e.target.value),
                          })
                        }
                        className="w-full px-3 py-2 bg-white border border-neutral-300 focus:border-neutral-950 focus:outline-none focus:ring-1 focus:ring-neutral-950 rounded-xl text-neutral-900"
                      />
                      <p className="text-[10px] text-neutral-500 mt-1">
                        Al guardar, se autogenerarán los puestos de estacionamiento vinculados a cada vivienda creada.
                      </p>
                    </div>
                  )}
                </div>
              )}
              {!editingStruct ? (
                <div className="bg-sky-50 border border-sky-200 rounded-xl p-3 text-[11px] text-sky-900 space-y-1">
                  <span className="font-bold block">
                    Autogeneración de Unidades Residenciales:
                  </span>
                  {newStructForm.kind === "building" ? (
                    <>
                      <span className="block">
                        Se crearán automáticamente{" "}
                        <strong>
                          {Math.max(1, Number(newStructForm.floors) || 1) *
                            Math.max(1, Number(newStructForm.housingCount) || 1)}{" "}
                          apartamentos
                        </strong>{" "}
                        ({Math.max(1, Number(newStructForm.floors) || 1)} pisos ×{" "}
                        {Math.max(1, Number(newStructForm.housingCount) || 1)} por piso) con la fórmula seleccionada.
                      </span>
                      {newStructForm.hasPrivateParking &&
                        Math.max(0, Number(newStructForm.parkingSpotsPerOwner) || 0) > 0 && (
                          <span className="block text-emerald-800 font-medium pt-0.5">
                            • También se autogenerarán{" "}
                            <strong>
                              {Math.max(1, Number(newStructForm.floors) || 1) *
                                Math.max(1, Number(newStructForm.housingCount) || 1) *
                                Math.max(1, Number(newStructForm.parkingSpotsPerOwner) || 1)}{" "}
                              puestos de estacionamiento privados
                            </strong>{" "}
                            ({Math.max(1, Number(newStructForm.parkingSpotsPerOwner) || 1)} por vivienda) vinculados a cada unidad.
                          </span>
                        )}
                    </>
                  ) : (
                    <span className="block">
                      Se crearán automáticamente{" "}
                      <strong>
                        {Math.max(1, Number(newStructForm.housingCount) || 1)}{" "}
                        viviendas (casas)
                      </strong>{" "}
                      {newStructForm.numberingType === "owner_assigned"
                        ? "con identificación 'Por nombrar' (null) para ser editadas manualmente una por una."
                        : "numeradas automáticamente según la fórmula seleccionada."}
                    </span>
                  )}
                </div>
              ) : (
                newStructForm.kind === "building" &&
                newStructForm.hasPrivateParking &&
                Math.max(0, Number(newStructForm.parkingSpotsPerOwner) || 0) > 0 && (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-[11px] text-emerald-900">
                    <span className="font-bold block mb-0.5">
                      Autogeneración de Estacionamientos al Actualizar:
                    </span>
                    <span>
                      Al guardar los cambios, se autogenerarán los puestos de estacionamiento privados necesarios hasta completar{" "}
                      <strong>
                        {Math.max(1, Number(newStructForm.parkingSpotsPerOwner) || 1)} puesto(s) por vivienda
                      </strong>{" "}
                      vinculados a cada unidad de esta estructura.
                    </span>
                  </div>
                )
              )}
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowNewStructModal(false);
                    setEditingStruct(null);
                  }}
                  className="px-4 py-2.5 border border-neutral-300 text-neutral-700 hover:bg-neutral-100 rounded-xl font-medium text-xs transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-neutral-950 hover:bg-neutral-800 text-white font-semibold text-xs uppercase tracking-wider rounded-xl transition-colors shadow-sm"
                >
                  {editingStruct ? "Actualizar Estructura" : "Guardar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. Modal: Unidad (Crear / Editar) */}
      {showNewUnitModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-neutral-300 space-y-4 text-neutral-900">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-widest text-neutral-500 block">
                ROOTFORM // UNIDAD
              </span>
              <h3 className="text-lg font-medium tracking-tight text-neutral-950 mt-0.5">
                {editingUnit ? "Editar Unidad Residencial" : "Registrar Unidad"}
              </h3>
            </div>
            <form onSubmit={handleSaveUnit} className="space-y-4 text-xs">
              <div>
                <label className="block font-medium uppercase tracking-wider text-[11px] text-neutral-700 mb-1">
                  Código / Nomenclatura
                </label>
                <input
                  type="text"
                  required
                  placeholder="ej: 3-A, PH-1, Casa 14"
                  value={newUnitForm.code}
                  onChange={(e) =>
                    setNewUnitForm({ ...newUnitForm, code: e.target.value })
                  }
                  className="w-full px-3 py-2.5 bg-white border border-neutral-300 focus:border-neutral-950 focus:outline-none focus:ring-1 focus:ring-neutral-950 rounded-xl font-bold text-neutral-900"
                />
              </div>
              <div>
                <label className="block font-medium uppercase tracking-wider text-[11px] text-neutral-700 mb-1">
                  Estructura Asignada
                </label>
                <select
                  value={newUnitForm.structureId}
                  onChange={(e) =>
                    setNewUnitForm({
                      ...newUnitForm,
                      structureId: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2.5 bg-white border border-neutral-300 focus:border-neutral-950 focus:outline-none focus:ring-1 focus:ring-neutral-950 rounded-xl text-neutral-900"
                >
                  <option value="">(Sin estructura)</option>
                  {structures.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.kind})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium uppercase tracking-wider text-[11px] text-neutral-700 mb-1">Tipo</label>
                  <select
                    value={newUnitForm.type}
                    onChange={(e) =>
                      setNewUnitForm({ ...newUnitForm, type: e.target.value })
                    }
                    className="w-full px-3 py-2.5 bg-white border border-neutral-300 focus:border-neutral-950 focus:outline-none focus:ring-1 focus:ring-neutral-950 rounded-xl text-neutral-900"
                  >
                    <option value="apartment">Apartamento</option>
                    <option value="house">Casa</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium uppercase tracking-wider text-[11px] text-neutral-700 mb-1">Piso</label>
                  <input
                    type="number"
                    value={
                      newUnitForm.floor === "" ||
                        isNaN(Number(newUnitForm.floor))
                        ? ""
                        : newUnitForm.floor
                    }
                    onChange={(e) =>
                      setNewUnitForm({
                        ...newUnitForm,
                        floor:
                          e.target.value === "" ? "" : Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2.5 bg-white border border-neutral-300 focus:border-neutral-950 focus:outline-none focus:ring-1 focus:ring-neutral-950 rounded-xl text-neutral-900"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium uppercase tracking-wider text-[11px] text-neutral-700 mb-1">
                    Área (m²)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="120.50"
                    value={newUnitForm.areaM2}
                    onChange={(e) =>
                      setNewUnitForm({
                        ...newUnitForm,
                        areaM2: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2.5 bg-white border border-neutral-300 focus:border-neutral-950 focus:outline-none focus:ring-1 focus:ring-neutral-950 rounded-xl text-neutral-900"
                  />
                </div>
                <div>
                  <label className="block font-medium uppercase tracking-wider text-[11px] text-neutral-700 mb-1">
                    Alícuota (%)
                  </label>
                  <input
                    type="number"
                    step="0.001"
                    placeholder="2.500"
                    value={newUnitForm.aliquotPct}
                    onChange={(e) =>
                      setNewUnitForm({
                        ...newUnitForm,
                        aliquotPct: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2.5 bg-white border border-neutral-300 focus:border-neutral-950 focus:outline-none focus:ring-1 focus:ring-neutral-950 rounded-xl text-neutral-900"
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium uppercase tracking-wider text-[11px] text-neutral-700 mb-1">Estado</label>
                <select
                  value={newUnitForm.status}
                  onChange={(e) =>
                    setNewUnitForm({
                      ...newUnitForm,
                      status: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2.5 bg-white border border-neutral-300 focus:border-neutral-950 focus:outline-none focus:ring-1 focus:ring-neutral-950 rounded-xl text-neutral-900"
                >
                  <option value="active">Activa</option>
                  <option value="inactive">Inactiva</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowNewUnitModal(false);
                    setEditingUnit(null);
                  }}
                  className="px-4 py-2.5 border border-neutral-300 text-neutral-700 hover:bg-neutral-100 rounded-xl font-medium text-xs transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-neutral-950 hover:bg-neutral-800 text-white font-semibold text-xs uppercase tracking-wider rounded-xl transition-colors shadow-sm"
                >
                  {editingUnit ? "Actualizar Unidad" : "Guardar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. Modal: Importar CSV */}
      {showCsvModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 sm:p-8 max-w-xl w-full shadow-2xl border border-neutral-300 space-y-4 text-neutral-900">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-neutral-950" />
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-neutral-500 block">
                  ROOTFORM // DATA
                </span>
                <h3 className="text-lg font-medium tracking-tight text-neutral-950">
                  Importación Masiva de Unidades (CSV)
                </h3>
              </div>
            </div>
            <p className="text-xs text-neutral-500">
              Formato esperado:{" "}
              <code className="bg-neutral-100 px-1 py-0.5 rounded text-[11px] font-mono border border-neutral-200">
                codigo,estructura,piso,tipo,area,alicuota
              </code>
            </p>

            <form onSubmit={handleImportCsv} className="space-y-4 text-xs">
              <textarea
                rows={6}
                value={csvContent}
                onChange={(e) => setCsvContent(e.target.value)}
                className="w-full p-3 font-mono text-[11px] bg-white border border-neutral-300 focus:border-neutral-950 focus:outline-none focus:ring-1 focus:ring-neutral-950 rounded-xl"
              />

              {csvResult && (
                <div className="p-3 bg-neutral-50 rounded-xl border border-neutral-200 space-y-2">
                  <div className="flex items-center justify-between font-bold">
                    <span className="text-emerald-700">
                      Creadas: {csvResult.totalCreated}
                    </span>
                    <span className="text-neutral-600">
                      Procesadas: {csvResult.totalProcessed}
                    </span>
                    <span className="text-red-600">
                      Errores: {csvResult.errors.length}
                    </span>
                  </div>
                  {csvResult.errors.length > 0 && (
                    <div className="max-h-28 overflow-y-auto space-y-1">
                      {csvResult.errors.map((err: any, idx: number) => (
                        <div
                          key={idx}
                          className="text-[11px] text-red-700 bg-red-50 p-1.5 rounded-lg border border-red-200"
                        >
                          Fila {err.row} ({err.code}): {err.message}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowCsvModal(false);
                    setCsvResult(null);
                  }}
                  className="px-4 py-2.5 border border-neutral-300 text-neutral-700 hover:bg-neutral-100 rounded-xl font-medium text-xs transition-colors"
                >
                  Cerrar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-neutral-950 hover:bg-neutral-800 text-white font-semibold text-xs uppercase tracking-wider rounded-xl transition-colors shadow-sm"
                >
                  Procesar Importación
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 7. Modal: Área Común (Crear / Editar) */}
      {showNewAreaModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-neutral-300 space-y-4 text-neutral-900">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-widest text-neutral-500 block">
                ROOTFORM // ESPACIO COMÚN
              </span>
              <h3 className="text-lg font-medium tracking-tight text-neutral-950 mt-0.5">
                {editingArea ? "Editar Área Común" : "Registrar Área Común"}
              </h3>
            </div>
            <form onSubmit={handleSaveCommonArea} className="space-y-4 text-xs">
              <div>
                <label className="block font-medium uppercase tracking-wider text-[11px] text-neutral-700 mb-1">Nombre</label>
                <input
                  type="text"
                  required
                  placeholder="ej: Cancha de Tenis, Parque Infantil"
                  value={newAreaForm.name}
                  onChange={(e) =>
                    setNewAreaForm({ ...newAreaForm, name: e.target.value })
                  }
                  className="w-full px-3 py-2.5 bg-white border border-neutral-300 focus:border-neutral-950 focus:outline-none focus:ring-1 focus:ring-neutral-950 rounded-xl font-bold text-neutral-900"
                />
              </div>
              <div>
                <label className="block font-medium uppercase tracking-wider text-[11px] text-neutral-700 mb-1">Tipo</label>
                <select
                  value={newAreaForm.type}
                  onChange={(e) =>
                    setNewAreaForm({ ...newAreaForm, type: e.target.value })
                  }
                  className="w-full px-3 py-2.5 bg-white border border-neutral-300 focus:border-neutral-950 focus:outline-none focus:ring-1 focus:ring-neutral-950 rounded-xl text-neutral-900"
                >
                  <option value="pool">Piscina</option>
                  <option value="gym">Gimnasio</option>
                  <option value="party_room">Salón de Fiestas / Eventos</option>
                  <option value="park">Parque / Jardín</option>
                  <option value="other">Otro</option>
                </select>
              </div>
              <div>
                <label className="block font-medium uppercase tracking-wider text-[11px] text-neutral-700 mb-1">
                  Capacidad Máxima (personas)
                </label>
                <input
                  type="number"
                  value={
                    newAreaForm.capacity === "" ||
                      isNaN(Number(newAreaForm.capacity))
                      ? ""
                      : newAreaForm.capacity
                  }
                  onChange={(e) =>
                    setNewAreaForm({
                      ...newAreaForm,
                      capacity:
                        e.target.value === "" ? "" : Number(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2.5 bg-white border border-neutral-300 focus:border-neutral-950 focus:outline-none focus:ring-1 focus:ring-neutral-950 rounded-xl text-neutral-900"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowNewAreaModal(false);
                    setEditingArea(null);
                  }}
                  className="px-4 py-2.5 border border-neutral-300 text-neutral-700 hover:bg-neutral-100 rounded-xl font-medium text-xs transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-neutral-950 hover:bg-neutral-800 text-white font-semibold text-xs uppercase tracking-wider rounded-xl transition-colors shadow-sm"
                >
                  {editingArea ? "Actualizar Área" : "Guardar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 8. Modal: Puesto de Estacionamiento (Crear / Editar) */}
      {showNewParkingModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-neutral-300 space-y-4 text-neutral-900">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-widest text-neutral-500 block">
                ROOTFORM // ESTACIONAMIENTO
              </span>
              <h3 className="text-lg font-medium tracking-tight text-neutral-950 mt-0.5">
                {editingParking ? "Editar Puesto de Estacionamiento" : "Registrar Puesto de Estacionamiento"}
              </h3>
            </div>
            <form onSubmit={handleSaveParking} className="space-y-4 text-xs">
              <div>
                <label className="block font-medium uppercase tracking-wider text-[11px] text-neutral-700 mb-1">
                  Código del Puesto
                </label>
                <input
                  type="text"
                  required
                  placeholder="ej: E-05, P-12, V-03"
                  value={newParkingForm.code}
                  onChange={(e) =>
                    setNewParkingForm({
                      ...newParkingForm,
                      code: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2.5 bg-white border border-neutral-300 focus:border-neutral-950 focus:outline-none focus:ring-1 focus:ring-neutral-950 rounded-xl uppercase font-bold text-neutral-900"
                />
              </div>
              <div>
                <label className="block font-medium uppercase tracking-wider text-[11px] text-neutral-700 mb-1">Tipo</label>
                <select
                  value={newParkingForm.type}
                  onChange={(e) =>
                    setNewParkingForm({
                      ...newParkingForm,
                      type: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2.5 bg-white border border-neutral-300 focus:border-neutral-950 focus:outline-none focus:ring-1 focus:ring-neutral-950 rounded-xl text-neutral-900"
                >
                  <option value="resident">Residente</option>
                  <option value="visitor">Visitante</option>
                </select>
              </div>
              <div>
                <label className="block font-medium uppercase tracking-wider text-[11px] text-neutral-700 mb-1">
                  Asignar a Unidad (Opcional)
                </label>
                <select
                  value={newParkingForm.assignedUnitId}
                  onChange={(e) =>
                    setNewParkingForm({
                      ...newParkingForm,
                      assignedUnitId: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2.5 bg-white border border-neutral-300 focus:border-neutral-950 focus:outline-none focus:ring-1 focus:ring-neutral-950 rounded-xl text-neutral-900"
                >
                  <option value="">(Sin asignar / Visitante)</option>
                  {units.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.code} {u.structureName ? `(${u.structureName})` : ""}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowNewParkingModal(false);
                    setEditingParking(null);
                  }}
                  className="px-4 py-2.5 border border-neutral-300 text-neutral-700 hover:bg-neutral-100 rounded-xl font-medium text-xs transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-neutral-950 hover:bg-neutral-800 text-white font-semibold text-xs uppercase tracking-wider rounded-xl transition-colors shadow-sm"
                >
                  {editingParking ? "Actualizar Puesto" : "Guardar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
