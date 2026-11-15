import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { IncidentRepository } from "../../infrastructure/repositories/incident.repository";
import {
  CreateIncidentRequest,
  UpdateIncidentRequest,
  AssignIncidentRequest,
  ResolveIncidentRequest,
  CloseIncidentRequest,
} from "@sgc/contracts";

@Injectable()
export class IncidentsService {
  constructor(private readonly incidentRepo: IncidentRepository) {}

  async listIncidents(
    condominiumId: string,
    tenantId?: string,
    filters?: { status?: string; priority?: string; area?: string }
  ) {
    return this.incidentRepo.listByCondominium(condominiumId, tenantId, filters);
  }

  async getIncident(id: string, tenantId?: string) {
    const incident = await this.incidentRepo.findById(id, tenantId);
    if (!incident) {
      throw new NotFoundException(`Incidencia no encontrada (${id})`);
    }
    return incident;
  }

  async createIncident(
    dto: CreateIncidentRequest,
    tenantId: string,
    userId: string
  ) {
    const hasAssignment = Boolean(dto.assignedStaffId || dto.supplierId);

    return this.incidentRepo.create({
      tenantId,
      condominiumId: dto.condominiumId,
      reporterUserId: userId,
      area: dto.area,
      title: dto.title,
      description: dto.description,
      priority: dto.priority || "medium",
      status: hasAssignment ? "in_progress" : "open",
      assignedStaffId: dto.assignedStaffId || null,
      supplierId: dto.supplierId || null,
      attachments: dto.attachments || [],
    });
  }

  async updateIncident(
    id: string,
    dto: UpdateIncidentRequest,
    tenantId: string
  ) {
    await this.getIncident(id, tenantId);

    return this.incidentRepo.update(id, tenantId, {
      ...dto,
    });
  }

  async assignIncident(
    id: string,
    dto: AssignIncidentRequest,
    tenantId: string
  ) {
    const incident = await this.getIncident(id, tenantId);

    if (incident.status === "closed") {
      throw new BadRequestException("No se puede asignar una incidencia cerrada");
    }

    return this.incidentRepo.update(id, tenantId, {
      assignedStaffId: dto.assignedStaffId !== undefined ? dto.assignedStaffId : incident.assignedStaffId,
      supplierId: dto.supplierId !== undefined ? dto.supplierId : incident.supplierId,
      status: incident.status === "open" ? "in_progress" : incident.status,
    });
  }

  async resolveIncident(
    id: string,
    dto: ResolveIncidentRequest,
    tenantId: string,
    userId: string
  ) {
    const incident = await this.getIncident(id, tenantId);

    if (incident.status === "closed") {
      throw new BadRequestException("La incidencia ya está cerrada");
    }

    return this.incidentRepo.update(id, tenantId, {
      status: "resolved",
      resolutionNotes: dto.resolutionNotes,
      resolvedAt: new Date(),
      resolvedBy: userId,
    });
  }

  async closeIncident(
    id: string,
    dto: CloseIncidentRequest,
    tenantId: string
  ) {
    const incident = await this.getIncident(id, tenantId);

    return this.incidentRepo.update(id, tenantId, {
      status: "closed",
      closedAt: new Date(),
      resolutionNotes: dto.resolutionNotes || incident.resolutionNotes,
    });
  }
}
