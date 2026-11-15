import { Injectable } from "@nestjs/common";
import { DatabaseService } from "../../../../common/database/database.service";
import { incidents, users, staff, persons, suppliers } from "@sgc/database";
import { and, eq, isNull, desc } from "drizzle-orm";

@Injectable()
export class IncidentRepository {
  constructor(private readonly dbService: DatabaseService) {}

  async create(data: typeof incidents.$inferInsert) {
    const [created] = await this.dbService.db
      .insert(incidents)
      .values(data)
      .returning();
    return created;
  }

  async findById(id: string, tenantId?: string) {
    const conditions = [eq(incidents.id, id), isNull(incidents.deletedAt)];
    if (tenantId) {
      conditions.push(eq(incidents.tenantId, tenantId));
    }

    const [record] = await this.dbService.db
      .select({
        id: incidents.id,
        tenantId: incidents.tenantId,
        condominiumId: incidents.condominiumId,
        reporterUserId: incidents.reporterUserId,
        reporterName: users.fullName,
        area: incidents.area,
        title: incidents.title,
        description: incidents.description,
        attachments: incidents.attachments,
        priority: incidents.priority,
        status: incidents.status,
        assignedStaffId: incidents.assignedStaffId,
        assignedStaffName: persons.fullName,
        supplierId: incidents.supplierId,
        supplierName: suppliers.name,
        resolutionNotes: incidents.resolutionNotes,
        resolvedAt: incidents.resolvedAt,
        resolvedBy: incidents.resolvedBy,
        closedAt: incidents.closedAt,
        createdAt: incidents.createdAt,
        updatedAt: incidents.updatedAt,
      })
      .from(incidents)
      .leftJoin(users, eq(incidents.reporterUserId, users.id))
      .leftJoin(staff, eq(incidents.assignedStaffId, staff.id))
      .leftJoin(persons, eq(staff.personId, persons.id))
      .leftJoin(suppliers, eq(incidents.supplierId, suppliers.id))
      .where(and(...conditions));

    return record || null;
  }

  async listByCondominium(condominiumId: string, tenantId?: string, filters?: {
    status?: string;
    priority?: string;
    area?: string;
  }) {
    const conditions = [
      eq(incidents.condominiumId, condominiumId),
      isNull(incidents.deletedAt),
    ];

    if (tenantId) {
      conditions.push(eq(incidents.tenantId, tenantId));
    }

    if (filters?.status) {
      conditions.push(eq(incidents.status, filters.status));
    }

    if (filters?.priority) {
      conditions.push(eq(incidents.priority, filters.priority));
    }

    if (filters?.area) {
      conditions.push(eq(incidents.area, filters.area));
    }

    return this.dbService.db
      .select({
        id: incidents.id,
        tenantId: incidents.tenantId,
        condominiumId: incidents.condominiumId,
        reporterUserId: incidents.reporterUserId,
        reporterName: users.fullName,
        area: incidents.area,
        title: incidents.title,
        description: incidents.description,
        attachments: incidents.attachments,
        priority: incidents.priority,
        status: incidents.status,
        assignedStaffId: incidents.assignedStaffId,
        assignedStaffName: persons.fullName,
        supplierId: incidents.supplierId,
        supplierName: suppliers.name,
        resolutionNotes: incidents.resolutionNotes,
        resolvedAt: incidents.resolvedAt,
        resolvedBy: incidents.resolvedBy,
        closedAt: incidents.closedAt,
        createdAt: incidents.createdAt,
        updatedAt: incidents.updatedAt,
      })
      .from(incidents)
      .leftJoin(users, eq(incidents.reporterUserId, users.id))
      .leftJoin(staff, eq(incidents.assignedStaffId, staff.id))
      .leftJoin(persons, eq(staff.personId, persons.id))
      .leftJoin(suppliers, eq(incidents.supplierId, suppliers.id))
      .where(and(...conditions))
      .orderBy(desc(incidents.createdAt));
  }

  async update(id: string, tenantId: string, data: Partial<typeof incidents.$inferInsert>) {
    const [updated] = await this.dbService.db
      .update(incidents)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(incidents.id, id),
          eq(incidents.tenantId, tenantId),
          isNull(incidents.deletedAt)
        )
      )
      .returning();
    return updated || null;
  }

  async softDelete(id: string, tenantId: string) {
    const [deleted] = await this.dbService.db
      .update(incidents)
      .set({ deletedAt: new Date() })
      .where(
        and(
          eq(incidents.id, id),
          eq(incidents.tenantId, tenantId)
        )
      )
      .returning();
    return deleted || null;
  }
}
