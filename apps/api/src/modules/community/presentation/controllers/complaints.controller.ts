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
import { ComplaintsService } from "../../application/services/complaints.service";
import { RequirePermission } from "../../../../common/decorators/permissions.decorator";
import { RequestContext } from "../../../../common/context/request-context";
import {
  createComplaintSchema,
  updateComplaintSchema,
  respondComplaintSchema,
  closeComplaintSchema,
} from "@sgc/contracts";
import { FastifyRequest } from "fastify";

@ApiTags("Complaints")
@ApiBearerAuth()
@Controller("v1/complaints")
export class ComplaintsController {
  constructor(private readonly service: ComplaintsService) {}

  @Get()
  @RequirePermission("complaints:complaint.list")
  @ApiOperation({ summary: "List complaints by condominium" })
  async list(
    @Query("condominiumId") condominiumId: string,
    @Query("status") status?: string,
    @Query("targetType") targetType?: string,
    @Req() req?: FastifyRequest
  ) {
    const user = (req as any)?.user as RequestContext;
    return this.service.listComplaints(condominiumId, user?.tenantId, {
      status,
      targetType,
    });
  }

  @Get(":id")
  @RequirePermission("complaints:complaint.read")
  @ApiOperation({ summary: "Get complaint details" })
  async getById(@Param("id") id: string, @Req() req: FastifyRequest) {
    const user = (req as any)?.user as RequestContext;
    return this.service.getComplaint(id, user?.tenantId);
  }

  @Post()
  @RequirePermission("complaints:complaint.create")
  @ApiOperation({ summary: "Submit a formal or anonymous complaint" })
  async create(@Body() body: any, @Req() req: FastifyRequest) {
    const validated = createComplaintSchema.parse(body);
    const user = (req as any)?.user as RequestContext;
    return this.service.createComplaint(validated, user.tenantId, user.userId);
  }

  @Patch(":id")
  @RequirePermission("complaints:complaint.update")
  @ApiOperation({ summary: "Update complaint details" })
  async update(
    @Param("id") id: string,
    @Body() body: any,
    @Req() req: FastifyRequest
  ) {
    const validated = updateComplaintSchema.parse(body);
    const user = (req as any)?.user as RequestContext;
    return this.service.updateComplaint(id, validated, user.tenantId);
  }

  @Post(":id/respond")
  @RequirePermission("complaints:complaint.respond")
  @ApiOperation({ summary: "Add a response to the complaint thread" })
  async respond(
    @Param("id") id: string,
    @Body() body: any,
    @Req() req: FastifyRequest
  ) {
    const validated = respondComplaintSchema.parse(body);
    const user = (req as any)?.user as RequestContext;

    const authorRole = user.roles?.includes("condo_admin") || user.roles?.includes("tenant_admin")
      ? "admin"
      : user.roles?.includes("board_member")
      ? "board"
      : "resident";

    return this.service.respondComplaint(id, validated, user.tenantId, {
      id: user.userId,
      name: user.email || "Usuario",
      role: authorRole,
    });
  }

  @Patch(":id/close")
  @RequirePermission("complaints:complaint.close")
  @ApiOperation({ summary: "Close or dismiss complaint" })
  async close(
    @Param("id") id: string,
    @Body() body: any,
    @Req() req: FastifyRequest
  ) {
    const validated = closeComplaintSchema.parse(body);
    const user = (req as any)?.user as RequestContext;
    return this.service.closeComplaint(id, validated, user.tenantId, user.userId);
  }
}
