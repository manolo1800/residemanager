import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { MinutesService } from "../../application/services/minutes.service";
import { RequirePermission } from "../../../../common/decorators/permissions.decorator";
import { RequestContext } from "../../../../common/context/request-context";
import {
  createMinuteSchema,
  updateMinuteSchema,
  closeMinuteSchema,
} from "@sgc/contracts";
import { FastifyRequest } from "fastify";

@ApiTags("Minutes")
@ApiBearerAuth()
@Controller("v1/minutes")
export class MinutesController {
  constructor(private readonly service: MinutesService) {}

  @Get()
  @RequirePermission("minutes:minute.list")
  @ApiOperation({ summary: "List formal minutes by condominium" })
  async list(
    @Query("condominiumId") condominiumId: string,
    @Query("status") status?: string,
    @Query("type") type?: string,
    @Query("unitId") unitId?: string,
    @Query("personId") personId?: string,
    @Req() req?: FastifyRequest
  ) {
    const user = (req as any)?.user as RequestContext;
    return this.service.listMinutes(condominiumId, user?.tenantId, {
      status,
      type,
      unitId,
      personId,
    });
  }

  @Get(":id")
  @RequirePermission("minutes:minute.read")
  @ApiOperation({ summary: "Get minute details" })
  async getById(@Param("id") id: string, @Req() req: FastifyRequest) {
    const user = (req as any)?.user as RequestContext;
    return this.service.getMinute(id, user?.tenantId);
  }

  @Get(":id/pdf")
  @RequirePermission("minutes:minute.read")
  @ApiOperation({ summary: "Get minute formatted certificate and data for PDF export" })
  async getPdf(@Param("id") id: string, @Req() req: FastifyRequest) {
    const user = (req as any)?.user as RequestContext;
    return this.service.getPdfData(id, user?.tenantId);
  }

  @Post()
  @RequirePermission("minutes:minute.create")
  @ApiOperation({ summary: "Create a new draft minute" })
  async create(@Body() body: any, @Req() req: FastifyRequest) {
    const validated = createMinuteSchema.parse(body);
    const user = (req as any)?.user as RequestContext;
    return this.service.createMinute(validated, user.tenantId, user.userId);
  }

  @Patch(":id")
  @RequirePermission("minutes:minute.update")
  @ApiOperation({ summary: "Update draft minute" })
  async update(
    @Param("id") id: string,
    @Body() body: any,
    @Req() req: FastifyRequest
  ) {
    const validated = updateMinuteSchema.parse(body);
    const user = (req as any)?.user as RequestContext;
    return this.service.updateMinute(id, validated, user.tenantId, user.userId);
  }

  @Patch(":id/issue")
  @RequirePermission("minutes:minute.issue")
  @ApiOperation({ summary: "Issue minute generating SHA-256 integrity seal" })
  async issue(@Param("id") id: string, @Req() req: FastifyRequest) {
    const user = (req as any)?.user as RequestContext;
    return this.service.issueMinute(id, user.tenantId, user.userId);
  }

  @Patch(":id/notify")
  @RequirePermission("minutes:minute.notify")
  @ApiOperation({ summary: "Mark minute as notified to involved resident/owner" })
  async notify(@Param("id") id: string, @Req() req: FastifyRequest) {
    const user = (req as any)?.user as RequestContext;
    return this.service.notifyMinute(id, user.tenantId, user.userId);
  }

  @Patch(":id/close")
  @RequirePermission("minutes:minute.close")
  @ApiOperation({ summary: "Close minute with resolution notes" })
  async close(
    @Param("id") id: string,
    @Body() body: any,
    @Req() req: FastifyRequest
  ) {
    const validated = closeMinuteSchema.parse(body);
    const user = (req as any)?.user as RequestContext;
    return this.service.closeMinute(id, validated, user.tenantId, user.userId);
  }
}
