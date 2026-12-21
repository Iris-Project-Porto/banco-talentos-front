import { describe, expect, it } from "vitest";
import { validateMyProfile } from "./profileForms";

describe("My profile validation", () => {
    it("accepts 500 characters in about and rejects longer text", () => {
        const validForm = {
            area: "Frontend",
            experienceYears: "5",
            about: "a".repeat(1000),
            levelOverride: "Pleno",
            photoUrl: "",
            linkedinUrl: "",
            githubUrl: "",
        };
        const overLimitForm = { ...validForm, about: "a".repeat(1001) };

        expect(validateMyProfile(validForm, 1).about).toBeUndefined();
        expect(validateMyProfile(overLimitForm, 1).about).toBe("Sobre você deve ter no máximo 1000 caracteres.");
    });

    it("accepts URLs at 2048 characters and rejects longer photo and social URLs", () => {
        const validForm = {
            area: "Frontend",
            experienceYears: "5",
            about: "",
            levelOverride: "Pleno",
            photoUrl: "a".repeat(2048),
            linkedinUrl: "a".repeat(2048),
            githubUrl: "a".repeat(2048),
        };
        const overLimitForm = {
            ...validForm,
            photoUrl: "a".repeat(2049),
            linkedinUrl: "a".repeat(2049),
            githubUrl: "a".repeat(2049),
        };

        expect(validateMyProfile(validForm, 1)).toEqual({});
        expect(validateMyProfile(overLimitForm, 1)).toMatchObject({
            photoUrl: "URL da foto de perfil deve ter no máximo 2048 caracteres.",
            linkedinUrl: "LinkedIn deve ter no máximo 2048 caracteres.",
            githubUrl: "GitHub deve ter no máximo 2048 caracteres.",
        });
    });
});
