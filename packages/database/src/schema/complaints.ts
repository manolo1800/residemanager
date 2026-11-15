import { pgTable, uuid, text, varchar, boolean, timestamp, jsonb, index } from "drizzle-orm/pg-core";
import { tenants } from "./tenants";
import { condominiums } from "./condominiums";
import { users } from "./users";
import { persons } from "./persons";
import { units } from "./units";

export interface ComplaintResponseItem {
  id: string;
  authorUserId?: string;
  authorName: string;
  authorRole: string; // 'admin' | 'board' | 'resident'
  message: string;
  createdAt: string;
}

export const complaints = pgTable(
  "complaints",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id),
    condominiumId: uuid("condominium_id")
      .notNull()
      .references(() => condominiums.id),
    reporterUserId: uuid("reporter_user_id").references(() => users.id),
    isAnonymous: boolean("is_anonymous").notNull().default(false),
    targetType: varchar("target_type", { length: 20 }).notNull(), // 'resident' | 'condominium'
    targetPersonId: uuid("target_person_id").references(() => persons.id),
    targetUnitId: uuid("target_unit_id").references(() => units.id),
    subject: text("subject").notNull(),
    description: text("description").notNull(),
    status: varchar("status", { length: 20 }).notNull().default("open"), // 'open' | 'in_review' | 'resolved' | 'dismissed'
    responses: jsonb("responses").$type<ComplaintResponseItem[]>().default([]),
    resolutionNotes: text("resolution_notes"),
    closedAt: timestamp("closed_at", { withTimezone: true }),
    closedBy: uuid("closed_by").references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [
    index("idx_complaints_tenant").on(table.tenantId),
    index("idx_complaints_condo").on(table.condominiumId),
    index("idx_complaints_status").on(table.status),
    index("idx_complaints_target_type").on(table.targetType),
    index("idx_complaints_reporter").on(table.reporterUserId),
    index("idx_complaints_target_person").on(table.targetPersonId),
    index("idx_complaints_target_unit").on(table.targetUnitId),
  ]
);
