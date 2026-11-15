import { Injectable } from "@nestjs/common";
import { DatabaseService } from "../../../../common/database/database.service";
import { minutes, units, persons, users } from "@sgc/database";
import { and, eq, isNull, desc, max, sql } from "drizzle-orm";

@Injectable()
export class MinuteRepository {
  constructor(private readonly dbService: DatabaseService) {}

  async getNextSequentialNumber(condominiumId: string): Promise<number> {
    const result = await this.dbService.db
      .select({
        maxSeq: max(minutes.sequentialNumber),
      })
      .from(minutes)
      .where(eq(minutes.condominiumId, condominiumId));

    const currentMax = result[0]?.maxSeq;
    return (currentMax ?? 0) + 1;
  }

  async create(data: typeof minutes.$inferInsert) {
    const [created] = await this.dbService.db
      .insert(minutes)
      .values(data)
      .returning();
    return created;
  }

  async findById(id: string, tenantId?: string) {
    const conditions = [eq(minutes.id, id), isNull(minutes.deletedAt)];
    if (tenantId) {
      conditions.push(eq(minutes.tenantId, tenantId));
    }

    const [record] = await this.dbService.db
      .select({
        id: minutes.id,
        tenantId: minutes.tenantId,
        condominiumId: minutes.condominiumId,
        sequentialNumber: minutes.sequentialNumber,
        unitId: minutes.unitId,
        unitCode: units.code,
        personId: minutes.personId,
        personName: persons.fullName,
        type: minutes.type,
        title: minutes.title,
        body: minutes.body,
        attachments: minutes.attachments,
        status: minutes.status,
        issuedAt: minutes.issuedAt,
        notifiedAt: minutes.notifiedAt,
        closedAt: minutes.closedAt,
        integrityHash: minutes.integrityHash,
        resolutionNotes: minutes.resolutionNotes,
        createdBy: minutes.createdBy,
        createdByName: users.fullName,
        createdAt: minutes.createdAt,
        updatedAt: minutes.updatedAt,
      })
      .from(minutes)
      .leftJoin(units, eq(minutes.unitId, units.id))
      .leftJoin(persons, eq(minutes.personId, persons.id))
      .leftJoin(users, eq(minutes.createdBy, users.id))
      .where(and(...conditions));

    return record || null;
  }

  async listByCondominium(condominiumId: string, tenantId?: string, filters?: {
    status?: string;
    type?: string;
    unitId?: string;
    personId?: string;
  }) {
    const conditions = [
      eq(minutes.condominiumId, condominiumId),
      isNull(minutes.deletedAt),
    ];

    if (tenantId) {
      conditions.push(eq(minutes.tenantId, tenantId));
    }

    if (filters?.status) {
      conditions.push(eq(minutes.status, filters.status));
    }

    if (filters?.type) {
      conditions.push(eq(minutes.type, filters.type));
    }

    if (filters?.unitId) {
      conditions.push(eq(minutes.unitId, filters.unitId));
    }

    if (filters?.personId) {
      conditions.push(eq(minutes.personId, filters.personId));
    }

    return this.dbService.db
      .select({
        id: minutes.id,
        tenantId: minutes.tenantId,
        condominiumId: minutes.condominiumId,
        sequentialNumber: minutes.sequentialNumber,
        unitId: minutes.unitId,
        unitCode: units.code,
        personId: minutes.personId,
        personName: persons.fullName,
        type: minutes.type,
        title: minutes.title,
        body: minutes.body,
        attachments: minutes.attachments,
        status: minutes.status,
        issuedAt: minutes.issuedAt,
        notifiedAt: minutes.notifiedAt,
        closedAt: minutes.closedAt,
        integrityHash: minutes.integrityHash,
        resolutionNotes: minutes.resolutionNotes,
        createdBy: minutes.createdBy,
        createdByName: users.fullName,
        createdAt: minutes.createdAt,
        updatedAt: minutes.updatedAt,
      })
      .from(minutes)
      .leftJoin(units, eq(minutes.unitId, units.id))
      .leftJoin(persons, eq(minutes.personId, persons.id))
      .leftJoin(users, eq(minutes.createdBy, users.id))
      .where(and(...conditions))
      .orderBy(desc(minutes.sequentialNumber));
  }

  async update(id: string, tenantId: string, data: Partial<typeof minutes.$inferInsert>) {
    const [updated] = await this.dbService.db
      .update(minutes)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(minutes.id, id),
          eq(minutes.tenantId, tenantId),
          isNull(minutes.deletedAt)
        )
      )
      .returning();
    return updated || null;
  }

  async softDelete(id: string, tenantId: string) {
    const [deleted] = await this.dbService.db
      .update(minutes)
      .set({ deletedAt: new Date() })
      .where(
        and(
          eq(minutes.id, id),
          eq(minutes.tenantId, tenantId)
        )
      )
      .returning();
    return deleted || null;
  }
}
