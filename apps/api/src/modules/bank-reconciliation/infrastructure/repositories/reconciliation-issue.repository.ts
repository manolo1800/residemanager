import { Injectable } from "@nestjs/common";
import { DatabaseService } from "../../../../common/database/database.service";
import {
  reconciliationIssues,
  bankImports,
  bankMovements,
  payments,
  users,
} from "@sgc/database";
import { and, eq, desc } from "drizzle-orm";

@Injectable()
export class ReconciliationIssueRepository {
  constructor(private readonly dbService: DatabaseService) {}

  async create(data: typeof reconciliationIssues.$inferInsert) {
    const [created] = await this.dbService.db
      .insert(reconciliationIssues)
      .values(data)
      .returning();
    return created;
  }

  async findById(id: string, tenantId: string) {
    const [issue] = await this.dbService.db
      .select()
      .from(reconciliationIssues)
      .where(
        and(
          eq(reconciliationIssues.id, id),
          eq(reconciliationIssues.tenantId, tenantId)
        )
      );
    return issue || null;
  }

  async list(
    condominiumId: string,
    tenantId: string,
    filters?: {
      resolved?: boolean;
      importId?: string;
      issueType?: string;
    }
  ) {
    const conditions = [
      eq(reconciliationIssues.condominiumId, condominiumId),
      eq(reconciliationIssues.tenantId, tenantId),
    ];

    if (filters?.resolved !== undefined) {
      conditions.push(eq(reconciliationIssues.resolved, filters.resolved));
    }
    if (filters?.importId) {
      conditions.push(eq(reconciliationIssues.importId, filters.importId));
    }
    if (filters?.issueType) {
      conditions.push(eq(reconciliationIssues.issueType, filters.issueType));
    }

    return this.dbService.db
      .select({
        id: reconciliationIssues.id,
        tenantId: reconciliationIssues.tenantId,
        condominiumId: reconciliationIssues.condominiumId,
        importId: reconciliationIssues.importId,
        filename: bankImports.filename,
        bankMovementId: reconciliationIssues.bankMovementId,
        movementReference: bankMovements.reference,
        movementAmount: bankMovements.amount,
        movementDate: bankMovements.movementDate,
        movementDescription: bankMovements.description,
        paymentId: reconciliationIssues.paymentId,
        paymentReference: payments.referenceNumber,
        paymentAmount: payments.amount,
        issueType: reconciliationIssues.issueType,
        details: reconciliationIssues.details,
        resolved: reconciliationIssues.resolved,
        resolvedBy: reconciliationIssues.resolvedBy,
        resolverName: users.fullName,
        resolvedAt: reconciliationIssues.resolvedAt,
        resolutionNotes: reconciliationIssues.resolutionNotes,
        createdAt: reconciliationIssues.createdAt,
      })
      .from(reconciliationIssues)
      .leftJoin(bankImports, eq(reconciliationIssues.importId, bankImports.id))
      .leftJoin(bankMovements, eq(reconciliationIssues.bankMovementId, bankMovements.id))
      .leftJoin(payments, eq(reconciliationIssues.paymentId, payments.id))
      .leftJoin(users, eq(reconciliationIssues.resolvedBy, users.id))
      .where(and(...conditions))
      .orderBy(desc(reconciliationIssues.createdAt));
  }

  async resolve(id: string, tenantId: string, resolvedBy: string, resolutionNotes?: string | null) {
    const [updated] = await this.dbService.db
      .update(reconciliationIssues)
      .set({
        resolved: true,
        resolvedBy,
        resolvedAt: new Date(),
        resolutionNotes,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(reconciliationIssues.id, id),
          eq(reconciliationIssues.tenantId, tenantId)
        )
      )
      .returning();
    return updated || null;
  }
}
