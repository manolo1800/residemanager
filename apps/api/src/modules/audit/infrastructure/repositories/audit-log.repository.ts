import { Injectable } from "@nestjs/common";
import { DatabaseService } from "../../../../common/database/database.service";
import { auditLogs } from "@sgc/database";
import { and, desc, eq, gte, lte, sql } from "drizzle-orm";
import { AuditLogQuery } from "@sgc/contracts";

@Injectable()
export class AuditLogRepository {
  constructor(private readonly dbService: DatabaseService) {}

  /**
   * Insert a new audit log. Audit logs are append-only; update/delete are forbidden.
   */
  async create(data: typeof auditLogs.$inferInsert) {
    const [created] = await this.dbService.db
      .insert(auditLogs)
      .values(data)
      .returning();
    return created;
  }

  async findAll(tenantId: string, query: AuditLogQuery) {
    const conditions = [eq(auditLogs.tenantId, tenantId)];

    if (query.condominiumId) {
      conditions.push(eq(auditLogs.condominiumId, query.condominiumId));
    }
    if (query.entity) {
      conditions.push(eq(auditLogs.entity, query.entity));
    }
    if (query.entityId) {
      conditions.push(eq(auditLogs.entityId, query.entityId));
    }
    if (query.action) {
      conditions.push(eq(auditLogs.action, query.action));
    }
    if (query.userId) {
      conditions.push(eq(auditLogs.userId, query.userId));
    }
    if (query.from) {
      conditions.push(gte(auditLogs.createdAt, new Date(query.from)));
    }
    if (query.to) {
      conditions.push(lte(auditLogs.createdAt, new Date(query.to)));
    }

    const whereClause = and(...conditions);
    const limit = query.limit || 20;
    const page = query.page || 1;
    const offset = (page - 1) * limit;

    const [countResult] = await this.dbService.db
      .select({ count: sql<number>`count(*)::int` })
      .from(auditLogs)
      .where(whereClause);

    const total = countResult?.count || 0;

    const items = await this.dbService.db
      .select()
      .from(auditLogs)
      .where(whereClause)
      .orderBy(desc(auditLogs.createdAt))
      .limit(limit)
      .offset(offset);

    return {
      data: items,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  async findById(id: string, tenantId: string) {
    const [log] = await this.dbService.db
      .select()
      .from(auditLogs)
      .where(and(eq(auditLogs.id, id), eq(auditLogs.tenantId, tenantId)));

    return log || null;
  }

  async findByEntity(entity: string, entityId: string, tenantId: string) {
    return this.dbService.db
      .select()
      .from(auditLogs)
      .where(
        and(
          eq(auditLogs.tenantId, tenantId),
          eq(auditLogs.entity, entity),
          eq(auditLogs.entityId, entityId)
        )
      )
      .orderBy(desc(auditLogs.createdAt));
  }
}
