import { Body, Controller, Get, Post } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { BankReconciliationService } from "../../application/services/bank-reconciliation.service";
import { RequirePermission } from "../../../../common/decorators/permissions.decorator";
import { createBankParserSchema } from "@sgc/contracts";

@ApiTags("Bank Parsers")
@ApiBearerAuth()
@Controller("v1/bank-parsers")
export class BankParsersController {
  constructor(private readonly service: BankReconciliationService) {}

  @Get()
  @RequirePermission("bank:parser.list")
  @ApiOperation({ summary: "List available bank statement parsers" })
  async list() {
    return this.service.listParsers();
  }

  @Post()
  @RequirePermission("bank:parser.list")
  @ApiOperation({ summary: "Register new custom bank parser" })
  async create(@Body() body: any) {
    const validated = createBankParserSchema.parse(body);
    return this.service.createParser(validated);
  }
}
