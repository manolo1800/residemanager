import { z } from "zod";

export const reportTypeEnum = z.enum([
  "unit_statement",
  "morosity",
  "income_expenses",
  "budget",
  "reconciliation",
  "supplier_payables",
  "pending_data_payments",
]);

export const reportFormatEnum = z.enum(["excel", "pdf", "csv", "json"]);

export const exportJobStatusEnum = z.enum([
  "pending",
  "processing",
  "ready",
  "failed",
]);

// 1. Unit Statement Query
export const unitStatementQuerySchema = z.object({
  condominiumId: z.string().uuid("Condominio inválido"),
  unitId: z.string().uuid("Unidad inválida"),
  from: z.string().optional(),
  to: z.string().optional(),
});

// 2. Morosity Query
export const morosityQuerySchema = z.object({
  condominiumId: z.string().uuid("Condominio inválido"),
  structureId: z.string().uuid().optional(),
  minDaysOverdue: z.coerce.number().min(0).optional(),
});

// 3. Income vs Expenses Query
export const incomeExpensesQuerySchema = z.object({
  condominiumId: z.string().uuid("Condominio inválido"),
  from: z.string().optional(),
  to: z.string().optional(),
  groupBy: z.enum(["month", "category"]).optional().default("month"),
});

// 4. Budget Query
export const budgetQuerySchema = z.object({
  condominiumId: z.string().uuid("Condominio inválido"),
  year: z.coerce.number().optional(),
});

// 5. Reconciliation Query
export const reconciliationReportQuerySchema = z.object({
  condominiumId: z.string().uuid("Condominio inválido"),
  bankAccountId: z.string().uuid().optional(),
  status: z.string().optional(),
});

// 6. Supplier Payables Query
export const supplierPayablesQuerySchema = z.object({
  condominiumId: z.string().uuid("Condominio inválido"),
  supplierId: z.string().uuid().optional(),
  status: z.enum(["pending", "partially_paid", "paid", "all"]).optional().default("all"),
});

// 7. Pending Data Payments Query
export const pendingDataPaymentsQuerySchema = z.object({
  condominiumId: z.string().uuid("Condominio inválido"),
});

// 8. Export Request
export const createExportJobSchema = z.object({
  condominiumId: z.string().uuid("Condominio inválido"),
  reportType: reportTypeEnum,
  format: reportFormatEnum.default("excel"),
  filters: z.record(z.any()).optional().default({}),
  async: z.boolean().optional().default(false),
});

export type ReportType = z.infer<typeof reportTypeEnum>;
export type ReportFormat = z.infer<typeof reportFormatEnum>;
export type ExportJobStatus = z.infer<typeof exportJobStatusEnum>;

export type UnitStatementQuery = z.infer<typeof unitStatementQuerySchema>;
export type MorosityQuery = z.infer<typeof morosityQuerySchema>;
export type IncomeExpensesQuery = z.infer<typeof incomeExpensesQuerySchema>;
export type BudgetQuery = z.infer<typeof budgetQuerySchema>;
export type ReconciliationReportQuery = z.infer<typeof reconciliationReportQuerySchema>;
export type SupplierPayablesQuery = z.infer<typeof supplierPayablesQuerySchema>;
export type PendingDataPaymentsQuery = z.infer<typeof pendingDataPaymentsQuerySchema>;
export type CreateExportJobRequest = z.infer<typeof createExportJobSchema>;
