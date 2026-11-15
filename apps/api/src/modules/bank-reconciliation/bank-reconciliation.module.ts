import { Module } from "@nestjs/common";
import { DatabaseModule } from "../../common/database/database.module";
import { BankAccountsController } from "./presentation/controllers/bank-accounts.controller";
import { BankParsersController } from "./presentation/controllers/bank-parsers.controller";
import { BankImportsController } from "./presentation/controllers/bank-imports.controller";
import { BankMovementsController } from "./presentation/controllers/bank-movements.controller";
import { ReconciliationMatchesController } from "./presentation/controllers/reconciliation-matches.controller";
import { ReconciliationIssuesController } from "./presentation/controllers/reconciliation-issues.controller";
import { BankReconciliationService } from "./application/services/bank-reconciliation.service";
import { MatchingEngineService } from "./application/services/matching-engine.service";
import { BankParserRegistry } from "./application/parsers/parser.registry";
import { BankAccountRepository } from "./infrastructure/repositories/bank-account.repository";
import { BankParserRepository } from "./infrastructure/repositories/bank-parser.repository";
import { BankImportRepository } from "./infrastructure/repositories/bank-import.repository";
import { BankMovementRepository } from "./infrastructure/repositories/bank-movement.repository";
import { ReconciliationMatchRepository } from "./infrastructure/repositories/reconciliation-match.repository";
import { ReconciliationIssueRepository } from "./infrastructure/repositories/reconciliation-issue.repository";
import { BankReconciliationFacade } from "./bank-reconciliation.facade";

@Module({
  imports: [DatabaseModule],
  controllers: [
    BankAccountsController,
    BankParsersController,
    BankImportsController,
    BankMovementsController,
    ReconciliationMatchesController,
    ReconciliationIssuesController,
  ],
  providers: [
    BankReconciliationService,
    MatchingEngineService,
    BankParserRegistry,
    BankAccountRepository,
    BankParserRepository,
    BankImportRepository,
    BankMovementRepository,
    ReconciliationMatchRepository,
    ReconciliationIssueRepository,
    BankReconciliationFacade,
  ],
  exports: [BankReconciliationFacade, BankReconciliationService],
})
export class BankReconciliationModule {}
