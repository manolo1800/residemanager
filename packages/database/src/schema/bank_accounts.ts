import { pgTable, uuid, text, varchar, numeric, boolean, timestamp, index } from "drizzle-orm/pg-core";
import { tenants } from "./tenants";
import { condominiums } from "./condominiums";

export const bankAccounts = pgTable(
  "bank_accounts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id),
    condominiumId: uuid("condominium_id")
      .notNull()
      .references(() => condominiums.id),
    bankCode: text("bank_code").notNull(),
    bankName: text("bank_name").notNull(),
    accountNumber: text("account_number").notNull(),
    accountType: text("account_type").default("corriente"), // 'corriente' | 'ahorro'
    currency: varchar("currency", { length: 10 }).notNull().default("VES"),
    holderName: text("holder_name").notNull(),
    holderTaxId: text("holder_tax_id"),
    isActive: boolean("is_active").notNull().default(true),
    parserKey: text("parser_key").notNull().default("banesco"),
    balance: numeric("balance", { precision: 14, scale: 2 }).default("0.00"),
    lastReconciliationAt: timestamp("last_reconciliation_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [
    index("idx_bank_accounts_tenant").on(table.tenantId),
    index("idx_bank_accounts_condo").on(table.condominiumId),
  ]
);
