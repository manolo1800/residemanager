import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from "@nestjs/common";
import { Observable } from "rxjs";
import { RequestContextStore } from "../context/request-context";
import { TenantContextService } from "../context/tenant-context.service";

@Injectable()
export class RequestContextInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const user = request?.user;
    const tenantContext = request?.tenantContext;

    if (user || tenantContext) {
      return new Observable((subscriber) => {
        const executeRequest = () => {
          const subscription = next.handle().subscribe({
            next: (val) => subscriber.next(val),
            error: (err) => subscriber.error(err),
            complete: () => subscriber.complete(),
          });
          return () => subscription.unsubscribe();
        };

        if (tenantContext && user) {
          return TenantContextService.run(tenantContext, () =>
            RequestContextStore.run(user, executeRequest)
          );
        }
        if (tenantContext) {
          return TenantContextService.run(tenantContext, executeRequest);
        }
        return RequestContextStore.run(user, executeRequest);
      });
    }
    return next.handle();
  }
}
