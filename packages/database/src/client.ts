import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema/index";
import { sql } from "drizzle-orm";

export interface CreateDatabaseClientOptions {
  schemaName?: string;
  maxPoolSize?: number;
}

export function createDatabaseClient(
  connectionString: string,
  options?: CreateDatabaseClientOptions
) {
  const max = options?.maxPoolSize || 10;
  const pgOptions: postgres.Options<{}> = {
    max,
    idle_timeout: 30,
  };

  if (options?.schemaName) {
    const safeSchema = options.schemaName.replace(/[^a-zA-Z0-9_]/g, "");
    pgOptions.connection = {
      search_path:
        safeSchema === "auth" ? "auth,public" : `${safeSchema},auth,public`,
    };
  }

  const queryClient = postgres(connectionString, pgOptions);
  const db = drizzle(queryClient, { schema });
  return { db, queryClient };
}

export type Database = ReturnType<typeof createDatabaseClient>["db"];

/**
 * Sets session configuration variables for PostgreSQL RLS policies and tenant schema search_path in a transaction.
 */
export async function setTenantSessionContext(
  tx: any,
  context: { tenantId: string; condominiumId?: string; schemaName?: string }
) {
  if (context.schemaName) {
    const safeSchema = context.schemaName.replace(/[^a-zA-Z0-9_]/g, "");
    await tx.execute(sql.raw(`SET LOCAL search_path TO "${safeSchema}", auth, public;`));
  }
  await tx.execute(
    sql.raw(`SET LOCAL app.tenant_id = '${context.tenantId.replace(/'/g, "''")}';`)
  );
  if (context.condominiumId) {
    await tx.execute(
      sql.raw(
        `SET LOCAL app.condominium_id = '${context.condominiumId.replace(/'/g, "''")}';`
      )
    );
  }
}
