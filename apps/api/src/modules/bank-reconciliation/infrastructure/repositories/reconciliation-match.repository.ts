import { Injectable } from "@nestjs/common";
import { DatabaseService } from "../../../../common/database/database.service";
import {
  reconciliationMatches,
  bankMovements,
  bankAccounts,
  payments,
  expenses,
  users,
  units,
} from "@sgc/database";
import { and, eq, desc } from "drizzle-orm";

@Injectable()
export class ReconciliationMatchRepository {
  constructor(private readonly dbService: DatabaseService) {}

  async create(data: typeof reconciliationMatches.$inferInsert) {
    const [created] = await this.dbService.db
      .insert(reconciliationMatches)
      .values(data)
      .returning();
    return created;
  }

  async findById(id: string, tenantId: string) {
    const [match] = await this.dbService.db
      .select()
      .from(reconciliationMatches)
      .where(
        and(
          eq(reconciliationMatches.id, id),
          eq(reconciliationMatches.tenantId, tenantId)
        )
      );
    return match || null;
  }

  async list(
    condominiumId: string,
    tenantId: string,
    filters?: {
      status?: "suggested" | "approved" | "rejected";
      matchType?: "auto" | "manual";
      bankMovementId?: string;
    }
  ) {
    const conditions = [
      eq(reconciliationMatches.condominiumId, condominiumId),
      eq(reconciliationMatches.tenantId, tenantId),
    ];

    if (filters?.status) {
      conditions.push(eq(reconciliationMatches.status, filters.status));
    }
    if (filters?.matchType) {
      conditions.push(eq(reconciliationMatches.matchType, filters.matchType));
    }
    if (filters?.bankMovementId) {
      conditions.push(eq(reconciliationMatches.bankMovementId, filters.bankMovementId));
    }

    return this.dbService.db
      .select({
        id: reconciliationMatches.id,
        tenantId: reconciliationMatches.tenantId,
        condominiumId: reconciliationMatches.condominiumId,
        bankMovementId: reconciliationMatches.bankMovementId,
        movementDate: bankMovements.movementDate,
        movementReference: bankMovements.reference,
        movementDescription: bankMovements.description,
        movementAmount: bankMovements.amount,
        movementDirection: bankMovements.direction,
        movementCategory: bankMovements.category,
        bankAccountId: bankMovements.bankAccountId,
        bankName: bankAccounts.bankName,
        accountNumber: bankAccounts.accountNumber,
        currency: bankAccounts.currency,
        paymentId: reconciliationMatches.paymentId,
        paymentAmount: payments.amount,
        paymentReference: payments.referenceNumber,
        paymentDate: payments.paymentDate,
        paymentStatus: payments.status,
        unitId: payments.unitId,
        unitCode: units.code,
        expenseId: reconciliationMatches.expenseId,
        expenseConcept: expenses.concept,
        expenseAmount: expenses.amount,
        matchType: reconciliationMatches.matchType,
        confidenceScore: reconciliationMatches.confidenceScore,
        status: reconciliationMatches.status,
        reviewedBy: reconciliationMatches.reviewedBy,
        reviewerName: users.fullName,
        reviewedAt: reconciliationMatches.reviewedAt,
        notes: reconciliationMatches.notes,
        createdAt: reconciliationMatches.createdAt,
      })
      .from(reconciliationMatches)
      .leftJoin(bankMovements, eq(reconciliationMatches.bankMovementId, bankMovements.id))
      .leftJoin(bankAccounts, eq(bankMovements.bankAccountId, bankAccounts.id))
      .leftJoin(payments, eq(reconciliationMatches.paymentId, payments.id))
      .leftJoin(units, eq(payments.unitId, units.id))
      .leftJoin(expenses, eq(reconciliationMatches.expenseId, expenses.id))
      .leftJoin(users, eq(reconciliationMatches.reviewedBy, users.id))
      .where(and(...conditions))
      .orderBy(desc(reconciliationMatches.confidenceScore), desc(reconciliationMatches.createdAt));
  }

  async updateStatus(
    id: string,
    tenantId: string,
    status: "approved" | "rejected",
    reviewedBy: string,
    notes?: string | null
  ) {
    const [updated] = await this.dbService.db
      .update(reconciliationMatches)
      .set({
        status,
        reviewedBy,
        reviewedAt: new Date(),
        notes: notes !== undefined ? notes : undefined,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(reconciliationMatches.id, id),
          eq(reconciliationMatches.tenantId, tenantId)
        )
      )
      .returning();
    return updated || null;
  }
}
