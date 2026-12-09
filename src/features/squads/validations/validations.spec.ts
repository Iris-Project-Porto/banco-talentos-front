import { describe, expect, it } from "vitest";
import { squadSchema, SQUAD_LIMITS } from "./validations";

describe("squadSchema limits", () => {
    const validSquad = {
        name: "Frontend",
        description: "Squad responsável pelo frontend",
        portoCoordinator: "Coordenador",
        projectManager: "Gerente",
    };

    it("rejeita campos acima dos limites usados nos inputs", () => {
        const overLimitCases = [
            { name: "a".repeat(SQUAD_LIMITS.NAME + 1) },
            { description: "a".repeat(SQUAD_LIMITS.DESCRIPTION + 1) },
            { portoCoordinator: "a".repeat(SQUAD_LIMITS.PORTO_COORDINATOR + 1) },
            { projectManager: "a".repeat(SQUAD_LIMITS.PROJECT_MANAGER + 1) },
        ];

        for (const field of overLimitCases) {
            expect(squadSchema.safeParse({ ...validSquad, ...field }).success).toBe(false);
        }
    });
});
