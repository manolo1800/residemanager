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
import { classifyMovementSchema } from "@sgc/contracts";

@ApiTags("Bank Movements")
@ApiBearerAuth()
@Controller("v1/bank-movements")
export class BankMovementsController {
  constructor(private readonly service: BankReconciliationService) {}

  @Get()
  @RequirePermission("bank:movement.list")
  @ApiOperation({ summary: "List bank movements with optional filters" })
  async list(
    @Query("condominiumId") condominiumId: string,
    @Query("bankAccountId") bankAccountId?: string,
    @Query("importId") importId?: string,
    @Query("direction") direction?: "credit" | "debit",
    @Query("category") category?: string,
    @Query("isMatched") isMatched?: string,
    @Query("startDate") startDate?: string,
    @Query("endDate") endDate?: string
  ) {
    const matchedBool = isMatched !== undefined ? isMatched === "true" : undefined;
    return this.service.listMovements(condominiumId, {
      bankAccountId,
      importId,
      direction,
      category,
      isMatched: matchedBool,
      startDate,
      endDate,
    });
  }

  @Patch(":id/classify")
  @RequirePermission("bank:movement.list")
  @ApiOperation({ summary: "Classify movement category (e.g. commission, mobile_payment)" })
  async classify(@Param("id") id: string, @Body() body: any) {
    const validated = classifyMovementSchema.parse(body);
    return this.service.classifyMovement(id, validated);
  }
}
