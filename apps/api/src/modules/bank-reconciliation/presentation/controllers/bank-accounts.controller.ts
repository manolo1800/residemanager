import {
  Body,
  Controller,
  Delete,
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
  createBankAccountSchema,
  updateBankAccountSchema,
} from "@sgc/contracts";

@ApiTags("Bank Accounts")
@ApiBearerAuth()
@Controller("v1/bank-accounts")
export class BankAccountsController {
  constructor(private readonly service: BankReconciliationService) {}

  @Get()
  @RequirePermission("bank:account.list")
  @ApiOperation({ summary: "List bank accounts by condominium" })
  async list(@Query("condominiumId") condominiumId: string) {
    return this.service.listAccounts(condominiumId);
  }

  @Post()
  @RequirePermission("bank:account.create")
  @ApiOperation({ summary: "Create a bank account" })
  async create(@Body() body: any) {
    const validated = createBankAccountSchema.parse(body);
    return this.service.createAccount(validated);
  }

  @Patch(":id")
  @RequirePermission("bank:account.update")
  @ApiOperation({ summary: "Update bank account" })
  async update(@Param("id") id: string, @Body() body: any) {
    const validated = updateBankAccountSchema.parse(body);
    return this.service.updateAccount(id, validated);
  }

  @Delete(":id")
  @RequirePermission("bank:account.update")
  @ApiOperation({ summary: "Soft delete bank account" })
  async delete(@Param("id") id: string) {
    return this.service.deleteAccount(id);
  }
}
