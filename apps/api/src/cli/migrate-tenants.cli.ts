import { NestFactory } from "@nestjs/core";
import { AppModule } from "../app.module";
import { MigrationRunnerService } from "../common/database/migration-runner.service";
import { Logger } from "@nestjs/common";

async function bootstrap() {
  const logger = new Logger("MigrateTenantsCLI");
  logger.log("Starting tenant migrations CLI...");

  try {
    const app = await NestFactory.createApplicationContext(AppModule);
    const migrationRunner = app.get(MigrationRunnerService);

    await migrationRunner.runForAll();

    logger.log("Tenant migrations finished successfully!");
    await app.close();
    process.exit(0);
  } catch (error: any) {
    logger.error(
      "Error executing tenant migrations CLI:",
      error.stack || error.message || error
    );
    process.exit(1);
  }
}

bootstrap();
