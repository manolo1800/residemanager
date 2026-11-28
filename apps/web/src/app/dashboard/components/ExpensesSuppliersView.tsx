"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  TrendingDown,
  TrendingUp,
  DollarSign,
  AlertTriangle,
  Building2,
  Calendar,
  CreditCard,
  FileText,
  Filter,
  Plus,
  Search,
  CheckCircle,
  Clock,
  ExternalLink,
  Percent,
  RefreshCw,
  Trash2,
  X,
  Truck,
  Layers,
  ArrowUpRight,
  ShieldCheck,
  AlertCircle,
  PieChart as PieChartIcon,
  Settings,
  Tag,
  Edit2,
  ChevronLeft,
  ChevronRight,
  Copy,
} from "lucide-react";
import { fetchApi } from "../../../lib/api";
import { resolveCondoCurrencyConfig } from "../../../lib/currency";
import { DualCurrencyAmount } from "./DualCurrencyAmount";

interface ExpensesSuppliersViewProps {
  condoDetails: any;
  currentUser: any;
  notify: (msg: string) => void;
  exchangeRate?: number;
  currencyMode?: "local" | "foreign";
}

export function ExpensesSuppliersView({
  condoDetails,
  currentUser,
  notify,
  exchangeRate = 1,
  currencyMode = "local",
}: ExpensesSuppliersViewProps) {
  const currencyConfig = React.useMemo(
    () => resolveCondoCurrencyConfig(condoDetails, exchangeRate),
    [condoDetails, exchangeRate]
  );
  // Navigation tabs inside Expenses module
  const [activeTab, setActiveTab] = useState<
    "expenses" | "budgets" | "suppliers" | "invoices" | "cashflow"
  >("expenses");

  // Selected period (default current month e.g. '2026-10')
  const [period, setPeriod] = useState<string>(() => {
    return new Date().toISOString().slice(0, 7);
  });

  // Data states
  const [loading, setLoading] = useState<boolean>(true);
  const [categories, setCategories] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [budgetsSummary, setBudgetsSummary] = useState<any>(null);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [cashflow, setCashflow] = useState<any>(null);

  // Filters
  const [expenseSearch, setExpenseSearch] = useState<string>("");
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>("all");
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>("all");
  const [onlyBankCommissions, setOnlyBankCommissions] = useState<boolean>(false);
  const [supplierSearch, setSupplierSearch] = useState<string>("");
  const [invoiceStatusFilter, setInvoiceStatusFilter] = useState<string>("all");

  // Modals state
  const [showCreateExpenseModal, setShowCreateExpenseModal] = useState<boolean>(false);
  const [showCreateBudgetModal, setShowCreateBudgetModal] = useState<boolean>(false);
  const [showCreateSupplierModal, setShowCreateSupplierModal] = useState<boolean>(false);
  const [showCreateInvoiceModal, setShowCreateInvoiceModal] = useState<boolean>(false);
  const [showPayInvoiceModal, setShowPayInvoiceModal] = useState<boolean>(false);
  const [showCategorySettingsModal, setShowCategorySettingsModal] = useState<boolean>(false);
  const [selectedInvoiceToPay, setSelectedInvoiceToPay] = useState<any>(null);

  // Form states
  const [categoryForm, setCategoryForm] = useState({
    name: "",
    description: "",
    color: "blue",
  });
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [expenseForm, setExpenseForm] = useState({
    categoryId: "",
    supplierId: "",
    concept: "",
    description: "",
    amount: "",
    currency: "USD",
    expenseDate: new Date().toISOString().split("T")[0],
    receiptUrl: "",
    paymentMethod: "transfer",
    referenceNumber: "",
    isBankCommission: false,
  });

  const [budgetForm, setBudgetForm] = useState({
    categoryId: "",
    period: period,
    amount: "",
    currency: "USD",
    alertThresholdPct: "80",
    notes: "",
  });
  const [editingBudgetId, setEditingBudgetId] = useState<string | null>(null);

  const [supplierForm, setSupplierForm] = useState({
    name: "",
    taxId: "",
    contact: "",
    email: "",
    phone: "",
    address: "",
    creditDays: 0,
    category: "",
    notes: "",
  });

  const [invoiceForm, setInvoiceForm] = useState({
    supplierId: "",
    categoryId: "",
    invoiceNumber: "",
    amount: "",
    currency: "USD",
    issueDate: new Date().toISOString().split("T")[0],
    dueDate: "",
    notes: "",
    receiptUrl: "",
  });

  const [payInvoiceForm, setPayInvoiceForm] = useState({
    amount: "",
    paymentDate: new Date().toISOString().split("T")[0],
    method: "transfer",
    reference: "",
    receiptUrl: "",
    notes: "",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load all module data
  const loadData = async () => {
    if (!condoDetails?.id) return;
    setLoading(true);
    try {
      const [catsRes, expsRes, bgRes, suppsRes, invsRes, cfRes] =
        await Promise.allSettled([
          fetchApi<any[]>(`/expense-categories?condominiumId=${condoDetails.id}`),
          fetchApi<any[]>(`/expenses?condominiumId=${condoDetails.id}`),
          fetchApi<any>(`/budgets/summary?condominiumId=${condoDetails.id}&period=${period}`),
          fetchApi<any[]>(`/suppliers?condominiumId=${condoDetails.id}`),
          fetchApi<any[]>(`/supplier-invoices?condominiumId=${condoDetails.id}`),
          fetchApi<any>(`/cashflow/summary?condominiumId=${condoDetails.id}&period=${period}`),
        ]);

      if (catsRes.status === "fulfilled") setCategories(catsRes.value || []);
      if (expsRes.status === "fulfilled") setExpenses(expsRes.value || []);
      if (bgRes.status === "fulfilled") {
        setBudgetsSummary(bgRes.value || null);
      } else {
        console.warn("Error al cargar resumen de presupuestos:", bgRes.reason);
      }
      if (suppsRes.status === "fulfilled") setSuppliers(suppsRes.value || []);
      if (invsRes.status === "fulfilled") setInvoices(invsRes.value || []);
      if (cfRes.status === "fulfilled") {
        setCashflow(cfRes.value || null);
      } else {
        console.warn("Error al cargar flujo de caja:", cfRes.reason);
      }
    } catch (err: any) {
      console.error("Error loading expenses data:", err);
      notify("Error cargando los datos de gastos y proveedores.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [condoDetails?.id, period]);

  // Handle Create Expense
  const handleCreateExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expenseForm.concept || !expenseForm.amount || !expenseForm.categoryId) {
      notify("Complete los campos obligatorios del gasto.");
      return;
    }
    setIsSubmitting(true);
    try {
      await fetchApi("/expenses", {
        method: "POST",
        body: JSON.stringify({
          condominiumId: condoDetails.id,
          categoryId: expenseForm.categoryId,
          supplierId: expenseForm.supplierId || null,
          concept: expenseForm.concept,
          description: expenseForm.description || null,
          amount: expenseForm.amount,
          currency: expenseForm.currency,
          expenseDate: expenseForm.expenseDate,
          receiptUrl: expenseForm.receiptUrl || null,
          paymentMethod: expenseForm.paymentMethod,
          referenceNumber: expenseForm.referenceNumber || null,
          isBankCommission: expenseForm.isBankCommission,
          status: "paid",
        }),
      });

      notify("Gasto registrado y contabilizado exitosamente.");
      setShowCreateExpenseModal(false);
      setExpenseForm({
        categoryId: "",
        supplierId: "",
        concept: "",
        description: "",
        amount: "",
        currency: "USD",
        expenseDate: new Date().toISOString().split("T")[0],
        receiptUrl: "",
        paymentMethod: "transfer",
        referenceNumber: "",
        isBankCommission: false,
      });
      loadData();
    } catch (err: any) {
      notify(err.message || "Error al registrar el gasto.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Create or Update Budget
  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!budgetForm.categoryId || !budgetForm.amount) {
      notify("Seleccione categoría y monto del presupuesto.");
      return;
    }
    setIsSubmitting(true);
    try {
      if (editingBudgetId) {
        await fetchApi(`/budgets/${editingBudgetId}`, {
          method: "PATCH",
          body: JSON.stringify({
            amount: budgetForm.amount,
            currency: budgetForm.currency,
            alertThresholdPct: budgetForm.alertThresholdPct || "80",
            notes: budgetForm.notes || null,
          }),
        });
        notify("Presupuesto actualizado exitosamente.");
      } else {
        await fetchApi("/budgets", {
          method: "POST",
          body: JSON.stringify({
            condominiumId: condoDetails.id,
            categoryId: budgetForm.categoryId,
            period: budgetForm.period || period,
            amount: budgetForm.amount,
            currency: budgetForm.currency,
            alertThresholdPct: budgetForm.alertThresholdPct || "80",
            notes: budgetForm.notes || null,
          }),
        });
        notify("Presupuesto fijado exitosamente.");
      }

      setShowCreateBudgetModal(false);
      setEditingBudgetId(null);
      loadData();
    } catch (err: any) {
      notify(err.message || "Error al guardar el presupuesto.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Delete Budget
  const handleDeleteBudget = async (id: string, categoryName: string) => {
    if (!confirm(`¿Está seguro de eliminar el presupuesto de "${categoryName}" para el período ${period}?`)) {
      return;
    }
    setIsSubmitting(true);
    try {
      await fetchApi(`/budgets/${id}`, {
        method: "DELETE",
      });
      notify("Presupuesto eliminado exitosamente.");
      loadData();
    } catch (err: any) {
      notify(err.message || "Error al eliminar el presupuesto.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Copy Budgets From Previous Month
  const handleCopyPreviousBudgets = async () => {
    const [y, m] = period.split("-").map(Number);
    const prevDate = new Date(Date.UTC(y, m - 2, 1));
    const prevPeriod = prevDate.toISOString().slice(0, 7);

    setIsSubmitting(true);
    try {
      const res: any = await fetchApi("/budgets/copy", {
        method: "POST",
        body: JSON.stringify({
          condominiumId: condoDetails.id,
          fromPeriod: prevPeriod,
          toPeriod: period,
        }),
      });
      notify(`Se copiaron ${res?.copiedCount || 0} presupuestos desde ${prevPeriod}.`);
      loadData();
    } catch (err: any) {
      notify(err.message || "Error al copiar presupuestos del período anterior.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Create Supplier
  const handleCreateSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierForm.name) {
      notify("El nombre del proveedor es requerido.");
      return;
    }
    setIsSubmitting(true);
    try {
      await fetchApi("/suppliers", {
        method: "POST",
        body: JSON.stringify({
          condominiumId: condoDetails.id,
          name: supplierForm.name,
          taxId: supplierForm.taxId || null,
          contact: supplierForm.contact || null,
          email: supplierForm.email || null,
          phone: supplierForm.phone || null,
          address: supplierForm.address || null,
          creditDays: Number(supplierForm.creditDays) || 0,
          category: supplierForm.category || null,
          notes: supplierForm.notes || null,
        }),
      });

      notify("Proveedor registrado en el directorio.");
      setShowCreateSupplierModal(false);
      setSupplierForm({
        name: "",
        taxId: "",
        contact: "",
        email: "",
        phone: "",
        address: "",
        creditDays: 0,
        category: "",
        notes: "",
      });
      loadData();
    } catch (err: any) {
      notify(err.message || "Error al crear proveedor.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Create Supplier Invoice
  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invoiceForm.supplierId || !invoiceForm.invoiceNumber || !invoiceForm.amount) {
      notify("Complete los campos obligatorios de la factura.");
      return;
    }
    setIsSubmitting(true);
    try {
      await fetchApi("/supplier-invoices", {
        method: "POST",
        body: JSON.stringify({
          condominiumId: condoDetails.id,
          supplierId: invoiceForm.supplierId,
          categoryId: invoiceForm.categoryId || null,
          invoiceNumber: invoiceForm.invoiceNumber,
          amount: invoiceForm.amount,
          currency: invoiceForm.currency,
          issueDate: invoiceForm.issueDate,
          dueDate: invoiceForm.dueDate || null,
          notes: invoiceForm.notes || null,
          receiptUrl: invoiceForm.receiptUrl || null,
        }),
      });

      notify("Factura a crédito registrada en cuentas por pagar.");
      setShowCreateInvoiceModal(false);
      setInvoiceForm({
        supplierId: "",
        categoryId: "",
        invoiceNumber: "",
        amount: "",
        currency: "USD",
        issueDate: new Date().toISOString().split("T")[0],
        dueDate: "",
        notes: "",
        receiptUrl: "",
      });
      loadData();
    } catch (err: any) {
      notify(err.message || "Error al registrar factura.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Pay Supplier Invoice
  const handlePayInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoiceToPay || !payInvoiceForm.amount) {
      notify("Indique el monto a pagar.");
      return;
    }
    setIsSubmitting(true);
    try {
      await fetchApi(`/supplier-invoices/${selectedInvoiceToPay.id}/pay`, {
        method: "POST",
        body: JSON.stringify({
          condominiumId: condoDetails.id,
          amount: payInvoiceForm.amount,
          currency: selectedInvoiceToPay.currency || "USD",
          paymentDate: payInvoiceForm.paymentDate,
          method: payInvoiceForm.method,
          reference: payInvoiceForm.reference || null,
          receiptUrl: payInvoiceForm.receiptUrl || null,
          notes: payInvoiceForm.notes || null,
        }),
      });

      notify("Pago al proveedor registrado y contabilizado en gastos.");
      setShowPayInvoiceModal(false);
      setSelectedInvoiceToPay(null);
      loadData();
    } catch (err: any) {
      notify(err.message || "Error al procesar pago.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Save / Update Category
  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryForm.name.trim()) {
      notify("El nombre de la categoría es obligatorio.");
      return;
    }
    setIsSubmitting(true);
    try {
      if (editingCategoryId) {
        await fetchApi(`/expense-categories/${editingCategoryId}`, {
          method: "PATCH",
          body: JSON.stringify({
            name: categoryForm.name.trim(),
            description: categoryForm.description.trim() || null,
            color: categoryForm.color,
          }),
        });
        notify("Categoría actualizada correctamente.");
      } else {
        await fetchApi("/expense-categories", {
          method: "POST",
          body: JSON.stringify({
            condominiumId: condoDetails.id,
            name: categoryForm.name.trim(),
            description: categoryForm.description.trim() || null,
            color: categoryForm.color,
          }),
        });
        notify("Categoría creada exitosamente.");
      }
      setCategoryForm({ name: "", description: "", color: "blue" });
      setEditingCategoryId(null);
      // Reload categories list
      const updatedCats = await fetchApi<any[]>(`/expense-categories?condominiumId=${condoDetails.id}`);
      setCategories(updatedCats || []);
    } catch (err: any) {
      notify(err.message || "Error al guardar la categoría.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Delete Category
  const handleDeleteCategory = async (id: string, isSystem: boolean) => {
    if (isSystem) {
      notify("Las categorías del sistema no pueden eliminarse.");
      return;
    }
    if (!confirm("¿Seguro que deseas eliminar esta categoría? Los gastos existentes conservarán su registro.")) {
      return;
    }
    try {
      await fetchApi(`/expense-categories/${id}`, {
        method: "DELETE",
      });
      notify("Categoría eliminada.");
      const updatedCats = await fetchApi<any[]>(`/expense-categories?condominiumId=${condoDetails.id}`);
      setCategories(updatedCats || []);
    } catch (err: any) {
      notify(err.message || "Error al eliminar categoría.");
    }
  };

  // Filtered expenses
  const filteredExpenses = useMemo(() => {
    return expenses.filter((exp) => {
      if (selectedCategoryFilter !== "all" && exp.categoryId !== selectedCategoryFilter) {
        return false;
      }
      if (selectedStatusFilter !== "all" && exp.status !== selectedStatusFilter) {
        return false;
      }
      if (onlyBankCommissions && !exp.isBankCommission) {
        return false;
      }
      if (expenseSearch) {
        const query = expenseSearch.toLowerCase();
        const matchesConcept = exp.concept?.toLowerCase().includes(query);
        const matchesSupplier = exp.supplierName?.toLowerCase().includes(query);
        const matchesRef = exp.referenceNumber?.toLowerCase().includes(query);
        if (!matchesConcept && !matchesSupplier && !matchesRef) return false;
      }
      return true;
    });
  }, [expenses, selectedCategoryFilter, selectedStatusFilter, onlyBankCommissions, expenseSearch]);

  // Filtered suppliers
  const filteredSuppliers = useMemo(() => {
    if (!supplierSearch) return suppliers;
    const query = supplierSearch.toLowerCase();
    return suppliers.filter(
      (s) =>
        s.name?.toLowerCase().includes(query) ||
        s.taxId?.toLowerCase().includes(query) ||
        s.contact?.toLowerCase().includes(query)
    );
  }, [suppliers, supplierSearch]);

  // Filtered invoices
  const filteredInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      if (invoiceStatusFilter !== "all" && inv.status !== invoiceStatusFilter) {
        return false;
      }
      return true;
    });
  }, [invoices, invoiceStatusFilter]);

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* ================= HEADER HERO BANNER ================= */}
      <div className="bg-[#0A0A0A] rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden border border-neutral-800">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-80 h-80 bg-rose-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 -ml-10 -mb-10 w-80 h-80 bg-white/5 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Gastos Operativos, Proveedores y Presupuestos
            </h1>
            <p className="text-neutral-300 text-sm max-w-2xl leading-relaxed">
              Control exhaustivo de egresos ordinarios y extraordinarios, cuentas por pagar a proveedores (BR-040),
              ejecución presupuestaria con alertas de umbral (BR-039) e integración de comisiones bancarias (BR-022).
            </p>
          </div>

          {/* Period selector & Action Buttons */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 bg-white/10 border border-white/20 px-3.5 py-2 rounded-xl text-white text-xs backdrop-blur-md">
              <Calendar className="w-3.5 h-3.5 text-indigo-300" />
              <span className="font-semibold text-neutral-300">Período:</span>
              <input
                type="month"
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                className="bg-transparent text-white font-bold text-xs focus:outline-none cursor-pointer"
              />
            </div>

            <button
              onClick={() => setShowCreateExpenseModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl font-medium shadow-lg shadow-rose-600/30 transition-all text-xs active:scale-95 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Registrar Gasto
            </button>

            <button
              onClick={() => setShowCreateInvoiceModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-neutral-900 hover:bg-neutral-800 text-white rounded-xl font-medium shadow-sm transition-all text-xs active:scale-95 cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              Factura Proveedor
            </button>

            <button
              onClick={() => {
                setEditingCategoryId(null);
                setCategoryForm({ name: "", description: "", color: "blue" });
                setShowCategorySettingsModal(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-xl font-medium backdrop-blur-md transition-all text-xs active:scale-95 cursor-pointer"
              title="Configurar y crear categorías de egresos"
            >
              <Settings className="w-4 h-4 text-purple-300" />
              Categorías
            </button>

            <button
              onClick={loadData}
              disabled={loading}
              className="p-2.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-xl transition-all cursor-pointer backdrop-blur-md"
              title="Recargar datos"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin text-rose-300" : ""}`} />
            </button>
          </div>
        </div>
      </div>

      {/* ================= 4 GLOBAL KEY METRICS CARDS ================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Ingresos vs Egresos (Flujo de Caja) */}
        <div className="bg-white rounded-3xl p-5 border border-neutral-200/80 shadow-xs hover:border-neutral-300 transition-all text-neutral-800">
          <div className="flex items-center justify-between text-xs text-neutral-500">
            <span className="font-semibold flex items-center gap-1.5">
              <DollarSign className="w-4 h-4 text-emerald-600" /> Balance Operativo Mes
            </span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${(cashflow?.netBalance ?? 0) >= 0
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  : "bg-rose-50 text-rose-700 border border-rose-200"
                }`}
            >
              {(cashflow?.netBalance ?? 0) >= 0 ? "Superávit (+)" : "Déficit (-)"}
            </span>
          </div>
          <div
            className={`mt-2 text-2xl font-black ${(cashflow?.netBalance ?? 0) >= 0 ? "text-neutral-900" : "text-rose-600"
              }`}
          >
            <DualCurrencyAmount
              amount={cashflow?.netBalance ?? 0}
              sourceCurrency={currencyConfig.localCurrencyCode}
              config={currencyConfig}
              primary={currencyMode}
              secondaryClassName="text-xs font-mono text-neutral-500 font-semibold"
            />
          </div>
          <div className="mt-2 pt-2 border-t border-neutral-100 flex items-center justify-between gap-2 text-[11px] text-neutral-500">
            <span className="flex items-center gap-1 text-emerald-600 font-medium">
              <TrendingUp className="w-3 h-3 shrink-0" /> Cobrado:{" "}
              <DualCurrencyAmount
                amount={cashflow?.totalIncome ?? 0}
                sourceCurrency={currencyConfig.localCurrencyCode}
                config={currencyConfig}
                primary={currencyMode}
                layout="inline"
                secondaryClassName="text-[10px] font-mono text-emerald-500/80"
              />
            </span>
            <span className="flex items-center gap-1 text-rose-600 font-medium">
              <TrendingDown className="w-3 h-3 shrink-0" /> Gastado:{" "}
              <DualCurrencyAmount
                amount={cashflow?.totalExpenses ?? 0}
                sourceCurrency={currencyConfig.localCurrencyCode}
                config={currencyConfig}
                primary={currencyMode}
                layout="inline"
                secondaryClassName="text-[10px] font-mono text-rose-400"
              />
            </span>
          </div>
        </div>

        {/* KPI 2: Presupuesto y Consumo Global */}
        <div className="bg-white rounded-3xl p-5 border border-neutral-200/80 shadow-xs hover:border-neutral-300 transition-all text-neutral-800">
          <div className="flex items-center justify-between text-xs text-neutral-500">
            <span className="font-semibold flex items-center gap-1.5">
              <Percent className="w-4 h-4 text-neutral-950" /> Presupuesto Mensual
            </span>
            <span className="text-[10px] text-neutral-950 font-bold bg-neutral-100 px-2 py-0.5 rounded-full border border-neutral-300">
              {budgetsSummary?.globalPercentage ?? 0}% Consumido
            </span>
          </div>
          <div className="mt-2 flex flex-wrap items-baseline gap-1.5">
            <DualCurrencyAmount
              amount={budgetsSummary?.totalSpent ?? 0}
              sourceCurrency={currencyConfig.localCurrencyCode}
              config={currencyConfig}
              primary={currencyMode}
              primaryClassName="text-2xl font-black text-neutral-900"
              secondaryClassName="text-xs font-mono text-neutral-500 font-semibold"
            />
            <span className="text-xs text-neutral-400 font-normal">
              /{" "}
              <DualCurrencyAmount
                amount={budgetsSummary?.totalBudgeted ?? 0}
                sourceCurrency={currencyConfig.localCurrencyCode}
                config={currencyConfig}
                primary={currencyMode}
                layout="inline"
                secondaryClassName="text-[10px] font-mono text-neutral-400"
              />
            </span>
          </div>
          {/* Progress bar */}
          <div className="mt-2.5 w-full bg-neutral-100 h-1.5 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${(budgetsSummary?.globalPercentage ?? 0) >= 100
                  ? "bg-rose-500"
                  : (budgetsSummary?.globalPercentage ?? 0) >= 80
                    ? "bg-amber-400"
                    : "bg-emerald-500"
                }`}
              style={{ width: `${Math.min(100, budgetsSummary?.globalPercentage ?? 0)}%` }}
            />
          </div>
        </div>

        {/* KPI 3: Cuentas por Pagar (Proveedores) */}
        <div className="bg-white rounded-3xl p-5 border border-neutral-200/80 shadow-xs hover:border-neutral-300 transition-all text-neutral-800">
          <div className="flex items-center justify-between text-xs text-neutral-500">
            <span className="font-semibold flex items-center gap-1.5">
              <CreditCard className="w-4 h-4 text-amber-600" /> Cuentas por Pagar
            </span>
            {cashflow?.overdueInvoicesCount > 0 ? (
              <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 text-[10px] font-bold border border-rose-200">
                <AlertTriangle className="w-3 h-3" /> {cashflow.overdueInvoicesCount} Vencidas
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold border border-emerald-200">
                Al día
              </span>
            )}
          </div>
          <div className="mt-2 text-2xl font-black text-neutral-900">
            <DualCurrencyAmount
              amount={cashflow?.totalAccountsPayable ?? 0}
              sourceCurrency={currencyConfig.localCurrencyCode}
              config={currencyConfig}
              primary={currencyMode}
              secondaryClassName="text-xs font-mono text-neutral-500 font-semibold"
            />
          </div>
          <div className="mt-2 pt-2 border-t border-neutral-100 text-[11px] text-neutral-400 font-medium">
            {cashflow?.overdueAmount > 0 ? (
              <span className="text-rose-600 font-semibold">
                <DualCurrencyAmount
                  amount={cashflow.overdueAmount}
                  sourceCurrency={currencyConfig.localCurrencyCode}
                  config={currencyConfig}
                  primary={currencyMode}
                  layout="inline"
                  secondaryClassName="text-[10px] font-mono text-rose-400"
                />{" "}
                con vencimiento pasado
              </span>
            ) : (
              <span>Créditos comerciales vigentes</span>
            )}
          </div>
        </div>

        {/* KPI 4: Directorio y Comisiones Bancarias */}
        <div className="bg-white rounded-3xl p-5 border border-neutral-200/80 shadow-xs hover:border-neutral-300 transition-all text-neutral-800">
          <div className="flex items-center justify-between text-xs text-neutral-500">
            <span className="font-semibold flex items-center gap-1.5">
              <Truck className="w-4 h-4 text-purple-600" /> Directorio & Comisiones
            </span>
            <span className="px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 text-[10px] font-bold border border-purple-200">
              BR-022 / BR-038
            </span>
          </div>
          <div className="mt-2 text-2xl font-black text-neutral-900 flex items-center justify-between">
            <span>{suppliers.length} <span className="text-xs text-neutral-400 font-normal">Proveedores</span></span>
            <button
              onClick={() => {
                setEditingCategoryId(null);
                setCategoryForm({ name: "", description: "", color: "blue" });
                setShowCategorySettingsModal(true);
              }}
              className="text-base text-purple-600 hover:text-purple-700 font-bold flex items-center gap-1 group cursor-pointer"
              title="Administrar categorías"
            >
              <span>{categories.length}</span>
              <span className="text-xs text-neutral-400 font-normal group-hover:underline">Categorías</span>
              <Settings className="w-3.5 h-3.5 text-purple-400 group-hover:rotate-45 transition-transform ml-0.5" />
            </button>
          </div>
          <div className="mt-2 pt-2 border-t border-neutral-100 text-[11px] text-neutral-400 font-medium">
            Comisiones bancarias integradas al gasto operativo
          </div>
        </div>
      </div>

      {/* ================= NAVIGATION SUB-TABS ================= */}
      <div className="bg-white rounded-2xl p-2 shadow-xs border border-neutral-200/80 flex flex-wrap gap-2 text-xs font-semibold">
        {[
          {
            id: "expenses",
            label: "Registro de Gastos",
            icon: TrendingDown,
            count: expenses.length,
          },
          {
            id: "budgets",
            label: "Presupuestos & Alertas",
            icon: Percent,
            alert: budgetsSummary?.items?.some((i: any) => i.alertStatus !== "normal"),
          },
          {
            id: "invoices",
            label: "Cuentas por Pagar (Facturas)",
            icon: CreditCard,
            count: invoices.length,
          },
          {
            id: "suppliers",
            label: "Directorio de Proveedores",
            icon: Truck,
            count: suppliers.length,
          },
          {
            id: "cashflow",
            label: "Flujo de Caja y Desglose",
            icon: PieChartIcon,
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition cursor-pointer ${isActive
                  ? "bg-neutral-950 text-white shadow-sm"
                  : "text-neutral-600 hover:bg-neutral-100"
                }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${isActive ? "bg-white/20 text-white" : "bg-neutral-200 text-neutral-700"
                    }`}
                >
                  {tab.count}
                </span>
              )}
              {tab.alert && (
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse ml-1" />
              )}
            </button>
          );
        })}
      </div>

      {/* ================= TAB 1: REGISTRO DE GASTOS ================= */}
      {activeTab === "expenses" && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="bg-white rounded-2xl p-4 border border-neutral-200/80 shadow-xs flex flex-col md:flex-row gap-3 items-center justify-between text-neutral-700">
            <div className="flex-1 w-full md:w-auto relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                placeholder="Buscar por concepto, proveedor o referencia..."
                value={expenseSearch}
                onChange={(e) => setExpenseSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs text-neutral-800 placeholder-neutral-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
              {/* Category Filter */}
              <select
                value={selectedCategoryFilter}
                onChange={(e) => setSelectedCategoryFilter(e.target.value)}
                className="px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs text-neutral-700 focus:bg-white focus:outline-none focus:border-neutral-400"
              >
                <option value="all">Todas las categorías</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>

              {/* Bank Commission Toggle */}
              <button
                onClick={() => setOnlyBankCommissions(!onlyBankCommissions)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${onlyBankCommissions
                    ? "bg-purple-600 border-purple-600 text-white shadow-xs"
                    : "bg-neutral-50 border-neutral-200 text-neutral-600 hover:bg-neutral-100"
                  }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Solo Comisiones Bancarias
              </button>

              <button
                onClick={() => {
                  setEditingCategoryId(null);
                  setCategoryForm({ name: "", description: "", color: "blue" });
                  setShowCategorySettingsModal(true);
                }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 text-xs font-semibold transition cursor-pointer"
                title="Configurar categorías de gastos"
              >
                <Settings className="w-3.5 h-3.5" />
                Configurar Categorías
              </button>

              <button
                onClick={() => setShowCreateExpenseModal(true)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition shadow-sm cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Nuevo Gasto
              </button>
            </div>
          </div>

          {/* Expenses Table */}
          <div className="bg-white rounded-3xl border border-neutral-200/80 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-neutral-700">
                <thead className="bg-neutral-50 uppercase tracking-wider text-[11px] text-neutral-500 font-bold border-b border-neutral-200/80">
                  <tr>
                    <th className="py-3 px-4">Fecha</th>
                    <th className="py-3 px-4">Concepto y Descripción</th>
                    <th className="py-3 px-4">Categoría</th>
                    <th className="py-3 px-4">Proveedor</th>
                    <th className="py-3 px-4">Método / Ref</th>
                    <th className="py-3 px-4">Comprobante</th>
                    <th className="py-3 px-4 text-right">Monto</th>
                    <th className="py-3 px-4 text-center">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {filteredExpenses.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-neutral-400 text-xs">
                        No se encontraron gastos registrados con los filtros seleccionados.
                      </td>
                    </tr>
                  ) : (
                    filteredExpenses.map((exp) => (
                      <tr key={exp.id} className="hover:bg-neutral-50/80 transition-colors">
                        <td className="py-3.5 px-4 font-mono text-neutral-600 whitespace-nowrap">
                          {exp.expenseDate}
                        </td>
                        <td className="py-3.5 px-4 max-w-xs">
                          <div className="font-bold text-neutral-900 flex items-center gap-1.5">
                            {exp.isBankCommission && (
                              <span className="px-1.5 py-0.2 rounded bg-purple-50 text-purple-700 text-[9px] font-bold border border-purple-200">
                                Comisión Bancaria
                              </span>
                            )}
                            <span className="truncate">{exp.concept}</span>
                          </div>
                          {exp.description && (
                            <p className="text-[11px] text-neutral-500 truncate mt-0.5">
                              {exp.description}
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-neutral-100 text-neutral-950 border border-neutral-300">
                            {exp.categoryName || "General"}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-neutral-700 whitespace-nowrap">
                          {exp.supplierName ? (
                            <span className="flex items-center gap-1 font-medium">
                              <Truck className="w-3 h-3 text-neutral-400" />
                              {exp.supplierName}
                            </span>
                          ) : (
                            <span className="text-neutral-400 italic">Directo / Caja</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-[11px] text-neutral-600 whitespace-nowrap">
                          <div className="capitalize">{exp.paymentMethod || "transfer"}</div>
                          {exp.referenceNumber && (
                            <div className="text-[10px] text-neutral-400">Ref: {exp.referenceNumber}</div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          {exp.receiptUrl ? (
                            <a
                              href={exp.receiptUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] text-neutral-950 hover:text-neutral-950 underline font-medium"
                            >
                              <ExternalLink className="w-3 h-3" />
                              Ver Factura
                            </a>
                          ) : (
                            <span className="text-neutral-400 text-[11px] italic">Sin adjunto</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-bold text-sm text-neutral-900 whitespace-nowrap">
                          <DualCurrencyAmount
                            amount={exp.amount || 0}
                            sourceCurrency={exp.currency}
                            config={currencyConfig}
                            primary={currencyMode}
                            align="right"
                            secondaryClassName="text-[10px] font-mono text-neutral-400 font-normal"
                          />
                        </td>
                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${exp.status === "paid"
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : exp.status === "pending"
                                  ? "bg-amber-50 text-amber-700 border border-amber-200"
                                  : "bg-rose-50 text-rose-700 border border-rose-200"
                              }`}
                          >
                            <CheckCircle className="w-3 h-3" />
                            {exp.status === "paid"
                              ? "Pagado"
                              : exp.status === "pending"
                                ? "Pendiente"
                                : "Rechazado"}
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

      {/* ================= TAB 2: PRESUPUESTOS Y ALERTAS (BR-039) ================= */}
      {activeTab === "budgets" && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-2xl p-4 border border-neutral-200/80 shadow-xs text-neutral-800">
            <div>
              <h2 className="text-base font-bold text-neutral-900 flex items-center gap-2">
                Ejecución Presupuestaria por Categoría
                <span className="text-xs px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-950 border border-neutral-300 font-semibold">
                  Período: {period}
                </span>
              </h2>
              <p className="text-xs text-neutral-500 mt-0.5">
                Supervisión automática de límites de gasto con alertas preventivas al alcanzar el umbral configurado (80% default).
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
              <div className="flex items-center gap-1.5 bg-neutral-100 border border-neutral-300/80 px-2.5 py-1.5 rounded-xl text-neutral-800 text-xs">
                <Calendar className="w-3.5 h-3.5 text-neutral-500" />
                <span className="font-semibold text-neutral-600">Período:</span>
                <input
                  type="month"
                  value={period}
                  onChange={(e) => setPeriod(e.target.value)}
                  className="bg-transparent text-neutral-900 font-bold text-xs focus:outline-none cursor-pointer"
                />
              </div>

              <button
                onClick={() => {
                  const [y, m] = period.split("-").map(Number);
                  const d = new Date(Date.UTC(y, m - 2, 1));
                  setPeriod(d.toISOString().slice(0, 7));
                }}
                title="Mes anterior"
                className="p-2 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-600 transition cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <button
                onClick={() => {
                  const [y, m] = period.split("-").map(Number);
                  const d = new Date(Date.UTC(y, m, 1));
                  setPeriod(d.toISOString().slice(0, 7));
                }}
                title="Mes siguiente"
                className="p-2 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-600 transition cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>

              <button
                onClick={handleCopyPreviousBudgets}
                title="Copiar presupuestos del mes anterior"
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-semibold transition cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                Copiar mes anterior
              </button>

              <button
                onClick={() => {
                  setEditingBudgetId(null);
                  setBudgetForm({
                    categoryId: categories[0]?.id || "",
                    period: period,
                    amount: "",
                    currency: "USD",
                    alertThresholdPct: "80",
                    notes: "",
                  });
                  setShowCreateBudgetModal(true);
                }}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-bold transition shadow-sm cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Fijar Presupuesto
              </button>
            </div>
          </div>

          {/* Budgets Grid Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {(!budgetsSummary?.items || budgetsSummary.items.length === 0) ? (
              <div className="col-span-full py-12 px-4 text-center text-neutral-500 text-xs bg-white rounded-3xl border border-neutral-200/80 shadow-xs space-y-3">
                <div className="w-12 h-12 mx-auto rounded-2xl bg-neutral-100 flex items-center justify-center text-neutral-400">
                  <Percent className="w-6 h-6" />
                </div>
                <div className="max-w-md mx-auto">
                  <p className="font-semibold text-neutral-900 text-sm">
                    No hay presupuestos definidos para el período {period}
                  </p>
                  <p className="text-neutral-500 text-xs mt-1">
                    Fija presupuestos por categoría para supervisar el consumo de gastos o copia los presupuestos asignados en el mes anterior.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                  <button
                    onClick={() => {
                      setEditingBudgetId(null);
                      setBudgetForm({
                        categoryId: categories[0]?.id || "",
                        period: period,
                        amount: "",
                        currency: "USD",
                        alertThresholdPct: "80",
                        notes: "",
                      });
                      setShowCreateBudgetModal(true);
                    }}
                    className="px-4 py-2 bg-neutral-950 text-white rounded-xl font-bold text-xs hover:bg-neutral-800 transition cursor-pointer"
                  >
                    <Plus className="w-4 h-4 inline mr-1" /> Fijar Presupuesto
                  </button>
                  <button
                    onClick={handleCopyPreviousBudgets}
                    className="px-4 py-2 bg-neutral-100 text-neutral-700 rounded-xl font-semibold text-xs hover:bg-neutral-200 transition cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5 inline mr-1" /> Copiar del mes anterior
                  </button>
                </div>
              </div>
            ) : (
              budgetsSummary.items.map((item: any) => {
                const isOver = item.alertStatus === "danger";
                const isWarning = item.alertStatus === "warning";
                const pct = Number(item.spentPercentage ?? item.percentage ?? 0);
                const spent = Number(item.spentAmount ?? 0);
                const budgeted = Number(item.budgetAmount ?? 0);
                const remaining = Number(item.remainingAmount ?? (budgeted - spent));

                return (
                  <div
                    key={item.id}
                    className={`bg-white border rounded-3xl p-5 shadow-xs transition hover:border-neutral-300 text-neutral-800 ${isOver
                        ? "border-rose-300 bg-rose-50/20"
                        : isWarning
                          ? "border-amber-300 bg-amber-50/20"
                          : "border-neutral-200/80"
                      }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-neutral-900 text-sm">
                        {item.categoryName}
                      </span>
                      <div className="flex items-center gap-2">
                        {isOver ? (
                          <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 text-[10px] font-bold border border-rose-200">
                            <AlertTriangle className="w-3 h-3" /> Excedido
                          </span>
                        ) : isWarning ? (
                          <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[10px] font-bold border border-amber-200">
                            <AlertCircle className="w-3 h-3" /> Umbral {item.alertThresholdPct || 80}%
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold border border-emerald-200">
                            Normal
                          </span>
                        )}

                        <button
                          onClick={() => {
                            setEditingBudgetId(item.id);
                            setBudgetForm({
                              categoryId: item.categoryId,
                              period: item.period || period,
                              amount: String(item.budgetAmount ?? item.amount ?? ""),
                              currency: item.currency || "USD",
                              alertThresholdPct: String(item.alertThresholdPct ?? "80"),
                              notes: item.notes || "",
                            });
                            setShowCreateBudgetModal(true);
                          }}
                          title="Editar presupuesto"
                          className="p-1 rounded-lg text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 transition cursor-pointer"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => handleDeleteBudget(item.id, item.categoryName)}
                          title="Eliminar presupuesto"
                          className="p-1 rounded-lg text-neutral-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 flex items-baseline justify-between gap-2">
                      <div>
                        <div className="text-[11px] text-neutral-500 font-medium">Ejecutado</div>
                        <div className="text-xl font-black text-neutral-900 font-mono">
                          <DualCurrencyAmount
                            amount={spent}
                            sourceCurrency={item.currency}
                            config={currencyConfig}
                            primary={currencyMode}
                            secondaryClassName="text-[11px] font-mono text-neutral-500 font-normal"
                          />
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-[11px] text-neutral-500 font-medium">Presupuestado</div>
                        <div className="text-xl font-black text-neutral-600 font-mono">
                          <DualCurrencyAmount
                            amount={budgeted}
                            sourceCurrency={item.currency}
                            config={currencyConfig}
                            primary={currencyMode}
                            align="right"
                            secondaryClassName="text-[11px] font-mono text-neutral-400 font-normal"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="mt-3 w-full bg-neutral-100 h-2 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${isOver ? "bg-rose-500" : isWarning ? "bg-amber-400" : "bg-emerald-500"
                          }`}
                        style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
                      />
                    </div>

                    <div className="mt-2 flex items-center justify-between text-[11px] font-semibold text-neutral-500">
                      <span>{pct}% consumido</span>
                      <span>
                        Restante:{" "}
                        <DualCurrencyAmount
                          amount={remaining}
                          sourceCurrency={item.currency}
                          config={currencyConfig}
                          primary={currencyMode}
                          layout="inline"
                          primaryClassName={remaining < 0 ? "text-rose-600 font-mono font-bold" : "text-emerald-600 font-mono font-bold"}
                          secondaryClassName="text-[10px] font-mono text-neutral-400 font-normal"
                        />
                      </span>
                    </div>

                    {item.notes && (
                      <p className="mt-3 text-[11px] text-neutral-400 bg-neutral-50 p-2.5 rounded-xl border border-neutral-100">
                        {item.notes}
                      </p>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ================= TAB 3: CUENTAS POR PAGAR (FACTURAS PROVEEDOR) ================= */}
      {activeTab === "invoices" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-2xl p-4 border border-neutral-200/80 shadow-xs text-neutral-800">
            <div>
              <h2 className="text-base font-bold text-neutral-900 flex items-center gap-2">
                Facturas a Crédito y Cuentas por Pagar (BR-040)
              </h2>
              <p className="text-xs text-neutral-500 mt-0.5">
                Monitoreo de vencimientos, abonos parciales y liquidación de facturas con proveedores.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={invoiceStatusFilter}
                onChange={(e) => setInvoiceStatusFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-neutral-50 border border-neutral-200 text-neutral-700 text-xs focus:bg-white focus:outline-none"
              >
                <option value="all">Todos los estados</option>
                <option value="pending">Pendientes</option>
                <option value="partially_paid">Abonadas (Parcial)</option>
                <option value="paid">Pagadas</option>
                <option value="overdue">⚠️ Vencidas</option>
              </select>

              <button
                onClick={() => setShowCreateInvoiceModal(true)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-bold transition shadow-sm cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Registrar Factura
              </button>
            </div>
          </div>

          {/* Invoices Table */}
          <div className="bg-white rounded-3xl border border-neutral-200/80 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-neutral-700">
                <thead className="bg-neutral-50 uppercase tracking-wider text-[11px] text-neutral-500 font-bold border-b border-neutral-200/80">
                  <tr>
                    <th className="py-3 px-4">Nº Factura</th>
                    <th className="py-3 px-4">Proveedor</th>
                    <th className="py-3 px-4">Emisión</th>
                    <th className="py-3 px-4">Vencimiento</th>
                    <th className="py-3 px-4 text-right">Total</th>
                    <th className="py-3 px-4 text-right">Abonado</th>
                    <th className="py-3 px-4 text-right">Saldo Pendiente</th>
                    <th className="py-3 px-4 text-center">Estado</th>
                    <th className="py-3 px-4 text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {filteredInvoices.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-neutral-400 text-xs">
                        No hay facturas comerciales en este estado.
                      </td>
                    </tr>
                  ) : (
                    filteredInvoices.map((inv) => (
                      <tr key={inv.id} className="hover:bg-neutral-50/80 transition-colors">
                        <td className="py-3.5 px-4 font-mono font-bold text-neutral-900">
                          {inv.invoiceNumber}
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-neutral-800">
                          <div>{inv.supplierName}</div>
                          {inv.supplierTaxId && (
                            <span className="text-[10px] text-neutral-400 font-mono">
                              {inv.supplierTaxId}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-neutral-600 whitespace-nowrap">
                          {inv.issueDate}
                        </td>
                        <td className="py-3.5 px-4 font-mono whitespace-nowrap">
                          <span className={inv.status === "overdue" ? "text-rose-600 font-bold" : "text-neutral-600"}>
                            {inv.dueDate || "Inmediato"}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-bold text-neutral-900">
                          <DualCurrencyAmount
                            amount={inv.amount || 0}
                            sourceCurrency={inv.currency}
                            config={currencyConfig}
                            primary={currencyMode}
                            align="right"
                            secondaryClassName="text-[10px] font-mono text-neutral-400 font-normal"
                          />
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-emerald-600 font-semibold">
                          <DualCurrencyAmount
                            amount={inv.paidAmount || 0}
                            sourceCurrency={inv.currency}
                            config={currencyConfig}
                            primary={currencyMode}
                            align="right"
                            secondaryClassName="text-[10px] font-mono text-emerald-500/80 font-normal"
                          />
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-black text-rose-600">
                          <DualCurrencyAmount
                            amount={inv.pendingAmount || 0}
                            sourceCurrency={inv.currency}
                            config={currencyConfig}
                            primary={currencyMode}
                            align="right"
                            secondaryClassName="text-[10px] font-mono text-rose-400 font-normal"
                          />
                        </td>
                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${inv.status === "paid"
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : inv.status === "partially_paid"
                                  ? "bg-neutral-100 text-neutral-950 border border-neutral-300"
                                  : inv.status === "overdue"
                                    ? "bg-rose-50 text-rose-700 border border-rose-200"
                                    : "bg-amber-50 text-amber-700 border border-amber-200"
                              }`}
                          >
                            {inv.status === "paid"
                              ? "Pagada"
                              : inv.status === "partially_paid"
                                ? "Abonada"
                                : inv.status === "overdue"
                                  ? "Vencida"
                                  : "Pendiente"}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          {inv.status !== "paid" && (
                            <button
                              onClick={() => {
                                setSelectedInvoiceToPay(inv);
                                setPayInvoiceForm({
                                  amount: inv.pendingAmount,
                                  paymentDate: new Date().toISOString().split("T")[0],
                                  method: "transfer",
                                  reference: "",
                                  receiptUrl: "",
                                  notes: "",
                                });
                                setShowPayInvoiceModal(true);
                              }}
                              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition shadow-xs cursor-pointer"
                            >
                              Pagar / Abonar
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

      {/* ================= TAB 4: DIRECTORIO DE PROVEEDORES ================= */}
      {activeTab === "suppliers" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-2xl p-4 border border-neutral-200/80 shadow-xs text-neutral-800">
            <div className="flex-1 max-w-md relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                placeholder="Buscar proveedor por nombre, RIF o contacto..."
                value={supplierSearch}
                onChange={(e) => setSupplierSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 rounded-xl bg-neutral-50 border border-neutral-200 text-neutral-800 text-xs placeholder:text-neutral-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition"
              />
            </div>

            <button
              onClick={() => setShowCreateSupplierModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold transition shadow-sm cursor-pointer self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              Nuevo Proveedor
            </button>
          </div>

          {/* Suppliers Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredSuppliers.length === 0 ? (
              <div className="col-span-full py-12 text-center text-neutral-400 text-xs bg-white rounded-3xl border border-neutral-200/80 shadow-xs">
                No hay proveedores registrados en el directorio.
              </div>
            ) : (
              filteredSuppliers.map((sup) => (
                <div
                  key={sup.id}
                  className="bg-white border border-neutral-200/80 rounded-3xl p-5 shadow-xs hover:border-neutral-300 transition-all flex flex-col justify-between text-neutral-800"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-extrabold text-neutral-900 text-sm">{sup.name}</h3>
                        {sup.taxId && (
                          <div className="text-[10px] text-neutral-400 font-mono mt-0.5">
                            RIF / Tax: {sup.taxId}
                          </div>
                        )}
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 text-[10px] font-bold border border-teal-200">
                        {sup.creditDays > 0 ? `${sup.creditDays} días crédito` : "Contado"}
                      </span>
                    </div>

                    <div className="mt-4 space-y-1.5 text-xs text-neutral-600">
                      {sup.contact && (
                        <div>
                          <span className="text-neutral-400">Contacto:</span> {sup.contact}
                        </div>
                      )}
                      {sup.phone && (
                        <div>
                          <span className="text-neutral-400">Teléfono:</span> {sup.phone}
                        </div>
                      )}
                      {sup.email && (
                        <div>
                          <span className="text-neutral-400">Email:</span> {sup.email}
                        </div>
                      )}
                      {sup.address && (
                        <div className="truncate">
                          <span className="text-neutral-400">Dirección:</span> {sup.address}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mt-5 pt-3 border-t border-neutral-100 flex items-center justify-between text-[11px] text-neutral-400 font-medium">
                    <span>Categoría: {sup.category || "General"}</span>
                    <button
                      onClick={() => {
                        setInvoiceForm((prev) => ({ ...prev, supplierId: sup.id }));
                        setShowCreateInvoiceModal(true);
                      }}
                      className="text-teal-600 hover:text-teal-800 font-bold transition flex items-center gap-1 cursor-pointer"
                    >
                      + Factura
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ================= TAB 5: FLUJO DE CAJA & DESGLOSE (INGRESOS VS EGRESOS) ================= */}
      {activeTab === "cashflow" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Box 1: Balance General del Período */}
            <div className="bg-white border border-neutral-200/80 rounded-3xl p-6 shadow-xs text-neutral-800 space-y-4">
              <h3 className="text-sm font-extrabold text-neutral-900 flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-emerald-600" />
                Resumen de Ingresos vs Egresos ({period})
              </h3>

              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between p-3.5 rounded-2xl bg-neutral-50 border border-neutral-200/70">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700">
                      <TrendingUp className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-neutral-900">Ingresos Totales (Cobranza)</div>
                      <div className="text-[10px] text-neutral-400">Recaudación verificada de alícuotas</div>
                    </div>
                  </div>
                  <div className="text-base font-black text-emerald-600 font-mono">
                    <DualCurrencyAmount
                      amount={cashflow?.totalIncome ?? 0}
                      sourceCurrency={currencyConfig.localCurrencyCode}
                      config={currencyConfig}
                      primary={currencyMode}
                      prefix="+"
                      align="right"
                      secondaryClassName="text-[11px] font-mono text-emerald-500/80 font-normal"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between p-3.5 rounded-2xl bg-neutral-50 border border-neutral-200/70">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-rose-100 text-rose-700">
                      <TrendingDown className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-neutral-900">Egresos Totales (Gastos Operativos)</div>
                      <div className="text-[10px] text-neutral-400">Mantenimiento, servicios y proveedores</div>
                    </div>
                  </div>
                  <div className="text-base font-black text-rose-600 font-mono">
                    <DualCurrencyAmount
                      amount={cashflow?.totalExpenses ?? 0}
                      sourceCurrency={currencyConfig.localCurrencyCode}
                      config={currencyConfig}
                      primary={currencyMode}
                      prefix="-"
                      align="right"
                      secondaryClassName="text-[11px] font-mono text-rose-400 font-normal"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between p-4 rounded-2xl bg-neutral-950 text-white shadow-sm">
                  <div>
                    <div className="text-xs font-extrabold text-white">Flujo Neto de Caja</div>
                    <div className="text-[10px] text-neutral-300">Superávit / Déficit acumulado en el mes</div>
                  </div>
                  <div
                    className={`text-xl font-black font-mono ${(cashflow?.netBalance ?? 0) >= 0 ? "text-emerald-400" : "text-rose-400"
                      }`}
                  >
                    <DualCurrencyAmount
                      amount={cashflow?.netBalance ?? 0}
                      sourceCurrency={currencyConfig.localCurrencyCode}
                      config={currencyConfig}
                      primary={currencyMode}
                      align="right"
                      secondaryClassName="text-xs font-mono text-neutral-400 font-normal"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Box 2: Desglose de Gastos por Categoría */}
            <div className="bg-white border border-neutral-200/80 rounded-3xl p-6 shadow-xs text-neutral-800 space-y-4">
              <h3 className="text-sm font-extrabold text-neutral-900 flex items-center gap-2">
                <PieChartIcon className="w-4 h-4 text-neutral-950" />
                Desglose de Gastos por Categoría
              </h3>

              {(!cashflow?.expensesByCategory || cashflow.expensesByCategory.length === 0) ? (
                <div className="py-8 text-center text-neutral-400 text-xs">
                  No hay gastos registrados en el período {period} para calcular desglose.
                </div>
              ) : (
                <div className="space-y-3 pt-2">
                  {cashflow.expensesByCategory.map((cat: any, idx: number) => (
                    <div key={idx} className="space-y-1">
                      <div className="flex items-center justify-between text-xs gap-2">
                        <span className="font-semibold text-neutral-800">{cat.name}</span>
                        <span className="font-mono text-neutral-700 font-bold inline-flex items-baseline gap-1">
                          <DualCurrencyAmount
                            amount={cat.amount}
                            sourceCurrency={currencyConfig.localCurrencyCode}
                            config={currencyConfig}
                            primary={currencyMode}
                            layout="inline"
                            secondaryClassName="text-[10px] font-mono text-neutral-400 font-normal"
                          />
                          <span className="text-[10px] text-neutral-400 font-normal">({cat.percentage}%)</span>
                        </span>
                      </div>
                      <div className="w-full bg-neutral-100 h-1.5 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-indigo-600 rounded-full"
                          style={{ width: `${Math.min(100, cat.percentage)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL 1: REGISTRAR GASTO ================= */}
      {showCreateExpenseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl p-6 sm:p-8 w-full max-w-lg shadow-2xl border border-neutral-200 text-neutral-800 relative animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
              <h3 className="text-base font-bold text-neutral-900 flex items-center gap-2">
                <TrendingDown className="w-5 h-5 text-rose-600" />
                Registrar Gasto Operativo
              </h3>
              <button
                onClick={() => setShowCreateExpenseModal(false)}
                className="text-neutral-400 hover:text-neutral-600 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateExpense} className="space-y-4 mt-4 text-xs">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-bold text-neutral-700">
                    Categoría de Gasto *
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCategoryId(null);
                      setCategoryForm({ name: "", description: "", color: "blue" });
                      setShowCategorySettingsModal(true);
                    }}
                    className="text-[11px] text-purple-600 hover:text-purple-700 font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> Nueva / Gestionar
                  </button>
                </div>
                <select
                  required
                  value={expenseForm.categoryId}
                  onChange={(e) => setExpenseForm({ ...expenseForm, categoryId: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition"
                >
                  <option value="">Seleccione una categoría</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-neutral-700 mb-1">
                  Concepto / Motivo *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Mantenimiento preventivo ascensores, compra de cloro..."
                  value={expenseForm.concept}
                  onChange={(e) => setExpenseForm({ ...expenseForm, concept: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-neutral-700 mb-1">
                    Monto * ($ USD)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="0.00"
                    value={expenseForm.amount}
                    onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-800 font-mono focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition"
                  />
                </div>
                <div>
                  <label className="block font-bold text-neutral-700 mb-1">
                    Fecha del Gasto *
                  </label>
                  <input
                    type="date"
                    required
                    value={expenseForm.expenseDate}
                    onChange={(e) => setExpenseForm({ ...expenseForm, expenseDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-neutral-700 mb-1">
                    Proveedor (Opcional)
                  </label>
                  <select
                    value={expenseForm.supplierId}
                    onChange={(e) => setExpenseForm({ ...expenseForm, supplierId: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition"
                  >
                    <option value="">Gasto directo / Sin proveedor</option>
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-neutral-700 mb-1">
                    Método de Pago
                  </label>
                  <select
                    value={expenseForm.paymentMethod}
                    onChange={(e) => setExpenseForm({ ...expenseForm, paymentMethod: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition"
                  >
                    <option value="transfer">Transferencia Bancaria</option>
                    <option value="mobile_payment">Pago Móvil</option>
                    <option value="cash">Efectivo (Caja Chica)</option>
                    <option value="debit">Tarjeta de Débito</option>
                    <option value="other">Otro</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-neutral-700 mb-1">
                  Nº Referencia / Comprobante
                </label>
                <input
                  type="text"
                  placeholder="Ej: TRANS-12345 o Factura 0081"
                  value={expenseForm.referenceNumber}
                  onChange={(e) => setExpenseForm({ ...expenseForm, referenceNumber: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition"
                />
              </div>

              {/* Bank commission checkbox */}
              <div className="flex items-center gap-2 p-3 rounded-2xl bg-purple-50 border border-purple-200">
                <input
                  type="checkbox"
                  id="isCommissionCheck"
                  checked={expenseForm.isBankCommission}
                  onChange={(e) =>
                    setExpenseForm({ ...expenseForm, isBankCommission: e.target.checked })
                  }
                  className="rounded text-purple-600 focus:ring-0 cursor-pointer"
                />
                <label htmlFor="isCommissionCheck" className="text-xs text-purple-800 cursor-pointer">
                  Marcar como <strong>Comisión Bancaria / Débito Financiero</strong> (BR-022)
                </label>
              </div>

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => setShowCreateExpenseModal(false)}
                  className="px-4 py-2 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-semibold transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition shadow-md shadow-rose-600/30 cursor-pointer"
                >
                  {isSubmitting ? "Guardando..." : "Guardar Gasto"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL 2: FIJAR / EDITAR PRESUPUESTO ================= */}
      {showCreateBudgetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl p-6 sm:p-8 w-full max-w-md shadow-2xl border border-neutral-200 text-neutral-800 relative animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
              <h3 className="text-base font-bold text-neutral-900 flex items-center gap-2">
                <Percent className="w-5 h-5 text-neutral-950" />
                {editingBudgetId ? "Editar Presupuesto Mensual" : "Fijar Presupuesto Mensual"}
              </h3>
              <button
                onClick={() => {
                  setShowCreateBudgetModal(false);
                  setEditingBudgetId(null);
                }}
                className="text-neutral-400 hover:text-neutral-600 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveBudget} className="space-y-4 mt-4 text-xs">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-bold text-neutral-700">
                    Categoría de Gasto *
                  </label>
                  {!editingBudgetId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCategoryId(null);
                        setCategoryForm({ name: "", description: "", color: "blue" });
                        setShowCategorySettingsModal(true);
                      }}
                      className="text-[11px] text-purple-600 hover:text-purple-700 font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" /> Nueva / Gestionar
                    </button>
                  )}
                </div>
                <select
                  required
                  disabled={Boolean(editingBudgetId)}
                  value={budgetForm.categoryId}
                  onChange={(e) => setBudgetForm({ ...budgetForm, categoryId: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950 transition disabled:opacity-60"
                >
                  <option value="" disabled>Seleccione una categoría</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-neutral-700 mb-1">
                    Período (AAAA-MM) *
                  </label>
                  <input
                    type="month"
                    required
                    disabled={Boolean(editingBudgetId)}
                    value={budgetForm.period}
                    onChange={(e) => setBudgetForm({ ...budgetForm, period: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950 transition disabled:opacity-60"
                  />
                </div>
                <div>
                  <label className="block font-bold text-neutral-700 mb-1">
                    Monto Límite ($) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="0.00"
                    value={budgetForm.amount}
                    onChange={(e) => setBudgetForm({ ...budgetForm, amount: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-800 font-mono focus:bg-white focus:outline-none focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950 transition"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-neutral-700 mb-1">
                  Umbral de Alerta (% default 80%)
                </label>
                <input
                  type="number"
                  min="50"
                  max="100"
                  value={budgetForm.alertThresholdPct}
                  onChange={(e) =>
                    setBudgetForm({ ...budgetForm, alertThresholdPct: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-800 font-mono focus:bg-white focus:outline-none focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950 transition"
                />
              </div>

              <div>
                <label className="block font-bold text-neutral-700 mb-1">
                  Notas / Justificación
                </label>
                <textarea
                  rows={2}
                  value={budgetForm.notes}
                  onChange={(e) => setBudgetForm({ ...budgetForm, notes: e.target.value })}
                  placeholder="Detalles del acuerdo o asamblea..."
                  className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950 transition resize-none"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateBudgetModal(false);
                    setEditingBudgetId(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-semibold transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-bold transition shadow-md shadow-sm cursor-pointer"
                >
                  {isSubmitting ? "Guardando..." : editingBudgetId ? "Actualizar Presupuesto" : "Asignar Presupuesto"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL 3: NUEVO PROVEEDOR ================= */}
      {showCreateSupplierModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl p-6 sm:p-8 w-full max-w-lg shadow-2xl border border-neutral-200 text-neutral-800 relative animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
              <h3 className="text-base font-bold text-neutral-900 flex items-center gap-2">
                <Truck className="w-5 h-5 text-teal-600" />
                Alta de Proveedor Comercial
              </h3>
              <button
                onClick={() => setShowCreateSupplierModal(false)}
                className="text-neutral-400 hover:text-neutral-600 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSupplier} className="space-y-4 mt-4 text-xs">
              <div>
                <label className="block font-bold text-neutral-700 mb-1">
                  Razón Social / Nombre Comercial *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Ascensores Schindler C.A."
                  value={supplierForm.name}
                  onChange={(e) => setSupplierForm({ ...supplierForm, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-neutral-700 mb-1">
                    RIF / NIT / Tax ID
                  </label>
                  <input
                    type="text"
                    placeholder="Ej: J-12345678-9"
                    value={supplierForm.taxId}
                    onChange={(e) => setSupplierForm({ ...supplierForm, taxId: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-800 font-mono focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition"
                  />
                </div>
                <div>
                  <label className="block font-bold text-neutral-700 mb-1">
                    Días de Crédito (0 = Contado)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={supplierForm.creditDays}
                    onChange={(e) =>
                      setSupplierForm({ ...supplierForm, creditDays: Number(e.target.value) })
                    }
                    className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-800 font-mono focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-neutral-700 mb-1">
                    Persona de Contacto
                  </label>
                  <input
                    type="text"
                    placeholder="Ej: Ing. Carlos Pérez"
                    value={supplierForm.contact}
                    onChange={(e) => setSupplierForm({ ...supplierForm, contact: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition"
                  />
                </div>
                <div>
                  <label className="block font-bold text-neutral-700 mb-1">
                    Teléfono
                  </label>
                  <input
                    type="text"
                    placeholder="+58 212 900-1122"
                    value={supplierForm.phone}
                    onChange={(e) => setSupplierForm({ ...supplierForm, phone: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-neutral-700 mb-1">
                  Correo Electrónico
                </label>
                <input
                  type="email"
                  placeholder="contacto@proveedor.com"
                  value={supplierForm.email}
                  onChange={(e) => setSupplierForm({ ...supplierForm, email: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => setShowCreateSupplierModal(false)}
                  className="px-4 py-2 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-semibold transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold transition shadow-md shadow-teal-600/30 cursor-pointer"
                >
                  {isSubmitting ? "Guardando..." : "Guardar Proveedor"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL 4: REGISTRAR FACTURA DE PROVEEDOR ================= */}
      {showCreateInvoiceModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl p-6 sm:p-8 w-full max-w-lg shadow-2xl border border-neutral-200 text-neutral-800 relative animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
              <h3 className="text-base font-bold text-neutral-900 flex items-center gap-2">
                <FileText className="w-5 h-5 text-neutral-950" />
                Registrar Factura de Proveedor
              </h3>
              <button
                onClick={() => setShowCreateInvoiceModal(false)}
                className="text-neutral-400 hover:text-neutral-600 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateInvoice} className="space-y-4 mt-4 text-xs">
              <div>
                <label className="block font-bold text-neutral-700 mb-1">
                  Proveedor Emisor *
                </label>
                <select
                  required
                  value={invoiceForm.supplierId}
                  onChange={(e) => setInvoiceForm({ ...invoiceForm, supplierId: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950 transition"
                >
                  <option value="">Seleccione el proveedor</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.creditDays} días crédito)
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-neutral-700 mb-1">
                    Nº de Factura / Control *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: FAC-2026-901"
                    value={invoiceForm.invoiceNumber}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, invoiceNumber: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-800 font-mono focus:bg-white focus:outline-none focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950 transition"
                  />
                </div>
                <div>
                  <label className="block font-bold text-neutral-700 mb-1">
                    Monto Total ($ USD) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="0.00"
                    value={invoiceForm.amount}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, amount: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-800 font-mono focus:bg-white focus:outline-none focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950 transition"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-neutral-700 mb-1">
                    Fecha de Emisión *
                  </label>
                  <input
                    type="date"
                    required
                    value={invoiceForm.issueDate}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, issueDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950 transition"
                  />
                </div>
                <div>
                  <label className="block font-bold text-neutral-700 mb-1">
                    Fecha de Vencimiento
                  </label>
                  <input
                    type="date"
                    value={invoiceForm.dueDate}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, dueDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950 transition"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-neutral-700 mb-1">
                  Categoría de Gasto Asociada
                </label>
                <select
                  value={invoiceForm.categoryId}
                  onChange={(e) => setInvoiceForm({ ...invoiceForm, categoryId: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-neutral-950/20 focus:border-neutral-950 transition"
                >
                  <option value="">Seleccione categoría</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => setShowCreateInvoiceModal(false)}
                  className="px-4 py-2 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-semibold transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-bold transition shadow-md shadow-sm cursor-pointer"
                >
                  {isSubmitting ? "Guardando..." : "Registrar Factura"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL 5: PAGAR FACTURA PROVEEDOR ================= */}
      {showPayInvoiceModal && selectedInvoiceToPay && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl p-6 sm:p-8 w-full max-w-md shadow-2xl border border-neutral-200 text-neutral-800 relative animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
              <div>
                <h3 className="text-base font-bold text-neutral-900 flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-emerald-600" />
                  Pagar Factura a Proveedor
                </h3>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Factura {selectedInvoiceToPay.invoiceNumber} — {selectedInvoiceToPay.supplierName}
                </p>
              </div>
              <button
                onClick={() => setShowPayInvoiceModal(false)}
                className="text-neutral-400 hover:text-neutral-600 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handlePayInvoice} className="space-y-4 mt-4 text-xs">
              <div className="p-3.5 rounded-2xl bg-neutral-50 border border-neutral-200 flex items-center justify-between">
                <div>
                  <div className="text-[10px] text-neutral-500 uppercase font-bold">Saldo Pendiente</div>
                  <div className="text-lg font-black text-rose-600 font-mono">
                    <DualCurrencyAmount
                      amount={selectedInvoiceToPay.pendingAmount || 0}
                      sourceCurrency={selectedInvoiceToPay.currency}
                      config={currencyConfig}
                      primary={currencyMode}
                      secondaryClassName="text-xs font-mono text-rose-400 font-normal"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setPayInvoiceForm({
                      ...payInvoiceForm,
                      amount: selectedInvoiceToPay.pendingAmount,
                    })
                  }
                  className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200 hover:bg-emerald-100 transition cursor-pointer"
                >
                  Pagar Todo (100%)
                </button>
              </div>

              <div>
                <label className="block font-bold text-neutral-700 mb-1">
                  Monto a Abonar / Pagar * ($ USD)
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="0.00"
                  max={selectedInvoiceToPay.pendingAmount}
                  value={payInvoiceForm.amount}
                  onChange={(e) =>
                    setPayInvoiceForm({ ...payInvoiceForm, amount: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-800 font-mono focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-neutral-700 mb-1">
                    Fecha de Pago *
                  </label>
                  <input
                    type="date"
                    required
                    value={payInvoiceForm.paymentDate}
                    onChange={(e) =>
                      setPayInvoiceForm({ ...payInvoiceForm, paymentDate: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition"
                  />
                </div>
                <div>
                  <label className="block font-bold text-neutral-700 mb-1">
                    Método de Pago
                  </label>
                  <select
                    value={payInvoiceForm.method}
                    onChange={(e) =>
                      setPayInvoiceForm({ ...payInvoiceForm, method: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition"
                  >
                    <option value="transfer">Transferencia Bancaria</option>
                    <option value="mobile_payment">Pago Móvil</option>
                    <option value="cash">Efectivo</option>
                    <option value="check">Cheque</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-neutral-700 mb-1">
                  Nº Referencia / Transferencia
                </label>
                <input
                  type="text"
                  placeholder="Ej: TRANS-BANCARIA-8831"
                  value={payInvoiceForm.reference}
                  onChange={(e) =>
                    setPayInvoiceForm({ ...payInvoiceForm, reference: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-800 font-mono focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => setShowPayInvoiceModal(false)}
                  className="px-4 py-2 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-semibold transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition shadow-md shadow-emerald-600/30 cursor-pointer"
                >
                  {isSubmitting ? "Procesando..." : "Confirmar Pago"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: CONFIGURAR CATEGORÍAS DE GASTO ================= */}
      {showCategorySettingsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-neutral-200 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between pb-4 border-b border-neutral-100">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-purple-50 text-purple-600 rounded-xl">
                  <Tag className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-neutral-900">
                    Categorías de Gastos y Egresos
                  </h3>
                  <p className="text-xs text-neutral-400">
                    Crea y administra las categorías para clasificar gastos, facturas y presupuestos.
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowCategorySettingsModal(false);
                  setEditingCategoryId(null);
                  setCategoryForm({ name: "", description: "", color: "blue" });
                }}
                className="text-neutral-400 hover:text-neutral-600 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Formulario para Crear / Editar */}
            <form onSubmit={handleSaveCategory} className="py-4 border-b border-neutral-100 space-y-3 text-xs">
              <div className="font-semibold text-neutral-700 flex items-center justify-between">
                <span>{editingCategoryId ? "Editar Categoría" : "Nueva Categoría"}</span>
                {editingCategoryId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCategoryId(null);
                      setCategoryForm({ name: "", description: "", color: "blue" });
                    }}
                    className="text-[11px] text-neutral-400 hover:text-neutral-600"
                  >
                    Cancelar edición
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-bold text-neutral-700 mb-1">Nombre *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: Mantenimiento de Jardines, Pintura..."
                    value={categoryForm.name}
                    onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition"
                  />
                </div>

                <div>
                  <label className="block font-bold text-neutral-700 mb-1">Color / Distintivo</label>
                  <select
                    value={categoryForm.color}
                    onChange={(e) => setCategoryForm({ ...categoryForm, color: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition"
                  >
                    <option value="blue">Azul</option>
                    <option value="indigo">Índigo</option>
                    <option value="purple">Morado</option>
                    <option value="emerald">Verde</option>
                    <option value="amber">Ámbar / Amarillo</option>
                    <option value="rose">Rojo / Rosa</option>
                    <option value="cyan">Cian</option>
                    <option value="neutral">Gris</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-neutral-700 mb-1">Descripción (Opcional)</label>
                <input
                  type="text"
                  placeholder="Detalles sobre qué gastos se asignan aquí..."
                  value={categoryForm.description}
                  onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
                  className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition"
                />
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl font-bold transition shadow-sm cursor-pointer flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {isSubmitting ? "Guardando..." : editingCategoryId ? "Guardar Cambios" : "Agregar Categoría"}
                </button>
              </div>
            </form>

            {/* Listado de Categorías Existentes */}
            <div className="flex-1 overflow-y-auto pt-3 space-y-2 pr-1">
              <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-2">
                Categorías configuradas ({categories.length})
              </div>
              {categories.length === 0 ? (
                <div className="text-center py-6 text-neutral-400 text-xs">
                  No hay categorías registradas aún. Crea la primera arriba.
                </div>
              ) : (
                <div className="space-y-1.5">
                  {categories.map((cat) => (
                    <div
                      key={cat.id}
                      className="flex items-center justify-between p-2.5 rounded-xl border border-neutral-100 bg-neutral-50/50 hover:bg-neutral-50 transition"
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`w-3 h-3 rounded-full shrink-0 ${
                            cat.color === "indigo"
                              ? "bg-indigo-500"
                              : cat.color === "purple"
                              ? "bg-purple-500"
                              : cat.color === "emerald"
                              ? "bg-emerald-500"
                              : cat.color === "amber"
                              ? "bg-amber-500"
                              : cat.color === "rose"
                              ? "bg-rose-500"
                              : cat.color === "cyan"
                              ? "bg-cyan-500"
                              : cat.color === "neutral"
                              ? "bg-neutral-500"
                              : "bg-blue-500"
                          }`}
                        />
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-neutral-800">{cat.name}</span>
                            {cat.isSystem && (
                              <span className="text-[9px] px-1.5 py-0.2 rounded bg-neutral-200 text-neutral-600 font-semibold">
                                Sistema
                              </span>
                            )}
                          </div>
                          {cat.description && (
                            <p className="text-[11px] text-neutral-500 line-clamp-1">{cat.description}</p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCategoryId(cat.id);
                            setCategoryForm({
                              name: cat.name || "",
                              description: cat.description || "",
                              color: cat.color || "blue",
                            });
                          }}
                          className="p-1.5 text-neutral-400 hover:text-purple-600 rounded-lg hover:bg-white transition cursor-pointer"
                          title="Editar categoría"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        {!cat.isSystem && (
                          <button
                            type="button"
                            onClick={() => handleDeleteCategory(cat.id, cat.isSystem)}
                            className="p-1.5 text-neutral-400 hover:text-rose-600 rounded-lg hover:bg-white transition cursor-pointer"
                            title="Eliminar categoría"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-neutral-100 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setShowCategorySettingsModal(false);
                  setEditingCategoryId(null);
                  setCategoryForm({ name: "", description: "", color: "blue" });
                }}
                className="px-4 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-xl text-xs font-semibold transition cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
