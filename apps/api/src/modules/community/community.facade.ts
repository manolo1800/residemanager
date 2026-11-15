import { Injectable } from "@nestjs/common";
import { MinutesService } from "./application/services/minutes.service";
import { IncidentsService } from "./application/services/incidents.service";
import { ComplaintsService } from "./application/services/complaints.service";

@Injectable()
export class CommunityFacade {
  constructor(
    private readonly minutesService: MinutesService,
    private readonly incidentsService: IncidentsService,
    private readonly complaintsService: ComplaintsService
  ) {}

  async getCondoOverview(condominiumId: string, tenantId?: string) {
    const [minutesList, incidentsList, complaintsList] = await Promise.all([
      this.minutesService.listMinutes(condominiumId, tenantId),
      this.incidentsService.listIncidents(condominiumId, tenantId),
      this.complaintsService.listComplaints(condominiumId, tenantId),
    ]);

    return {
      minutesCount: minutesList.length,
      activeIncidentsCount: incidentsList.filter(
        (i) => i.status === "open" || i.status === "in_progress"
      ).length,
      openComplaintsCount: complaintsList.filter(
        (c) => c.status === "open" || c.status === "in_review"
      ).length,
    };
  }
}
