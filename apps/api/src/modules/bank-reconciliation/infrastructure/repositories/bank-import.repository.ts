import { Injectable } from "@nestjs/common";
import { DatabaseService } from "../../../../common/database/database.service";
import { bankImports, bankAccounts, users } from "@sgc/database";
import { and, eq, desc } from "drizzle-orm";

@Injectable()
export class BankImportRepository {
  constructor(private readonly dbService: DatabaseService) {}

  async create(data: typeof bankImports.$inferInsert) {
    const [created] = await this.dbService.db
      .insert(bankImports)
      .values(data)
      .returning();
    return created;
  }

  async findById(id: string, tenantId: string) {
    const [record] = await this.dbService.db
      .select({
        id: bankImports.id,
        tenantId: bankImports.tenantId,
        condominiumId: bankImports.condominiumId,
        bankAccountId: bankImports.bankAccountId,
        bankName: bankAccounts.bankName,
        accountNumber: bankAccounts.accountNumber,
        fileUrl: bankImports.fileUrl,
        filename: bankImports.filename,
        importedBy: bankImports.importedBy,
        importedByName: users.fullName,
        importedAt: bankImports.importedAt,
        totalMovements: bankImports.totalMovements,
        totalCredits: bankImports.totalCredits,
        totalDebits: bankImports.totalDebits,
        status: bankImports.status,
        errorMessage: bankImports.errorMessage,
        createdAt: bankImports.createdAt,
        updatedAt: bankImports.updatedAt,
      })
      .from(bankImports)
      .leftJoin(bankAccounts, eq(bankImports.bankAccountId, bankAccounts.id))
      .leftJoin(users, eq(bankImports.importedBy, users.id))
      .where(and(eq(bankImports.id, id), eq(bankImports.tenantId, tenantId)));
    return record || null;
  }

  async listByCondominium(condominiumId: string, tenantId: string) {
    return this.dbService.db
      .select({
        id: bankImports.id,
        tenantId: bankImports.tenantId,
        condominiumId: bankImports.condominiumId,
        bankAccountId: bankImports.bankAccountId,
        bankName: bankAccounts.bankName,
        accountNumber: bankAccounts.accountNumber,
        fileUrl: bankImports.fileUrl,
        filename: bankImports.filename,
        importedBy: bankImports.importedBy,
        importedByName: users.fullName,
        importedAt: bankImports.importedAt,
        totalMovements: bankImports.totalMovements,
        totalCredits: bankImports.totalCredits,
        totalDebits: bankImports.totalDebits,
        status: bankImports.status,
        errorMessage: bankImports.errorMessage,
        createdAt: bankImports.createdAt,
      })
      .from(bankImports)
      .leftJoin(bankAccounts, eq(bankImports.bankAccountId, bankAccounts.id))
      .leftJoin(users, eq(bankImports.importedBy, users.id))
      .where(and(eq(bankImports.condominiumId, condominiumId), eq(bankImports.tenantId, tenantId)))
      .orderBy(desc(bankImports.createdAt));
  }

  async update(id: string, tenantId: string, data: Partial<typeof bankImports.$inferInsert>) {
    const [updated] = await this.dbService.db
      .update(bankImports)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(and(eq(bankImports.id, id), eq(bankImports.tenantId, tenantId)))
      .returning();
    return updated || null;
  }
}
