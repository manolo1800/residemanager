import { pgTable, uuid, text, varchar, boolean, jsonb, timestamp, index } from "drizzle-orm/pg-core";
import { tenants } from "./tenants";
import { condominiums } from "./condominiums";
import { bankImports } from "./bank_imports";
import { bankMovements } from "./bank_movements";
import { payments } from "./payments";
import { users } from "./users";

export const reconciliationIssues = pgTable(
  "reconciliation_issues",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id),
    condominiumId: uuid("condominium_id")
      .notNull()
      .references(() => condominiums.id),
    importId: uuid("import_id")
      .notNull()
      .references(() => bankImports.id),
    bankMovementId: uuid("bank_movement_id").references(() => bankMovements.id),
    paymentId: uuid("payment_id").references(() => payments.id),
    issueType: varchar("issue_type", { length: 50 }).notNull(), // 'orphan_movement' | 'orphan_payment' | 'duplicate_movement' | 'amount_mismatch' | 'invalid_format'
    details: jsonb("details"),
    resolved: boolean("resolved").notNull().default(false),
    resolvedBy: uuid("resolved_by").references(() => users.id),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    resolutionNotes: text("resolution_notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_rec_issues_tenant").on(table.tenantId),
    index("idx_rec_issues_condo").on(table.condominiumId),
    index("idx_rec_issues_import").on(table.importId),
    index("idx_rec_issues_resolved").on(table.resolved),
  ]
);
