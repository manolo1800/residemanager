import {
  Controller,
  Get,
  NotFoundException,
  Param,
  Query,
  Req,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from "@nestjs/swagger";
import { AuditService } from "../../application/services/audit.service";
import { RequirePermission } from "../../../../common/decorators/permissions.decorator";
import { RequestContext } from "../../../../common/context/request-context";
import { auditLogQuerySchema } from "@sgc/contracts";
import { FastifyRequest } from "fastify";

@ApiTags("Audit")
@ApiBearerAuth()
@Controller("v1/audit-logs")
export class AuditController {
  constructor(private readonly service: AuditService) {}

  @Get()
  @RequirePermission("audit:log.list")
  @ApiOperation({ summary: "List audit logs with filtering and pagination" })
  @ApiQuery({ name: "page", required: false, type: Number })
  @ApiQuery({ name: "limit", required: false, type: Number })
  @ApiQuery({ name: "entity", required: false, type: String })
  @ApiQuery({ name: "entityId", required: false, type: String })
  @ApiQuery({ name: "action", required: false, type: String })
  @ApiQuery({ name: "userId", required: false, type: String })
  @ApiQuery({ name: "condominiumId", required: false, type: String })
  @ApiQuery({ name: "from", required: false, type: String })
  @ApiQuery({ name: "to", required: false, type: String })
  async listLogs(
    @Query() rawQuery: any,
    @Req() req: FastifyRequest
  ) {
    const query = auditLogQuerySchema.parse(rawQuery);
    const user = (req as any)?.user as RequestContext;
    return this.service.findLogs(query, user.tenantId);
  }

  @Get(":id")
  @RequirePermission("audit:log.read")
  @ApiOperation({ summary: "Get single audit log detail by ID" })
  async getLogById(
    @Param("id") id: string,
    @Req() req: FastifyRequest
  ) {
    const user = (req as any)?.user as RequestContext;
    const log = await this.service.getLogById(id, user.tenantId);
    if (!log) {
      throw new NotFoundException("Audit log not found");
    }
    return log;
  }

  @Get("entity/:entity/:id")
  @RequirePermission("audit:log.read")
  @ApiOperation({ summary: "Get complete audit history trail for a domain entity" })
  async getEntityHistory(
    @Param("entity") entity: string,
    @Param("id") id: string,
    @Req() req: FastifyRequest
  ) {
    const user = (req as any)?.user as RequestContext;
    return this.service.getEntityHistory(entity, id, user.tenantId);
  }
}
