import {
  CanActivate,
  ExecutionContext,
  Injectable,
  Optional,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { IS_PUBLIC_KEY } from "../decorators/public.decorator";
import { TokenService } from "../security/token.service";
import { RequestContext, RequestContextStore } from "../context/request-context";
import { TenantContextData, TenantContextService } from "../context/tenant-context.service";
import { AuthDbService } from "../database/auth-db.service";
import { ShardConnectionManager } from "../database/shard-connection-manager.service";
import { FastifyRequest } from "fastify";

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly tokenService: TokenService,
    @Optional() private readonly authDbService?: AuthDbService,
    @Optional() private readonly shardConnectionManager?: ShardConnectionManager
  ) {}

  private extractSubdomain(request: FastifyRequest): string | undefined {
    const host = (request.headers.host as string) || "";
    const hostname = host.split(":")[0];
    const parts = hostname.split(".");
    if (parts.length > 1 && hostname !== "localhost" && !/^\d+\.\d+\.\d+\.\d+$/.test(hostname)) {
      const sub = parts[0];
      if (sub && sub !== "www" && sub !== "api") {
        return sub;
      }
    }
    return undefined;
  }

  private async resolveTenantContext(
    tenantId?: string,
    subdomain?: string
  ): Promise<TenantContextData | null> {
    if (!this.authDbService) return null;
    if (tenantId) {
      const byId = await this.authDbService.resolveTenantById(tenantId);
      if (byId) return byId;
    }
    if (subdomain) {
      const bySub = await this.authDbService.resolveTenantBySubdomain(subdomain);
      if (bySub) return bySub;
    }
    return null;
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const request = context.switchToHttp().getRequest<FastifyRequest>();
    const tenantHeader = request.headers["x-tenant-id"] as string | undefined;
    const subdomain = this.extractSubdomain(request);

    if (isPublic) {
      if (tenantHeader || subdomain) {
        const tenantCtx = await this.resolveTenantContext(tenantHeader, subdomain);
        if (tenantCtx) {
          this.shardConnectionManager?.getOrCreateConnectionForContext(tenantCtx);
          (request as any).tenantContext = tenantCtx;
          TenantContextService.enterWith(tenantCtx);
        }
      }
      return true;
    }

    const authHeader = request.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw new UnauthorizedException("Missing or invalid Authorization header");
    }

    const token = authHeader.substring(7);

    try {
      const payload = await this.tokenService.verifyAccessToken(token);

      // Support condominium switch via header
      const headerCondoId = request.headers["x-condominium-id"] as string | undefined;
      const activeCondoId = headerCondoId || payload.activeCondominiumId;

      const targetTenantId = tenantHeader || payload.tenantId;
      const tenantCtx = await this.resolveTenantContext(
        targetTenantId,
        payload.subdominio || subdomain
      );

      if (tenantCtx) {
        this.shardConnectionManager?.getOrCreateConnectionForContext(tenantCtx);
        (request as any).tenantContext = tenantCtx;
        TenantContextService.enterWith(tenantCtx);
      }

      const requestContext: RequestContext = {
        userId: payload.sub,
        tenantId: tenantCtx?.tenantId || targetTenantId,
        subdominio: tenantCtx?.subdominio || payload.subdominio,
        schemaName: tenantCtx?.schemaName || payload.schemaName,
        activeCondominiumId: activeCondoId,
        roles: payload.roles,
        permissions: new Set(payload.permissions),
        email: payload.email,
        isSuperAdmin: payload.isSuperAdmin,
        requestId: (request.id as string) || "req",
        ip: request.ip,
        userAgent: request.headers["user-agent"],
      };

      // Attach context to request object and AsyncLocalStorage
      (request as any).user = requestContext;
      RequestContextStore.enterWith(requestContext);

      return true;
    } catch {
      throw new UnauthorizedException("Invalid or expired access token");
    }
  }
}
