import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Req,
  Res,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { ReportsService } from "../../application/services/reports.service";
import { RequirePermission } from "../../../../common/decorators/permissions.decorator";
import { RequestContext } from "../../../../common/context/request-context";
import {
  createExportJobSchema,
  unitStatementQuerySchema,
  morosityQuerySchema,
  incomeExpensesQuerySchema,
  budgetQuerySchema,
  reconciliationReportQuerySchema,
  supplierPayablesQuerySchema,
  pendingDataPaymentsQuerySchema,
} from "@sgc/contracts";
import { FastifyRequest, FastifyReply } from "fastify";

@ApiTags("Reports")
@ApiBearerAuth()
@Controller("v1/reports")
export class ReportsController {
  constructor(private readonly service: ReportsService) {}

  @Get("unit-statement")
  @RequirePermission("reports:statement.read")
  @ApiOperation({ summary: "Get account statement for a unit" })
  async getUnitStatement(
    @Query("condominiumId") condominiumId: string,
    @Query("unitId") unitId: string,
    @Query("from") from?: string,
    @Query("to") to?: string,
    @Req() req?: FastifyRequest
  ) {
    const validated = unitStatementQuerySchema.parse({
      condominiumId,
      unitId,
      from,
      to,
    });
    const user = (req as any)?.user as RequestContext;
    return this.service.getUnitStatement(
      validated.condominiumId,
      validated.unitId,
      user.tenantId,
      { from: validated.from, to: validated.to }
    );
  }

  @Get("morosity")
  @RequirePermission("reports:morosity.read")
  @ApiOperation({ summary: "Get morosity report by condominium or structure" })
  async getMorosity(
    @Query("condominiumId") condominiumId: string,
    @Query("structureId") structureId?: string,
    @Query("minDaysOverdue") minDaysOverdue?: string,
    @Req() req?: FastifyRequest
  ) {
    const validated = morosityQuerySchema.parse({
      condominiumId,
      structureId,
      minDaysOverdue: minDaysOverdue ? Number(minDaysOverdue) : undefined,
    });
    const user = (req as any)?.user as RequestContext;
    return this.service.getMorosity(validated.condominiumId, user.tenantId, {
      structureId: validated.structureId,
      minDaysOverdue: validated.minDaysOverdue,
    });
  }

  @Get("income-expenses")
  @RequirePermission("reports:income_expenses.read")
  @ApiOperation({ summary: "Get income vs expenses comparison and timeline" })
  async getIncomeVsExpenses(
    @Query("condominiumId") condominiumId: string,
    @Query("from") from?: string,
    @Query("to") to?: string,
    @Query("groupBy") groupBy?: "month" | "category",
    @Req() req?: FastifyRequest
  ) {
    const validated = incomeExpensesQuerySchema.parse({
      condominiumId,
      from,
      to,
      groupBy,
    });
    const user = (req as any)?.user as RequestContext;
    return this.service.getIncomeVsExpenses(
      validated.condominiumId,
      user.tenantId,
      {
        from: validated.from,
        to: validated.to,
        groupBy: validated.groupBy,
      }
    );
  }

  @Get("budget")
  @RequirePermission("reports:budget.read")
  @ApiOperation({ summary: "Get budget executed vs real report" })
  async getBudget(
    @Query("condominiumId") condominiumId: string,
    @Query("year") year?: string,
    @Req() req?: FastifyRequest
  ) {
    const validated = budgetQuerySchema.parse({
      condominiumId,
      year: year ? Number(year) : undefined,
    });
    const user = (req as any)?.user as RequestContext;
    return this.service.getBudgetVsReal(validated.condominiumId, user.tenantId, {
      year: validated.year,
    });
  }

  @Get("reconciliation")
  @RequirePermission("reports:reconciliation.read")
  @ApiOperation({ summary: "Get bank reconciliation and discrepancies report" })
  async getReconciliation(
    @Query("condominiumId") condominiumId: string,
    @Query("bankAccountId") bankAccountId?: string,
    @Query("status") status?: string,
    @Req() req?: FastifyRequest
  ) {
    const validated = reconciliationReportQuerySchema.parse({
      condominiumId,
      bankAccountId,
      status,
    });
    const user = (req as any)?.user as RequestContext;
    return this.service.getReconciliation(
      validated.condominiumId,
      user.tenantId,
      {
        bankAccountId: validated.bankAccountId,
        status: validated.status,
      }
    );
  }

  @Get("supplier-payables")
  @RequirePermission("reports:payables.read")
  @ApiOperation({ summary: "Get supplier accounts payable and debt aging report" })
  async getSupplierPayables(
    @Query("condominiumId") condominiumId: string,
    @Query("supplierId") supplierId?: string,
    @Query("status") status?: "pending" | "partially_paid" | "paid" | "all",
    @Req() req?: FastifyRequest
  ) {
    const validated = supplierPayablesQuerySchema.parse({
      condominiumId,
      supplierId,
      status,
    });
    const user = (req as any)?.user as RequestContext;
    return this.service.getSupplierPayables(
      validated.condominiumId,
      user.tenantId,
      {
        supplierId: validated.supplierId,
        status: validated.status,
      }
    );
  }

  @Get("pending-data-payments")
  @RequirePermission("reports:pending_data.read")
  @ApiOperation({ summary: "Get payments with pending/missing information report" })
  async getPendingDataPayments(
    @Query("condominiumId") condominiumId: string,
    @Req() req?: FastifyRequest
  ) {
    const validated = pendingDataPaymentsQuerySchema.parse({ condominiumId });
    const user = (req as any)?.user as RequestContext;
    return this.service.getPendingDataPayments(
      validated.condominiumId,
      user.tenantId
    );
  }

  @Post("export")
  @RequirePermission("reports:export.create")
  @ApiOperation({ summary: "Create an immediate or async export (Excel/CSV/JSON/PDF)" })
  async exportReport(
    @Body() body: any,
    @Req() req: FastifyRequest
  ) {
    const validated = createExportJobSchema.parse(body);
    const user = (req as any)?.user as RequestContext;
    return this.service.exportReport(validated, user.tenantId, user.userId);
  }

  @Get("exports")
  @RequirePermission("reports:export.read")
  @ApiOperation({ summary: "List recent export jobs by condominium" })
  async listExportJobs(
    @Query("condominiumId") condominiumId: string,
    @Req() req: FastifyRequest
  ) {
    const user = (req as any)?.user as RequestContext;
    return this.service.listExportJobs(condominiumId, user.tenantId, user.userId);
  }

  @Get("exports/:id")
  @RequirePermission("reports:export.read")
  @ApiOperation({ summary: "Get export job status and download URL" })
  async getExportJob(
    @Param("id") id: string,
    @Req() req: FastifyRequest
  ) {
    const user = (req as any)?.user as RequestContext;
    return this.service.getExportJob(id, user.tenantId);
  }
}
