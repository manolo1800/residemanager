import { pgTable, uuid, text, varchar, integer, jsonb, timestamp } from "drizzle-orm/pg-core";

export const bankParsers = pgTable(
  "bank_parsers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    bankCode: text("bank_code").notNull().unique(),
    name: text("name").notNull(),
    delimiter: varchar("delimiter", { length: 5 }).notNull().default(";"),
    encoding: text("encoding").notNull().default("utf-8"),
    columnMap: jsonb("column_map").notNull(),
    decimalSeparator: varchar("decimal_separator", { length: 2 }).notNull().default(","),
    thousandSeparator: varchar("thousand_separator", { length: 2 }).notNull().default("."),
    signHandling: text("sign_handling").notNull().default("explicit"), // 'explicit' (+/-), 'direction_col', 'credit_debit_cols'
    version: integer("version").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  }
);
