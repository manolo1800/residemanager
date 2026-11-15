import { describe, it, expect } from "vitest";
import { generateCondominiumCode, registerCondominiumRequestSchema } from "@sgc/contracts";

describe("Condominium Automatic Code Generation & Registration Rules", () => {
  it("generates code with standard nomenclature: RES- + NOMBRE + INCREMENTAL (YYYYMMDD)", () => {
    const fixedDate = new Date(2026, 9, 22); // Month is 0-indexed: 9 = October -> 20261022
    const code = generateCondominiumCode("Guaicaipuro", fixedDate);
    expect(code).toBe("RES-GUAICAIPURO20261022");
  });

  it("sanitizes accents, spaces and special characters properly", () => {
    const fixedDate = new Date(2026, 9, 22);
    const code = generateCondominiumCode("Edificio Ávila & Guaicaipuro #12", fixedDate);
    expect(code).toBe("RES-EDIFICIOAVILAGUAICAIPURO120261022");
  });

  it("handles empty or blank name gracefully", () => {
    const code = generateCondominiumCode("");
    expect(code).toBe("");
  });

  it("allows admin registration without condominium (condo creation is optional)", () => {
    const parsed = registerCondominiumRequestSchema.parse({
      adminFullName: "Carlos Méndez",
      adminEmail: "carlos@admin.com",
      adminPassword: "Password123!",
      createCondo: false,
    });

    expect(parsed.createCondo).toBe(false);
    expect(parsed.adminFullName).toBe("Carlos Méndez");
    expect(parsed.condoName).toBeUndefined();
  });

  it("supports admin registration with condominium and auto code", () => {
    const parsed = registerCondominiumRequestSchema.parse({
      adminFullName: "Carlos Méndez",
      adminEmail: "carlos@admin.com",
      adminPassword: "Password123!",
      createCondo: true,
      condoName: "Guaicaipuro",
    });

    expect(parsed.createCondo).toBe(true);
    expect(parsed.condoName).toBe("Guaicaipuro");
  });

  it("supports nested admin and condominium payload", () => {
    const parsed = registerCondominiumRequestSchema.parse({
      admin: {
        fullName: "María González",
        email: "maria@admin.com",
        password: "Password123!",
        phone: "+584140001122",
      },
      condominium: {
        name: "Altamira Suites",
        type: "buildings",
      },
    });

    expect(parsed.adminFullName).toBe("María González");
    expect(parsed.createCondo).toBe(true);
    expect(parsed.condoName).toBe("Altamira Suites");
  });
});
