import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { BankReconciliationService } from "../../application/services/bank-reconciliation.service";
import { RequirePermission } from "../../../../common/decorators/permissions.decorator";
import { uploadBankImportSchema } from "@sgc/contracts";

@ApiTags("Bank Imports")
@ApiBearerAuth()
@Controller("v1/bank-imports")
export class BankImportsController {
  constructor(private readonly service: BankReconciliationService) {}

  @Get()
  @RequirePermission("bank:import.read")
  @ApiOperation({ summary: "List bank statement imports" })
  async list(@Query("condominiumId") condominiumId: string) {
    return this.service.listImports(condominiumId);
  }

  @Get("overview")
  @RequirePermission("bank:movement.list")
  @ApiOperation({ summary: "Get reconciliation overview stats" })
  async overview(@Query("condominiumId") condominiumId: string) {
    return this.service.getReconciliationOverview(condominiumId);
  }

  @Get(":id")
  @RequirePermission("bank:import.read")
  @ApiOperation({ summary: "Get bank statement import details" })
  async getById(@Param("id") id: string) {
    return this.service.getImportDetail(id);
  }

  @Post()
  @RequirePermission("bank:import.create")
  @ApiOperation({ summary: "Upload and parse TXT bank statement" })
  async createImport(@Body() body: any) {
    const validated = uploadBankImportSchema.parse(body);
    return this.service.createImport(validated);
  }
}
