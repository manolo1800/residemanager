import { z } from "zod";

// ==========================================
// Enums
// ==========================================
export const movementDirectionEnum = z.enum(["credit", "debit"]);
export const movementCategoryEnum = z.enum([
  "mobile_payment",
  "transfer",
  "commission",
  "service_charge",
  "other",
]);
export const matchTypeEnum = z.enum(["auto", "manual"]);
export const matchStatusEnum = z.enum(["suggested", "approved", "rejected"]);
export const issueTypeEnum = z.enum([
  "orphan_movement",
  "orphan_payment",
  "duplicate_movement",
  "amount_mismatch",
  "invalid_format",
]);

// ==========================================
// 1. Cuentas Bancarias
// ==========================================
export const createBankAccountSchema = z.object({
  condominiumId: z.string().uuid("Condominio inválido"),
  bankCode: z.string().min(1, "Código bancario requerido"),
  bankName: z.string().min(1, "Nombre del banco requerido"),
  accountNumber: z.string().min(10, "Número de cuenta debe tener al menos 10 dígitos"),
  accountType: z.string().optional().default("corriente"),
  currency: z.string().min(1).default("VES"),
  holderName: z.string().min(1, "Titular de la cuenta requerido"),
  holderTaxId: z.string().optional().nullable(),
  parserKey: z.string().default("banesco"),
  balance: z.union([z.string(), z.number()]).transform((v) => String(v)).optional().default("0.00"),
});

export const updateBankAccountSchema = z.object({
  bankCode: z.string().optional(),
  bankName: z.string().optional(),
  accountNumber: z.string().optional(),
  accountType: z.string().optional(),
  currency: z.string().optional(),
  holderName: z.string().optional(),
  holderTaxId: z.string().optional().nullable(),
  parserKey: z.string().optional(),
  isActive: z.boolean().optional(),
  balance: z.union([z.string(), z.number()]).transform((v) => String(v)).optional(),
});

export type CreateBankAccountRequest = z.infer<typeof createBankAccountSchema>;
export type UpdateBankAccountRequest = z.infer<typeof updateBankAccountSchema>;

// ==========================================
// 2. Parsers Bancarios Plug-in
// ==========================================
export const createBankParserSchema = z.object({
  bankCode: z.string().min(1),
  name: z.string().min(1),
  delimiter: z.string().default(";"),
  encoding: z.string().default("utf-8"),
  columnMap: z.record(z.any()),
  decimalSeparator: z.string().default(","),
  thousandSeparator: z.string().default("."),
  signHandling: z.string().default("explicit"),
  version: z.number().int().optional().default(1),
});

export type CreateBankParserRequest = z.infer<typeof createBankParserSchema>;

// ==========================================
// 3. Importación de Estados de Cuenta TXT
// ==========================================
export const uploadBankImportSchema = z.object({
  condominiumId: z.string().uuid("Condominio inválido"),
  bankAccountId: z.string().uuid("Cuenta bancaria inválida"),
  filename: z.string().min(1, "Nombre de archivo requerido"),
  fileUrl: z.string().optional().default(""),
  rawContent: z.string().min(1, "Contenido TXT no puede estar vacío"),
});

export type UploadBankImportRequest = z.infer<typeof uploadBankImportSchema>;

// ==========================================
// 4. Movimientos Bancarios
// ==========================================
export const classifyMovementSchema = z.object({
  category: movementCategoryEnum,
});

export type ClassifyMovementRequest = z.infer<typeof classifyMovementSchema>;

// ==========================================
// 5. Conciliación y Matching
// ==========================================
export const approveMatchSchema = z.object({
  notes: z.string().optional().nullable(),
});

export const rejectMatchSchema = z.object({
  notes: z.string().optional().nullable(),
});

export const manualMatchSchema = z.object({
  condominiumId: z.string().uuid(),
  bankMovementId: z.string().uuid(),
  paymentId: z.string().uuid().optional().nullable(),
  expenseId: z.string().uuid().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export type ApproveMatchRequest = z.infer<typeof approveMatchSchema>;
export type RejectMatchRequest = z.infer<typeof rejectMatchSchema>;
export type ManualMatchRequest = z.infer<typeof manualMatchSchema>;

// ==========================================
// 6. Inconsistencias
// ==========================================
export const resolveIssueSchema = z.object({
  resolutionNotes: z.string().optional().nullable(),
});

export type ResolveIssueRequest = z.infer<typeof resolveIssueSchema>;
