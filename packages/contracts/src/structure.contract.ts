import { z } from "zod";
import { uuidSchema } from "./common.schema";

export const structureKindSchema = z.enum(["building", "block", "stage"]);
export type StructureKind = z.infer<typeof structureKindSchema>;

export const buildingNumberingTypeSchema = z.enum([
  "floor_apt_number",
  "consecutive_tower",
  "floor_letter",
  "floor_zero_apt",
]);
export type BuildingNumberingType = z.infer<typeof buildingNumberingTypeSchema>;

export const sectorNumberingTypeSchema = z.enum([
  "house_consecutive",
  "sector_consecutive",
  "owner_assigned",
]);
export type SectorNumberingType = z.infer<typeof sectorNumberingTypeSchema>;

export const structureNumberingTypeSchema = z.enum([
  "floor_apt_number",
  "consecutive_tower",
  "floor_letter",
  "floor_zero_apt",
  "house_consecutive",
  "sector_consecutive",
  "owner_assigned",
]);
export type StructureNumberingType = z.infer<typeof structureNumberingTypeSchema>;

export function extractStructureCleanCode(structureName: string): string {
  const cleaned = structureName
    .trim()
    .replace(/^(torre|edificio|edif\.?|bloque|manzana|sector|etapa)\s+/i, "")
    .trim();
  return cleaned || structureName.trim();
}

export function formatBuildingUnitCode(params: {
  numberingType: BuildingNumberingType | string;
  structureName: string;
  floor: number;
  aptNumberInFloor: number;
  consecutiveNumber: number;
}): string {
  const { numberingType, structureName, floor, aptNumberInFloor, consecutiveNumber } = params;

  switch (numberingType) {
    case "floor_apt_number":
      return `${floor}${aptNumberInFloor}`;
    case "consecutive_tower": {
      const suffix = extractStructureCleanCode(structureName).replace(/\s+/g, "");
      return `${consecutiveNumber}${suffix}`;
    }
    case "floor_letter": {
      const letter = String.fromCharCode(64 + ((aptNumberInFloor - 1) % 26) + 1);
      const cycle = Math.floor((aptNumberInFloor - 1) / 26);
      const letterCode = cycle > 0 ? `${letter}${cycle + 1}` : letter;
      return `${floor}-${letterCode}`;
    }
    case "floor_zero_apt":
      return `${floor}${String(aptNumberInFloor).padStart(2, "0")}`;
    default:
      return `${floor}${aptNumberInFloor}`;
  }
}

export function formatSectorUnitCode(params: {
  numberingType: SectorNumberingType | string;
  structureName: string;
  consecutiveNumber: number;
}): string | null {
  const { numberingType, structureName, consecutiveNumber } = params;

  switch (numberingType) {
    case "house_consecutive":
      return `${consecutiveNumber}`;
    case "sector_consecutive":
      return `${structureName.trim()}-${consecutiveNumber}`;
    case "owner_assigned":
      return null;
    default:
      return `${consecutiveNumber}`;
  }
}

export interface GeneratedUnitBlueprint {
  code: string | null;
  floor: number | null;
  type: "apartment" | "house";
}

export function generateStructureUnitsBlueprint(params: {
  kind: StructureKind | string;
  name: string;
  floors?: number | null;
  housingCount: number;
  numberingType?: string | null;
}): GeneratedUnitBlueprint[] {
  const { kind, name, floors, housingCount, numberingType } = params;
  const count = Math.max(1, housingCount || 1);
  const unitsBlueprint: GeneratedUnitBlueprint[] = [];

  if (kind === "building") {
    const totalFloors = Math.max(1, floors || 1);
    const formula = numberingType || "floor_apt_number";
    let consecutive = 1;

    for (let floor = 1; floor <= totalFloors; floor++) {
      for (let apt = 1; apt <= count; apt++) {
        const code = formatBuildingUnitCode({
          numberingType: formula,
          structureName: name,
          floor,
          aptNumberInFloor: apt,
          consecutiveNumber: consecutive,
        });
        unitsBlueprint.push({
          code,
          floor,
          type: "apartment",
        });
        consecutive++;
      }
    }
  } else {
    const formula = numberingType || "house_consecutive";
    for (let i = 1; i <= count; i++) {
      const code = formatSectorUnitCode({
        numberingType: formula,
        structureName: name,
        consecutiveNumber: i,
      });
      unitsBlueprint.push({
        code,
        floor: null,
        type: "house",
      });
    }
  }

  return unitsBlueprint;
}

export interface GeneratedParkingSpotBlueprint {
  code: string;
  type: "resident";
  assignedUnitId: string;
}

export function generateStructureParkingSpotsBlueprint(params: {
  structureName: string;
  units: { id: string; code: string | null }[];
  parkingSpotsPerOwner: number;
  existingCodes?: Set<string>;
  existingCountsByUnitId?: Map<string, number>;
}): GeneratedParkingSpotBlueprint[] {
  const {
    structureName,
    units,
    parkingSpotsPerOwner,
    existingCodes = new Set(),
    existingCountsByUnitId = new Map(),
  } = params;
  const spotsCount = Math.max(0, Math.floor(parkingSpotsPerOwner || 0));
  if (spotsCount <= 0) return [];

  const cleanStruct = extractStructureCleanCode(structureName)
    .replace(/\s+/g, "")
    .toUpperCase();
  const result: GeneratedParkingSpotBlueprint[] = [];
  const usedCodes = new Set<string>(
    Array.from(existingCodes).map((c) => c.toUpperCase())
  );

  for (let i = 0; i < units.length; i++) {
    const u = units[i];
    const alreadyAssigned = existingCountsByUnitId.get(u.id) || 0;
    if (alreadyAssigned >= spotsCount) {
      continue;
    }

    const baseUnitCode = (u.code || `${i + 1}`).trim().toUpperCase();

    for (let s = alreadyAssigned + 1; s <= spotsCount; s++) {
      const suffix = spotsCount > 1 ? `-${s}` : "";
      let candidate = `E-${baseUnitCode}${suffix}`;
      if (usedCodes.has(candidate)) {
        candidate = `E-${cleanStruct}-${baseUnitCode}${suffix}`;
      }
      let dedupIdx = 2;
      while (usedCodes.has(candidate)) {
        candidate = `E-${cleanStruct}-${baseUnitCode}${suffix}-${dedupIdx}`;
        dedupIdx++;
      }

      usedCodes.add(candidate);
      result.push({
        code: candidate,
        type: "resident",
        assignedUnitId: u.id,
      });
    }
  }

  return result;
}

export const createStructureRequestSchema = z.object({
  name: z.string().min(1).max(255),
  kind: structureKindSchema,
  floors: z.number().int().positive().optional().nullable(),
  housingCount: z.number().int().positive().default(1),
  numberingType: structureNumberingTypeSchema.optional().nullable(),
  hasPrivateParking: z.boolean().default(false).optional(),
  parkingSpotsPerOwner: z.number().int().min(0).default(0).optional(),
  position: z.number().int().default(0).optional(),
});

export type CreateStructureRequest = z.infer<typeof createStructureRequestSchema>;

export const updateStructureRequestSchema = createStructureRequestSchema.partial();
export type UpdateStructureRequest = z.infer<typeof updateStructureRequestSchema>;

export const structureResponseSchema = z.object({
  id: uuidSchema,
  tenantId: uuidSchema,
  condominiumId: uuidSchema,
  name: z.string(),
  kind: structureKindSchema,
  floors: z.number().int().nullable().optional(),
  housingCount: z.number().int(),
  numberingType: z.string().nullable().optional(),
  hasPrivateParking: z.boolean().optional(),
  parkingSpotsPerOwner: z.number().int().optional(),
  position: z.number().int().optional(),
  unitsCount: z.number().int().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type StructureResponse = z.infer<typeof structureResponseSchema>;
