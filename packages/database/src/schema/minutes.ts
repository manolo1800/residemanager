import { pgTable, uuid, text, varchar, integer, timestamp, jsonb, index, unique } from "drizzle-orm/pg-core";
import { tenants } from "./tenants";
import { condominiums } from "./condominiums";
import { units } from "./units";
import { persons } from "./persons";
import { users } from "./users";

export const minutes = pgTable(
  "minutes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id),
    condominiumId: uuid("condominium_id")
      .notNull()
      .references(() => condominiums.id),
    sequentialNumber: integer("sequential_number").notNull(),
    unitId: uuid("unit_id").references(() => units.id),
    personId: uuid("person_id").references(() => persons.id),
    type: varchar("type", { length: 30 }).notNull(), // 'violation' | 'assembly' | 'sanction'
    title: text("title").notNull(),
    body: text("body").notNull(),
    attachments: jsonb("attachments").$type<Array<{ name: string; url: string; size?: number; type?: string }>>(),
    status: varchar("status", { length: 20 }).notNull().default("draft"), // 'draft' | 'issued' | 'notified' | 'closed'
    issuedAt: timestamp("issued_at", { withTimezone: true }),
    notifiedAt: timestamp("notified_at", { withTimezone: true }),
    closedAt: timestamp("closed_at", { withTimezone: true }),
    integrityHash: text("integrity_hash"),
    resolutionNotes: text("resolution_notes"),
    createdBy: uuid("created_by").references(() => users.id),
    updatedBy: uuid("updated_by").references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [
    unique("uq_minutes_condo_sequential").on(table.condominiumId, table.sequentialNumber),
    index("idx_minutes_tenant").on(table.tenantId),
    index("idx_minutes_condo").on(table.condominiumId),
    index("idx_minutes_status").on(table.status),
    index("idx_minutes_type").on(table.type),
    index("idx_minutes_unit").on(table.unitId),
    index("idx_minutes_person").on(table.personId),
  ]
);
