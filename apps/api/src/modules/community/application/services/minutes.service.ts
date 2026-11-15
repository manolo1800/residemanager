import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { MinuteRepository } from "../../infrastructure/repositories/minute.repository";
import {
  CreateMinuteRequest,
  UpdateMinuteRequest,
  CloseMinuteRequest,
} from "@sgc/contracts";
import * as crypto from "crypto";

@Injectable()
export class MinutesService {
  constructor(private readonly minuteRepo: MinuteRepository) {}

  async listMinutes(
    condominiumId: string,
    tenantId?: string,
    filters?: { status?: string; type?: string; unitId?: string; personId?: string }
  ) {
    return this.minuteRepo.listByCondominium(condominiumId, tenantId, filters);
  }

  async getMinute(id: string, tenantId?: string) {
    const minute = await this.minuteRepo.findById(id, tenantId);
    if (!minute) {
      throw new NotFoundException(`Acta no encontrada (${id})`);
    }
    return minute;
  }

  async createMinute(
    dto: CreateMinuteRequest,
    tenantId: string,
    userId: string
  ) {
    const nextSeq = await this.minuteRepo.getNextSequentialNumber(
      dto.condominiumId
    );

    return this.minuteRepo.create({
      tenantId,
      condominiumId: dto.condominiumId,
      sequentialNumber: nextSeq,
      type: dto.type,
      title: dto.title,
      body: dto.body,
      unitId: dto.unitId || null,
      personId: dto.personId || null,
      attachments: dto.attachments || [],
      status: "draft",
      createdBy: userId,
      updatedBy: userId,
    });
  }

  async updateMinute(
    id: string,
    dto: UpdateMinuteRequest,
    tenantId: string,
    userId: string
  ) {
    const minute = await this.getMinute(id, tenantId);

    // BR-035: Solo draft es editable
    if (minute.status !== "draft") {
      throw new BadRequestException(
        "Solo las actas en estado 'draft' (borrador) pueden ser modificadas (BR-035)"
      );
    }

    return this.minuteRepo.update(id, tenantId, {
      ...dto,
      unitId: dto.unitId !== undefined ? dto.unitId : minute.unitId,
      personId: dto.personId !== undefined ? dto.personId : minute.personId,
      attachments: dto.attachments !== undefined ? dto.attachments : minute.attachments,
      updatedBy: userId,
    });
  }

  async issueMinute(id: string, tenantId: string, userId: string) {
    const minute = await this.getMinute(id, tenantId);

    if (minute.status !== "draft") {
      throw new BadRequestException(
        `El acta ya ha sido emitida previamente (Estado actual: ${minute.status})`
      );
    }

    const issuedAt = new Date();

    // BR-036: Generación de Hash de integridad SHA-256
    const payloadToHash = JSON.stringify({
      id: minute.id,
      condominiumId: minute.condominiumId,
      sequentialNumber: minute.sequentialNumber,
      type: minute.type,
      title: minute.title,
      body: minute.body,
      unitId: minute.unitId,
      personId: minute.personId,
      issuedAt: issuedAt.toISOString(),
    });

    const integrityHash = crypto
      .createHash("sha256")
      .update(payloadToHash)
      .digest("hex");

    return this.minuteRepo.update(id, tenantId, {
      status: "issued",
      issuedAt,
      integrityHash,
      updatedBy: userId,
    });
  }

  async notifyMinute(id: string, tenantId: string, userId: string) {
    const minute = await this.getMinute(id, tenantId);

    if (minute.status === "draft") {
      throw new BadRequestException(
        "El acta debe ser emitida formalmente antes de notificarla a los involucrados"
      );
    }

    return this.minuteRepo.update(id, tenantId, {
      status: "notified",
      notifiedAt: new Date(),
      updatedBy: userId,
    });
  }

  async closeMinute(
    id: string,
    dto: CloseMinuteRequest,
    tenantId: string,
    userId: string
  ) {
    const minute = await this.getMinute(id, tenantId);

    if (minute.status === "closed") {
      throw new BadRequestException("El acta ya se encuentra cerrada");
    }

    return this.minuteRepo.update(id, tenantId, {
      status: "closed",
      closedAt: new Date(),
      resolutionNotes: dto.resolutionNotes,
      updatedBy: userId,
    });
  }

  async getPdfData(id: string, tenantId?: string) {
    const minute = await this.getMinute(id, tenantId);

    return {
      minute,
      legalDisclaimer:
        "Documento emitido y certificado bajo plataforma ResidManager. La integridad de este documento formal está respaldada por su sello criptográfico SHA-256 inmutable.",
      documentCode: `ACT-${String(minute.sequentialNumber).padStart(4, "0")}`,
      isVerified: Boolean(minute.integrityHash),
    };
  }
}
