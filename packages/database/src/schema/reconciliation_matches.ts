import { pgTable, uuid, text, varchar, numeric, timestamp, index } from "drizzle-orm/pg-core";
import { tenants } from "./tenants";
import { condominiums } from "./condominiums";
import { bankMovements } from "./bank_movements";
import { payments } from "./payments";
import { expenses } from "./expenses";
import { users } from "./users";

export const reconciliationMatches = pgTable(
  "reconciliation_matches",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id),
    condominiumId: uuid("condominium_id")
      .notNull()
      .references(() => condominiums.id),
    bankMovementId: uuid("bank_movement_id")
      .notNull()
      .references(() => bankMovements.id),
    paymentId: uuid("payment_id").references(() => payments.id),
    expenseId: uuid("expense_id").references(() => expenses.id),
    matchType: varchar("match_type", { length: 20 }).notNull().default("auto"), // 'auto' | 'manual'
    confidenceScore: numeric("confidence_score", { precision: 5, scale: 2 }),
    status: varchar("status", { length: 20 }).notNull().default("suggested"), // 'suggested' | 'approved' | 'rejected'
    reviewedBy: uuid("reviewed_by").references(() => users.id),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_rec_matches_tenant").on(table.tenantId),
    index("idx_rec_matches_condo").on(table.condominiumId),
    index("idx_rec_matches_movement").on(table.bankMovementId),
    index("idx_rec_matches_payment").on(table.paymentId),
    index("idx_rec_matches_expense").on(table.expenseId),
    index("idx_rec_matches_status").on(table.status),
  ]
);
