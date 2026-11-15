import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { BankReconciliationService } from "../../application/services/bank-reconciliation.service";
import { RequirePermission } from "../../../../common/decorators/permissions.decorator";
import {
  approveMatchSchema,
  rejectMatchSchema,
  manualMatchSchema,
} from "@sgc/contracts";

@ApiTags("Reconciliation Matches")
@ApiBearerAuth()
@Controller("v1/reconciliation-matches")
export class ReconciliationMatchesController {
  constructor(private readonly service: BankReconciliationService) {}

  @Get()
  @RequirePermission("bank:match.list")
  @ApiOperation({ summary: "List reconciliation matches (suggested, approved, rejected)" })
  async list(
    @Query("condominiumId") condominiumId: string,
    @Query("status") status?: "suggested" | "approved" | "rejected",
    @Query("matchType") matchType?: "auto" | "manual",
    @Query("bankMovementId") bankMovementId?: string
  ) {
    return this.service.listMatches(condominiumId, {
      status,
      matchType,
      bankMovementId,
    });
  }

  @Patch(":id/approve")
  @RequirePermission("bank:match.approve")
  @ApiOperation({ summary: "Approve a reconciliation match (BR-021)" })
  async approve(@Param("id") id: string, @Body() body: any) {
    const validated = approveMatchSchema.parse(body || {});
    return this.service.approveMatch(id, validated);
  }

  @Patch(":id/reject")
  @RequirePermission("bank:match.reject")
  @ApiOperation({ summary: "Reject a reconciliation match" })
  async reject(@Param("id") id: string, @Body() body: any) {
    const validated = rejectMatchSchema.parse(body || {});
    return this.service.rejectMatch(id, validated);
  }

  @Post("manual")
  @RequirePermission("bank:match.approve")
  @ApiOperation({ summary: "Manually link a bank movement with a payment or expense" })
  async manualMatch(@Body() body: any) {
    const validated = manualMatchSchema.parse(body);
    return this.service.createManualMatch(validated);
  }
}
