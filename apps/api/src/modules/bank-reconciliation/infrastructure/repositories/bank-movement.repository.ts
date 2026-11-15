import { Injectable } from "@nestjs/common";
import { DatabaseService } from "../../../../common/database/database.service";
import { bankMovements, bankAccounts } from "@sgc/database";
import { and, eq, desc, gte, lte, inArray } from "drizzle-orm";

@Injectable()
export class BankMovementRepository {
  constructor(private readonly dbService: DatabaseService) {}

  async createMany(items: (typeof bankMovements.$inferInsert)[]) {
    if (items.length === 0) return [];
    return this.dbService.db.insert(bankMovements).values(items).returning();
  }

  async findById(id: string, tenantId: string) {
    const [movement] = await this.dbService.db
      .select()
      .from(bankMovements)
      .where(and(eq(bankMovements.id, id), eq(bankMovements.tenantId, tenantId)));
    return movement || null;
  }

  async list(
    condominiumId: string,
    tenantId: string,
    filters?: {
      bankAccountId?: string;
      importId?: string;
      direction?: "credit" | "debit";
      category?: string;
      isMatched?: boolean;
      startDate?: string;
      endDate?: string;
    }
  ) {
    const conditions = [
      eq(bankMovements.condominiumId, condominiumId),
      eq(bankMovements.tenantId, tenantId),
    ];

    if (filters?.bankAccountId) {
      conditions.push(eq(bankMovements.bankAccountId, filters.bankAccountId));
    }
    if (filters?.importId) {
      conditions.push(eq(bankMovements.importId, filters.importId));
    }
    if (filters?.direction) {
      conditions.push(eq(bankMovements.direction, filters.direction));
    }
    if (filters?.category) {
      conditions.push(eq(bankMovements.category, filters.category as any));
    }
    if (filters?.isMatched !== undefined) {
      conditions.push(eq(bankMovements.isMatched, filters.isMatched));
    }
    if (filters?.startDate) {
      conditions.push(gte(bankMovements.movementDate, filters.startDate));
    }
    if (filters?.endDate) {
      conditions.push(lte(bankMovements.movementDate, filters.endDate));
    }

    return this.dbService.db
      .select({
        id: bankMovements.id,
        tenantId: bankMovements.tenantId,
        condominiumId: bankMovements.condominiumId,
        bankAccountId: bankMovements.bankAccountId,
        bankName: bankAccounts.bankName,
        accountNumber: bankAccounts.accountNumber,
        currency: bankAccounts.currency,
        importId: bankMovements.importId,
        movementDate: bankMovements.movementDate,
        reference: bankMovements.reference,
        description: bankMovements.description,
        amount: bankMovements.amount,
        balance: bankMovements.balance,
        direction: bankMovements.direction,
        category: bankMovements.category,
        isMatched: bankMovements.isMatched,
        createdAt: bankMovements.createdAt,
      })
      .from(bankMovements)
      .leftJoin(bankAccounts, eq(bankMovements.bankAccountId, bankAccounts.id))
      .where(and(...conditions))
      .orderBy(desc(bankMovements.movementDate), desc(bankMovements.createdAt));
  }

  async update(id: string, tenantId: string, data: Partial<typeof bankMovements.$inferInsert>) {
    const [updated] = await this.dbService.db
      .update(bankMovements)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(and(eq(bankMovements.id, id), eq(bankMovements.tenantId, tenantId)))
      .returning();
    return updated || null;
  }

  async markMatched(id: string, isMatched: boolean) {
    const [updated] = await this.dbService.db
      .update(bankMovements)
      .set({ isMatched, updatedAt: new Date() })
      .where(eq(bankMovements.id, id))
      .returning();
    return updated || null;
  }
}
