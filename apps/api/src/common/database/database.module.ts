import { Global, Module } from "@nestjs/common";
import { DatabaseService } from "./database.service";
import { AuthDbService } from "./auth-db.service";
import { ShardConnectionManager } from "./shard-connection-manager.service";
import { MigrationRunnerService } from "./migration-runner.service";
import { TenantContextService } from "../context/tenant-context.service";

@Global()
@Module({
  providers: [
    AuthDbService,
    ShardConnectionManager,
    MigrationRunnerService,
    DatabaseService,
    TenantContextService,
  ],
  exports: [
    AuthDbService,
    ShardConnectionManager,
    MigrationRunnerService,
    DatabaseService,
    TenantContextService,
  ],
})
export class DatabaseModule {}
