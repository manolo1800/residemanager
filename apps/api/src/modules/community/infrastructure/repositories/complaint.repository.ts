import { Injectable } from "@nestjs/common";
import { DatabaseService } from "../../../../common/database/database.service";
import { complaints, users, persons, units, ComplaintResponseItem } from "@sgc/database";
import { and, eq, isNull, desc } from "drizzle-orm";

@Injectable()
export class ComplaintRepository {
  constructor(private readonly dbService: DatabaseService) {}

  async create(data: typeof complaints.$inferInsert) {
    const [created] = await this.dbService.db
      .insert(complaints)
      .values(data)
      .returning();
    return created;
  }

  async findById(id: string, tenantId?: string) {
    const conditions = [eq(complaints.id, id), isNull(complaints.deletedAt)];
    if (tenantId) {
      conditions.push(eq(complaints.tenantId, tenantId));
    }

    const [record] = await this.dbService.db
      .select({
        id: complaints.id,
        tenantId: complaints.tenantId,
        condominiumId: complaints.condominiumId,
        reporterUserId: complaints.reporterUserId,
        reporterName: users.fullName,
        isAnonymous: complaints.isAnonymous,
        targetType: complaints.targetType,
        targetPersonId: complaints.targetPersonId,
        targetPersonName: persons.fullName,
        targetUnitId: complaints.targetUnitId,
        targetUnitCode: units.code,
        subject: complaints.subject,
        description: complaints.description,
        status: complaints.status,
        responses: complaints.responses,
        resolutionNotes: complaints.resolutionNotes,
        closedAt: complaints.closedAt,
        closedBy: complaints.closedBy,
        createdAt: complaints.createdAt,
        updatedAt: complaints.updatedAt,
      })
      .from(complaints)
      .leftJoin(users, eq(complaints.reporterUserId, users.id))
      .leftJoin(persons, eq(complaints.targetPersonId, persons.id))
      .leftJoin(units, eq(complaints.targetUnitId, units.id))
      .where(and(...conditions));

    if (!record) return null;

    // Respect anonymity if marked anonymous
    if (record.isAnonymous) {
      record.reporterUserId = null;
      record.reporterName = "Residente Anónimo (Identidad Protegida)";
    }

    return record;
  }

  async listByCondominium(condominiumId: string, tenantId?: string, filters?: {
    status?: string;
    targetType?: string;
  }) {
    const conditions = [
      eq(complaints.condominiumId, condominiumId),
      isNull(complaints.deletedAt),
    ];

    if (tenantId) {
      conditions.push(eq(complaints.tenantId, tenantId));
    }

    if (filters?.status) {
      conditions.push(eq(complaints.status, filters.status));
    }

    if (filters?.targetType) {
      conditions.push(eq(complaints.targetType, filters.targetType));
    }

    const records = await this.dbService.db
      .select({
        id: complaints.id,
        tenantId: complaints.tenantId,
        condominiumId: complaints.condominiumId,
        reporterUserId: complaints.reporterUserId,
        reporterName: users.fullName,
        isAnonymous: complaints.isAnonymous,
        targetType: complaints.targetType,
        targetPersonId: complaints.targetPersonId,
        targetPersonName: persons.fullName,
        targetUnitId: complaints.targetUnitId,
        targetUnitCode: units.code,
        subject: complaints.subject,
        description: complaints.description,
        status: complaints.status,
        responses: complaints.responses,
        resolutionNotes: complaints.resolutionNotes,
        closedAt: complaints.closedAt,
        closedBy: complaints.closedBy,
        createdAt: complaints.createdAt,
        updatedAt: complaints.updatedAt,
      })
      .from(complaints)
      .leftJoin(users, eq(complaints.reporterUserId, users.id))
      .leftJoin(persons, eq(complaints.targetPersonId, persons.id))
      .leftJoin(units, eq(complaints.targetUnitId, units.id))
      .where(and(...conditions))
      .orderBy(desc(complaints.createdAt));

    return records.map((r) => {
      if (r.isAnonymous) {
        return {
          ...r,
          reporterUserId: null,
          reporterName: "Residente Anónimo (Identidad Protegida)",
        };
      }
      return r;
    });
  }

  async update(id: string, tenantId: string, data: Partial<typeof complaints.$inferInsert>) {
    const [updated] = await this.dbService.db
      .update(complaints)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(complaints.id, id),
          eq(complaints.tenantId, tenantId),
          isNull(complaints.deletedAt)
        )
      )
      .returning();
    return updated || null;
  }

  async appendResponse(id: string, tenantId: string, responseItem: ComplaintResponseItem) {
    const existing = await this.findById(id, tenantId);
    if (!existing) return null;

    const currentResponses = (existing.responses as ComplaintResponseItem[]) || [];
    const updatedResponses = [...currentResponses, responseItem];

    const [updated] = await this.dbService.db
      .update(complaints)
      .set({
        responses: updatedResponses,
        status: existing.status === "open" ? "in_review" : existing.status,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(complaints.id, id),
          eq(complaints.tenantId, tenantId),
          isNull(complaints.deletedAt)
        )
      )
      .returning();

    return updated || null;
  }

  async softDelete(id: string, tenantId: string) {
    const [deleted] = await this.dbService.db
      .update(complaints)
      .set({ deletedAt: new Date() })
      .where(
        and(
          eq(complaints.id, id),
          eq(complaints.tenantId, tenantId)
        )
      )
      .returning();
    return deleted || null;
  }
}
