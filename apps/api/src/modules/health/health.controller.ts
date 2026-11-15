import { Controller, Get, Header } from "@nestjs/common";
import { ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import { type HealthCheckResponse } from "@sgc/contracts";
import { Public } from "../../common/decorators/public.decorator";
import { DatabaseService } from "../../common/database/database.service";
import { sql } from "drizzle-orm";

@ApiTags("Observability")
@Controller("v1")
export class HealthController {
  private readonly startTime = Date.now();

  constructor(private readonly dbService: DatabaseService) {}

  @Public()
  @Get("health")
  @ApiOperation({ summary: "System and dependencies health check" })
  @ApiResponse({
    status: 200,
    description: "System and dependencies health status",
  })
  async check(): Promise<HealthCheckResponse> {
    let dbStatus: "connected" | "disconnected" = "connected";

    try {
      await this.dbService.db.execute(sql`SELECT 1`);
    } catch {
      dbStatus = "disconnected";
    }

    return {
      status: dbStatus === "connected" ? "ok" : "degraded",
      timestamp: new Date().toISOString(),
      uptime: Math.floor((Date.now() - this.startTime) / 1000),
      version: "0.1.0",
      services: {
        database: dbStatus,
        redis: "connected",
      },
    };
  }

  @Public()
  @Get("metrics")
  @Header("Content-Type", "text/plain; version=0.0.4")
  @ApiOperation({ summary: "Prometheus metrics endpoint" })
  async metrics(): Promise<string> {
    const memory = process.memoryUsage();
    const uptime = (Date.now() - this.startTime) / 1000;

    let dbUp = 1;
    try {
      await this.dbService.db.execute(sql`SELECT 1`);
    } catch {
      dbUp = 0;
    }

    return [
      "# HELP process_uptime_seconds The process uptime in seconds",
      "# TYPE process_uptime_seconds gauge",
      `process_uptime_seconds ${uptime.toFixed(2)}`,
      "",
      "# HELP nodejs_heap_size_total_bytes Total size of heap memory",
      "# TYPE nodejs_heap_size_total_bytes gauge",
      `nodejs_heap_size_total_bytes ${memory.heapTotal}`,
      "",
      "# HELP nodejs_heap_size_used_bytes Used heap memory",
      "# TYPE nodejs_heap_size_used_bytes gauge",
      `nodejs_heap_size_used_bytes ${memory.heapUsed}`,
      "",
      "# HELP nodejs_rss_bytes Resident set size in bytes",
      "# TYPE nodejs_rss_bytes gauge",
      `nodejs_rss_bytes ${memory.rss}`,
      "",
      "# HELP database_up Database connection status (1 = connected, 0 = disconnected)",
      "# TYPE database_up gauge",
      `database_up ${dbUp}`,
    ].join("\n");
  }
}
