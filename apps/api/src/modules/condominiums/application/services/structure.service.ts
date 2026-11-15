import { BadRequestException, Injectable, NotFoundException, Optional } from "@nestjs/common";
import { StructureRepository } from "../../infrastructure/repositories/structure.repository";
import { CondominiumRepository } from "../../infrastructure/repositories/condominium.repository";
import { UnitRepository } from "../../infrastructure/repositories/unit.repository";
import { ParkingSpotRepository } from "../../infrastructure/repositories/parking-spot.repository";
import { RequestContextStore } from "../../../../common/context/request-context";
import {
  CreateStructureRequest,
  UpdateStructureRequest,
  generateStructureUnitsBlueprint,
  generateStructureParkingSpotsBlueprint,
} from "@sgc/contracts";

@Injectable()
export class StructureService {
  constructor(
    private readonly structureRepo: StructureRepository,
    private readonly condoRepo: CondominiumRepository,
    private readonly unitRepo: UnitRepository,
    @Optional() private readonly parkingRepo?: ParkingSpotRepository
  ) {}

  private async ensureCondoExists(condominiumId: string, tenantId: string) {
    const condo = await this.condoRepo.findById(condominiumId, tenantId);
    if (!condo) {
      throw new NotFoundException("Condominio no encontrado");
    }
    return condo;
  }

  async listStructures(condominiumId: string) {
    const ctx = RequestContextStore.getOrThrow();
    await this.ensureCondoExists(condominiumId, ctx.tenantId);
    return this.structureRepo.findByCondo(condominiumId, ctx.tenantId);
  }

  async getStructure(condominiumId: string, id: string) {
    const ctx = RequestContextStore.getOrThrow();
    await this.ensureCondoExists(condominiumId, ctx.tenantId);
    const structure = await this.structureRepo.findById(id, condominiumId, ctx.tenantId);
    if (!structure) {
      throw new NotFoundException("Estructura no encontrada");
    }
    return structure;
  }

  async createStructure(condominiumId: string, dto: CreateStructureRequest) {
    const ctx = RequestContextStore.getOrThrow();
    await this.ensureCondoExists(condominiumId, ctx.tenantId);

    const existing = await this.structureRepo.findByName(dto.name, condominiumId, ctx.tenantId);
    if (existing) {
      throw new BadRequestException(`Ya existe una estructura con el nombre '${dto.name}' en este condominio`);
    }

    const defaultNumbering = dto.kind === "building" ? "floor_apt_number" : "house_consecutive";
    const resolvedFloors = dto.kind === "building" ? (dto.floors ?? 1) : (dto.floors ?? null);
    const resolvedHousingCount = dto.housingCount ?? 1;
    const resolvedNumberingType = dto.numberingType ?? defaultNumbering;
    const resolvedHasPrivateParking =
      dto.kind === "building" ? Boolean(dto.hasPrivateParking) : false;
    const resolvedParkingSpotsPerOwner =
      resolvedHasPrivateParking ? Math.max(0, dto.parkingSpotsPerOwner ?? 0) : 0;

    const createdStructure = await this.structureRepo.create({
      tenantId: ctx.tenantId,
      condominiumId,
      name: dto.name.trim(),
      kind: dto.kind,
      floors: resolvedFloors,
      housingCount: resolvedHousingCount,
      numberingType: resolvedNumberingType,
      hasPrivateParking: resolvedHasPrivateParking,
      parkingSpotsPerOwner: resolvedParkingSpotsPerOwner,
      position: dto.position ?? 0,
    });

    const unitsBlueprint = generateStructureUnitsBlueprint({
      kind: createdStructure.kind,
      name: createdStructure.name,
      floors: createdStructure.floors,
      housingCount: createdStructure.housingCount,
      numberingType: createdStructure.numberingType,
    });

    const unitsToInsert = unitsBlueprint.map((u) => ({
      tenantId: ctx.tenantId,
      condominiumId,
      structureId: createdStructure.id,
      code: u.code,
      floor: u.floor,
      type: u.type,
      areaM2: null,
      aliquotPct: null,
      status: "active",
    }));

    const createdUnits = await this.unitRepo.createMany(unitsToInsert);

    let createdParkingCount = 0;
    if (
      resolvedHasPrivateParking &&
      resolvedParkingSpotsPerOwner > 0 &&
      createdUnits.length > 0 &&
      this.parkingRepo
    ) {
      const existingSpots = await this.parkingRepo.findAll(condominiumId, ctx.tenantId);
      const existingCodes = new Set(existingSpots.map((s) => s.code));

      const parkingBlueprint = generateStructureParkingSpotsBlueprint({
        structureName: createdStructure.name,
        units: createdUnits.map((u) => ({ id: u.id, code: u.code })),
        parkingSpotsPerOwner: resolvedParkingSpotsPerOwner,
        existingCodes,
      });

      const parkingToInsert = parkingBlueprint.map((p) => ({
        tenantId: ctx.tenantId,
        condominiumId,
        code: p.code,
        type: p.type,
        assignedUnitId: p.assignedUnitId,
      }));

      const insertedParking = await this.parkingRepo.createMany(parkingToInsert);
      createdParkingCount = insertedParking.length;
    }

    return {
      ...createdStructure,
      unitsCount: createdUnits.length,
      parkingSpotsCreated: createdParkingCount,
    };
  }

  async updateStructure(condominiumId: string, id: string, dto: UpdateStructureRequest) {
    const ctx = RequestContextStore.getOrThrow();
    await this.getStructure(condominiumId, id);

    if (dto.name) {
      const existing = await this.structureRepo.findByName(dto.name, condominiumId, ctx.tenantId);
      if (existing && existing.id !== id) {
        throw new BadRequestException(`Ya existe una estructura con el nombre '${dto.name}'`);
      }
    }

    const updatedStructure = await this.structureRepo.update(id, condominiumId, ctx.tenantId, {
      ...(dto.name ? { name: dto.name.trim() } : {}),
      ...(dto.kind ? { kind: dto.kind } : {}),
      ...(dto.floors !== undefined ? { floors: dto.floors } : {}),
      ...(dto.housingCount !== undefined ? { housingCount: dto.housingCount } : {}),
      ...(dto.numberingType !== undefined ? { numberingType: dto.numberingType } : {}),
      ...(dto.hasPrivateParking !== undefined ? { hasPrivateParking: dto.hasPrivateParking } : {}),
      ...(dto.parkingSpotsPerOwner !== undefined
        ? { parkingSpotsPerOwner: dto.parkingSpotsPerOwner }
        : {}),
      ...(dto.position !== undefined ? { position: dto.position } : {}),
    });

    let createdParkingCount = 0;
    if (
      updatedStructure &&
      updatedStructure.kind === "building" &&
      updatedStructure.hasPrivateParking &&
      (updatedStructure.parkingSpotsPerOwner ?? 0) > 0 &&
      this.parkingRepo
    ) {
      const structureUnits = await this.unitRepo.findAll(condominiumId, ctx.tenantId, {
        structureId: updatedStructure.id,
      });

      if (structureUnits.length > 0) {
        const existingSpots = await this.parkingRepo.findAll(condominiumId, ctx.tenantId);
        const existingCodes = new Set(existingSpots.map((s) => s.code));
        const existingCountsByUnitId = new Map<string, number>();

        for (const spot of existingSpots) {
          if (spot.assignedUnitId) {
            existingCountsByUnitId.set(
              spot.assignedUnitId,
              (existingCountsByUnitId.get(spot.assignedUnitId) || 0) + 1
            );
          }
        }

        const parkingBlueprint = generateStructureParkingSpotsBlueprint({
          structureName: updatedStructure.name,
          units: structureUnits.map((u) => ({ id: u.id, code: u.code })),
          parkingSpotsPerOwner: updatedStructure.parkingSpotsPerOwner ?? 0,
          existingCodes,
          existingCountsByUnitId,
        });

        if (parkingBlueprint.length > 0) {
          const parkingToInsert = parkingBlueprint.map((p) => ({
            tenantId: ctx.tenantId,
            condominiumId,
            code: p.code,
            type: p.type,
            assignedUnitId: p.assignedUnitId,
          }));

          const insertedParking = await this.parkingRepo.createMany(parkingToInsert);
          createdParkingCount = insertedParking.length;
        }
      }
    }

    return {
      ...updatedStructure,
      parkingSpotsCreated: createdParkingCount,
    };
  }

  async deleteStructure(condominiumId: string, id: string) {
    const ctx = RequestContextStore.getOrThrow();
    await this.getStructure(condominiumId, id);

    const unitsCount = await this.structureRepo.countUnitsInStructure(id);
    if (unitsCount > 0) {
      throw new BadRequestException(
        `No se puede eliminar la estructura porque tiene ${unitsCount} unidades asignadas. Reubique o elimine las unidades primero.`
      );
    }

    return this.structureRepo.softDelete(id, condominiumId, ctx.tenantId);
  }
}
