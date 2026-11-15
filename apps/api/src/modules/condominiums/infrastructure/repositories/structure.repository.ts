import { Injectable } from "@nestjs/common";
import { DatabaseService } from "../../../../common/database/database.service";
import { condoStructures, units } from "@sgc/database";
import { eq, and, isNull, sql } from "drizzle-orm";

@Injectable()
export class StructureRepository {
  private ensuredSchemas = new Set<string>();

  constructor(private readonly dbService: DatabaseService) {}

  private async ensureStructureAndUnitColumns() {
    try {
      await this.dbService.db.execute(
        sql`ALTER TABLE "condo_structures" ADD COLUMN IF NOT EXISTS "housing_count" integer DEFAULT 1 NOT NULL`
      );
      await this.dbService.db.execute(
        sql`ALTER TABLE "condo_structures" ADD COLUMN IF NOT EXISTS "numbering_type" varchar(50)`
      );
      await this.dbService.db.execute(
        sql`ALTER TABLE "condo_structures" ADD COLUMN IF NOT EXISTS "has_private_parking" boolean DEFAULT false NOT NULL`
      );
      await this.dbService.db.execute(
        sql`ALTER TABLE "condo_structures" ADD COLUMN IF NOT EXISTS "parking_spots_per_owner" integer DEFAULT 0 NOT NULL`
      );
      await this.dbService.db.execute(
        sql`ALTER TABLE "units" ALTER COLUMN "code" DROP NOT NULL`
      );
    } catch {
      // Ignore if table does not exist in current search_path
    }
  }

  async findByCondo(condominiumId: string, tenantId: string) {
    await this.ensureStructureAndUnitColumns();
    const list = await this.dbService.db
      .select({
        id: condoStructures.id,
        tenantId: condoStructures.tenantId,
        condominiumId: condoStructures.condominiumId,
        name: condoStructures.name,
        kind: condoStructures.kind,
        floors: condoStructures.floors,
        housingCount: condoStructures.housingCount,
        numberingType: condoStructures.numberingType,
        hasPrivateParking: condoStructures.hasPrivateParking,
        parkingSpotsPerOwner: condoStructures.parkingSpotsPerOwner,
        position: condoStructures.position,
        createdAt: condoStructures.createdAt,
        updatedAt: condoStructures.updatedAt,
        unitsCount: sql<number>`count(${units.id})::int`,
      })
      .from(condoStructures)
      .leftJoin(
        units,
        and(eq(units.structureId, condoStructures.id), isNull(units.deletedAt))
      )
      .where(
        and(
          eq(condoStructures.condominiumId, condominiumId),
          eq(condoStructures.tenantId, tenantId),
          isNull(condoStructures.deletedAt)
        )
      )
      .groupBy(condoStructures.id)
      .orderBy(condoStructures.position, condoStructures.name);

    return list;
  }

  async findById(id: string, condominiumId: string, tenantId: string) {
    await this.ensureStructureAndUnitColumns();
    const results = await this.dbService.db
      .select()
      .from(condoStructures)
      .where(
        and(
          eq(condoStructures.id, id),
          eq(condoStructures.condominiumId, condominiumId),
          eq(condoStructures.tenantId, tenantId),
          isNull(condoStructures.deletedAt)
        )
      );
    return results[0] || null;
  }

  async findByName(name: string, condominiumId: string, tenantId: string) {
    await this.ensureStructureAndUnitColumns();
    const results = await this.dbService.db
      .select()
      .from(condoStructures)
      .where(
        and(
          eq(condoStructures.name, name.trim()),
          eq(condoStructures.condominiumId, condominiumId),
          eq(condoStructures.tenantId, tenantId),
          isNull(condoStructures.deletedAt)
        )
      );
    return results[0] || null;
  }

  async countUnitsInStructure(structureId: string): Promise<number> {
    const res = await this.dbService.db
      .select({ count: sql<number>`count(*)::int` })
      .from(units)
      .where(
        and(
          eq(units.structureId, structureId),
          isNull(units.deletedAt)
        )
      );
    return res[0]?.count || 0;
  }

  async create(data: typeof condoStructures.$inferInsert) {
    await this.ensureStructureAndUnitColumns();
    const [inserted] = await this.dbService.db
      .insert(condoStructures)
      .values(data)
      .returning();
    return inserted;
  }

  async update(
    id: string,
    condominiumId: string,
    tenantId: string,
    data: Partial<typeof condoStructures.$inferInsert>
  ) {
    await this.ensureStructureAndUnitColumns();
    const [updated] = await this.dbService.db
      .update(condoStructures)
      .set({ ...data, updatedAt: new Date() })
      .where(
        and(
          eq(condoStructures.id, id),
          eq(condoStructures.condominiumId, condominiumId),
          eq(condoStructures.tenantId, tenantId),
          isNull(condoStructures.deletedAt)
        )
      )
      .returning();
    return updated;
  }

  async softDelete(id: string, condominiumId: string, tenantId: string) {
    const [deleted] = await this.dbService.db
      .update(condoStructures)
      .set({ deletedAt: new Date(), updatedAt: new Date() })
      .where(
        and(
          eq(condoStructures.id, id),
          eq(condoStructures.condominiumId, condominiumId),
          eq(condoStructures.tenantId, tenantId),
          isNull(condoStructures.deletedAt)
        )
      )
      .returning();
    return deleted;
  }
}
