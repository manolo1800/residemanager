import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { ComplaintRepository } from "../../infrastructure/repositories/complaint.repository";
import {
  CreateComplaintRequest,
  UpdateComplaintRequest,
  RespondComplaintRequest,
  CloseComplaintRequest,
} from "@sgc/contracts";
import * as crypto from "crypto";

@Injectable()
export class ComplaintsService {
  constructor(private readonly complaintRepo: ComplaintRepository) {}

  async listComplaints(
    condominiumId: string,
    tenantId?: string,
    filters?: { status?: string; targetType?: string }
  ) {
    return this.complaintRepo.listByCondominium(condominiumId, tenantId, filters);
  }

  async getComplaint(id: string, tenantId?: string) {
    const complaint = await this.complaintRepo.findById(id, tenantId);
    if (!complaint) {
      throw new NotFoundException(`Queja no encontrada (${id})`);
    }
    return complaint;
  }

  async createComplaint(
    dto: CreateComplaintRequest,
    tenantId: string,
    userId: string
  ) {
    return this.complaintRepo.create({
      tenantId,
      condominiumId: dto.condominiumId,
      reporterUserId: userId,
      isAnonymous: dto.isAnonymous ?? false,
      targetType: dto.targetType,
      targetPersonId: dto.targetPersonId || null,
      targetUnitId: dto.targetUnitId || null,
      subject: dto.subject,
      description: dto.description,
      status: "open",
      responses: [],
    });
  }

  async updateComplaint(
    id: string,
    dto: UpdateComplaintRequest,
    tenantId: string
  ) {
    await this.getComplaint(id, tenantId);

    return this.complaintRepo.update(id, tenantId, {
      ...dto,
    });
  }

  async respondComplaint(
    id: string,
    dto: RespondComplaintRequest,
    tenantId: string,
    author: { id: string; name: string; role: string }
  ) {
    const complaint = await this.getComplaint(id, tenantId);

    if (complaint.status === "resolved" || complaint.status === "dismissed") {
      throw new BadRequestException("No se puede responder a una queja ya finalizada");
    }

    const responseItem = {
      id: crypto.randomUUID(),
      authorUserId: author.id,
      authorName: author.name,
      authorRole: author.role,
      message: dto.message,
      createdAt: new Date().toISOString(),
    };

    return this.complaintRepo.appendResponse(id, tenantId, responseItem);
  }

  async closeComplaint(
    id: string,
    dto: CloseComplaintRequest,
    tenantId: string,
    userId: string
  ) {
    const complaint = await this.getComplaint(id, tenantId);

    if (complaint.status === "resolved" || complaint.status === "dismissed") {
      throw new BadRequestException("La queja ya se encuentra cerrada");
    }

    return this.complaintRepo.update(id, tenantId, {
      status: dto.status,
      resolutionNotes: dto.resolutionNotes,
      closedAt: new Date(),
      closedBy: userId,
    });
  }
}
