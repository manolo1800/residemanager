import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { BankAccountRepository } from "../../infrastructure/repositories/bank-account.repository";
import { BankParserRepository } from "../../infrastructure/repositories/bank-parser.repository";
import { BankImportRepository } from "../../infrastructure/repositories/bank-import.repository";
import { BankMovementRepository } from "../../infrastructure/repositories/bank-movement.repository";
import { ReconciliationMatchRepository } from "../../infrastructure/repositories/reconciliation-match.repository";
import { ReconciliationIssueRepository } from "../../infrastructure/repositories/reconciliation-issue.repository";
import { BankParserRegistry } from "../parsers/parser.registry";
import { MatchingEngineService } from "./matching-engine.service";
import { RequestContextStore } from "../../../../common/context/request-context";
import { DatabaseService } from "../../../../common/database/database.service";
import { expenses, expenseCategories, payments, bankAccounts } from "@sgc/database";
import { and, eq, sql } from "drizzle-orm";
import {
  CreateBankAccountRequest,
  UpdateBankAccountRequest,
  CreateBankParserRequest,
  UploadBankImportRequest,
  ClassifyMovementRequest,
  ApproveMatchRequest,
  RejectMatchRequest,
  ManualMatchRequest,
  ResolveIssueRequest,
} from "@sgc/contracts";

@Injectable()
export class BankReconciliationService {
  constructor(
    private readonly accountRepo: BankAccountRepository,
    private readonly parserRepo: BankParserRepository,
    private readonly importRepo: BankImportRepository,
    private readonly movementRepo: BankMovementRepository,
    private readonly matchRepo: ReconciliationMatchRepository,
    private readonly issueRepo: ReconciliationIssueRepository,
    private readonly parserRegistry: BankParserRegistry,
    private readonly matchingEngine: MatchingEngineService,
    private readonly dbService: DatabaseService
  ) {}

  // ==========================================
  // 1. CUENTAS BANCARIAS (RF-M08-001)
  // ==========================================
  async listAccounts(condominiumId: string) {
    const ctx = RequestContextStore.getOrThrow();
    return this.accountRepo.listByCondominium(condominiumId, ctx.tenantId);
  }

  async createAccount(dto: CreateBankAccountRequest) {
    const ctx = RequestContextStore.getOrThrow();
    return this.accountRepo.create({
      tenantId: ctx.tenantId,
      condominiumId: dto.condominiumId,
      bankCode: dto.bankCode,
      bankName: dto.bankName,
      accountNumber: dto.accountNumber,
      accountType: dto.accountType || "corriente",
      currency: dto.currency || "VES",
      holderName: dto.holderName,
      holderTaxId: dto.holderTaxId,
      parserKey: dto.parserKey || "banesco",
      balance: dto.balance || "0.00",
    });
  }

  async updateAccount(id: string, dto: UpdateBankAccountRequest) {
    const ctx = RequestContextStore.getOrThrow();
    const updated = await this.accountRepo.update(id, ctx.tenantId, dto);
    if (!updated) {
      throw new NotFoundException("Cuenta bancaria no encontrada");
    }
    return updated;
  }

  async deleteAccount(id: string) {
    const ctx = RequestContextStore.getOrThrow();
    const deleted = await this.accountRepo.softDelete(id, ctx.tenantId);
    if (!deleted) {
      throw new NotFoundException("Cuenta bancaria no encontrada");
    }
    return { success: true };
  }

  // ==========================================
  // 2. PARSERS BANCARIOS (RF-M08-003, RF-M08-004)
  // ==========================================
  async listParsers() {
    const dbParsers = await this.parserRepo.list();
    const registered = this.parserRegistry.listAvailableParsers();

    // Merge registered with db entries
    const map = new Map<string, any>();
    for (const r of registered) {
      map.set(r.code, { bankCode: r.code, name: r.name, delimiter: ";", version: 1 });
    }
    for (const p of dbParsers) {
      map.set(p.bankCode, p);
    }
    return Array.from(map.values());
  }

  async createParser(dto: CreateBankParserRequest) {
    const existing = await this.parserRepo.findByCode(dto.bankCode);
    if (existing) {
      throw new ConflictException(`Ya existe un parser registrado para el código ${dto.bankCode}`);
    }
    return this.parserRepo.create({
      bankCode: dto.bankCode,
      name: dto.name,
      delimiter: dto.delimiter || ";",
      encoding: dto.encoding || "utf-8",
      columnMap: dto.columnMap,
      decimalSeparator: dto.decimalSeparator || ",",
      thousandSeparator: dto.thousandSeparator || ".",
      signHandling: dto.signHandling || "explicit",
      version: dto.version || 1,
    });
  }

  // ==========================================
  // 3. IMPORTACIÓN DE TXT BANCARIO (RF-M08-002)
  // ==========================================
  async createImport(dto: UploadBankImportRequest) {
    const ctx = RequestContextStore.getOrThrow();

    const account = await this.accountRepo.findById(dto.bankAccountId, ctx.tenantId);
    if (!account) {
      throw new NotFoundException("Cuenta bancaria no encontrada");
    }

    // 1. Create import record in processing status
    const bankImport = await this.importRepo.create({
      tenantId: ctx.tenantId,
      condominiumId: dto.condominiumId,
      bankAccountId: dto.bankAccountId,
      fileUrl: dto.fileUrl || `local://${dto.filename}`,
      filename: dto.filename,
      importedBy: ctx.userId,
      status: "processing",
    });

    try {
      // 2. Parse TXT content with appropriate parser
      const parser = this.parserRegistry.getParser(account.parserKey || account.bankCode);
      const parsedMovements = parser.parse(dto.rawContent);

      if (parsedMovements.length === 0) {
        throw new BadRequestException("No se detectaron movimientos válidos en el archivo TXT.");
      }

      let totalCredits = 0;
      let totalDebits = 0;
      const movementEntities = parsedMovements.map((pm) => {
        const amt = parseFloat(pm.amount);
        if (pm.direction === "credit") {
          totalCredits += amt;
        } else {
          totalDebits += amt;
        }

        return {
          tenantId: ctx.tenantId,
          condominiumId: dto.condominiumId,
          bankAccountId: dto.bankAccountId,
          importId: bankImport.id,
          movementDate: pm.movementDate,
          reference: pm.reference,
          description: pm.description,
          amount: pm.amount,
          balance: pm.balance,
          direction: pm.direction,
          category: pm.category,
          isMatched: false,
        };
      });

      // 3. Insert parsed movements in database
      const inserted = await this.movementRepo.createMany(movementEntities);

      // 4. Update import status to completed
      await this.importRepo.update(bankImport.id, ctx.tenantId, {
        totalMovements: inserted.length,
        totalCredits: totalCredits.toFixed(2),
        totalDebits: totalDebits.toFixed(2),
        status: "completed",
      });

      // 5. Update bank account balance if last movement has balance
      const lastMovWithBalance = [...inserted].reverse().find((m) => m.balance);
      if (lastMovWithBalance && lastMovWithBalance.balance) {
        await this.accountRepo.update(account.id, ctx.tenantId, {
          balance: lastMovWithBalance.balance,
          lastReconciliationAt: new Date(),
        });
      }

      // 6. BR-022: Automatically register commission movements as operational expenses
      await this.handleCommissionMovements(inserted, dto.condominiumId, ctx.tenantId, ctx.userId);

      // 7. BR-019 & BR-020: Run Matching Engine and Inconsistency Detector
      const matchResults = await this.matchingEngine.runMatching(
        dto.condominiumId,
        ctx.tenantId,
        bankImport.id
      );

      return {
        importId: bankImport.id,
        filename: dto.filename,
        totalMovements: inserted.length,
        totalCredits: totalCredits.toFixed(2),
        totalDebits: totalDebits.toFixed(2),
        suggestedMatches: matchResults.suggestedMatchesCount,
        inconsistenciesDetected: matchResults.issuesCount,
      };
    } catch (err: any) {
      await this.importRepo.update(bankImport.id, ctx.tenantId, {
        status: "failed",
        errorMessage: err.message || "Error procesando el archivo TXT bancario",
      });
      throw err;
    }
  }

  async getImportDetail(id: string) {
    const ctx = RequestContextStore.getOrThrow();
    const record = await this.importRepo.findById(id, ctx.tenantId);
    if (!record) {
      throw new NotFoundException("Importación no encontrada");
    }
    return record;
  }

  async listImports(condominiumId: string) {
    const ctx = RequestContextStore.getOrThrow();
    return this.importRepo.listByCondominium(condominiumId, ctx.tenantId);
  }

  // ==========================================
  // 4. MOVIMIENTOS BANCARIOS (RF-M08-008)
  // ==========================================
  async listMovements(
    condominiumId: string,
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
    const ctx = RequestContextStore.getOrThrow();
    return this.movementRepo.list(condominiumId, ctx.tenantId, filters);
  }

  async classifyMovement(id: string, dto: ClassifyMovementRequest) {
    const ctx = RequestContextStore.getOrThrow();
    const updated = await this.movementRepo.update(id, ctx.tenantId, {
      category: dto.category,
    });
    if (!updated) {
      throw new NotFoundException("Movimiento bancario no encontrado");
    }

    // If classified as commission, ensure expense is created (BR-022)
    if (dto.category === "commission" && updated.direction === "debit") {
      await this.handleCommissionMovements([updated], updated.condominiumId, ctx.tenantId, ctx.userId);
    }

    return updated;
  }

  // ==========================================
  // 5. MATCHING Y APROBACIÓN (BR-019, BR-021)
  // ==========================================
  async listMatches(
    condominiumId: string,
    filters?: {
      status?: "suggested" | "approved" | "rejected";
      matchType?: "auto" | "manual";
      bankMovementId?: string;
    }
  ) {
    const ctx = RequestContextStore.getOrThrow();
    return this.matchRepo.list(condominiumId, ctx.tenantId, filters);
  }

  async approveMatch(id: string, dto: ApproveMatchRequest) {
    const ctx = RequestContextStore.getOrThrow();
    const match = await this.matchRepo.findById(id, ctx.tenantId);
    if (!match) {
      throw new NotFoundException("Sugerencia de conciliación no encontrada");
    }

    const updated = await this.matchRepo.updateStatus(
      id,
      ctx.tenantId,
      "approved",
      ctx.userId,
      dto.notes
    );

    // Mark bank movement as matched
    await this.movementRepo.markMatched(match.bankMovementId, true);

    // If attached to a pending/in_review payment, approve the payment
    if (match.paymentId) {
      await this.dbService.db
        .update(payments)
        .set({
          status: "approved",
          reviewedBy: ctx.userId,
          reviewedAt: new Date(),
          reviewNotes: `Conciliado con extracto bancario (Match ID ${id})`,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(payments.id, match.paymentId),
            eq(payments.tenantId, ctx.tenantId)
          )
        );
    }

    return updated;
  }

  async rejectMatch(id: string, dto: RejectMatchRequest) {
    const ctx = RequestContextStore.getOrThrow();
    const match = await this.matchRepo.findById(id, ctx.tenantId);
    if (!match) {
      throw new NotFoundException("Sugerencia de conciliación no encontrada");
    }

    const updated = await this.matchRepo.updateStatus(
      id,
      ctx.tenantId,
      "rejected",
      ctx.userId,
      dto.notes
    );

    await this.movementRepo.markMatched(match.bankMovementId, false);
    return updated;
  }

  async createManualMatch(dto: ManualMatchRequest) {
    const ctx = RequestContextStore.getOrThrow();

    const movement = await this.movementRepo.findById(dto.bankMovementId, ctx.tenantId);
    if (!movement) {
      throw new NotFoundException("Movimiento bancario no encontrado");
    }

    const match = await this.matchRepo.create({
      tenantId: ctx.tenantId,
      condominiumId: dto.condominiumId,
      bankMovementId: dto.bankMovementId,
      paymentId: dto.paymentId || null,
      expenseId: dto.expenseId || null,
      matchType: "manual",
      confidenceScore: "100.00",
      status: "approved",
      reviewedBy: ctx.userId,
      reviewedAt: new Date(),
      notes: dto.notes || "Conciliación manual confirmada por administrador",
    });

    await this.movementRepo.markMatched(dto.bankMovementId, true);

    if (dto.paymentId) {
      await this.dbService.db
        .update(payments)
        .set({
          status: "approved",
          reviewedBy: ctx.userId,
          reviewedAt: new Date(),
          reviewNotes: "Aprobado vía conciliación manual con extracto bancario",
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(payments.id, dto.paymentId),
            eq(payments.tenantId, ctx.tenantId)
          )
        );
    }

    return match;
  }

  // ==========================================
  // 6. INCONSISTENCIAS (BR-020)
  // ==========================================
  async listIssues(
    condominiumId: string,
    filters?: {
      resolved?: boolean;
      importId?: string;
      issueType?: string;
    }
  ) {
    const ctx = RequestContextStore.getOrThrow();
    return this.issueRepo.list(condominiumId, ctx.tenantId, filters);
  }

  async resolveIssue(id: string, dto: ResolveIssueRequest) {
    const ctx = RequestContextStore.getOrThrow();
    const resolved = await this.issueRepo.resolve(
      id,
      ctx.tenantId,
      ctx.userId,
      dto.resolutionNotes
    );
    if (!resolved) {
      throw new NotFoundException("Inconsistencia no encontrada");
    }
    return resolved;
  }

  // ==========================================
  // 7. COMISIONES BANCARIAS -> GASTO (BR-022)
  // ==========================================
  private async handleCommissionMovements(
    movements: any[],
    condominiumId: string,
    tenantId: string,
    userId: string
  ) {
    const commissionMovements = movements.filter(
      (m) => m.category === "commission" && m.direction === "debit"
    );

    if (commissionMovements.length === 0) return;

    // Find or create 'Comisiones Bancarias' expense category
    let [cat] = await this.dbService.db
      .select()
      .from(expenseCategories)
      .where(
        and(
          eq(expenseCategories.condominiumId, condominiumId),
          eq(expenseCategories.tenantId, tenantId),
          eq(expenseCategories.name, "Comisiones Bancarias")
        )
      );

    if (!cat) {
      const [firstCat] = await this.dbService.db
        .select()
        .from(expenseCategories)
        .where(
          and(
            eq(expenseCategories.condominiumId, condominiumId),
            eq(expenseCategories.tenantId, tenantId)
          )
        )
        .limit(1);
      cat = firstCat;
    }

    if (!cat) return;

    for (const cm of commissionMovements) {
      // Check if expense already created for this movement
      const [existingExpense] = await this.dbService.db
        .select()
        .from(expenses)
        .where(
          and(
            eq(expenses.sourceBankMovementId, cm.id),
            eq(expenses.tenantId, tenantId)
          )
        );

      if (!existingExpense) {
        await this.dbService.db.insert(expenses).values({
          tenantId,
          condominiumId,
          categoryId: cat.id,
          concept: cm.description || "Comisión por operaciones bancarias",
          description: `Débito bancario automático Ref. ${cm.reference || "S/R"}`,
          amount: cm.amount,
          currency: "USD",
          expenseDate: cm.movementDate,
          status: "paid",
          isBankCommission: true,
          sourceBankMovementId: cm.id,
          paymentMethod: "debito_bancario",
          referenceNumber: cm.reference,
          createdBy: userId,
        });

        // Mark commission movement as matched
        await this.movementRepo.markMatched(cm.id, true);
      }
    }
  }

  // ==========================================
  // 8. RESUMEN Y ESTADÍSTICAS DEL MÓDULO
  // ==========================================
  async getReconciliationOverview(condominiumId: string) {
    const ctx = RequestContextStore.getOrThrow();

    const accounts = await this.accountRepo.listByCondominium(condominiumId, ctx.tenantId);
    const movements = await this.movementRepo.list(condominiumId, ctx.tenantId);
    const matches = await this.matchRepo.list(condominiumId, ctx.tenantId);
    const issues = await this.issueRepo.list(condominiumId, ctx.tenantId);

    const totalMovements = movements.length;
    const matchedCount = movements.filter((m) => m.isMatched).length;
    const pendingMatches = matches.filter((m) => m.status === "suggested").length;
    const openIssues = issues.filter((i) => !i.resolved).length;
    const commissions = movements.filter((m) => m.category === "commission").length;

    const totalBalance = accounts.reduce((sum, a) => sum + parseFloat(a.balance || "0"), 0);

    return {
      accountsCount: accounts.length,
      totalBalance: totalBalance.toFixed(2),
      totalMovements,
      matchedCount,
      reconciliationRate: totalMovements > 0 ? Math.round((matchedCount / totalMovements) * 100) : 100,
      pendingSuggestions: pendingMatches,
      openIssues,
      commissionsCount: commissions,
    };
  }
}
