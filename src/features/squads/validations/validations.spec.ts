import { describe, expect, it } from "vitest";
import { squadSchema } from "./validations";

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
});
