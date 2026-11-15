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
import { IncidentsService } from "../../application/services/incidents.service";
import { RequirePermission } from "../../../../common/decorators/permissions.decorator";
import { RequestContext } from "../../../../common/context/request-context";
import {
  createIncidentSchema,
  updateIncidentSchema,
  assignIncidentSchema,
  resolveIncidentSchema,
  closeIncidentSchema,
} from "@sgc/contracts";
import { FastifyRequest } from "fastify";

@ApiTags("Incidents")
@ApiBearerAuth()
@Controller("v1/incidents")
export class IncidentsController {
  constructor(private readonly service: IncidentsService) {}

  @Get()
  @RequirePermission("incidents:incident.list")
  @ApiOperation({ summary: "List facility incidents by condominium" })
  async list(
    @Query("condominiumId") condominiumId: string,
    @Query("status") status?: string,
    @Query("priority") priority?: string,
    @Query("area") area?: string,
    @Req() req?: FastifyRequest
  ) {
    const user = (req as any)?.user as RequestContext;
    return this.service.listIncidents(condominiumId, user?.tenantId, {
      status,
      priority,
      area,
    });
  }

  @Get(":id")
  @RequirePermission("incidents:incident.read")
  @ApiOperation({ summary: "Get incident details" })
  async getById(@Param("id") id: string, @Req() req: FastifyRequest) {
    const user = (req as any)?.user as RequestContext;
    return this.service.getIncident(id, user?.tenantId);
  }

  @Post()
  @RequirePermission("incidents:incident.create")
  @ApiOperation({ summary: "Report an incident in facilities" })
  async create(@Body() body: any, @Req() req: FastifyRequest) {
    const validated = createIncidentSchema.parse(body);
    const user = (req as any)?.user as RequestContext;
    return this.service.createIncident(validated, user.tenantId, user.userId);
  }

  @Patch(":id")
  @RequirePermission("incidents:incident.update")
  @ApiOperation({ summary: "Update incident info" })
  async update(
    @Param("id") id: string,
    @Body() body: any,
    @Req() req: FastifyRequest
  ) {
    const validated = updateIncidentSchema.parse(body);
    const user = (req as any)?.user as RequestContext;
    return this.service.updateIncident(id, validated, user.tenantId);
  }

  @Patch(":id/assign")
  @RequirePermission("incidents:incident.assign")
  @ApiOperation({ summary: "Assign incident to staff member or external supplier" })
  async assign(
    @Param("id") id: string,
    @Body() body: any,
    @Req() req: FastifyRequest
  ) {
    const validated = assignIncidentSchema.parse(body);
    const user = (req as any)?.user as RequestContext;
    return this.service.assignIncident(id, validated, user.tenantId);
  }

  @Patch(":id/resolve")
  @RequirePermission("incidents:incident.resolve")
  @ApiOperation({ summary: "Mark incident as resolved with notes" })
  async resolve(
    @Param("id") id: string,
    @Body() body: any,
    @Req() req: FastifyRequest
  ) {
    const validated = resolveIncidentSchema.parse(body);
    const user = (req as any)?.user as RequestContext;
    return this.service.resolveIncident(id, validated, user.tenantId, user.userId);
  }

  @Patch(":id/close")
  @RequirePermission("incidents:incident.close")
  @ApiOperation({ summary: "Close incident" })
  async close(
    @Param("id") id: string,
    @Body() body: any,
    @Req() req: FastifyRequest
  ) {
    const validated = closeIncidentSchema.parse(body);
    const user = (req as any)?.user as RequestContext;
    return this.service.closeIncident(id, validated, user.tenantId);
  }
}
