import { Injectable } from "@nestjs/common";
import { AsyncLocalStorage } from "async_hooks";

export interface TenantContextData {
  tenantId: string;
  subdominio: string;
  schemaName: string;
  dbHost: string;
  dbPort: number;
  dbDatabase: string;
  dbUsername: string;
  dbPassword?: string;
  maxPoolSize?: number;
}

@Injectable()
export class TenantContextService {
  public static readonly asyncLocalStorage =
    new AsyncLocalStorage<TenantContextData>();

  static enterWith(context: TenantContextData): void {
    this.asyncLocalStorage.enterWith(context);
  }

  static run<T>(context: TenantContextData, callback: () => T): T {
    return this.asyncLocalStorage.run(context, callback);
  }

  static get(): TenantContextData | undefined {
    return this.asyncLocalStorage.getStore();
  }

  static getTenantId(): string | undefined {
    return this.get()?.tenantId;
  }

  static getSchema(): string | undefined {
    return this.get()?.schemaName;
  }
}
