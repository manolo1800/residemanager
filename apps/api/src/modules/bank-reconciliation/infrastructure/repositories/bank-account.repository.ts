import { Injectable } from "@nestjs/common";
import { DatabaseService } from "../../../../common/database/database.service";
import { bankAccounts } from "@sgc/database";
import { and, eq, isNull, desc } from "drizzle-orm";

@Injectable()
export class BankAccountRepository {
  constructor(private readonly dbService: DatabaseService) {}

  async create(data: typeof bankAccounts.$inferInsert) {
    const [created] = await this.dbService.db
      .insert(bankAccounts)
      .values(data)
      .returning();
    return created;
  }

  async findById(id: string, tenantId: string) {
    const [account] = await this.dbService.db
      .select()
      .from(bankAccounts)
      .where(
        and(
          eq(bankAccounts.id, id),
          eq(bankAccounts.tenantId, tenantId),
          isNull(bankAccounts.deletedAt)
        )
      );
    return account || null;
  }

  async listByCondominium(condominiumId: string, tenantId: string) {
    return this.dbService.db
      .select()
      .from(bankAccounts)
      .where(
        and(
          eq(bankAccounts.condominiumId, condominiumId),
          eq(bankAccounts.tenantId, tenantId),
          isNull(bankAccounts.deletedAt)
        )
      )
      .orderBy(desc(bankAccounts.createdAt));
  }

  async update(id: string, tenantId: string, data: Partial<typeof bankAccounts.$inferInsert>) {
    const [updated] = await this.dbService.db
      .update(bankAccounts)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(bankAccounts.id, id),
          eq(bankAccounts.tenantId, tenantId),
          isNull(bankAccounts.deletedAt)
        )
      )
      .returning();
    return updated || null;
  }

  async softDelete(id: string, tenantId: string) {
    const [deleted] = await this.dbService.db
      .update(bankAccounts)
      .set({ deletedAt: new Date() })
      .where(and(eq(bankAccounts.id, id), eq(bankAccounts.tenantId, tenantId)))
      .returning();
    return deleted || null;
  }
}
