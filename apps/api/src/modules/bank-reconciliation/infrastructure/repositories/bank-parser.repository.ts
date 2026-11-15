import { Injectable } from "@nestjs/common";
import { DatabaseService } from "../../../../common/database/database.service";
import { bankParsers } from "@sgc/database";
import { eq } from "drizzle-orm";

@Injectable()
export class BankParserRepository {
  constructor(private readonly dbService: DatabaseService) {}

  async create(data: typeof bankParsers.$inferInsert) {
    const [created] = await this.dbService.db
      .insert(bankParsers)
      .values(data)
      .returning();
    return created;
  }

  async findByCode(bankCode: string) {
    const [parser] = await this.dbService.db
      .select()
      .from(bankParsers)
      .where(eq(bankParsers.bankCode, bankCode));
    return parser || null;
  }

  async list() {
    return this.dbService.db.select().from(bankParsers);
  }
}
