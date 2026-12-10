import { describe, expect, it } from "vitest";
import { validateMyProfile } from "./profileForms";

describe("My profile validation", () => {
    it("accepts 500 characters in about and rejects longer text", () => {
        const validForm = {
            area: "Frontend",
            experienceYears: "5",
            about: "a".repeat(500),
            levelOverride: "Pleno",
        };
        const overLimitForm = { ...validForm, about: "a".repeat(501) };

        expect(validateMyProfile(validForm, 1).about).toBeUndefined();
        expect(validateMyProfile(overLimitForm, 1).about).toBe("Sobre você deve ter no máximo 500 caracteres.");
    });
});
