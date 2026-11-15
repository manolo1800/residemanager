import {
  pgSchema,
  uuid,
  varchar,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  index,
} from "drizzle-orm/pg-core";

export const authSchema = pgSchema("auth");

export const authTenants = authSchema.table("tenants", {
  id: uuid("id").primaryKey().defaultRandom(),
  nombreEmpresa: varchar("nombre_empresa", { length: 255 }).notNull(),
  subdominio: varchar("subdominio", { length: 255 }).notNull().unique(),
  schemaName: varchar("schema_name", { length: 255 }).notNull(),
  dbHost: varchar("db_host", { length: 255 }).notNull(),
  dbPort: integer("db_port").notNull(),
  dbDatabase: varchar("db_database", { length: 255 }).notNull(),
  dbUsername: varchar("db_username", { length: 255 }).notNull(),
  dbPassword: varchar("db_password", { length: 255 }),
  maxPoolSize: integer("max_pool_size").default(10).notNull(),
  estado: varchar("estado", { length: 50 }).default("active").notNull(),
  plan: text("plan").default("mvp").notNull(),
  primaryLocale: varchar("primary_locale", { length: 5 }).default("es").notNull(),
  primaryTimezone: text("primary_timezone").default("America/Caracas").notNull(),
  dateFormat: text("date_format").default("DD/MM/YYYY").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
});

export const usuariosGlobales = authSchema.table("usuarios_globales", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  fullName: text("full_name").default("Usuario").notNull(),
  phone: text("phone"),
  locale: varchar("locale", { length: 5 }).default("es").notNull(),
  timezone: text("timezone").default("America/Caracas").notNull(),
  isSuperAdmin: boolean("is_super_admin").default(false).notNull(),
  status: varchar("status", { length: 20 }).default("active").notNull(),
  intentosFallidos: integer("intentos_fallidos").default(0).notNull(),
  bloqueadoHasta: timestamp("bloqueado_hasta", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
});

export const usuariosTenants = authSchema.table("usuarios_tenants", {
  id: uuid("id").primaryKey().defaultRandom(),
  idUsuario: uuid("id_usuario")
    .notNull()
    .references(() => usuariosGlobales.id, { onDelete: "cascade" }),
  idTenant: uuid("id_tenant")
    .notNull()
    .references(() => authTenants.id, { onDelete: "cascade" }),
  idUsuarioLocal: varchar("id_usuario_local", { length: 255 }),
  rolAcceso: varchar("rol_acceso", { length: 100 }).notNull(),
  estaActivo: boolean("esta_activo").default(true).notNull(),
  ultimoLogin: timestamp("ultimo_login", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
});

export const auditLogins = authSchema.table("audit_logins", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: varchar("email", { length: 255 }).notNull(),
  idUsuario: uuid("id_usuario"),
  idTenant: uuid("id_tenant"),
  exitoso: boolean("exitoso").notNull(),
  ipAddress: varchar("ip_address", { length: 45 }),
  userAgent: text("user_agent"),
  intentadoEn: timestamp("intentado_en", { withTimezone: true }).defaultNow().notNull(),
});

export const tenantMigrations = authSchema.table("tenant_migrations", {
  id: uuid("id").primaryKey().defaultRandom(),
  idTenant: uuid("id_tenant")
    .notNull()
    .references(() => authTenants.id, { onDelete: "cascade" }),
  migrationName: varchar("migration_name", { length: 255 }).notNull(),
  ejecutadoEn: timestamp("ejecutado_en", { withTimezone: true }).defaultNow().notNull(),
});

export const tenantConfigHistory = authSchema.table("tenant_config_history", {
  id: uuid("id").primaryKey().defaultRandom(),
  idTenant: uuid("id_tenant")
    .notNull()
    .references(() => authTenants.id, { onDelete: "cascade" }),
  configAnterior: jsonb("config_anterior").notNull(),
  configNueva: jsonb("config_nueva").notNull(),
  cambiadoPor: uuid("cambiado_por"),
  cambiadoEn: timestamp("cambiado_en", { withTimezone: true }).defaultNow().notNull(),
});

export const authSessions = authSchema.table(
  "sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => usuariosGlobales.id, { onDelete: "cascade" }),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => authTenants.id, { onDelete: "cascade" }),
    activeCondominiumId: uuid("active_condominium_id"),
    refreshTokenHash: text("refresh_token_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    ip: text("ip"),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_auth_sessions_user").on(table.userId),
    index("idx_auth_sessions_refresh").on(table.refreshTokenHash),
  ]
);

export const authPasswordResetTokens = authSchema.table(
  "password_reset_tokens",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => usuariosGlobales.id, { onDelete: "cascade" }),
    email: varchar("email", { length: 255 }).notNull(),
    codeHash: text("code_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
    attempts: integer("attempts").default(0).notNull(),
    ipAddress: varchar("ip_address", { length: 45 }),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_auth_password_reset_email").on(table.email),
    index("idx_auth_password_reset_user").on(table.userId),
  ]
);
