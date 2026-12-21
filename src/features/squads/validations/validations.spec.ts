import { describe, expect, it } from "vitest";
import { SQUAD_FIELD_LIMITS, squadSchema } from "./validations";

describe("Squad validations", () => {
    const validSquad = {
        name: "Squad",
        description: "Descrição válida",
        portoCoordinator: "Coordenador",
        projectManager: "Gerente",
    };

    it("accepts 500 characters in description and rejects longer text", () => {
        expect(squadSchema.safeParse({ ...validSquad, description: "d".repeat(500) }).success).toBe(true);
        expect(squadSchema.safeParse({ ...validSquad, description: "d".repeat(501) }).success).toBe(false);
    });

    it("accepts the field limits for squad name and coordinators and rejects values above them", () => {
        const withinLimits = {
            ...validSquad,
            name: "S".repeat(SQUAD_FIELD_LIMITS.name),
            portoCoordinator: "C".repeat(SQUAD_FIELD_LIMITS.coordinator),
            projectManager: "G".repeat(SQUAD_FIELD_LIMITS.projectManager),
        };
        expect(squadSchema.safeParse(withinLimits).success).toBe(true);
        expect(squadSchema.safeParse({ ...withinLimits, name: "S".repeat(SQUAD_FIELD_LIMITS.name + 1) }).success).toBe(false);
        expect(squadSchema.safeParse({ ...withinLimits, portoCoordinator: "C".repeat(SQUAD_FIELD_LIMITS.coordinator + 1) }).success).toBe(false);
        expect(squadSchema.safeParse({ ...withinLimits, projectManager: "G".repeat(SQUAD_FIELD_LIMITS.projectManager + 1) }).success).toBe(false);
    });

    it("accepts a resource job title up to 100 characters and rejects longer values", () => {
        const recurso = { id: "resource-1", name: "Recurso" };

        expect(squadSchema.safeParse({
            ...validSquad,
            recursos: [{ ...recurso, jobTitle: "J".repeat(SQUAD_FIELD_LIMITS.jobTitle) }],
        }).success).toBe(true);
        expect(squadSchema.safeParse({
            ...validSquad,
            recursos: [{ ...recurso, jobTitle: "J".repeat(SQUAD_FIELD_LIMITS.jobTitle + 1) }],
        }).success).toBe(false);
    });
});
