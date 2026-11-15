import { describe, it, expect, vi, beforeEach } from "vitest";
import { ReportsService } from "./reports.service";
import { ExportGeneratorService } from "./export-generator.service";

describe("ReportsService & ExportGeneratorService (M11 - F10)", () => {
  let reportsService: ReportsService;
  let exportGenerator: ExportGeneratorService;

  const mockCondominium = {
    id: "condo-123",
    name: "Residencias El Paraíso",
    code: "REP-01",
    baseCurrency: "USD",
    address: "Av. Principal 123",
  };

  const mockUnit = {
    id: "unit-1",
    condominiumId: "condo-123",
    code: "A-101",
    type: "apartment",
    aliquotPct: "2.500",
  };

  const mockBillingFacade = {
    getUnitStatement: vi.fn(),
    getMorosityPanel: vi.fn(),
  };

  const mockPaymentsFacade = {
    listPayments: vi.fn(),
    getPendingDataPayments: vi.fn(),
  };

  const mockExpensesFacade = {
    listExpenses: vi.fn(),
    listBudgets: vi.fn(),
    listSupplierInvoices: vi.fn(),
  };

  const mockBankReconciliationFacade = {
    getOverview: vi.fn(),
    listMatches: vi.fn(),
    listIssues: vi.fn(),
  };

  const mockCondoFacade = {
    getCondominiumById: vi.fn(),
    getUnitById: vi.fn(),
  };

  const mockExportJobRepo = {
    create: vi.fn(),
    findById: vi.fn(),
    update: vi.fn(),
    list: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    exportGenerator = new ExportGeneratorService();
    reportsService = new ReportsService(
      mockBillingFacade as any,
      mockPaymentsFacade as any,
      mockExpensesFacade as any,
      mockBankReconciliationFacade as any,
      mockCondoFacade as any,
      mockExportJobRepo as any,
      exportGenerator
    );
  });

  describe("1. Estado de Cuenta (RF-M11-001)", () => {
    it("debe retornar estado de cuenta estructurado con balance y alícuota", async () => {
      mockCondoFacade.getCondominiumById.mockResolvedValue(mockCondominium);
      mockCondoFacade.getUnitById.mockResolvedValue(mockUnit);
      mockBillingFacade.getUnitStatement.mockResolvedValue({
        owner: { fullName: "Carlos Gómez", email: "carlos@example.com" },
        summary: { totalDebt: "150.00", totalPaid: "500.00" },
        charges: [
          {
            charge: {
              id: "ch-1",
              period: "2026-10",
              type: "ordinary",
              concept: "Mantenimiento Octubre",
              amountBase: "100.00",
              moraAmount: "5.00",
              totalAmount: "105.00",
              paidAmount: "0.00",
              dueDate: "2026-10-15",
              status: "pending",
            },
          },
        ],
      });

      const res = await reportsService.getUnitStatement("condo-123", "unit-1", "tenant-1");
      expect(res.unit.unitNumber).toBe("A-101");
      expect(res.condominium.name).toBe("Residencias El Paraíso");
      expect(res.owner?.fullName).toBe("Carlos Gómez");
      expect(res.charges).toHaveLength(1);
      expect(res.charges[0].balance).toBe("105.00");
    });
  });

  describe("2. Morosidad (RF-M11-002, 003)", () => {
    it("debe calcular días de mora, total deudor y distribución por estructura", async () => {
      mockCondoFacade.getCondominiumById.mockResolvedValue(mockCondominium);
      mockBillingFacade.getMorosityPanel.mockResolvedValue({
        debtors: [
          {
            unitId: "unit-1",
            unitCode: "A-101",
            structureName: "Torre Norte",
            totalDebt: "250.00",
            totalMora: "25.00",
            overdueChargesCount: 2,
            oldestDueDate: "2026-08-01",
            owner: { fullName: "Juan Pérez", phone: "+584120000000" },
          },
          {
            unitId: "unit-2",
            unitCode: "B-202",
            structureName: "Torre Sur",
            totalDebt: "100.00",
            totalMora: "10.00",
            overdueChargesCount: 1,
            oldestDueDate: "2026-09-01",
            owner: { fullName: "María López", phone: "+584140000000" },
          },
        ],
      });

      const res = await reportsService.getMorosity("condo-123", "tenant-1");
      expect(res.summary.totalDebtorUnits).toBe(2);
      expect(Number(res.summary.totalDebt)).toBe(350);
      expect(res.structureBreakdown).toHaveLength(2);
    });
  });

  describe("3. Ingresos vs Egresos (RF-M11-004)", () => {
    it("debe consolidar flujo de caja, balance neto y comparativo mensual", async () => {
      mockCondoFacade.getCondominiumById.mockResolvedValue(mockCondominium);
      mockPaymentsFacade.listPayments.mockResolvedValue([
        { id: "p-1", amount: "1200.00", paymentDate: "2026-10-05" },
        { id: "p-2", amount: "800.00", paymentDate: "2026-10-10" },
      ]);
      mockExpensesFacade.listExpenses.mockResolvedValue([
        { id: "e-1", amount: "1500.00", expenseDate: "2026-10-08", status: "paid" },
      ]);

      const res = await reportsService.getIncomeVsExpenses("condo-123", "tenant-1");
      expect(res.summary.totalIncome).toBe("2000.00");
      expect(res.summary.totalExpenses).toBe("1500.00");
      expect(res.summary.netBalance).toBe("500.00");
      expect(res.timeline).toHaveLength(1);
      expect(res.timeline[0].month).toBe("2026-10");
    });
  });

  describe("4. Presupuesto vs Real (RF-M11-005)", () => {
    it("debe comparar presupuestado vs ejecutado y calcular variación y porcentaje", async () => {
      mockCondoFacade.getCondominiumById.mockResolvedValue(mockCondominium);
      mockExpensesFacade.listBudgets.mockResolvedValue([
        {
          id: "b-1",
          categoryId: "cat-1",
          categoryName: "Seguridad y Vigilancia",
          period: "2026-10",
          amount: "1000.00",
          spentAmount: "850.00",
        },
      ]);
      mockExpensesFacade.listExpenses.mockResolvedValue([]);

      const res = await reportsService.getBudgetVsReal("condo-123", "tenant-1");
      expect(res.categories).toHaveLength(1);
      expect(res.categories[0].budgetedAmount).toBe("1000.00");
      expect(res.categories[0].executedAmount).toBe("850.00");
      expect(res.categories[0].variance).toBe("150.00");
      expect(res.categories[0].executionRate).toBe("85.0%");
      expect(res.categories[0].isOverBudget).toBe(false);
    });
  });

  describe("5. Cuentas por Pagar a Proveedores (RF-M11-007)", () => {
    it("debe clasificar facturas por antigüedad (aging) y saldo pendiente", async () => {
      mockCondoFacade.getCondominiumById.mockResolvedValue(mockCondominium);
      mockExpensesFacade.listSupplierInvoices.mockResolvedValue([
        {
          id: "inv-1",
          supplierName: "Ascensores S.A.",
          invoiceNumber: "FAC-901",
          issueDate: "2026-10-01",
          dueDate: "2026-10-30",
          amount: "600.00",
          paidAmount: "200.00",
          status: "partially_paid",
        },
      ]);

      const res = await reportsService.getSupplierPayables("condo-123", "tenant-1");
      expect(res.summary.totalInvoiced).toBe("600.00");
      expect(res.summary.totalPaid).toBe("200.00");
      expect(res.summary.totalPending).toBe("400.00");
      expect(res.invoices[0].balance).toBe("400.00");
    });
  });

  describe("6. ExportGeneratorService (RF-M11-009, 010)", () => {
    it("debe generar buffer Excel estilizado con ExcelJS", async () => {
      const columns = [
        { header: "Unidad", key: "unit" },
        { header: "Monto", key: "amount" },
      ];
      const rows = [{ unit: "A-101", amount: 150.5 }];

      const buffer = await exportGenerator.generateExcel("Reporte Prueba", columns, rows, {
        condominiumName: "Residencias Test",
      });

      expect(Buffer.isBuffer(buffer)).toBe(true);
      expect(buffer.length).toBeGreaterThan(100);
    });

    it("debe generar CSV plano correctamente formateado", () => {
      const columns = [
        { header: "Unidad", key: "unit" },
        { header: "Monto", key: "amount" },
      ];
      const rows = [{ unit: "A-101", amount: 150.5 }];

      const csv = exportGenerator.generateCsv(columns, rows);
      expect(csv).toContain('"Unidad","Monto"');
      expect(csv).toContain('"A-101","150.5"');
    });
  });
});
