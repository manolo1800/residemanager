import { Injectable } from "@nestjs/common";
import { DatabaseService } from "../../../../common/database/database.service";
import { exportJobs, users } from "@sgc/database";
import { and, eq, desc } from "drizzle-orm";

@Injectable()
export class ExportJobRepository {
  constructor(private readonly dbService: DatabaseService) {}

  async create(data: typeof exportJobs.$inferInsert) {
    const [created] = await this.dbService.db
      .insert(exportJobs)
      .values(data)
      .returning();
    return created;
  }

  async findById(id: string, tenantId?: string) {
    const conditions = [eq(exportJobs.id, id)];
    if (tenantId) {
      conditions.push(eq(exportJobs.tenantId, tenantId));
    }

    const [record] = await this.dbService.db
      .select({
        id: exportJobs.id,
        tenantId: exportJobs.tenantId,
        condominiumId: exportJobs.condominiumId,
        userId: exportJobs.userId,
        userName: users.fullName,
        reportType: exportJobs.reportType,
        format: exportJobs.format,
        filters: exportJobs.filters,
        status: exportJobs.status,
        downloadUrl: exportJobs.downloadUrl,
        fileKey: exportJobs.fileKey,
        fileSize: exportJobs.fileSize,
        errorMessage: exportJobs.errorMessage,
        createdAt: exportJobs.createdAt,
        updatedAt: exportJobs.updatedAt,
        completedAt: exportJobs.completedAt,
      })
      .from(exportJobs)
      .leftJoin(users, eq(exportJobs.userId, users.id))
      .where(and(...conditions));

    return record || null;
  }

  async update(id: string, tenantId: string, data: Partial<typeof exportJobs.$inferInsert>) {
    const [updated] = await this.dbService.db
      .update(exportJobs)
      .set({ ...data, updatedAt: new Date() })
      .where(and(eq(exportJobs.id, id), eq(exportJobs.tenantId, tenantId)))
      .returning();
    return updated;
  }

  async list(condominiumId: string, tenantId: string, userId?: string) {
    const conditions = [
      eq(exportJobs.condominiumId, condominiumId),
      eq(exportJobs.tenantId, tenantId),
    ];

    if (userId) {
      conditions.push(eq(exportJobs.userId, userId));
    }

    return this.dbService.db
      .select({
        id: exportJobs.id,
        tenantId: exportJobs.tenantId,
        condominiumId: exportJobs.condominiumId,
        userId: exportJobs.userId,
        userName: users.fullName,
        reportType: exportJobs.reportType,
        format: exportJobs.format,
        filters: exportJobs.filters,
        status: exportJobs.status,
        downloadUrl: exportJobs.downloadUrl,
        fileKey: exportJobs.fileKey,
        fileSize: exportJobs.fileSize,
        errorMessage: exportJobs.errorMessage,
        createdAt: exportJobs.createdAt,
        updatedAt: exportJobs.updatedAt,
        completedAt: exportJobs.completedAt,
      })
      .from(exportJobs)
      .leftJoin(users, eq(exportJobs.userId, users.id))
      .where(and(...conditions))
      .orderBy(desc(exportJobs.createdAt))
      .limit(50);
  }
}
