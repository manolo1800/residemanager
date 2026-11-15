import { pgTable, uuid, text, varchar, timestamp, jsonb, index } from "drizzle-orm/pg-core";
import { tenants } from "./tenants";
import { condominiums } from "./condominiums";
import { users } from "./users";
import { staff } from "./staff";
import { suppliers } from "./suppliers";

export const incidents = pgTable(
  "incidents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id),
    condominiumId: uuid("condominium_id")
      .notNull()
      .references(() => condominiums.id),
    reporterUserId: uuid("reporter_user_id")
      .notNull()
      .references(() => users.id),
    area: text("area").notNull(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    attachments: jsonb("attachments").$type<Array<{ name: string; url: string; size?: number; type?: string }>>(),
    priority: varchar("priority", { length: 20 }).notNull().default("medium"), // 'low' | 'medium' | 'high'
    status: varchar("status", { length: 20 }).notNull().default("open"), // 'open' | 'in_progress' | 'resolved' | 'closed'
    assignedStaffId: uuid("assigned_staff_id").references(() => staff.id),
    supplierId: uuid("supplier_id").references(() => suppliers.id),
    resolutionNotes: text("resolution_notes"),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    resolvedBy: uuid("resolved_by").references(() => users.id),
    closedAt: timestamp("closed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [
    index("idx_incidents_tenant").on(table.tenantId),
    index("idx_incidents_condo").on(table.condominiumId),
    index("idx_incidents_status").on(table.status),
    index("idx_incidents_priority").on(table.priority),
    index("idx_incidents_reporter").on(table.reporterUserId),
    index("idx_incidents_area").on(table.area),
    index("idx_incidents_staff").on(table.assignedStaffId),
    index("idx_incidents_supplier").on(table.supplierId),
  ]
);
