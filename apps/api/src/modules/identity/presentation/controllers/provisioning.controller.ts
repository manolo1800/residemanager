import { Body, Controller, HttpCode, HttpStatus, Post } from "@nestjs/common";
import { ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import { Public } from "../../../../common/decorators/public.decorator";
import { ProvisioningService } from "../../application/services/provisioning.service";

@ApiTags("Provisioning")
@Controller("v1/provisioning")
export class ProvisioningController {
  constructor(private readonly provisioningService: ProvisioningService) {}

  @Public()
  @Post("tenants")
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: "Provision a new tenant and initialize its dedicated PostgreSQL schema",
  })
  @ApiResponse({
    status: 201,
    description: "Tenant schema created, migrated, and admin user provisioned",
  })
  async provision(@Body() body: any) {
    const result = await this.provisioningService.provisionTenant({
      nombreEmpresa: body.nombre_empresa || body.name || "Nueva Administradora",
      subdominio: body.subdominio || body.slug,
      plan: body.plan || "mvp",
      adminEmail: body.admin_email || body.adminEmail,
      adminPassword: body.admin_password || body.adminPassword,
      adminFullName: body.admin_full_name || body.adminFullName || "Administrador",
      adminPhone: body.admin_phone || body.adminPhone || null,
    });

    return {
      tenantId: result.tenant.id,
      subdominio: result.tenant.subdominio,
      schemaName: result.tenant.schemaName,
      adminUser: result.globalUser
        ? {
            id: result.globalUser.id,
            email: result.globalUser.email,
            usuarioLocalId: result.localUser?.id || result.globalUser.id,
          }
        : null,
    };
  }
}
