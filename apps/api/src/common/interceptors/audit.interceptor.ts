import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  Optional,
} from "@nestjs/common";
import { Observable } from "rxjs";
import { tap } from "rxjs/operators";
import { FastifyRequest } from "fastify";
import { AuditService } from "../../modules/audit/application/services/audit.service";
import { RequestContext } from "../context/request-context";

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(@Optional() private readonly auditService?: AuditService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest<FastifyRequest>();
    const method = request.method.toUpperCase();

    // Only audit mutations (POST, PUT, PATCH, DELETE)
    if (!["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
      return next.handle();
    }

    const url = request.url.split("?")[0];

    // Skip auth login/refresh and internal endpoints that handle their own specialized auditing
    if (
      url.includes("/auth/login") ||
      url.includes("/auth/refresh") ||
      url.includes("/audit-logs")
    ) {
      return next.handle();
    }

    return next.handle().pipe(
      tap((responseBody) => {
        if (!this.auditService) return;

        const user = (request as any).user as RequestContext | undefined;
        if (!user || !user.tenantId) return;

        // Deduce entity name from URL path (e.g. /api/v1/payments -> Payment)
        const pathSegments = url.replace(/^\/api\/v\d+\//, "").split("/");
        const rawEntity = pathSegments[0] || "Resource";
        const entity = rawEntity.charAt(0).toUpperCase() + rawEntity.slice(1);

        const params = (request as any).params || {};
        const entityId =
          params.id ||
          params.unitId ||
          responseBody?.id ||
          responseBody?.data?.id ||
          "unknown";

        const action = `${method.toLowerCase()}_${pathSegments[1] || "record"}`;

        this.auditService.record({
          tenantId: user.tenantId,
          condominiumId: user.activeCondominiumId,
          userId: user.userId,
          action,
          entity,
          entityId: String(entityId),
          newValues: (request as any).body || null,
          ipAddress: request.ip,
        });
      })
    );
  }
}
