import { describe, it, expect, vi } from "vitest";
import {
  createStructureRequestSchema,
  formatBuildingUnitCode,
  formatSectorUnitCode,
  generateStructureUnitsBlueprint,
  generateStructureParkingSpotsBlueprint,
} from "@sgc/contracts";
import { StructureService } from "../modules/condominiums/application/services/structure.service";
import { RequestContextStore } from "../common/context/request-context";

describe("Paso 1: Campo cantidad de viviendas en Estructuras Físicas", () => {
  it("acepta housingCount como número de viviendas por piso para edificios (building)", () => {
    const parsed = createStructureRequestSchema.parse({
      name: "Torre Norte",
      kind: "building",
      floors: 8,
      housingCount: 4,
    });

    expect(parsed.name).toBe("Torre Norte");
    expect(parsed.kind).toBe("building");
    expect(parsed.floors).toBe(8);
    expect(parsed.housingCount).toBe(4);
  });

  it("acepta housingCount como número de viviendas por sector o bloque/manzana para casas (block/stage)", () => {
    const parsedBlock = createStructureRequestSchema.parse({
      name: "Manzana B",
      kind: "block",
      housingCount: 12,
    });
    expect(parsedBlock.kind).toBe("block");
    expect(parsedBlock.housingCount).toBe(12);

    const parsedStage = createStructureRequestSchema.parse({
      name: "Sector Los Pinos",
      kind: "stage",
      housingCount: 20,
    });
    expect(parsedStage.kind).toBe("stage");
    expect(parsedStage.housingCount).toBe(20);
  });

  it("asigna 1 por defecto si no se envía housingCount y rechaza valores <= 0", () => {
    const def = createStructureRequestSchema.parse({
      name: "Torre Unica",
      kind: "building",
      floors: 5,
    });
    expect(def.housingCount).toBe(1);

    expect(() =>
      createStructureRequestSchema.parse({
        name: "Torre Invalida",
        kind: "building",
        floors: 5,
        housingCount: 0,
      })
    ).toThrow();
  });
});

describe("Paso 2: Fórmulas de tipo de numeración para Edificio / Torre", () => {
  it("a) Número de piso + número de apartamento: piso 18, apartamento 3 => '183'", () => {
    const code = formatBuildingUnitCode({
      numberingType: "floor_apt_number",
      structureName: "Torre A",
      floor: 18,
      aptNumberInFloor: 3,
      consecutiveNumber: 71,
    });
    expect(code).toBe("183");
  });

  it("b) Número de vivienda consecutivo + nombre de torre: torre a, apartamento 3 => '3a' / Torre A => '3A'", () => {
    const codeLower = formatBuildingUnitCode({
      numberingType: "consecutive_tower",
      structureName: "torre a",
      floor: 2,
      aptNumberInFloor: 1,
      consecutiveNumber: 3,
    });
    expect(codeLower).toBe("3a");

    const codeUpper = formatBuildingUnitCode({
      numberingType: "consecutive_tower",
      structureName: "Torre A",
      floor: 2,
      aptNumberInFloor: 1,
      consecutiveNumber: 3,
    });
    expect(codeUpper).toBe("3A");
  });

  it("c/d) Nomenclaturas convencionales adicionales (Piso + Letra '18-C' y Piso + 0 + Apto '1803')", () => {
    const codeLetter = formatBuildingUnitCode({
      numberingType: "floor_letter",
      structureName: "Torre B",
      floor: 18,
      aptNumberInFloor: 3,
      consecutiveNumber: 71,
    });
    expect(codeLetter).toBe("18-C");

    const codeCentena = formatBuildingUnitCode({
      numberingType: "floor_zero_apt",
      structureName: "Torre B",
      floor: 18,
      aptNumberInFloor: 3,
      consecutiveNumber: 71,
    });
    expect(codeCentena).toBe("1803");
  });
});

describe("Paso 3: Opciones de enumeración para Sector / Manzana / Bloque", () => {
  it("a) Número de vivienda consecutivo => '1', '2', '3'", () => {
    expect(
      formatSectorUnitCode({
        numberingType: "house_consecutive",
        structureName: "Manzana B",
        consecutiveNumber: 1,
      })
    ).toBe("1");
    expect(
      formatSectorUnitCode({
        numberingType: "house_consecutive",
        structureName: "Manzana B",
        consecutiveNumber: 5,
      })
    ).toBe("5");
  });

  it("b) Nombre de sector o manzana + número consecutivo => 'Manzana B-1', 'Sector Norte-4'", () => {
    expect(
      formatSectorUnitCode({
        numberingType: "sector_consecutive",
        structureName: "Manzana B",
        consecutiveNumber: 1,
      })
    ).toBe("Manzana B-1");
    expect(
      formatSectorUnitCode({
        numberingType: "sector_consecutive",
        structureName: "Sector Norte",
        consecutiveNumber: 4,
      })
    ).toBe("Sector Norte-4");
  });

  it("c) Nombre asignado por propietario => null (por defecto null, en el front 'Por nombrar')", () => {
    expect(
      formatSectorUnitCode({
        numberingType: "owner_assigned",
        structureName: "Sector Las Villas",
        consecutiveNumber: 1,
      })
    ).toBeNull();
  });
});

describe("Paso 4: Autogeneración de Unidades Residenciales al crear Estructuras Físicas", () => {
  it("genera 8 unidades residenciales para una torre de 4 pisos y 2 apartamentos por piso con fórmula piso + apto", () => {
    const units = generateStructureUnitsBlueprint({
      kind: "building",
      name: "Torre Central",
      floors: 4,
      housingCount: 2,
      numberingType: "floor_apt_number",
    });

    expect(units).toHaveLength(8);
    expect(units.map((u) => u.code)).toEqual([
      "11",
      "12",
      "21",
      "22",
      "31",
      "32",
      "41",
      "42",
    ]);
    expect(units.every((u) => u.type === "apartment")).toBe(true);
  });

  it("genera 8 unidades residenciales para una torre de 4 pisos y 2 apartamentos por piso con fórmula consecutivo + torre", () => {
    const units = generateStructureUnitsBlueprint({
      kind: "building",
      name: "Torre A",
      floors: 4,
      housingCount: 2,
      numberingType: "consecutive_tower",
    });

    expect(units).toHaveLength(8);
    expect(units.map((u) => u.code)).toEqual([
      "1A",
      "2A",
      "3A",
      "4A",
      "5A",
      "6A",
      "7A",
      "8A",
    ]);
  });

  it("genera casas con código null ('Por nombrar' en el front) cuando la opción es nombre asignado por propietario", () => {
    const units = generateStructureUnitsBlueprint({
      kind: "block",
      name: "Manzana C",
      housingCount: 5,
      numberingType: "owner_assigned",
    });

    expect(units).toHaveLength(5);
    expect(units.every((u) => u.code === null && u.type === "house")).toBe(true);
  });

  it("StructureService.createStructure persiste automáticamente las unidades residenciales generadas", async () => {
    const insertedUnits: any[] = [];
    const structureRepoMock = {
      findByName: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockImplementation(async (data) => ({
        id: "struct-uuid-1",
        ...data,
      })),
    };
    const condoRepoMock = {
      findById: vi.fn().mockResolvedValue({ id: "condo-uuid-1", tenantId: "tenant-uuid-1" }),
    };
    const unitRepoMock = {
      createMany: vi.fn().mockImplementation(async (list) => {
        insertedUnits.push(...list);
        return list;
      }),
    };

    const service = new StructureService(
      structureRepoMock as any,
      condoRepoMock as any,
      unitRepoMock as any
    );

    const result = await RequestContextStore.run(
      {
        tenantId: "tenant-uuid-1",
        userId: "user-uuid-1",
        isSuperAdmin: false,
        permissions: ["condominiums:update"],
      } as any,
      () =>
        service.createStructure("condo-uuid-1", {
          name: "Torre Norte",
          kind: "building",
          floors: 4,
          housingCount: 2,
          numberingType: "floor_apt_number",
        })
    );

    expect(result.unitsCount).toBe(8);
    expect(unitRepoMock.createMany).toHaveBeenCalledTimes(1);
    expect(insertedUnits).toHaveLength(8);
    expect(insertedUnits[0]).toMatchObject({
      structureId: "struct-uuid-1",
      code: "11",
      floor: 1,
      type: "apartment",
    });
    expect(insertedUnits[7]).toMatchObject({
      structureId: "struct-uuid-1",
      code: "42",
      floor: 4,
      type: "apartment",
    });
  });

  it("autogenera puestos de estacionamiento privados vinculados a cada vivienda cuando se activa hasPrivateParking", async () => {
    const insertedUnits: any[] = [];
    const insertedParkingSpots: any[] = [];

    const structureRepoMock = {
      findByName: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockImplementation(async (data) => ({
        id: "struct-uuid-parking",
        ...data,
      })),
    };
    const condoRepoMock = {
      findById: vi.fn().mockResolvedValue({ id: "condo-uuid-1", tenantId: "tenant-uuid-1" }),
    };
    const unitRepoMock = {
      createMany: vi.fn().mockImplementation(async (list) => {
        const withIds = list.map((u: any, idx: number) => ({
          id: `unit-uuid-${idx + 1}`,
          ...u,
        }));
        insertedUnits.push(...withIds);
        return withIds;
      }),
    };
    const parkingRepoMock = {
      findAll: vi.fn().mockResolvedValue([]),
      createMany: vi.fn().mockImplementation(async (list) => {
        insertedParkingSpots.push(...list);
        return list;
      }),
    };

    const service = new StructureService(
      structureRepoMock as any,
      condoRepoMock as any,
      unitRepoMock as any,
      parkingRepoMock as any
    );

    const result = await RequestContextStore.run(
      {
        tenantId: "tenant-uuid-1",
        userId: "user-uuid-1",
        isSuperAdmin: false,
        permissions: ["condominiums:update"],
      } as any,
      () =>
        service.createStructure("condo-uuid-1", {
          name: "Torre Sur",
          kind: "building",
          floors: 2,
          housingCount: 2,
          numberingType: "floor_apt_number",
          hasPrivateParking: true,
          parkingSpotsPerOwner: 2,
        })
    );

    // 2 pisos * 2 apartamentos = 4 viviendas; 2 estacionamientos por vivienda = 8 puestos
    expect(result.unitsCount).toBe(4);
    expect(result.parkingSpotsCreated).toBe(8);
    expect(insertedParkingSpots).toHaveLength(8);
    expect(insertedParkingSpots[0]).toMatchObject({
      code: "E-11-1",
      type: "resident",
      assignedUnitId: "unit-uuid-1",
    });
    expect(insertedParkingSpots[1]).toMatchObject({
      code: "E-11-2",
      type: "resident",
      assignedUnitId: "unit-uuid-1",
    });
    expect(insertedParkingSpots[7]).toMatchObject({
      code: "E-22-2",
      type: "resident",
      assignedUnitId: "unit-uuid-4",
    });
  });

  it("StructureService.updateStructure autogenera los puestos de estacionamiento privados faltantes al actualizar una estructura existente", async () => {
    const insertedParkingSpots: any[] = [];

    const structureRepoMock = {
      findById: vi.fn().mockResolvedValue({
        id: "struct-uuid-existing",
        name: "Torre Este",
        kind: "building",
        floors: 2,
        housingCount: 2,
        numberingType: "floor_apt_number",
        hasPrivateParking: false,
        parkingSpotsPerOwner: 0,
      }),
      findByName: vi.fn().mockResolvedValue(null),
      update: vi.fn().mockImplementation(async (_id, _condoId, _tenantId, data) => ({
        id: "struct-uuid-existing",
        name: "Torre Este",
        kind: "building",
        floors: 2,
        housingCount: 2,
        numberingType: "floor_apt_number",
        ...data,
      })),
    };
    const condoRepoMock = {
      findById: vi.fn().mockResolvedValue({ id: "condo-uuid-1", tenantId: "tenant-uuid-1" }),
    };
    const unitRepoMock = {
      findAll: vi.fn().mockResolvedValue([
        { id: "u-1", code: "11" },
        { id: "u-2", code: "12" },
      ]),
    };
    const parkingRepoMock = {
      findAll: vi.fn().mockResolvedValue([
        // u-1 already has 1 parking spot assigned; u-2 has none
        { id: "p-1", code: "E-11-1", type: "resident", assignedUnitId: "u-1" },
      ]),
      createMany: vi.fn().mockImplementation(async (list) => {
        insertedParkingSpots.push(...list);
        return list;
      }),
    };

    const service = new StructureService(
      structureRepoMock as any,
      condoRepoMock as any,
      unitRepoMock as any,
      parkingRepoMock as any
    );

    const updated = await RequestContextStore.run(
      {
        tenantId: "tenant-uuid-1",
        userId: "user-uuid-1",
        isSuperAdmin: false,
        permissions: ["condominiums:update"],
      } as any,
      () =>
        service.updateStructure("condo-uuid-1", "struct-uuid-existing", {
          hasPrivateParking: true,
          parkingSpotsPerOwner: 2,
        })
    );

    // u-1 needed 1 more spot (E-11-2), u-2 needed 2 spots (E-12-1, E-12-2) => total 3 new spots
    expect(updated.parkingSpotsCreated).toBe(3);
    expect(insertedParkingSpots).toHaveLength(3);
    expect(insertedParkingSpots).toEqual([
      expect.objectContaining({ code: "E-11-2", type: "resident", assignedUnitId: "u-1" }),
      expect.objectContaining({ code: "E-12-1", type: "resident", assignedUnitId: "u-2" }),
      expect.objectContaining({ code: "E-12-2", type: "resident", assignedUnitId: "u-2" }),
    ]);
  });
});



