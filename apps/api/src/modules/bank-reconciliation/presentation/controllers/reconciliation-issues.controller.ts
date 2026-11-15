import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Query,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { BankReconciliationService } from "../../application/services/bank-reconciliation.service";
import { RequirePermission } from "../../../../common/decorators/permissions.decorator";
import { resolveIssueSchema } from "@sgc/contracts";

@ApiTags("Reconciliation Issues")
@ApiBearerAuth()
@Controller("v1/reconciliation-issues")
export class ReconciliationIssuesController {
  constructor(private readonly service: BankReconciliationService) {}

  @Get()
  @RequirePermission("bank:issue.list")
  @ApiOperation({ summary: "List reconciliation inconsistencies (BR-020)" })
  async list(
    @Query("condominiumId") condominiumId: string,
    @Query("resolved") resolved?: string,
    @Query("importId") importId?: string,
    @Query("issueType") issueType?: string
  ) {
    const resolvedBool = resolved !== undefined ? resolved === "true" : undefined;
    return this.service.listIssues(condominiumId, {
      resolved: resolvedBool,
      importId,
      issueType,
    });
  }

  @Patch(":id/resolve")
  @RequirePermission("bank:issue.resolve")
  @ApiOperation({ summary: "Resolve a reconciliation issue" })
  async resolve(@Param("id") id: string, @Body() body: any) {
    const validated = resolveIssueSchema.parse(body || {});
    return this.service.resolveIssue(id, validated);
  }
}
