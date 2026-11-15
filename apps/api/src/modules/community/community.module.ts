import { Module } from "@nestjs/common";
import { DatabaseModule } from "../../common/database/database.module";
import { MinutesController } from "./presentation/controllers/minutes.controller";
import { IncidentsController } from "./presentation/controllers/incidents.controller";
import { ComplaintsController } from "./presentation/controllers/complaints.controller";
import { MinutesService } from "./application/services/minutes.service";
import { IncidentsService } from "./application/services/incidents.service";
import { ComplaintsService } from "./application/services/complaints.service";
import { MinuteRepository } from "./infrastructure/repositories/minute.repository";
import { IncidentRepository } from "./infrastructure/repositories/incident.repository";
import { ComplaintRepository } from "./infrastructure/repositories/complaint.repository";
import { CommunityFacade } from "./community.facade";

@Module({
  imports: [DatabaseModule],
  controllers: [
    MinutesController,
    IncidentsController,
    ComplaintsController,
  ],
  providers: [
    MinutesService,
    IncidentsService,
    ComplaintsService,
    MinuteRepository,
    IncidentRepository,
    ComplaintRepository,
    CommunityFacade,
  ],
  exports: [
    MinutesService,
    IncidentsService,
    ComplaintsService,
    CommunityFacade,
  ],
})
export class CommunityModule {}
