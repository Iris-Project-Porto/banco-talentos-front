import { describe, expect, it } from "vitest";
import { PROFILE_LIMITS } from "../profile";
import type { ProfileFormState } from "../types/profile";
import { validateMyProfile, validateProfileDetails } from "./profileForms";

describe("profile form length validation", () => {
    it("reports over-limit fields in the self-service form", () => {
        const errors = validateMyProfile({
            area: "Frontend",
            experienceYears: "3",
            photoUrl: "a".repeat(PROFILE_LIMITS.PHOTO_URL + 1),
            about: "a".repeat(PROFILE_LIMITS.ABOUT + 1),
            linkedinUrl: "a".repeat(PROFILE_LIMITS.LINKEDIN_URL + 1),
            githubUrl: "a".repeat(PROFILE_LIMITS.GITHUB_URL + 1),
        }, 1);

        expect(errors.photoUrl).toBeDefined();
        expect(errors.about).toBeDefined();
        expect(errors.linkedinUrl).toBeDefined();
        expect(errors.githubUrl).toBeDefined();
    });

    it("validates field limits even when registration is not required", () => {
        const form: ProfileFormState = {
            area: "",
            about: "a".repeat(PROFILE_LIMITS.ABOUT + 1),
            allocationStatus: "",
            careerPath: "",
            experienceYears: "",
            linkedinUrl: "",
            githubUrl: "",
            levelOverride: "",
            registrationNumber: "",
            registrationStatus: "NOT_REQUIRED",
            registrationRequestedAt: "",
            registrationNotes: "",
            hasClientMachine: false,
            contractingArea: "",
            costCenter: "",
            projectEntryDate: "",
            billable: null,
            portoOnboarding: null,
            projectManagerName: "",
            allocationProjectId: "",
            allocationSquadId: "",
            technicalProposalStatus: "",
            technicalProposalNumber: "",
            technicalProposalSentAt: "",
            technicalProposalNotes: "",
            contact: "",
            contactEmail: "",
            phone: "",
            address: "",
            postalCode: "",
            cityState: "",
            softSkills: [],
        };

        expect(validateProfileDetails(form).about).toBeDefined();
    });

    it("validates contact and address field limits", () => {
        const form: ProfileFormState = {
            area: "",
            about: "",
            allocationStatus: "",
            careerPath: "",
            experienceYears: "",
            linkedinUrl: "",
            githubUrl: "",
            levelOverride: "",
            registrationNumber: "",
            registrationStatus: "NOT_REQUIRED",
            registrationRequestedAt: "",
            registrationNotes: "",
            hasClientMachine: false,
            contractingArea: "",
            costCenter: "",
            projectEntryDate: "",
            billable: null,
            portoOnboarding: null,
            projectManagerName: "",
            allocationProjectId: "",
            allocationSquadId: "",
            technicalProposalStatus: "",
            technicalProposalNumber: "",
            technicalProposalSentAt: "",
            technicalProposalNotes: "",
            contact: "",
            contactEmail: "a".repeat(PROFILE_LIMITS.EMAIL + 1),
            phone: "1".repeat(PROFILE_LIMITS.PHONE + 1),
            address: "a".repeat(PROFILE_LIMITS.ADDRESS + 1),
            postalCode: "1".repeat(PROFILE_LIMITS.POSTAL_CODE + 1),
            cityState: "a".repeat(PROFILE_LIMITS.CITY_STATE + 1),
            softSkills: [],
        };

        const errors = validateProfileDetails(form);

        expect(errors.contactEmail).toBeDefined();
        expect(errors.phone).toBeDefined();
        expect(errors.address).toBeDefined();
        expect(errors.postalCode).toBeDefined();
        expect(errors.cityState).toBeDefined();
    });
});
