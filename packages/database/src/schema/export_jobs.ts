import { pgTable, uuid, text, varchar, integer, jsonb, timestamp, index } from "drizzle-orm/pg-core";
import { tenants } from "./tenants";
import { condominiums } from "./condominiums";
import { users } from "./users";

export const exportJobs = pgTable(
  "export_jobs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id),
    condominiumId: uuid("condominium_id")
      .notNull()
      .references(() => condominiums.id),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    reportType: varchar("report_type", { length: 50 }).notNull(),
    format: varchar("format", { length: 20 }).notNull(), // 'excel' | 'pdf' | 'csv' | 'json'
    filters: jsonb("filters"),
    status: varchar("status", { length: 30 }).notNull().default("pending"), // 'pending' | 'processing' | 'ready' | 'failed'
    downloadUrl: text("download_url"),
    fileKey: text("file_key"),
    fileSize: integer("file_size"),
    errorMessage: text("error_message"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (table) => [
    index("idx_export_jobs_tenant").on(table.tenantId),
    index("idx_export_jobs_condo").on(table.condominiumId),
    index("idx_export_jobs_user").on(table.userId),
    index("idx_export_jobs_status").on(table.status),
  ]
);

export type ExportJob = typeof exportJobs.$inferSelect;
export type NewExportJob = typeof exportJobs.$inferInsert;
