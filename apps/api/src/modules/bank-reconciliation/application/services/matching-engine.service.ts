import { Injectable } from "@nestjs/common";
import { DatabaseService } from "../../../../common/database/database.service";
import { payments, bankMovements, reconciliationMatches, reconciliationIssues } from "@sgc/database";
import { and, eq, isNull } from "drizzle-orm";

export interface MatchScoreResult {
  movementId: string;
  paymentId: string;
  score: number;
  reason: string;
}

@Injectable()
export class MatchingEngineService {
  constructor(private readonly dbService: DatabaseService) {}

  /**
   * BR-019: Matching automático con scoring.
   * Compares unmatched movements with payments in the condominium.
   */
  async runMatching(
    condominiumId: string,
    tenantId: string,
    importId?: string
  ): Promise<{ suggestedMatchesCount: number; issuesCount: number }> {
    // 1. Fetch unmatched credit bank movements
    const movementsQuery = this.dbService.db
      .select()
      .from(bankMovements)
      .where(
        and(
          eq(bankMovements.condominiumId, condominiumId),
          eq(bankMovements.tenantId, tenantId),
          eq(bankMovements.direction, "credit"),
          eq(bankMovements.isMatched, false),
          importId ? eq(bankMovements.importId, importId) : undefined
        )
      );
    const unMatchedMovements = await movementsQuery;

    // 2. Fetch payments for this condo (pending, approved, in_review)
    const condoPayments = await this.dbService.db
      .select()
      .from(payments)
      .where(
        and(
          eq(payments.condominiumId, condominiumId),
          eq(payments.tenantId, tenantId),
          isNull(payments.deletedAt)
        )
      );

    // 3. Fetch existing matches to avoid duplicates
    const existingMatches = await this.dbService.db
      .select({
        bankMovementId: reconciliationMatches.bankMovementId,
        paymentId: reconciliationMatches.paymentId,
      })
      .from(reconciliationMatches)
      .where(
        and(
          eq(reconciliationMatches.condominiumId, condominiumId),
          eq(reconciliationMatches.tenantId, tenantId)
        )
      );
    const matchedPairSet = new Set(
      existingMatches.map((m) => `${m.bankMovementId}_${m.paymentId}`)
    );

    let suggestedMatchesCount = 0;
    const matchedMovementIds = new Set<string>();

    for (const mov of unMatchedMovements) {
      const movAmount = parseFloat(mov.amount);
      const movRef = (mov.reference || "").trim();
      const movDate = new Date(mov.movementDate);

      let bestPayment: typeof condoPayments[0] | null = null;
      let highestScore = 0;
      let matchReason = "";

      for (const pay of condoPayments) {
        const payAmount = parseFloat(pay.amount);
        const payRef = (pay.referenceNumber || "").trim();
        const payDate = new Date(pay.paymentDate);

        const pairKey = `${mov.id}_${pay.id}`;
        if (matchedPairSet.has(pairKey)) continue;

        let score = 0;
        let reasons: string[] = [];

        // Reference comparison
        const refExactMatch = movRef.length > 3 && payRef.length > 3 && (movRef === payRef || movRef.endsWith(payRef) || payRef.endsWith(movRef));
        const amountDiff = Math.abs(movAmount - payAmount);
        const amountExactMatch = amountDiff < 0.01;
        const amountNearMatch = amountDiff <= movAmount * 0.01; // within 1%

        // Date difference in days
        const diffDays = Math.round(Math.abs(movDate.getTime() - payDate.getTime()) / (1000 * 60 * 60 * 24));

        if (refExactMatch && amountExactMatch) {
          score = 98;
          reasons.push("Referencia y monto idénticos");
        } else if (refExactMatch && amountNearMatch) {
          score = 85;
          reasons.push("Referencia idéntica y monto con diferencia < 1%");
        } else if (refExactMatch) {
          score = 75;
          reasons.push("Referencia coincide");
        } else if (amountExactMatch && diffDays <= 1) {
          score = 82;
          reasons.push("Monto idéntico y fecha dentro de 24h");
        } else if (amountExactMatch && diffDays <= 3) {
          score = 65;
          reasons.push("Monto idéntico y fecha dentro de 3 días");
        } else if (amountNearMatch && diffDays <= 1) {
          score = 60;
          reasons.push("Monto similar y fecha cercana");
        }

        if (score > highestScore) {
          highestScore = score;
          bestPayment = pay;
          matchReason = reasons.join(", ");
        }
      }

      // If we found a candidate with score >= 60, create suggested match
      if (bestPayment && highestScore >= 60) {
        await this.dbService.db.insert(reconciliationMatches).values({
          tenantId,
          condominiumId,
          bankMovementId: mov.id,
          paymentId: bestPayment.id,
          matchType: "auto",
          confidenceScore: highestScore.toFixed(2),
          status: "suggested",
          notes: matchReason,
        });

        matchedPairSet.add(`${mov.id}_${bestPayment.id}`);
        matchedMovementIds.add(mov.id);
        suggestedMatchesCount++;
      }
    }

    // 4. BR-020: Reporte de inconsistencias
    let issuesCount = 0;
    if (importId) {
      // Find movements still without match in this import -> orphan movements
      for (const mov of unMatchedMovements) {
        if (!matchedMovementIds.has(mov.id)) {
          // Check if issue already registered
          const [existingIssue] = await this.dbService.db
            .select()
            .from(reconciliationIssues)
            .where(
              and(
                eq(reconciliationIssues.importId, importId),
                eq(reconciliationIssues.bankMovementId, mov.id)
              )
            );

          if (!existingIssue) {
            await this.dbService.db.insert(reconciliationIssues).values({
              tenantId,
              condominiumId,
              importId,
              bankMovementId: mov.id,
              issueType: "orphan_movement",
              details: {
                reference: mov.reference,
                amount: mov.amount,
                date: mov.movementDate,
                description: mov.description,
                reason: "Movimiento de crédito en extracto sin coincidencia con pagos registrados",
              },
              resolved: false,
            });
            issuesCount++;
          }
        }
      }

      // Check duplicate movements in the same import
      const refCount = new Map<string, typeof unMatchedMovements>();
      for (const mov of unMatchedMovements) {
        const key = `${mov.reference}_${mov.amount}_${mov.movementDate}`;
        if (!refCount.has(key)) refCount.set(key, []);
        refCount.get(key)!.push(mov);
      }

      for (const [key, group] of refCount.entries()) {
        if (group.length > 1) {
          await this.dbService.db.insert(reconciliationIssues).values({
            tenantId,
            condominiumId,
            importId,
            bankMovementId: group[0].id,
            issueType: "duplicate_movement",
            details: {
              count: group.length,
              reference: group[0].reference,
              amount: group[0].amount,
              date: group[0].movementDate,
              reason: "Se detectaron movimientos duplicados con idéntica referencia y monto en la misma fecha",
            },
            resolved: false,
          });
          issuesCount++;
        }
      }
    }

    return { suggestedMatchesCount, issuesCount };
  }
}
