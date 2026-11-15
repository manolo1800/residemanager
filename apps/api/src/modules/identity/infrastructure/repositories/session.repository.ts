import { Injectable, Optional } from "@nestjs/common";
import { DatabaseService } from "../../../../common/database/database.service";
import { AuthDbService } from "../../../../common/database/auth-db.service";
import { authSessions, sessions } from "@sgc/database";
import { eq, and, gt } from "drizzle-orm";

@Injectable()
export class SessionRepository {
  constructor(
    private readonly dbService: DatabaseService,
    @Optional() private readonly authDbService?: AuthDbService
  ) {}

  async create(data: {
    userId: string;
    tenantId: string;
    activeCondominiumId?: string | null;
    refreshTokenHash: string;
    expiresAt: Date;
    ip?: string;
    userAgent?: string;
  }) {
    if (this.authDbService?.db) {
      const [inserted] = await this.authDbService.db
        .insert(authSessions)
        .values({
          userId: data.userId,
          tenantId: data.tenantId,
          activeCondominiumId: data.activeCondominiumId || null,
          refreshTokenHash: data.refreshTokenHash,
          expiresAt: data.expiresAt,
          ip: data.ip || null,
          userAgent: data.userAgent || null,
        })
        .returning();
      return inserted;
    }

    const [inserted] = await this.dbService.db
      .insert(sessions)
      .values({
        userId: data.userId,
        tenantId: data.tenantId,
        activeCondominiumId: data.activeCondominiumId || null,
        refreshTokenHash: data.refreshTokenHash,
        expiresAt: data.expiresAt,
        ip: data.ip || null,
        userAgent: data.userAgent || null,
      })
      .returning();
    return inserted;
  }

  async findValidSessionByRefreshHash(hash: string) {
    if (this.authDbService?.db) {
      const results = await this.authDbService.db
        .select()
        .from(authSessions)
        .where(
          and(
            eq(authSessions.refreshTokenHash, hash),
            gt(authSessions.expiresAt, new Date())
          )
        );
      return results[0] || null;
    }

    const results = await this.dbService.db
      .select()
      .from(sessions)
      .where(
        and(
          eq(sessions.refreshTokenHash, hash),
          gt(sessions.expiresAt, new Date())
        )
      );
    return results[0] || null;
  }

  async delete(sessionId: string) {
    if (this.authDbService?.db) {
      await this.authDbService.db
        .delete(authSessions)
        .where(eq(authSessions.id, sessionId));
      return;
    }
    await this.dbService.db.delete(sessions).where(eq(sessions.id, sessionId));
  }

  async deleteAllForUser(userId: string) {
    if (this.authDbService?.db) {
      await this.authDbService.db
        .delete(authSessions)
        .where(eq(authSessions.userId, userId));
      return;
    }
    await this.dbService.db.delete(sessions).where(eq(sessions.userId, userId));
  }

  async updateActiveCondominium(sessionId: string, condoId: string) {
    if (this.authDbService?.db) {
      await this.authDbService.db
        .update(authSessions)
        .set({ activeCondominiumId: condoId })
        .where(eq(authSessions.id, sessionId));
      return;
    }
    await this.dbService.db
      .update(sessions)
      .set({ activeCondominiumId: condoId })
      .where(eq(sessions.id, sessionId));
  }
}
