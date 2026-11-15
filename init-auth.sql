CREATE SCHEMA IF NOT EXISTS auth;

-- Function for updated_at trigger
CREATE OR REPLACE FUNCTION auth.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Central Tenants Table (Pool Configuration + SGC Tenant Metadata)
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

-- Usuarios Globales Table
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

-- Users Table (Central Auth Users)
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

-- Usuarios Tenants Link Table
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

-- Permissions Table
CREATE TABLE IF NOT EXISTS auth.permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    module TEXT NOT NULL,
    action TEXT NOT NULL,
    description TEXT,
    CONSTRAINT uq_auth_permissions_module_action UNIQUE(module, action)
);

-- Roles Table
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

-- Role Permissions Table
CREATE TABLE IF NOT EXISTS auth.role_permissions (
    role_id UUID NOT NULL REFERENCES auth.roles(id) ON DELETE CASCADE,
    permission_id UUID NOT NULL REFERENCES auth.permissions(id) ON DELETE CASCADE,
    CONSTRAINT auth_role_permissions_pk PRIMARY KEY(role_id, permission_id)
);

-- User Tenant Roles Table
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

-- Audit Logins Table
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

-- Tenant Migrations Table
CREATE TABLE IF NOT EXISTS auth.tenant_migrations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_tenant UUID NOT NULL REFERENCES auth.tenants(id) ON DELETE CASCADE,
    migration_name VARCHAR(255) NOT NULL,
    ejecutado_en TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

-- Tenant Config History Table
CREATE TABLE IF NOT EXISTS auth.tenant_config_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_tenant UUID NOT NULL REFERENCES auth.tenants(id) ON DELETE CASCADE,
    config_anterior JSONB NOT NULL,
    config_nueva JSONB NOT NULL,
    cambiado_por UUID,
    cambiado_en TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

-- Sessions Table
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

-- Password Reset Tokens Table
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
