import { pgTable, uuid, text, varchar, numeric, boolean, date, timestamp, index } from "drizzle-orm/pg-core";
import { tenants } from "./tenants";
import { condominiums } from "./condominiums";
import { bankAccounts } from "./bank_accounts";
import { bankImports } from "./bank_imports";

export const bankMovements = pgTable(
  "bank_movements",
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
    importId: uuid("import_id")
      .notNull()
      .references(() => bankImports.id),
    movementDate: date("movement_date").notNull(),
    reference: text("reference"),
    description: text("description"),
    amount: numeric("amount", { precision: 14, scale: 2 }).notNull(),
    balance: numeric("balance", { precision: 14, scale: 2 }),
    direction: varchar("direction", { length: 20 }).notNull(), // 'credit' | 'debit'
    category: varchar("category", { length: 30 }).notNull().default("other"), // 'mobile_payment' | 'transfer' | 'commission' | 'service_charge' | 'other'
    isMatched: boolean("is_matched").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_bank_movements_tenant").on(table.tenantId),
    index("idx_bank_movements_condo").on(table.condominiumId),
    index("idx_bank_movements_account").on(table.bankAccountId),
    index("idx_bank_movements_import").on(table.importId),
    index("idx_bank_movements_date").on(table.movementDate),
    index("idx_bank_movements_reference").on(table.reference),
    index("idx_bank_movements_matched").on(table.isMatched),
  ]
);
