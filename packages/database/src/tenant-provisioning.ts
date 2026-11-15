import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import * as fs from "fs";
import * as path from "path";
import * as schema from "./schema/index";
import type { Database } from "./client";

export const AUTH_ONLY_TABLES = [
  "tenants",
  "users",
  "permissions",
  "role_permissions",
  "roles",
  "user_tenant_roles",
  "sessions",
  "password_reset_tokens",
];

export const AUTH_INIT_SQL = `
CREATE SCHEMA IF NOT EXISTS auth;

CREATE OR REPLACE FUNCTION auth.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TABLE IF NOT EXISTS auth.tenants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL DEFAULT 'Administradora',
    slug VARCHAR(100) UNIQUE,
    status VARCHAR(20) DEFAULT 'active' NOT NULL,
    nombre_empresa VARCHAR(255) NOT NULL DEFAULT 'Administradora',
    subdominio VARCHAR(255) UNIQUE NOT NULL,
    schema_name VARCHAR(255) NOT NULL,
    db_host VARCHAR(255) NOT NULL DEFAULT 'postgres',
    db_port INTEGER NOT NULL DEFAULT 5432,
    db_database VARCHAR(255) NOT NULL DEFAULT 'sgc',
    db_username VARCHAR(255) NOT NULL DEFAULT 'postgres',
    db_password VARCHAR(255) DEFAULT 'postgres',
    max_pool_size INTEGER DEFAULT 10 NOT NULL,
    estado VARCHAR(50) DEFAULT 'active' NOT NULL,
    plan TEXT DEFAULT 'mvp' NOT NULL,
    primary_locale VARCHAR(5) DEFAULT 'es' NOT NULL,
    primary_timezone TEXT DEFAULT 'America/Caracas' NOT NULL,
    date_format TEXT DEFAULT 'DD/MM/YYYY' NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    deleted_at TIMESTAMP WITH TIME ZONE
);

ALTER TABLE auth.tenants ADD COLUMN IF NOT EXISTS name VARCHAR(255);
ALTER TABLE auth.tenants ADD COLUMN IF NOT EXISTS slug VARCHAR(100);
ALTER TABLE auth.tenants ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'active';

CREATE OR REPLACE FUNCTION auth.sync_tenant_columns()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.nombre_empresa IS NULL AND NEW.name IS NOT NULL THEN
        NEW.nombre_empresa := NEW.name;
    ELSIF NEW.name IS NULL AND NEW.nombre_empresa IS NOT NULL THEN
        NEW.name := NEW.nombre_empresa;
    ELSIF TG_OP = 'UPDATE' AND NEW.name IS DISTINCT FROM OLD.name THEN
        NEW.nombre_empresa := NEW.name;
    ELSIF TG_OP = 'UPDATE' AND NEW.nombre_empresa IS DISTINCT FROM OLD.nombre_empresa THEN
        NEW.name := NEW.nombre_empresa;
    END IF;

    IF NEW.subdominio IS NULL AND NEW.slug IS NOT NULL THEN
        NEW.subdominio := NEW.slug;
    ELSIF NEW.slug IS NULL AND NEW.subdominio IS NOT NULL THEN
        NEW.slug := LEFT(NEW.subdominio, 100);
    ELSIF TG_OP = 'UPDATE' AND NEW.slug IS DISTINCT FROM OLD.slug THEN
        NEW.subdominio := NEW.slug;
    ELSIF TG_OP = 'UPDATE' AND NEW.subdominio IS DISTINCT FROM OLD.subdominio THEN
        NEW.slug := LEFT(NEW.subdominio, 100);
    END IF;

    IF NEW.estado IS NULL AND NEW.status IS NOT NULL THEN
        NEW.estado := NEW.status;
    ELSIF NEW.status IS NULL AND NEW.estado IS NOT NULL THEN
        NEW.status := NEW.estado;
    ELSIF TG_OP = 'UPDATE' AND NEW.status IS DISTINCT FROM OLD.status THEN
        NEW.estado := NEW.status;
    ELSIF TG_OP = 'UPDATE' AND NEW.estado IS DISTINCT FROM OLD.estado THEN
        NEW.status := NEW.estado;
    END IF;

    IF NEW.schema_name IS NULL OR NEW.schema_name = '' THEN
        NEW.schema_name := 'tenant_' || regexp_replace(lower(COALESCE(NEW.subdominio, NEW.slug, 'default')), '[^a-z0-9_]', '_', 'g');
    END IF;

    IF NEW.db_host IS NULL THEN NEW.db_host := 'postgres'; END IF;
    IF NEW.db_port IS NULL THEN NEW.db_port := 5432; END IF;
    IF NEW.db_database IS NULL THEN NEW.db_database := 'sgc'; END IF;
    IF NEW.db_username IS NULL THEN NEW.db_username := 'postgres'; END IF;
    IF NEW.max_pool_size IS NULL THEN NEW.max_pool_size := 10; END IF;

    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_tenants_updated_at ON auth.tenants;
DROP TRIGGER IF EXISTS sync_auth_tenants_trigger ON auth.tenants;
CREATE TRIGGER sync_auth_tenants_trigger
    BEFORE INSERT OR UPDATE ON auth.tenants
    FOR EACH ROW
    EXECUTE FUNCTION auth.sync_tenant_columns();

UPDATE auth.tenants
SET name = COALESCE(name, nombre_empresa),
    slug = COALESCE(slug, LEFT(subdominio, 100)),
    status = COALESCE(status, estado)
WHERE name IS NULL OR slug IS NULL OR status IS NULL;

CREATE TABLE IF NOT EXISTS auth.usuarios_globales (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    full_name TEXT DEFAULT 'Usuario' NOT NULL,
    phone TEXT,
    locale VARCHAR(5) DEFAULT 'es' NOT NULL,
    timezone TEXT DEFAULT 'America/Caracas' NOT NULL,
    is_super_admin BOOLEAN DEFAULT FALSE NOT NULL,
    status VARCHAR(20) DEFAULT 'active' NOT NULL,
    intentos_fallidos INTEGER DEFAULT 0 NOT NULL,
    bloqueado_hasta TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    deleted_at TIMESTAMP WITH TIME ZONE
);

DROP TRIGGER IF EXISTS update_usuarios_globales_updated_at ON auth.usuarios_globales;
CREATE TRIGGER update_usuarios_globales_updated_at
    BEFORE UPDATE ON auth.usuarios_globales
    FOR EACH ROW
    EXECUTE FUNCTION auth.update_updated_at_column();

CREATE TABLE IF NOT EXISTS auth.users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    phone TEXT,
    password_hash TEXT NOT NULL,
    full_name TEXT DEFAULT 'Usuario' NOT NULL,
    locale VARCHAR(5) DEFAULT 'es' NOT NULL,
    timezone TEXT DEFAULT 'America/Caracas' NOT NULL,
    is_super_admin BOOLEAN DEFAULT FALSE NOT NULL,
    status VARCHAR(20) DEFAULT 'active' NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    deleted_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX IF NOT EXISTS idx_auth_users_email ON auth.users(email);

CREATE OR REPLACE FUNCTION auth.sync_usuarios_globales_to_users()
RETURNS TRIGGER AS $$
BEGIN
    IF pg_trigger_depth() > 1 THEN
        RETURN NEW;
    END IF;
    INSERT INTO auth.users (id, email, phone, password_hash, full_name, locale, timezone, is_super_admin, status, created_at, updated_at, deleted_at)
    VALUES (NEW.id, NEW.email, NEW.phone, NEW.password_hash, NEW.full_name, NEW.locale, NEW.timezone, NEW.is_super_admin, NEW.status, NEW.created_at, NEW.updated_at, NEW.deleted_at)
    ON CONFLICT (id) DO UPDATE SET
        email = EXCLUDED.email,
        phone = EXCLUDED.phone,
        password_hash = EXCLUDED.password_hash,
        full_name = EXCLUDED.full_name,
        locale = EXCLUDED.locale,
        timezone = EXCLUDED.timezone,
        is_super_admin = EXCLUDED.is_super_admin,
        status = EXCLUDED.status,
        updated_at = EXCLUDED.updated_at,
        deleted_at = EXCLUDED.deleted_at;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE OR REPLACE FUNCTION auth.sync_users_to_usuarios_globales()
RETURNS TRIGGER AS $$
BEGIN
    IF pg_trigger_depth() > 1 THEN
        RETURN NEW;
    END IF;
    INSERT INTO auth.usuarios_globales (id, email, phone, password_hash, full_name, locale, timezone, is_super_admin, status, created_at, updated_at, deleted_at)
    VALUES (NEW.id, NEW.email, NEW.phone, NEW.password_hash, NEW.full_name, NEW.locale, NEW.timezone, NEW.is_super_admin, NEW.status, NEW.created_at, NEW.updated_at, NEW.deleted_at)
    ON CONFLICT (id) DO UPDATE SET
        email = EXCLUDED.email,
        phone = EXCLUDED.phone,
        password_hash = EXCLUDED.password_hash,
        full_name = EXCLUDED.full_name,
        locale = EXCLUDED.locale,
        timezone = EXCLUDED.timezone,
        is_super_admin = EXCLUDED.is_super_admin,
        status = EXCLUDED.status,
        updated_at = EXCLUDED.updated_at,
        deleted_at = EXCLUDED.deleted_at;
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS trg_sync_usuarios_globales_to_users ON auth.usuarios_globales;
CREATE TRIGGER trg_sync_usuarios_globales_to_users
    AFTER INSERT OR UPDATE ON auth.usuarios_globales
    FOR EACH ROW
    EXECUTE FUNCTION auth.sync_usuarios_globales_to_users();

DROP TRIGGER IF EXISTS trg_sync_users_to_usuarios_globales ON auth.users;
CREATE TRIGGER trg_sync_users_to_usuarios_globales
    AFTER INSERT OR UPDATE ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION auth.sync_users_to_usuarios_globales();

INSERT INTO auth.users (id, email, phone, password_hash, full_name, locale, timezone, is_super_admin, status, created_at, updated_at, deleted_at)
SELECT id, email, phone, password_hash, full_name, locale, timezone, is_super_admin, status, created_at, updated_at, deleted_at
FROM auth.usuarios_globales
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS auth.usuarios_tenants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_usuario UUID NOT NULL REFERENCES auth.usuarios_globales(id) ON DELETE CASCADE,
    id_tenant UUID NOT NULL REFERENCES auth.tenants(id) ON DELETE CASCADE,
    id_usuario_local VARCHAR(255),
    rol_acceso VARCHAR(100) NOT NULL,
    esta_activo BOOLEAN DEFAULT TRUE NOT NULL,
    ultimo_login TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    deleted_at TIMESTAMP WITH TIME ZONE
);

DROP TRIGGER IF EXISTS update_usuarios_tenants_updated_at ON auth.usuarios_tenants;
CREATE TRIGGER update_usuarios_tenants_updated_at
    BEFORE UPDATE ON auth.usuarios_tenants
    FOR EACH ROW
    EXECUTE FUNCTION auth.update_updated_at_column();

CREATE TABLE IF NOT EXISTS auth.permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    module TEXT NOT NULL,
    action TEXT NOT NULL,
    description TEXT,
    CONSTRAINT uq_auth_permissions_module_action UNIQUE(module, action)
);

CREATE TABLE IF NOT EXISTS auth.roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    tenant_id UUID REFERENCES auth.tenants(id),
    name TEXT NOT NULL,
    code TEXT NOT NULL,
    description TEXT,
    is_system BOOLEAN DEFAULT FALSE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    deleted_at TIMESTAMP WITH TIME ZONE,
    CONSTRAINT uq_auth_roles_tenant_code UNIQUE(tenant_id, code)
);

CREATE INDEX IF NOT EXISTS idx_auth_roles_tenant ON auth.roles(tenant_id);

CREATE TABLE IF NOT EXISTS auth.role_permissions (
    role_id UUID NOT NULL REFERENCES auth.roles(id) ON DELETE CASCADE,
    permission_id UUID NOT NULL REFERENCES auth.permissions(id) ON DELETE CASCADE,
    CONSTRAINT auth_role_permissions_pk PRIMARY KEY(role_id, permission_id)
);

CREATE TABLE IF NOT EXISTS auth.user_tenant_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    tenant_id UUID NOT NULL REFERENCES auth.tenants(id) ON DELETE CASCADE,
    role_id UUID NOT NULL REFERENCES auth.roles(id) ON DELETE CASCADE,
    status TEXT DEFAULT 'active' NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    deleted_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX IF NOT EXISTS idx_auth_user_tenant_roles ON auth.user_tenant_roles(user_id, tenant_id);

CREATE TABLE IF NOT EXISTS auth.audit_logins (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) NOT NULL,
    id_usuario UUID,
    id_tenant UUID,
    exitoso BOOLEAN NOT NULL,
    ip_address VARCHAR(45),
    user_agent TEXT,
    intentado_en TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS auth.tenant_migrations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_tenant UUID NOT NULL REFERENCES auth.tenants(id) ON DELETE CASCADE,
    migration_name VARCHAR(255) NOT NULL,
    ejecutado_en TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS auth.tenant_config_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_tenant UUID NOT NULL REFERENCES auth.tenants(id) ON DELETE CASCADE,
    config_anterior JSONB NOT NULL,
    config_nueva JSONB NOT NULL,
    cambiado_por UUID,
    cambiado_en TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS auth.sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.usuarios_globales(id) ON DELETE CASCADE,
    tenant_id UUID NOT NULL REFERENCES auth.tenants(id) ON DELETE CASCADE,
    active_condominium_id UUID,
    refresh_token_hash TEXT NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    ip TEXT,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_auth_sessions_user ON auth.sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_auth_sessions_refresh ON auth.sessions(refresh_token_hash);

CREATE TABLE IF NOT EXISTS auth.password_reset_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.usuarios_globales(id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL,
    code_hash TEXT NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    used_at TIMESTAMP WITH TIME ZONE,
    attempts INTEGER DEFAULT 0 NOT NULL,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_auth_password_reset_email ON auth.password_reset_tokens(email);
CREATE INDEX IF NOT EXISTS idx_auth_password_reset_user ON auth.password_reset_tokens(user_id);
`;

export const SYSTEM_PERMISSIONS = [
  // Identity
  { module: "identity", action: "user.list", description: "List users" },
  { module: "identity", action: "user.create", description: "Create user" },
  { module: "identity", action: "user.update", description: "Update user" },
  { module: "identity", action: "user.invite", description: "Invite user" },
  { module: "identity", action: "user.deactivate", description: "Deactivate user" },
  { module: "identity", action: "tenant.list", description: "List tenants" },
  { module: "identity", action: "tenant.create", description: "Create tenant" },
  { module: "identity", action: "tenant.update", description: "Update tenant" },
  { module: "identity", action: "role.list", description: "List roles" },
  { module: "identity", action: "permission.list", description: "List permissions" },
  { module: "identity", action: "session.revoke", description: "Revoke sessions" },
  // Condominiums
  { module: "condominiums", action: "read", description: "View condominiums" },
  { module: "condominiums", action: "create", description: "Create condominium" },
  { module: "condominiums", action: "update", description: "Update condominium" },
  { module: "condominiums", action: "switch", description: "Switch active condominium" },
  { module: "condominiums", action: "condo.list", description: "List condominiums" },
  { module: "condominiums", action: "condo.create", description: "Create condominium" },
  { module: "condominiums", action: "condo.read", description: "Read condominium detail" },
  { module: "condominiums", action: "condo.update", description: "Update condominium" },
  { module: "condominiums", action: "condo.deactivate", description: "Deactivate condominium" },
  { module: "condominiums", action: "structure.list", description: "List structures" },
  { module: "condominiums", action: "structure.create", description: "Create structure" },
  { module: "condominiums", action: "structure.update", description: "Update structure" },
  { module: "condominiums", action: "structure.delete", description: "Delete structure" },
  { module: "condominiums", action: "unit.list", description: "List units" },
  { module: "condominiums", action: "unit.create", description: "Create unit" },
  { module: "condominiums", action: "unit.update", description: "Update unit" },
  { module: "condominiums", action: "unit.delete", description: "Delete unit" },
  { module: "condominiums", action: "unit.import", description: "Import units via CSV" },
  { module: "condominiums", action: "area.list", description: "List common areas" },
  { module: "condominiums", action: "area.create", description: "Create common area" },
  { module: "condominiums", action: "area.update", description: "Update common area" },
  { module: "condominiums", action: "area.delete", description: "Delete common area" },
  { module: "condominiums", action: "parking.list", description: "List parking spots" },
  { module: "condominiums", action: "parking.create", description: "Create parking spot" },
  { module: "condominiums", action: "parking.update", description: "Update parking spot" },
  { module: "condominiums", action: "parking.delete", description: "Delete parking spot" },
  { module: "condominiums", action: "settings.update", description: "Update operational settings" },
  // Properties & Residents (M03)
  { module: "properties", action: "person.list", description: "List persons" },
  { module: "properties", action: "person.create", description: "Create person" },
  { module: "properties", action: "person.update", description: "Update person" },
  { module: "properties", action: "ownership.list", description: "List unit ownerships" },
  { module: "properties", action: "ownership.create", description: "Assign owner to unit" },
  { module: "properties", action: "transfer.create", description: "Create ownership transfer" },
  { module: "properties", action: "transfer.approve", description: "Approve ownership transfer" },
  { module: "properties", action: "transfer.reject", description: "Reject ownership transfer" },
  { module: "residents", action: "link.list", description: "List resident link requests" },
  { module: "residents", action: "link.create", description: "Create resident link request" },
  { module: "residents", action: "link.approve", description: "Approve resident link request" },
  { module: "residents", action: "link.reject", description: "Reject resident link request" },
  { module: "residents", action: "properties.list", description: "List my properties" },
  // Billing (M06)
  { module: "billing", action: "fee.list", description: "List fee plans" },
  { module: "billing", action: "fee.create", description: "Create fee plan" },
  { module: "billing", action: "fee.update", description: "Update fee plan" },
  { module: "billing", action: "fee.cancel", description: "Cancel fee plan" },
  { module: "billing", action: "charge.list", description: "List unit charges" },
  { module: "billing", action: "charge.generate", description: "Generate monthly unit charges" },
  { module: "billing", action: "statement.read", description: "Read unit statement" },
  { module: "billing", action: "morosity.read", description: "Read morosity panel" },
  { module: "billing", action: "mora.list", description: "List mora rules" },
  { module: "billing", action: "mora.create", description: "Create mora rule" },
  { module: "billing", action: "rate.list", description: "List currency rates" },
  { module: "billing", action: "rate.create", description: "Create currency rate" },
  // Payments (M07)
  { module: "payments", action: "method.list", description: "List payment methods" },
  { module: "payments", action: "method.create", description: "Create payment method" },
  { module: "payments", action: "method.update", description: "Update payment method" },
  { module: "payments", action: "payment.list", description: "List payments" },
  { module: "payments", action: "payment.read", description: "Read payment detail" },
  { module: "payments", action: "payment.create", description: "Create payment" },
  { module: "payments", action: "payment.register_admin", description: "Admin register payment" },
  { module: "payments", action: "payment.approve", description: "Approve payment" },
  { module: "payments", action: "payment.reject", description: "Reject payment" },
  { module: "payments", action: "payment.complete_data", description: "Complete pending payment data" },
  { module: "payments", action: "receipt.download", description: "Download receipt" },
  // Expenses & Suppliers (M05 - F06)
  { module: "expenses", action: "category.list", description: "List expense categories" },
  { module: "expenses", action: "category.create", description: "Create expense category" },
  { module: "expenses", action: "category.update", description: "Update expense category" },
  { module: "expenses", action: "category.delete", description: "Delete expense category" },
  { module: "expenses", action: "expense.list", description: "List expenses" },
  { module: "expenses", action: "expense.create", description: "Create expense" },
  { module: "expenses", action: "expense.update", description: "Update expense" },
  { module: "expenses", action: "expense.cancel", description: "Cancel expense" },
  { module: "expenses", action: "budget.list", description: "List budgets" },
  { module: "expenses", action: "budget.create", description: "Create budget" },
  { module: "expenses", action: "budget.update", description: "Update budget" },
  { module: "expenses", action: "supplier.list", description: "List suppliers" },
  { module: "expenses", action: "supplier.create", description: "Create supplier" },
  { module: "expenses", action: "supplier.update", description: "Update supplier" },
  { module: "expenses", action: "invoice.list", description: "List supplier invoices" },
  { module: "expenses", action: "invoice.create", description: "Create supplier invoice" },
  { module: "expenses", action: "invoice.pay", description: "Pay supplier invoice" },
  // Staff & Payroll (M04 - F07)
  { module: "staff", action: "staff.list", description: "List staff members" },
  { module: "staff", action: "staff.create", description: "Create staff member" },
  { module: "staff", action: "staff.update", description: "Update staff member" },
  { module: "staff", action: "staff.deactivate", description: "Deactivate staff member" },
  { module: "staff", action: "contract.list", description: "List staff contracts" },
  { module: "staff", action: "contract.generate", description: "Generate staff contract PDF" },
  { module: "staff", action: "template.list", description: "List contract templates" },
  { module: "staff", action: "template.create", description: "Create contract template" },
  { module: "staff", action: "attendance.list", description: "List staff attendance" },
  { module: "staff", action: "attendance.create", description: "Record daily attendance" },
  { module: "staff", action: "attendance.update", description: "Update attendance record" },
  { module: "staff", action: "advance.list", description: "List staff advances" },
  { module: "staff", action: "advance.create", description: "Create staff advance" },
  { module: "staff", action: "advance.approve", description: "Approve staff advance" },
  { module: "payroll", action: "period.list", description: "List payroll periods" },
  { module: "payroll", action: "period.create", description: "Create payroll period" },
  { module: "payroll", action: "period.close", description: "Close payroll period" },
  { module: "payroll", action: "period.pay", description: "Pay payroll period" },
  { module: "payroll", action: "item.list", description: "List payroll items" },
  { module: "payroll", action: "receipt.download", description: "Download payroll receipt" },
  // Bank Reconciliation (M08)
  { module: "bank", action: "account.list", description: "List bank accounts" },
  { module: "bank", action: "account.create", description: "Create bank account" },
  { module: "bank", action: "account.update", description: "Update bank account" },
  { module: "bank", action: "account.delete", description: "Delete bank account" },
  { module: "bank", action: "parser.list", description: "List bank parsers" },
  { module: "bank", action: "parser.create", description: "Create bank parser" },
  { module: "bank", action: "parser.update", description: "Update bank parser" },
  { module: "bank", action: "import.list", description: "List bank imports" },
  { module: "bank", action: "import.create", description: "Create bank import" },
  { module: "bank", action: "import.read", description: "Read bank import" },
  { module: "bank", action: "movement.list", description: "List bank movements" },
  { module: "bank", action: "reconciliation.run", description: "Run bank reconciliation" },
  { module: "bank", action: "match.list", description: "List reconciliation matches" },
  { module: "bank", action: "match.create", description: "Create reconciliation match" },
  { module: "bank", action: "match.approve", description: "Approve reconciliation match" },
  { module: "bank", action: "match.reject", description: "Reject reconciliation match" },
  { module: "bank", action: "issue.list", description: "List reconciliation issues" },
  { module: "bank", action: "issue.resolve", description: "Resolve reconciliation issue" },
  // Community - Minutes, Incidents & Complaints (M09)
  { module: "minutes", action: "minute.list", description: "List minutes" },
  { module: "minutes", action: "minute.read", description: "Read minute detail" },
  { module: "minutes", action: "minute.create", description: "Create minute" },
  { module: "minutes", action: "minute.update", description: "Update minute" },
  { module: "minutes", action: "minute.issue", description: "Issue minute" },
  { module: "minutes", action: "minute.notify", description: "Notify minute" },
  { module: "minutes", action: "minute.close", description: "Close minute" },
  { module: "incidents", action: "incident.list", description: "List incidents" },
  { module: "incidents", action: "incident.read", description: "Read incident detail" },
  { module: "incidents", action: "incident.create", description: "Create incident" },
  { module: "incidents", action: "incident.update", description: "Update incident" },
  { module: "incidents", action: "incident.assign", description: "Assign incident" },
  { module: "incidents", action: "incident.resolve", description: "Resolve incident" },
  { module: "incidents", action: "incident.close", description: "Close incident" },
  { module: "complaints", action: "complaint.list", description: "List complaints" },
  { module: "complaints", action: "complaint.read", description: "Read complaint detail" },
  { module: "complaints", action: "complaint.create", description: "Create complaint" },
  { module: "complaints", action: "complaint.update", description: "Update complaint" },
  { module: "complaints", action: "complaint.respond", description: "Respond to complaint" },
  { module: "complaints", action: "complaint.close", description: "Close complaint" },
  // Reports (M11)
  { module: "reports", action: "statement.read", description: "Read statement report" },
  { module: "reports", action: "morosity.read", description: "Read morosity report" },
  { module: "reports", action: "income_expenses.read", description: "Read income/expenses report" },
  { module: "reports", action: "budget.read", description: "Read budget report" },
  { module: "reports", action: "reconciliation.read", description: "Read reconciliation report" },
  { module: "reports", action: "payables.read", description: "Read payables report" },
  { module: "reports", action: "pending_data.read", description: "Read pending data report" },
  { module: "reports", action: "export.create", description: "Create report export" },
  { module: "reports", action: "export.read", description: "Read report export" },
  // Audit (M12)
  { module: "audit", action: "log.list", description: "List audit logs" },
  { module: "audit", action: "log.read", description: "Read audit log detail" },
];

export const SYSTEM_ROLES = [
  { code: "super_admin", name: "Super Administrador", description: "Acceso global al SaaS", isSystem: true },
  { code: "tenant_admin", name: "Admin de Tenant", description: "Dueño de administradora", isSystem: true },
  { code: "condo_admin", name: "Admin de Condominio", description: "Administrador de residencia", isSystem: true },
  { code: "board_member", name: "Junta de Condominio", description: "Miembro de junta", isSystem: true },
  { code: "resident", name: "Residente / Propietario", description: "Habitante de unidad", isSystem: true },
  { code: "accountant", name: "Contador / Auditor", description: "Auditor financiero", isSystem: true },
  { code: "staff", name: "Personal", description: "Trabajador", isSystem: true },
];

export async function ensureAuthDatabaseExists(config: {
  host: string;
  port: number;
  database: string;
  username: string;
  password?: string;
}): Promise<void> {
  // First connect to 'postgres' database to create target database if it doesn't exist
  const adminUrl = `postgresql://${encodeURIComponent(config.username)}:${encodeURIComponent(config.password || "")}@${config.host}:${config.port}/postgres`;
  const adminClient = postgres(adminUrl, { max: 1 });
  try {
    const existing = await adminClient`
      SELECT 1 FROM pg_database WHERE datname = ${config.database}
    `;
    if (existing.length === 0) {
      await adminClient.unsafe(`CREATE DATABASE "${config.database.replace(/"/g, '""')}"`);
    }
  } catch {
    // Ignore if user lacks CREATEDB or database already exists
  } finally {
    await adminClient.end();
  }

  // Now connect to target database and initialize central 'auth' schema, tables, and system roles/permissions
  const authUrl = `postgresql://${encodeURIComponent(config.username)}:${encodeURIComponent(config.password || "")}@${config.host}:${config.port}/${config.database}`;
  const authClient = postgres(authUrl, {
    max: 1,
    connection: { search_path: "auth,public" },
  });
  try {
    await authClient.unsafe(AUTH_INIT_SQL);
    const authDb = drizzle(authClient, { schema });
    await seedTenantRolesAndPermissions(authDb);
  } finally {
    await authClient.end();
  }
}

export function resolveMigrationsDir(): string {
  const candidates = [
    path.resolve(__dirname, "../migrations"),
    path.resolve(__dirname, "../../migrations"),
    path.resolve(process.cwd(), "packages/database/migrations"),
    path.resolve(process.cwd(), "../../packages/database/migrations"),
    path.resolve(process.cwd(), "migrations"),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, "meta", "_journal.json"))) {
      return dir;
    }
  }
  throw new Error(`Could not locate Drizzle migrations directory. Checked: ${candidates.join(", ")}`);
}

function isAuthOnlyStatement(stmt: string): boolean {
  if (/^CREATE\s+SCHEMA\s+(?:IF\s+NOT\s+EXISTS\s+)?"?auth"?/i.test(stmt)) {
    return true;
  }
  const authTablesPattern = AUTH_ONLY_TABLES.join("|");
  // Skip CREATE TABLE IF NOT EXISTS ["auth".]"<auth_table>"
  const createTableRe = new RegExp(
    `^CREATE\\s+TABLE\\s+(?:IF\\s+NOT\\s+EXISTS\\s+)?(?:"?auth"?\\.)?"?(${authTablesPattern})"?\\s*\\(`,
    "i"
  );
  if (createTableRe.test(stmt)) return true;

  // Skip ALTER TABLE ["auth".]"<auth_table>" ... (including DO $$ BEGIN ALTER TABLE "<auth_table>" ...)
  const alterTableRe = new RegExp(
    `ALTER\\s+TABLE\\s+(?:"?auth"?\\.)?"?(${authTablesPattern})"?\\s+`,
    "i"
  );
  if (alterTableRe.test(stmt)) return true;

  // Skip CREATE [UNIQUE] INDEX ... ON ["auth".]"<auth_table>"
  const createIndexRe = new RegExp(
    `CREATE\\s+(?:UNIQUE\\s+)?INDEX\\s+(?:IF\\s+NOT\\s+EXISTS\\s+)?[^\\s]+\\s+ON\\s+(?:"?auth"?\\.)?"?(${authTablesPattern})"?\\s`,
    "i"
  );
  if (createIndexRe.test(stmt)) return true;

  return false;
}

export async function runTenantSchemaMigrations(
  queryClient: postgres.Sql,
  schemaName: string
): Promise<string[]> {
  const safeSchema = schemaName.replace(/[^a-zA-Z0-9_]/g, "");
  if (safeSchema === "auth") {
    throw new Error("runTenantSchemaMigrations cannot be executed on the central 'auth' schema.");
  }

  const migrationsDir = resolveMigrationsDir();
  const journalPath = path.join(migrationsDir, "meta", "_journal.json");
  const journal = JSON.parse(fs.readFileSync(journalPath, "utf-8"));
  const executedMigrations: string[] = [];

  await queryClient.begin(async (sqlTx) => {
    await sqlTx.unsafe(`CREATE SCHEMA IF NOT EXISTS "${safeSchema}";`);
    await sqlTx.unsafe(`SET LOCAL search_path TO "${safeSchema}", auth, public;`);

    // Ensure auth-only tables do NOT exist inside the tenant schema
    for (const authTbl of AUTH_ONLY_TABLES) {
      await sqlTx.unsafe(`DROP TABLE IF EXISTS "${safeSchema}"."${authTbl}" CASCADE;`);
    }

    for (const entry of journal.entries) {
      const fileName = `${entry.tag}.sql`;
      const filePath = path.join(migrationsDir, fileName);
      if (!fs.existsSync(filePath)) continue;

      let rawSql = fs.readFileSync(filePath, "utf-8");

      // Point foreign keys referencing central auth/identity tables to the "auth" schema
      for (const authTbl of AUTH_ONLY_TABLES) {
        const refRe = new RegExp(`REFERENCES\\s+"public"\\."${authTbl}"`, "gi");
        rawSql = rawSql.replace(refRe, `REFERENCES "auth"."${authTbl}"`);
      }

      // Point all remaining foreign keys (business tables) to the tenant's own schema
      rawSql = rawSql.replace(/REFERENCES\s+"public"\./gi, `REFERENCES "${safeSchema}".`);

      // Make ADD COLUMN idempotent
      rawSql = rawSql.replace(/ADD COLUMN\s+(?!IF NOT EXISTS)/gi, "ADD COLUMN IF NOT EXISTS ");

      const statements = rawSql
        .split("--> statement-breakpoint")
        .map((s) => s.trim())
        .filter((s) => s.length > 0);

      for (const stmt of statements) {
        if (isAuthOnlyStatement(stmt)) {
          continue;
        }
        await sqlTx.unsafe(stmt);
      }

      executedMigrations.push(entry.tag);
    }
  });

  return executedMigrations;
}

export async function seedTenantRolesAndPermissions(db: Database): Promise<void> {
  // 1. Insert Permissions into auth.permissions
  const existingPerms = await db.select().from(schema.permissions);
  const existingPermSet = new Set(existingPerms.map((p) => `${p.module}:${p.action}`));

  const toInsertPerms = SYSTEM_PERMISSIONS.filter(
    (p) => !existingPermSet.has(`${p.module}:${p.action}`)
  );
  if (toInsertPerms.length > 0) {
    await db.insert(schema.permissions).values(toInsertPerms).onConflictDoNothing();
  }

  // 2. Insert System Roles into auth.roles
  const existingRoles = await db.select().from(schema.roles);
  const existingRoleCodes = new Set(existingRoles.map((r) => r.code));
  const toInsertRoles = SYSTEM_ROLES.filter((r) => !existingRoleCodes.has(r.code));
  if (toInsertRoles.length > 0) {
    await db.insert(schema.roles).values(toInsertRoles).onConflictDoNothing();
  }

  // 3. Assign Permissions to Roles in auth.role_permissions
  const allPermissions = await db.select().from(schema.permissions);
  const allRoles = await db.select().from(schema.roles);

  const superAdminRole = allRoles.find((r) => r.code === "super_admin");
  const tenantAdminRole = allRoles.find((r) => r.code === "tenant_admin");
  const condoAdminRole = allRoles.find((r) => r.code === "condo_admin");
  const residentRole = allRoles.find((r) => r.code === "resident");
  const boardMemberRole = allRoles.find((r) => r.code === "board_member");
  const accountantRole = allRoles.find((r) => r.code === "accountant");
  const staffRole = allRoles.find((r) => r.code === "staff");

  const rolePermValues: { roleId: string; permissionId: string }[] = [];

  for (const perm of allPermissions) {
    if (superAdminRole) {
      rolePermValues.push({ roleId: superAdminRole.id, permissionId: perm.id });
    }
    if (tenantAdminRole) {
      if (
        perm.module === "condominiums" ||
        perm.module === "properties" ||
        perm.module === "residents" ||
        perm.module === "billing" ||
        perm.module === "payments" ||
        perm.module === "expenses" ||
        perm.module === "staff" ||
        perm.module === "payroll" ||
        perm.module === "bank" ||
        perm.module === "minutes" ||
        perm.module === "incidents" ||
        perm.module === "complaints" ||
        perm.module === "reports" ||
        perm.module === "audit" ||
        (perm.module === "identity" && !perm.action.startsWith("tenant."))
      ) {
        rolePermValues.push({ roleId: tenantAdminRole.id, permissionId: perm.id });
      }
    }
    if (condoAdminRole) {
      if (
        perm.module === "condominiums" ||
        perm.module === "properties" ||
        perm.module === "residents" ||
        perm.module === "billing" ||
        perm.module === "payments" ||
        perm.module === "expenses" ||
        perm.module === "staff" ||
        perm.module === "payroll" ||
        perm.module === "bank" ||
        perm.module === "minutes" ||
        perm.module === "incidents" ||
        perm.module === "complaints" ||
        perm.module === "reports" ||
        perm.module === "audit" ||
        (perm.module === "identity" && ["user.list", "user.create", "role.list"].includes(perm.action))
      ) {
        rolePermValues.push({ roleId: condoAdminRole.id, permissionId: perm.id });
      }
    }
    if (residentRole) {
      if (
        (perm.module === "residents" && ["link.create", "properties.list"].includes(perm.action)) ||
        (perm.module === "condominiums" && perm.action === "read") ||
        (perm.module === "billing" && perm.action === "statement.read") ||
        (perm.module === "payments" &&
          ["payment.create", "receipt.download", "method.list", "payment.read"].includes(perm.action)) ||
        (perm.module === "minutes" && ["minute.list", "minute.read"].includes(perm.action)) ||
        (perm.module === "incidents" && ["incident.list", "incident.read", "incident.create"].includes(perm.action)) ||
        (perm.module === "complaints" && ["complaint.list", "complaint.read", "complaint.create"].includes(perm.action)) ||
        (perm.module === "reports" && ["statement.read", "export.read"].includes(perm.action))
      ) {
        rolePermValues.push({ roleId: residentRole.id, permissionId: perm.id });
      }
    }
    if (boardMemberRole) {
      if (
        (perm.module === "billing" && ["fee.list", "statement.read", "morosity.read"].includes(perm.action)) ||
        (perm.module === "properties" && ["person.list", "ownership.list"].includes(perm.action)) ||
        (perm.module === "condominiums" && perm.action === "read") ||
        (perm.module === "payments" && ["payment.list", "payment.read", "receipt.download"].includes(perm.action)) ||
        (perm.module === "expenses" &&
          ["expense.list", "budget.list", "supplier.list", "invoice.list"].includes(perm.action)) ||
        (perm.module === "staff" && ["staff.list", "contract.list", "attendance.list"].includes(perm.action)) ||
        (perm.module === "payroll" && ["period.list", "item.list"].includes(perm.action)) ||
        perm.module === "minutes" ||
        perm.module === "incidents" ||
        perm.module === "complaints" ||
        perm.module === "reports"
      ) {
        rolePermValues.push({ roleId: boardMemberRole.id, permissionId: perm.id });
      }
    }
    if (accountantRole) {
      if (
        perm.module === "payroll" ||
        perm.module === "expenses" ||
        perm.module === "billing" ||
        perm.module === "bank" ||
        perm.module === "reports" ||
        perm.module === "audit"
      ) {
        rolePermValues.push({ roleId: accountantRole.id, permissionId: perm.id });
      }
    }
    if (staffRole) {
      if (perm.module === "payroll" && perm.action === "receipt.download") {
        rolePermValues.push({ roleId: staffRole.id, permissionId: perm.id });
      }
    }
  }

  if (rolePermValues.length > 0) {
    await db.insert(schema.rolePermissions).values(rolePermValues).onConflictDoNothing();
  }
}
