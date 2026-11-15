import { pgTable, uuid, text, varchar, integer, numeric, timestamp, index } from "drizzle-orm/pg-core";
import { tenants } from "./tenants";
import { condominiums } from "./condominiums";
import { bankAccounts } from "./bank_accounts";
import { users } from "./users";

export const bankImports = pgTable(
  "bank_imports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id),
    condominiumId: uuid("condominium_id")
      .notNull()
      .references(() => condominiums.id),
    bankAccountId: uuid("bank_account_id")
      .notNull()
      .references(() => bankAccounts.id),
    fileUrl: text("file_url").notNull(),
    filename: text("filename"),
    importedBy: uuid("imported_by")
      .notNull()
      .references(() => users.id),
    importedAt: timestamp("imported_at", { withTimezone: true }).defaultNow().notNull(),
    totalMovements: integer("total_movements").notNull().default(0),
    totalCredits: numeric("total_credits", { precision: 14, scale: 2 }).default("0.00"),
    totalDebits: numeric("total_debits", { precision: 14, scale: 2 }).default("0.00"),
    status: varchar("status", { length: 30 }).notNull().default("processing"), // 'processing' | 'completed' | 'failed'
    errorMessage: text("error_message"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_bank_imports_tenant").on(table.tenantId),
    index("idx_bank_imports_condo").on(table.condominiumId),
    index("idx_bank_imports_account").on(table.bankAccountId),
  ]
);
