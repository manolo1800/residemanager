import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { BillingFacade } from "../../../billing/billing.facade";
import { PaymentsFacade } from "../../../payments/payments.facade";
import { ExpensesFacade } from "../../../expenses/expenses.facade";
import { BankReconciliationFacade } from "../../../bank-reconciliation/bank-reconciliation.facade";
import { CondominiumsFacade } from "../../../condominiums/condominiums.facade";
import { ExportJobRepository } from "../../infrastructure/repositories/export-job.repository";
import { ExportGeneratorService, ColumnDefinition } from "./export-generator.service";
import { CreateExportJobRequest } from "@sgc/contracts";

@Injectable()
export class ReportsService {
  constructor(
    private readonly billingFacade: BillingFacade,
    private readonly paymentsFacade: PaymentsFacade,
    private readonly expensesFacade: ExpensesFacade,
    private readonly bankReconciliationFacade: BankReconciliationFacade,
    private readonly condoFacade: CondominiumsFacade,
    private readonly exportJobRepo: ExportJobRepository,
    private readonly exportGenerator: ExportGeneratorService
  ) {}

  // ==========================================
  // 1. ESTADO DE CUENTA POR UNIDAD (RF-M11-001)
  // ==========================================
  async getUnitStatement(
    condominiumId: string,
    unitId: string,
    tenantId: string,
    filters?: { from?: string; to?: string }
  ) {
    const condo = await this.condoFacade.getCondominiumById(condominiumId, tenantId);
    if (!condo) throw new NotFoundException("Condominio no encontrado");

    const unit = await this.condoFacade.getUnitById(unitId, condominiumId, tenantId);
    if (!unit) throw new NotFoundException("Unidad no encontrada");

    const statement = await this.billingFacade.getUnitStatement(unitId);

    // Optional date filter on charges
    let charges = statement.charges || [];
    if (filters?.from) {
      charges = charges.filter((c: any) => c.charge.dueDate >= filters.from!);
    }
    if (filters?.to) {
      charges = charges.filter((c: any) => c.charge.dueDate <= filters.to!);
    }

    return {
      condominium: {
        id: condo.id,
        name: condo.name,
        currency: condo.baseCurrency,
        address: condo.address,
        code: condo.code,
      },
      unit: {
        id: unit.id,
        unitNumber: unit.code,
        type: unit.type,
        aliquot: unit.aliquotPct,
      },
      owner: statement.owner,
      summary: statement.summary,
      charges: charges.map((item: any) => ({
        id: item.charge.id,
        period: item.charge.period,
        type: item.charge.type,
        concept: item.charge.concept || item.feePlan?.name,
        amountBase: item.charge.amountBase,
        moraAmount: item.charge.moraAmount || "0.00",
        totalAmount: item.charge.totalAmount,
        paidAmount: item.charge.paidAmount || "0.00",
        balance: (Number(item.charge.totalAmount) - Number(item.charge.paidAmount || 0)).toFixed(2),
        dueDate: item.charge.dueDate,
        status: item.charge.status,
      })),
      generatedAt: new Date().toISOString(),
    };
  }

  // ==========================================
  // 2. MOROSIDAD GENERAL Y POR BLOQUE (RF-M11-002, 003)
  // ==========================================
  async getMorosity(
    condominiumId: string,
    tenantId: string,
    filters?: { structureId?: string; minDaysOverdue?: number }
  ) {
    const condo = await this.condoFacade.getCondominiumById(condominiumId, tenantId);
    if (!condo) throw new NotFoundException("Condominio no encontrado");

    const panel = await this.billingFacade.getMorosityPanel(
      condominiumId,
      filters?.structureId
    );

    let debtors = panel.debtors || [];
    const now = new Date();

    // Map and calculate overdue days
    debtors = debtors.map((d: any) => {
      const oldestDate = d.oldestDueDate ? new Date(d.oldestDueDate) : now;
      const diffMs = Math.max(0, now.getTime() - oldestDate.getTime());
      const daysOverdue = Math.floor(diffMs / (1000 * 60 * 60 * 24));
      return {
        ...d,
        daysOverdue,
      };
    });

    if (filters?.minDaysOverdue && filters.minDaysOverdue > 0) {
      debtors = debtors.filter((d: any) => d.daysOverdue >= filters.minDaysOverdue!);
    }

    // Structure aggregation
    const structureMap = new Map<string, { structureName: string; unitsCount: number; totalDebt: number }>();
    for (const d of debtors) {
      const sName = d.structureName || "Sin Bloque";
      const current = structureMap.get(sName) || { structureName: sName, unitsCount: 0, totalDebt: 0 };
      current.unitsCount++;
      current.totalDebt += Number(d.totalDebt || 0);
      structureMap.set(sName, current);
    }

    const totalDebt = debtors.reduce((acc: number, d: any) => acc + Number(d.totalDebt || 0), 0);
    const totalMora = debtors.reduce((acc: number, d: any) => acc + Number(d.totalMora || 0), 0);

    return {
      condominium: {
        id: condo.id,
        name: condo.name,
        currency: condo.baseCurrency,
      },
      summary: {
        totalDebtorUnits: debtors.length,
        totalDebt: totalDebt.toFixed(2),
        totalMora: totalMora.toFixed(2),
        currency: condo.baseCurrency,
      },
      structureBreakdown: Array.from(structureMap.values()).map((s) => ({
        ...s,
        totalDebt: s.totalDebt.toFixed(2),
      })),
      debtors,
      generatedAt: new Date().toISOString(),
    };
  }

  // ==========================================
  // 3. INGRESOS VS EGRESOS (RF-M11-004)
  // ==========================================
  async getIncomeVsExpenses(
    condominiumId: string,
    tenantId: string,
    filters?: { from?: string; to?: string; groupBy?: "month" | "category" }
  ) {
    const condo = await this.condoFacade.getCondominiumById(condominiumId, tenantId);
    if (!condo) throw new NotFoundException("Condominio no encontrado");

    // Fetch payments (income) and expenses
    const paymentsList = await this.paymentsFacade.listPayments(condominiumId, { status: "approved" });
    const expensesList = await this.expensesFacade.listExpenses(condominiumId, { status: "paid" });

    // Filter by dates if specified
    const filteredPayments = paymentsList.filter((p: any) => {
      const date = (p.paymentDate || p.createdAt || "").slice(0, 10);
      if (filters?.from && date < filters.from) return false;
      if (filters?.to && date > filters.to) return false;
      return true;
    });

    const filteredExpenses = expensesList.filter((e: any) => {
      const date = (e.expenseDate || e.createdAt || "").slice(0, 10);
      if (filters?.from && date < filters.from) return false;
      if (filters?.to && date > filters.to) return false;
      return true;
    });

    const totalIncome = filteredPayments.reduce((acc: number, p: any) => acc + Number(p.amount || 0), 0);
    const totalExpenses = filteredExpenses.reduce((acc: number, e: any) => acc + Number(e.amount || 0), 0);
    const netBalance = totalIncome - totalExpenses;

    // Monthly breakdown
    const monthlyMap = new Map<string, { month: string; income: number; expenses: number }>();

    filteredPayments.forEach((p: any) => {
      const month = (p.paymentDate || p.createdAt || "").slice(0, 7) || "Desconocido";
      const cur = monthlyMap.get(month) || { month, income: 0, expenses: 0 };
      cur.income += Number(p.amount || 0);
      monthlyMap.set(month, cur);
    });

    filteredExpenses.forEach((e: any) => {
      const month = (e.expenseDate || e.createdAt || "").slice(0, 7) || "Desconocido";
      const cur = monthlyMap.get(month) || { month, income: 0, expenses: 0 };
      cur.expenses += Number(e.amount || 0);
      monthlyMap.set(month, cur);
    });

    const timeline = Array.from(monthlyMap.values())
      .sort((a, b) => a.month.localeCompare(b.month))
      .map((m) => ({
        month: m.month,
        income: m.income.toFixed(2),
        expenses: m.expenses.toFixed(2),
        balance: (m.income - m.expenses).toFixed(2),
      }));

    return {
      condominium: {
        id: condo.id,
        name: condo.name,
        currency: condo.baseCurrency,
      },
      summary: {
        totalIncome: totalIncome.toFixed(2),
        totalExpenses: totalExpenses.toFixed(2),
        netBalance: netBalance.toFixed(2),
        currency: condo.baseCurrency,
      },
      timeline,
      incomesCount: filteredPayments.length,
      expensesCount: filteredExpenses.length,
      generatedAt: new Date().toISOString(),
    };
  }

  // ==========================================
  // 4. PRESUPUESTO EJECUTADO VS REAL (RF-M11-005)
  // ==========================================
  async getBudgetVsReal(
    condominiumId: string,
    tenantId: string,
    filters?: { year?: number }
  ) {
    const condo = await this.condoFacade.getCondominiumById(condominiumId, tenantId);
    if (!condo) throw new NotFoundException("Condominio no encontrado");

    const budgets = await this.expensesFacade.listBudgets(condominiumId);
    const expenses = await this.expensesFacade.listExpenses(condominiumId);

    // Group actual expenses by category
    const actualExpenseByCategory = new Map<string, number>();
    for (const exp of expenses) {
      if (exp.categoryId && (exp.status === "paid" || exp.status === "approved")) {
        const current = actualExpenseByCategory.get(exp.categoryId) || 0;
        actualExpenseByCategory.set(exp.categoryId, current + Number(exp.amount || 0));
      }
    }

    let totalBudgeted = 0;
    let totalExecuted = 0;

    const rows = budgets.map((b: any) => {
      const planned = Number(b.amount || 0);
      const executed = Number(b.spentAmount || actualExpenseByCategory.get(b.categoryId) || 0);
      const variance = planned - executed;
      const executionRate = planned > 0 ? (executed / planned) * 100 : 0;

      totalBudgeted += planned;
      totalExecuted += executed;

      return {
        id: b.id,
        categoryName: b.categoryName || "General",
        period: b.period,
        budgetedAmount: planned.toFixed(2),
        executedAmount: executed.toFixed(2),
        variance: variance.toFixed(2),
        executionRate: executionRate.toFixed(1) + "%",
        isOverBudget: executed > planned,
      };
    });

    const overallRate = totalBudgeted > 0 ? (totalExecuted / totalBudgeted) * 100 : 0;

    return {
      condominium: {
        id: condo.id,
        name: condo.name,
        currency: condo.baseCurrency,
      },
      summary: {
        totalBudgeted: totalBudgeted.toFixed(2),
        totalExecuted: totalExecuted.toFixed(2),
        totalVariance: (totalBudgeted - totalExecuted).toFixed(2),
        overallExecutionRate: overallRate.toFixed(1) + "%",
        currency: condo.baseCurrency,
      },
      categories: rows,
      generatedAt: new Date().toISOString(),
    };
  }

  // ==========================================
  // 5. CONCILIACIONES Y DISCREPANCIAS (RF-M11-006)
  // ==========================================
  async getReconciliation(
    condominiumId: string,
    tenantId: string,
    filters?: { bankAccountId?: string; status?: string }
  ) {
    const condo = await this.condoFacade.getCondominiumById(condominiumId, tenantId);
    if (!condo) throw new NotFoundException("Condominio no encontrado");

    const overview = await this.bankReconciliationFacade.getOverview(condominiumId);
    const matches = await this.bankReconciliationFacade.listMatches(condominiumId);
    const issues = await this.bankReconciliationFacade.listIssues(condominiumId);

    return {
      condominium: {
        id: condo.id,
        name: condo.name,
        currency: condo.baseCurrency,
      },
      overview,
      discrepancies: issues.map((iss: any) => ({
        id: iss.id,
        bankMovementId: iss.bankMovementId,
        paymentId: iss.paymentId,
        issueType: iss.issueType,
        description: iss.description,
        differenceAmount: iss.differenceAmount,
        status: iss.status,
        createdAt: iss.createdAt,
      })),
      recentMatches: matches.slice(0, 50).map((m: any) => ({
        id: m.id,
        bankMovementId: m.bankMovementId,
        paymentId: m.paymentId,
        confidenceScore: m.confidenceScore,
        matchType: m.matchType,
        status: m.status,
        matchedAt: m.matchedAt,
      })),
      generatedAt: new Date().toISOString(),
    };
  }

  // ==========================================
  // 6. CUENTAS POR PAGAR A PROVEEDORES (RF-M11-007)
  // ==========================================
  async getSupplierPayables(
    condominiumId: string,
    tenantId: string,
    filters?: { supplierId?: string; status?: string }
  ) {
    const condo = await this.condoFacade.getCondominiumById(condominiumId, tenantId);
    if (!condo) throw new NotFoundException("Condominio no encontrado");

    const invoices = await this.expensesFacade.listSupplierInvoices(condominiumId, {
      supplierId: filters?.supplierId,
      status: filters?.status === "all" ? undefined : filters?.status,
    });

    const now = new Date();
    let totalInvoiced = 0;
    let totalPaid = 0;
    let totalPending = 0;
    let overdueCount = 0;

    const aging = {
      current: 0, // 0-30 days
      thirtyToSixty: 0, // 31-60 days
      overSixty: 0, // >60 days
    };

    const formattedInvoices = invoices.map((inv: any) => {
      const amount = Number(inv.amount || 0);
      const paid = Number(inv.paidAmount || 0);
      const balance = Math.max(0, amount - paid);

      totalInvoiced += amount;
      totalPaid += paid;
      totalPending += balance;

      const dueDate = inv.dueDate ? new Date(inv.dueDate) : now;
      const isOverdue = dueDate < now && balance > 0;
      if (isOverdue) overdueCount++;

      const diffDays = Math.floor((now.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));
      if (balance > 0) {
        if (diffDays <= 30) aging.current += balance;
        else if (diffDays <= 60) aging.thirtyToSixty += balance;
        else aging.overSixty += balance;
      }

      return {
        id: inv.id,
        supplierName: inv.supplierName || "Proveedor",
        invoiceNumber: inv.invoiceNumber,
        issueDate: inv.issueDate,
        dueDate: inv.dueDate,
        amount: amount.toFixed(2),
        paidAmount: paid.toFixed(2),
        balance: balance.toFixed(2),
        status: inv.status,
        isOverdue,
      };
    });

    return {
      condominium: {
        id: condo.id,
        name: condo.name,
        currency: condo.baseCurrency,
      },
      summary: {
        totalInvoiced: totalInvoiced.toFixed(2),
        totalPaid: totalPaid.toFixed(2),
        totalPending: totalPending.toFixed(2),
        overdueCount,
        aging: {
          current: aging.current.toFixed(2),
          thirtyToSixty: aging.thirtyToSixty.toFixed(2),
          overSixty: aging.overSixty.toFixed(2),
        },
        currency: condo.baseCurrency,
      },
      invoices: formattedInvoices,
      generatedAt: new Date().toISOString(),
    };
  }

  // ==========================================
  // 7. PAGOS PENDIENTES DE DATOS (RF-M11-008)
  // ==========================================
  async getPendingDataPayments(condominiumId: string, tenantId: string) {
    const condo = await this.condoFacade.getCondominiumById(condominiumId, tenantId);
    if (!condo) throw new NotFoundException("Condominio no encontrado");

    const pendingPayments = await this.paymentsFacade.getPendingDataPayments(condominiumId);

    const totalAmount = pendingPayments.reduce((acc: number, p: any) => acc + Number(p.amount || 0), 0);

    return {
      condominium: {
        id: condo.id,
        name: condo.name,
        currency: condo.baseCurrency,
      },
      summary: {
        totalPendingPayments: pendingPayments.length,
        totalAmount: totalAmount.toFixed(2),
        currency: condo.baseCurrency,
      },
      payments: pendingPayments.map((p: any) => ({
        id: p.id,
        unitId: p.unitId,
        unitNumber: p.unitNumber,
        amount: p.amount,
        paymentDate: p.paymentDate,
        methodType: p.methodType,
        missingFields: p.missingFields || ["reference", "payerPhone"],
        notes: p.notes,
        status: p.status,
        createdAt: p.createdAt,
      })),
      generatedAt: new Date().toISOString(),
    };
  }

  // ==========================================
  // 8. EXPORTACIÓN EXCEL / CSV / PDF / ASYNC (RF-M11-009, 010, 011, 012)
  // ==========================================
  async exportReport(
    dto: CreateExportJobRequest,
    tenantId: string,
    userId: string
  ) {
    const condo = await this.condoFacade.getCondominiumById(dto.condominiumId, tenantId);
    if (!condo) throw new NotFoundException("Condominio no encontrado");

    // Fetch tabular data for the report
    const { title, columns, rows } = await this.getTabularDataForReport(dto.reportType, dto.condominiumId, tenantId, dto.filters);

    if (dto.async) {
      // Async Export Job Creation
      const job = await this.exportJobRepo.create({
        tenantId,
        condominiumId: dto.condominiumId,
        userId,
        reportType: dto.reportType,
        format: dto.format,
        filters: dto.filters,
        status: "processing",
      });

      // Execute generation and update status
      try {
        let buffer: Buffer;
        let mimeType: string;
        let ext: string;

        if (dto.format === "excel") {
          buffer = await this.exportGenerator.generateExcel(title, columns, rows, { condominiumName: condo.name });
          mimeType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
          ext = "xlsx";
        } else if (dto.format === "csv") {
          const csv = this.exportGenerator.generateCsv(columns, rows);
          buffer = Buffer.from(csv, "utf-8");
          mimeType = "text/csv";
          ext = "csv";
        } else {
          // JSON / PDF data
          buffer = Buffer.from(JSON.stringify({ title, columns, rows }, null, 2), "utf-8");
          mimeType = "application/json";
          ext = "json";
        }

        const dataUri = `data:${mimeType};base64,${buffer.toString("base64")}`;
        await this.exportJobRepo.update(job.id, tenantId, {
          status: "ready",
          downloadUrl: dataUri,
          fileKey: `reports/${job.id}.${ext}`,
          fileSize: buffer.length,
          completedAt: new Date(),
        });
      } catch (err: any) {
        await this.exportJobRepo.update(job.id, tenantId, {
          status: "failed",
          errorMessage: err.message || "Error al procesar exportación",
        });
      }

      return this.exportJobRepo.findById(job.id, tenantId);
    }

    // Synchronous immediate export
    if (dto.format === "excel") {
      const buffer = await this.exportGenerator.generateExcel(title, columns, rows, { condominiumName: condo.name });
      return {
        format: "excel",
        filename: `${dto.reportType}_${new Date().toISOString().slice(0, 10)}.xlsx`,
        mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        base64: buffer.toString("base64"),
        totalRows: rows.length,
      };
    } else if (dto.format === "csv") {
      const csv = this.exportGenerator.generateCsv(columns, rows);
      return {
        format: "csv",
        filename: `${dto.reportType}_${new Date().toISOString().slice(0, 10)}.csv`,
        mimeType: "text/csv",
        data: csv,
        totalRows: rows.length,
      };
    } else {
      return {
        format: dto.format,
        filename: `${dto.reportType}_${new Date().toISOString().slice(0, 10)}.json`,
        title,
        columns,
        rows,
        totalRows: rows.length,
      };
    }
  }

  async getExportJob(id: string, tenantId: string) {
    const job = await this.exportJobRepo.findById(id, tenantId);
    if (!job) throw new NotFoundException("Trabajo de exportación no encontrado");
    return job;
  }

  async listExportJobs(condominiumId: string, tenantId: string, userId?: string) {
    return this.exportJobRepo.list(condominiumId, tenantId, userId);
  }

  // ==========================================
  // HELPERS: TABULAR TRANSFORMATION
  // ==========================================
  private async getTabularDataForReport(
    reportType: string,
    condominiumId: string,
    tenantId: string,
    filters: any
  ): Promise<{ title: string; columns: ColumnDefinition[]; rows: any[] }> {
    switch (reportType) {
      case "unit_statement": {
        if (!filters?.unitId) throw new BadRequestException("Debe indicar el unitId para el estado de cuenta");
        const data = await this.getUnitStatement(condominiumId, filters.unitId, tenantId, filters);
        const columns: ColumnDefinition[] = [
          { header: "Período", key: "period", width: 14 },
          { header: "Concepto", key: "concept", width: 28 },
          { header: "Vencimiento", key: "dueDate", width: 14 },
          { header: "Monto Base", key: "amountBase", width: 14 },
          { header: "Mora", key: "moraAmount", width: 12 },
          { header: "Total Cargo", key: "totalAmount", width: 14 },
          { header: "Pagado", key: "paidAmount", width: 14 },
          { header: "Saldo Pendiente", key: "balance", width: 16 },
          { header: "Estado", key: "status", width: 14 },
        ];
        return {
          title: `Estado de Cuenta - Unidad ${data.unit.unitNumber}`,
          columns,
          rows: data.charges,
        };
      }

      case "morosity": {
        const data = await this.getMorosity(condominiumId, tenantId, filters);
        const columns: ColumnDefinition[] = [
          { header: "Unidad", key: "unitCode", width: 14 },
          { header: "Estructura / Bloque", key: "structureName", width: 20 },
          { header: "Propietario", key: "ownerName", width: 26 },
          { header: "Teléfono", key: "ownerPhone", width: 18 },
          { header: "Cuotas Vencidas", key: "overdueChargesCount", width: 16 },
          { header: "Días de Mora", key: "daysOverdue", width: 14 },
          { header: "Total Mora", key: "totalMora", width: 14 },
          { header: "Deuda Total", key: "totalDebt", width: 16 },
        ];
        const rows = (data.debtors || []).map((d: any) => ({
          unitCode: d.unitCode,
          structureName: d.structureName || "Principal",
          ownerName: d.owner?.fullName || "Sin Propietario",
          ownerPhone: d.owner?.phone || "N/A",
          overdueChargesCount: d.overdueChargesCount,
          daysOverdue: d.daysOverdue,
          totalMora: d.totalMora,
          totalDebt: d.totalDebt,
        }));
        return {
          title: "Reporte de Morosidad General",
          columns,
          rows,
        };
      }

      case "income_expenses": {
        const data = await this.getIncomeVsExpenses(condominiumId, tenantId, filters);
        const columns: ColumnDefinition[] = [
          { header: "Mes / Período", key: "month", width: 18 },
          { header: "Ingresos Totales", key: "income", width: 20 },
          { header: "Egresos Totales", key: "expenses", width: 20 },
          { header: "Superávit / Déficit", key: "balance", width: 22 },
        ];
        return {
          title: "Reporte de Ingresos vs Egresos",
          columns,
          rows: data.timeline,
        };
      }

      case "budget": {
        const data = await this.getBudgetVsReal(condominiumId, tenantId, filters);
        const columns: ColumnDefinition[] = [
          { header: "Categoría de Gasto", key: "categoryName", width: 26 },
          { header: "Período", key: "period", width: 14 },
          { header: "Presupuesto Planificado", key: "budgetedAmount", width: 22 },
          { header: "Monto Ejecutado Real", key: "executedAmount", width: 22 },
          { header: "Variación", key: "variance", width: 16 },
          { header: "% Ejecución", key: "executionRate", width: 14 },
        ];
        return {
          title: "Presupuesto Ejecutado vs Real",
          columns,
          rows: data.categories,
        };
      }

      case "reconciliation": {
        const data = await this.getReconciliation(condominiumId, tenantId, filters);
        const columns: ColumnDefinition[] = [
          { header: "ID Discrepancia", key: "id", width: 24 },
          { header: "Tipo de Incidencia", key: "issueType", width: 20 },
          { header: "Descripción", key: "description", width: 34 },
          { header: "Diferencia de Monto", key: "differenceAmount", width: 20 },
          { header: "Estado", key: "status", width: 16 },
        ];
        return {
          title: "Reporte de Conciliación y Discrepancias",
          columns,
          rows: data.discrepancies,
        };
      }

      case "supplier_payables": {
        const data = await this.getSupplierPayables(condominiumId, tenantId, filters);
        const columns: ColumnDefinition[] = [
          { header: "Proveedor", key: "supplierName", width: 26 },
          { header: "Factura N°", key: "invoiceNumber", width: 18 },
          { header: "Fecha Emisión", key: "issueDate", width: 14 },
          { header: "Fecha Vencimiento", key: "dueDate", width: 16 },
          { header: "Monto Total", key: "amount", width: 16 },
          { header: "Monto Pagado", key: "paidAmount", width: 16 },
          { header: "Saldo Pendiente", key: "balance", width: 16 },
          { header: "Estado", key: "status", width: 14 },
        ];
        return {
          title: "Reporte de Cuentas por Pagar a Proveedores",
          columns,
          rows: data.invoices,
        };
      }

      case "pending_data_payments": {
        const data = await this.getPendingDataPayments(condominiumId, tenantId);
        const columns: ColumnDefinition[] = [
          { header: "ID Pago", key: "id", width: 22 },
          { header: "Unidad", key: "unitNumber", width: 14 },
          { header: "Monto", key: "amount", width: 14 },
          { header: "Fecha Reportada", key: "paymentDate", width: 16 },
          { header: "Método", key: "methodType", width: 16 },
          { header: "Datos Faltantes", key: "missingFields", width: 28 },
          { header: "Estado", key: "status", width: 16 },
        ];
        const rows = data.payments.map((p: any) => ({
          ...p,
          missingFields: Array.isArray(p.missingFields) ? p.missingFields.join(", ") : String(p.missingFields),
        }));
        return {
          title: "Reporte de Pagos Pendientes de Datos",
          columns,
          rows,
        };
      }

      default:
        throw new BadRequestException(`Tipo de reporte no soportado: ${reportType}`);
    }
  }
}
